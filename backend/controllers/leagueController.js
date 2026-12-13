
import db from "../config/db.js";
import { FOOTBALL_LEAGUES } from "../services/footballLeagueCatalog.js";

export const getLeagues = async (req, res) => {
  try {
    const [leagues] = await db.query(`
      SELECT
        l.id,
        l.league_name,
        l.country,
        l.logo,
        l.api_id,
        COALESCE(team_counts.team_count, 0) AS team_count
      FROM leagues l
      LEFT JOIN (
        SELECT league_id, COUNT(*) AS team_count
        FROM (
          SELECT league_id, team_id FROM league_teams
          UNION
          SELECT league_id, id AS team_id
          FROM teams
          WHERE league_id IS NOT NULL
        ) AS memberships
        GROUP BY league_id
      ) AS team_counts ON team_counts.league_id = l.id
      WHERE NOT EXISTS (
        SELECT 1
        FROM leagues earlier
        WHERE earlier.league_name = l.league_name
          AND earlier.country <=> l.country
          AND earlier.id < l.id
      )
      ORDER BY l.league_name ASC
    `);

    res.json(leagues);
  } catch (error) {
    console.error("Get leagues error:", error.message);

    res.status(500).json({
      message: "Failed to fetch leagues"
    });
  }
};

export const getMatchLeagues = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        l.id,
        l.league_name,
        l.country,
        l.logo,
        l.api_id,
        external.provider,
        external.external_id,
        COUNT(DISTINCT m.id) AS match_count
      FROM leagues l
      LEFT JOIN league_external_ids external ON external.league_id = l.id
      LEFT JOIN matches m ON m.league_id = l.id
      GROUP BY
        l.id,
        l.league_name,
        l.country,
        l.logo,
        l.api_id,
        external.provider,
        external.external_id
    `);

    const apiLeaguesByCode = new Map(
      rows
        .filter((row) => row.provider === "api-ninjas")
        .map((row) => [row.external_id, row]),
    );
    const includedLocalIds = new Set();
    const catalog = FOOTBALL_LEAGUES.map((league) => {
      const localLeague = apiLeaguesByCode.get(league.code);
      if (localLeague) includedLocalIds.add(Number(localLeague.id));

      return {
        key: `api-ninjas:${league.code}`,
        id: localLeague?.id ?? null,
        league_name: league.name,
        country: league.country,
        logo: localLeague?.logo || league.logo,
        api_id: localLeague?.api_id || `api-ninjas:${league.code}`,
        api_code: league.code,
        provider: "api-ninjas",
        match_count: Number(localLeague?.match_count ?? 0),
        available: true,
      };
    });

    const databaseOnlyLeagues = rows
      .filter((row) => !includedLocalIds.has(Number(row.id)))
      .map((row) => ({
        key: `db:${row.id}`,
        id: row.id,
        league_name: row.league_name,
        country: row.country,
        logo: row.logo,
        api_id: row.api_id,
        api_code: null,
        provider: row.provider || "local",
        match_count: Number(row.match_count),
        available: true,
      }));

    return res.json(
      [...catalog, ...databaseOnlyLeagues].sort(
        (a, b) =>
          a.league_name.localeCompare(b.league_name) ||
          String(a.country || "").localeCompare(String(b.country || "")) ||
          String(a.provider).localeCompare(String(b.provider)),
      ),
    );
  } catch (error) {
    console.error("Get Matches leagues error:", error.message);
    return res.status(500).json({
      message: "Failed to fetch available football competitions.",
    });
  }
};
