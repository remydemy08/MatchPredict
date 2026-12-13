
import db from "../config/db.js";

import {
  getTeamsFromAPI,
  getFixturesFromAPI,
} from "../services/footballApi.js";
import {
  findUniqueTeamLogo,
  getTeamLogosFromAPI,
} from "../services/teamLogoApi.js";
import {
  FOOTBALL_LEAGUES,
  getFootballLeague,
} from "../services/footballLeagueCatalog.js";

const PROVIDER = "api-ninjas";

const SUPPORTED_LEAGUES = Object.fromEntries(
  FOOTBALL_LEAGUES.map((league) => [
    league.code,
    {
      name: league.name,
      country: league.country,
      logo: league.logo,
    },
  ]),
);

function getMatchStatus(status) {
  if (status === "final") return "finished";
  if (status === "in_progress") return "live";
  if (status === "scheduled") return "upcoming";
  return String(status || "unknown").toLowerCase();
}

function getTeamLogo(team) {
  const candidate =
    team?.logo || team?.logo_url || team?.crest || team?.crest_url;
  if (typeof candidate !== "string") return null;

  try {
    const url = new URL(candidate);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

async function saveLeagueLogo(connection, leagueId, logo) {
  if (logo) {
    await connection.execute(
      "UPDATE leagues SET logo = ? WHERE id = ?",
      [logo, leagueId],
    );
  }
}

async function getOrCreateLeague(connection, leagueCode, details) {
  const [mappingRows] = await connection.execute(
    `SELECT league_id
     FROM league_external_ids
     WHERE provider = ? AND external_id = ?`,
    [PROVIDER, leagueCode]
  );

  if (mappingRows.length) {
    const localLeagueId = mappingRows[0].league_id;
    await saveLeagueLogo(connection, localLeagueId, details.logo);
    return localLeagueId;
  }

  // Reuse an existing legacy league if it has the same API ID.
  const [existingRows] = await connection.execute(
    "SELECT id FROM leagues WHERE api_id = ?",
    [leagueCode]
  );

  let localLeagueId;

  if (existingRows.length) {
    localLeagueId = existingRows[0].id;
  } else {
    const [result] = await connection.execute(
      `INSERT INTO leagues
       (api_id, league_name, country, logo)
       VALUES (?, ?, ?, ?)`,
      [`${PROVIDER}:${leagueCode}`, details.name, details.country, details.logo]
    );

    localLeagueId = result.insertId;
  }

  await connection.execute(
    `INSERT IGNORE INTO league_external_ids
     (league_id, provider, external_id)
     VALUES (?, ?, ?)`,
    [localLeagueId, PROVIDER, leagueCode]
  );
  await saveLeagueLogo(connection, localLeagueId, details.logo);

  return localLeagueId;
}

async function getOrCreateTeam(connection, item, localLeagueId) {
  const externalId = String(item.team_id || "");
  const logo = getTeamLogo(item);

  if (!externalId || !item.name) {
    return null;
  }

  const [mappingRows] = await connection.execute(
    `SELECT team_id
     FROM team_external_ids
     WHERE provider = ? AND external_id = ?`,
    [PROVIDER, externalId]
  );

  let localTeamId;

  if (mappingRows.length) {
    localTeamId = mappingRows[0].team_id;
  } else {
    const [result] = await connection.execute(
      `INSERT INTO teams (api_id, team_name, league_id, logo)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
       team_name = VALUES(team_name),
       logo = COALESCE(VALUES(logo), logo)`,
      [`${PROVIDER}:${externalId}`, item.name, localLeagueId, logo]
    );

    if (result.insertId) {
      localTeamId = result.insertId;
    } else {
      const [teamRows] = await connection.execute(
        "SELECT id FROM teams WHERE api_id = ?",
        [`${PROVIDER}:${externalId}`]
      );

      if (!teamRows.length) {
        throw new Error(`Could not find team: ${item.name}`);
      }

      localTeamId = teamRows[0].id;
    }

    await connection.execute(
      `INSERT IGNORE INTO team_external_ids
       (team_id, provider, external_id)
       VALUES (?, ?, ?)`,
      [localTeamId, PROVIDER, externalId]
    );
  }

  if (logo) {
    await connection.execute(
      "UPDATE teams SET logo = ? WHERE id = ?",
      [logo, localTeamId]
    );
  }

  // A team can participate in more than one competition.
  await connection.execute(
    `INSERT IGNORE INTO league_teams (league_id, team_id)
     VALUES (?, ?)`,
    [localLeagueId, localTeamId]
  );

  return localTeamId;
}

export const syncLeagueData = async (req, res) => {
  const leagueCode = String(req.body.leagueId || "epl").toLowerCase();
  const season =
    req.body.season === undefined || req.body.season === null
      ? undefined
      : Number(req.body.season);

  const leagueDetails = getFootballLeague(leagueCode);

  if (!leagueDetails) {
    return res.status(400).json({
      success: false,
      message: "Unsupported league.",
      supportedLeagues: Object.keys(SUPPORTED_LEAGUES),
    });
  }

  if (
    season !== undefined &&
    (!Number.isInteger(season) || season < 2020 || season > 2035)
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid season.",
    });
  }

  let connection;

  try {
    // Fetch both clubs and fixtures.
    const [apiTeams, fixtures] = await Promise.all([
      getTeamsFromAPI(leagueCode),
      getFixturesFromAPI(leagueCode, season),
    ]);

    let providerLogoTeams = [];
    try {
      providerLogoTeams = await getTeamLogosFromAPI(leagueCode);
    } catch (error) {
      console.warn(
        `Team crest API unavailable for ${leagueCode}; preserving existing logos:`,
        error.message,
      );
    }

    connection = await db.getConnection();
    const localLeagueId = await getOrCreateLeague(
      connection,
      leagueCode,
      leagueDetails
    );

    // Some cup competitions may not return a complete club list.
    // Add teams found in the actual fixtures as well.
    const allTeams = new Map();
    const addTeam = (team) => {
      if (!team?.team_id || !team.name) return;

      const externalId = String(team.team_id);
      const previous = allTeams.get(externalId);
      allTeams.set(externalId, {
        ...previous,
        ...team,
        logo:
          getTeamLogo(team) ||
          getTeamLogo(previous) ||
          findUniqueTeamLogo(team.name, providerLogoTeams),
      });
    };

    for (const team of Array.isArray(apiTeams) ? apiTeams : []) {
      addTeam(team);
    }

    for (const match of fixtures) {
      for (const team of [match.home_team, match.away_team]) {
        addTeam(team);
      }
    }

    const teamMap = new Map();
    let savedTeams = 0;

    for (const item of allTeams.values()) {
      const localTeamId = await getOrCreateTeam(
        connection,
        item,
        localLeagueId
      );

      if (localTeamId) {
        teamMap.set(String(item.team_id), localTeamId);
        savedTeams++;
      }
    }

    let savedMatches = 0;
    let skippedMatches = 0;

    for (const item of fixtures) {
      const homeId = teamMap.get(
        String(item.home_team?.team_id)
      );

      const awayId = teamMap.get(
        String(item.away_team?.team_id)
      );

      if (!item.game_id || !homeId || !awayId || !item.date) {
        skippedMatches++;
        continue;
      }

      const parsedDate = new Date(
        item.start_time || `${item.date}T00:00:00Z`
      );

      if (Number.isNaN(parsedDate.getTime())) {
        skippedMatches++;
        continue;
      }

      const matchDate = parsedDate
        .toISOString()
        .slice(0, 19)
        .replace("T", " ");

      const status = getMatchStatus(item.status);

      const homeScore =
        item.home_score === null || item.home_score === undefined
          ? null
          : Number(item.home_score);

      const awayScore =
        item.away_score === null || item.away_score === undefined
          ? null
          : Number(item.away_score);

      // Keep old EPL fixture IDs unchanged to avoid duplicating
      // the EPL fixtures already imported.
      const fixtureId =
        leagueCode === "epl"
          ? String(item.game_id)
          : `${PROVIDER}:${item.game_id}`;

      await connection.execute(
        `INSERT INTO matches (
          api_fixture_id,
          league_id,
          home_team_id,
          away_team_id,
          home_score,
          away_score,
          match_date,
          status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          league_id = VALUES(league_id),
          home_team_id = VALUES(home_team_id),
          away_team_id = VALUES(away_team_id),
          home_score = VALUES(home_score),
          away_score = VALUES(away_score),
          match_date = VALUES(match_date),
          status = VALUES(status)`,
        [
          fixtureId,
          localLeagueId,
          homeId,
          awayId,
          homeScore,
          awayScore,
          matchDate,
          status,
        ]
      );

      savedMatches++;
    }

    return res.status(200).json({
      success: true,
      message: `${leagueDetails.name} synchronized successfully.`,
      data: {
        league: leagueDetails.name,
        leagueCode,
        season: season ?? "current",
        teamsImported: savedTeams,
        fixturesProcessed: savedMatches,
        fixturesSkipped: skippedMatches,
      },
    });
  } catch (error) {
    console.error("SYNC ERROR:", error.response?.data || error);

    return res.status(500).json({
      success: false,
      message: "Failed to synchronize football data.",
      details: error.message,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};
