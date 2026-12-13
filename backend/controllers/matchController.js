
import db from "../config/db.js";
import {
  analyzeTeam,
  predictMatch
} from "../services/analysisEngine.js";
import { getFootballLeague } from "../services/footballLeagueCatalog.js";

const TEAM_MEMBERSHIPS = `
  SELECT league_id, team_id FROM league_teams
  UNION
  SELECT league_id, id AS team_id FROM teams WHERE league_id IS NOT NULL
`;

async function resolveLeagueId(requestedLeagueId, homeId, awayId) {
  if (requestedLeagueId !== undefined) {
    const leagueId = Number(requestedLeagueId);
    return Number.isInteger(leagueId) && leagueId > 0 ? leagueId : null;
  }

  const [leagues] = await db.execute(
    `SELECT home_memberships.league_id
     FROM (${TEAM_MEMBERSHIPS}) AS home_memberships
     INNER JOIN (${TEAM_MEMBERSHIPS}) AS away_memberships
       ON away_memberships.league_id = home_memberships.league_id
     WHERE home_memberships.team_id = ?
       AND away_memberships.team_id = ?
     ORDER BY home_memberships.league_id ASC
     LIMIT 1`,
    [homeId, awayId],
  );

  return leagues.length ? Number(leagues[0].league_id) : null;
}

async function getLeague(leagueId) {
  const [leagues] = await db.execute(
    "SELECT id, league_name, country FROM leagues WHERE id = ? LIMIT 1",
    [leagueId],
  );
  return leagues[0] || null;
}

async function getTeamsInLeague(leagueId, homeId, awayId) {
  const [teams] = await db.execute(
    `SELECT t.id, t.team_name, t.logo
     FROM teams t
     WHERE t.id IN (?, ?)
       AND (
         t.league_id = ?
         OR EXISTS (
           SELECT 1
           FROM league_teams lt
           WHERE lt.league_id = ?
             AND lt.team_id = t.id
         )
       )`,
    [homeId, awayId, leagueId, leagueId],
  );
  return teams;
}

export const getMatches = async (req, res) => {
  try {
    const paginated =
      req.query.page !== undefined || req.query.pageSize !== undefined;
    const page = paginated ? Number(req.query.page || 1) : null;
    const pageSize = paginated ? Number(req.query.pageSize || 25) : null;
    if (
      paginated &&
      (!Number.isInteger(page) ||
        page < 1 ||
        !Number.isInteger(pageSize) ||
        pageSize < 1 ||
        pageSize > 100)
    ) {
      return res.status(400).json({
        message: "Invalid pagination values. Page size must be from 1 to 100.",
      });
    }

    const requestedLeagueId = req.query.leagueId;
    const requestedLeagueCode = req.query.leagueCode;
    if (requestedLeagueId !== undefined && requestedLeagueCode !== undefined) {
      return res.status(400).json({
        message: "Choose a database league ID or an API league code, not both.",
      });
    }

    let leagueId = null;
    let leagueIsNotSynced = false;
    if (requestedLeagueId !== undefined) {
      leagueId = Number(requestedLeagueId);
      if (!Number.isInteger(leagueId) || leagueId <= 0) {
        return res.status(400).json({ message: "Invalid league ID." });
      }
    } else if (requestedLeagueCode !== undefined) {
      const leagueCode = String(requestedLeagueCode).toLowerCase();
      if (!getFootballLeague(leagueCode)) {
        return res.status(400).json({ message: "Invalid football API league code." });
      }

      const [leagueRows] = await db.execute(
        `SELECT league_id
         FROM league_external_ids
         WHERE provider = 'api-ninjas' AND external_id = ?
         LIMIT 1`,
        [leagueCode],
      );

      if (!leagueRows.length) {
        leagueIsNotSynced = true;
      } else {
        leagueId = Number(leagueRows[0].league_id);
      }
    }

    const period = String(req.query.period || "all").toLowerCase();
    const allowedPeriods = new Set([
      "all",
      "today",
      "tomorrow",
      "upcoming",
      "live",
      "finished",
    ]);
    if (!allowedPeriods.has(period)) {
      return res.status(400).json({ message: "Invalid match date filter." });
    }

    const teamSearch = String(req.query.teamSearch || "").trim();
    if (teamSearch.length > 100) {
      return res.status(400).json({ message: "Team search is too long." });
    }

    if (leagueIsNotSynced) {
      if (!paginated) return res.json([]);
      return res.json({
        matches: [],
        pagination: {
          page,
          pageSize,
          total: 0,
          totalPages: 0,
        },
      });
    }

    const conditions = [];
    const values = [];
    if (leagueId !== null) {
      conditions.push("m.league_id = ?");
      values.push(leagueId);
    }

    const periodConditions = {
      today: `DATE(CONVERT_TZ(m.match_date, '+00:00', '+02:00')) =
        DATE(CONVERT_TZ(UTC_TIMESTAMP(), '+00:00', '+02:00'))`,
      tomorrow: `DATE(CONVERT_TZ(m.match_date, '+00:00', '+02:00')) =
        DATE(DATE_ADD(CONVERT_TZ(UTC_TIMESTAMP(), '+00:00', '+02:00'), INTERVAL 1 DAY))`,
      upcoming: "m.status = 'upcoming' AND m.match_date >= UTC_TIMESTAMP()",
      live: "m.status = 'live'",
      finished: "m.status = 'finished'",
    };
    if (periodConditions[period]) {
      conditions.push(periodConditions[period]);
    }
    if (teamSearch) {
      conditions.push("(home.team_name LIKE ? OR away.team_name LIKE ?)");
      values.push(`%${teamSearch}%`, `%${teamSearch}%`);
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";
    const fromClause = `
      FROM matches m
      INNER JOIN leagues l ON m.league_id = l.id
      INNER JOIN teams home ON m.home_team_id = home.id
      INNER JOIN teams away ON m.away_team_id = away.id
    `;
    const sortDirection =
      ["today", "tomorrow", "upcoming", "live"].includes(period)
        ? "ASC"
        : "DESC";

    let total = null;
    if (paginated) {
      const [countRows] = await db.execute(
        `SELECT COUNT(*) AS total ${fromClause} ${whereClause}`,
        values,
      );
      total = Number(countRows[0].total);
    }

    const paginationClause = paginated ? "LIMIT ? OFFSET ?" : "";
    const queryValues = paginated
      ? [...values, pageSize, (page - 1) * pageSize]
      : values;
    const [matches] = await db.execute(`
      SELECT
        m.*,
        l.league_name,
        l.country AS league_country,
        l.logo AS league_logo,
        home.team_name AS home_team,
        home.logo AS home_logo,
        away.team_name AS away_team,
        away.logo AS away_logo
      ${fromClause}
      ${whereClause}
      ORDER BY m.match_date ${sortDirection}, m.id ASC
      ${paginationClause}
    `, queryValues);

    if (!paginated) return res.json(matches);
    return res.json({
      matches,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.error("Get matches error:", error.message);
    res.status(500).json({ message: "Failed to fetch matches" });
  }
};

export const getTeamAnalysis = async (req, res) => {
  try {
    const teamId = Number(req.params.teamId);
    if (!Number.isInteger(teamId) || teamId <= 0) {
      return res.status(400).json({ message: "Invalid team ID." });
    }

    const requestedLeagueId = req.params.leagueId ?? req.query.leagueId;
    let leagueId = await resolveLeagueId(
      requestedLeagueId,
      teamId,
      teamId,
    );

    if (requestedLeagueId !== undefined && !leagueId) {
      return res.status(400).json({ message: "Invalid league ID." });
    }

    if (requestedLeagueId === undefined && !leagueId) {
      const [teams] = await db.execute(
        "SELECT league_id FROM teams WHERE id = ? LIMIT 1",
        [teamId],
      );
      leagueId = Number(teams[0]?.league_id);
    }

    if (!Number.isInteger(leagueId) || leagueId <= 0) {
      return res.status(404).json({ message: "Team or league not found." });
    }

    const league = await getLeague(leagueId);
    const teams = await getTeamsInLeague(leagueId, teamId, teamId);
    if (!league || !teams.some((team) => Number(team.id) === teamId)) {
      return res.status(404).json({
        message: "The team does not belong to the selected league.",
      });
    }

    const [matches] = await db.execute(`
      SELECT
        m.*,
        home.team_name AS home_team,
        home.logo AS home_logo,
        away.team_name AS away_team,
        away.logo AS away_logo
      FROM matches m
      INNER JOIN teams home ON home.id = m.home_team_id
      INNER JOIN teams away ON away.id = m.away_team_id
      WHERE m.league_id = ?
        AND m.status = 'finished'
        AND m.home_score IS NOT NULL
        AND m.away_score IS NOT NULL
        AND (m.home_team_id = ? OR m.away_team_id = ?)
      ORDER BY m.match_date DESC
      LIMIT 5
    `, [leagueId, teamId, teamId]);

    const stats = analyzeTeam(matches, teamId);

    return res.json({
      league,
      teamId,
      lastFiveMatches: matches,
      analysis: stats
    });
  } catch (error) {
    console.error("Team analysis error:", error.message);
    res.status(500).json({ message: "Team analysis failed" });
  }
};

export const getMatchPrediction = async (req, res) => {
  try {
    const homeId = Number(req.params.homeTeamId);
    const awayId = Number(req.params.awayTeamId);

    if (
      !Number.isInteger(homeId) ||
      !Number.isInteger(awayId) ||
      homeId <= 0 ||
      awayId <= 0 ||
      homeId === awayId
    ) {
      return res.status(400).json({
        message: "Please provide two different valid team IDs.",
      });
    }

    const leagueId = await resolveLeagueId(
      req.params.leagueId,
      homeId,
      awayId,
    );
    if (!leagueId) {
      return res.status(400).json({
        message: "Select a league containing both teams.",
      });
    }

    const league = await getLeague(leagueId);
    if (!league) {
      return res.status(404).json({ message: "League not found." });
    }

    const teams = await getTeamsInLeague(leagueId, homeId, awayId);

    const homeTeam = teams.find(team => Number(team.id) === homeId);
    const awayTeam = teams.find(team => Number(team.id) === awayId);

    if (!homeTeam || !awayTeam) {
      return res.status(404).json({
        message: "One or both teams do not belong to the selected league.",
      });
    }

    const [homeMatches] = await db.execute(`
      SELECT
        m.*,
        home.team_name AS home_team,
        home.logo AS home_logo,
        away.team_name AS away_team,
        away.logo AS away_logo
      FROM matches m
      INNER JOIN teams home ON home.id = m.home_team_id
      INNER JOIN teams away ON away.id = m.away_team_id
      WHERE m.league_id = ?
        AND m.status = 'finished'
        AND m.home_score IS NOT NULL
        AND m.away_score IS NOT NULL
        AND (m.home_team_id = ? OR m.away_team_id = ?)
      ORDER BY m.match_date DESC
      LIMIT 5
    `, [leagueId, homeId, homeId]);

    const [awayMatches] = await db.execute(`
      SELECT
        m.*,
        home.team_name AS home_team,
        home.logo AS home_logo,
        away.team_name AS away_team,
        away.logo AS away_logo
      FROM matches m
      INNER JOIN teams home ON home.id = m.home_team_id
      INNER JOIN teams away ON away.id = m.away_team_id
      WHERE m.league_id = ?
        AND m.status = 'finished'
        AND m.home_score IS NOT NULL
        AND m.away_score IS NOT NULL
        AND (m.home_team_id = ? OR m.away_team_id = ?)
      ORDER BY m.match_date DESC
      LIMIT 5
    `, [leagueId, awayId, awayId]);

    if (!homeMatches.length || !awayMatches.length) {
      return res.status(400).json({
        message: "Not enough finished match data in this league for analysis.",
      });
    }

    const homeStats = analyzeTeam(homeMatches, homeId);
    const awayStats = analyzeTeam(awayMatches, awayId);
    const prediction = predictMatch(homeStats, awayStats);

    return res.json({
      league,
      homeTeam: {
        ...homeStats,
        id: homeId,
        name: homeTeam.team_name,
        logo: homeTeam.logo,
        lastFiveMatches: homeMatches
      },
      awayTeam: {
        ...awayStats,
        id: awayId,
        name: awayTeam.team_name,
        logo: awayTeam.logo,
        lastFiveMatches: awayMatches
      },
      prediction
    });
  } catch (error) {
    console.error("Match prediction error:", error);
    return res.status(500).json({
      message: "Prediction failed",
      error: error.message
    });
  }
};

export const getHeadToHead = async (req, res) => {
  try {
    const homeId = Number(req.params.homeTeamId);
    const awayId = Number(req.params.awayTeamId);

    if (
      !Number.isInteger(homeId) ||
      !Number.isInteger(awayId) ||
      homeId <= 0 ||
      awayId <= 0 ||
      homeId === awayId
    ) {
      return res.status(400).json({
        message: "Please provide two different valid team IDs.",
      });
    }

    const leagueId = await resolveLeagueId(
      req.params.leagueId,
      homeId,
      awayId,
    );
    if (!leagueId) {
      return res.status(400).json({
        message: "Select a league containing both teams.",
      });
    }

    const league = await getLeague(leagueId);
    if (!league) {
      return res.status(404).json({ message: "League not found." });
    }

    const teams = await getTeamsInLeague(leagueId, homeId, awayId);

    const homeTeam = teams.find(team => Number(team.id) === homeId);
    const awayTeam = teams.find(team => Number(team.id) === awayId);

    if (!homeTeam || !awayTeam) {
      return res.status(404).json({
        message: "One or both teams do not belong to the selected league.",
      });
    }

    const [matches] = await db.execute(`
      SELECT
        m.*,
        home.team_name AS home_team,
        home.logo AS home_logo,
        away.team_name AS away_team,
        away.logo AS away_logo
      FROM matches m
      INNER JOIN teams home ON m.home_team_id = home.id
      INNER JOIN teams away ON m.away_team_id = away.id
      WHERE m.league_id = ?
        AND m.status = 'finished'
        AND m.home_score IS NOT NULL
        AND m.away_score IS NOT NULL
        AND (
          (m.home_team_id = ? AND m.away_team_id = ?)
          OR
          (m.home_team_id = ? AND m.away_team_id = ?)
        )
      ORDER BY m.match_date DESC
    `, [leagueId, homeId, awayId, awayId, homeId]);

    let homeWins = 0;
    let awayWins = 0;
    let draws = 0;
    let homeGoals = 0;
    let awayGoals = 0;

    matches.forEach(match => {
      const homeScore = Number(match.home_score);
      const awayScore = Number(match.away_score);

      if (Number(match.home_team_id) === homeId) {
        homeGoals += homeScore;
        awayGoals += awayScore;
      } else {
        homeGoals += awayScore;
        awayGoals += homeScore;
      }

      const selectedHomeScore =
        Number(match.home_team_id) === homeId ? homeScore : awayScore;

      const selectedAwayScore =
        Number(match.home_team_id) === homeId ? awayScore : homeScore;

      if (selectedHomeScore > selectedAwayScore) {
        homeWins++;
      } else if (selectedHomeScore < selectedAwayScore) {
        awayWins++;
      } else {
        draws++;
      }
    });

    return res.json({
      league,
      homeTeam: {
        id: homeId,
        name: homeTeam.team_name,
        logo: homeTeam.logo
      },
      awayTeam: {
        id: awayId,
        name: awayTeam.team_name,
        logo: awayTeam.logo
      },
      summary: {
        played: matches.length,
        homeWins,
        draws,
        awayWins,
        homeGoals,
        awayGoals
      },
      matches
    });
  } catch (error) {
    console.error("Head-to-Head error:", error.message);
    return res.status(500).json({
      message: "Failed to fetch Head-to-Head history.",
    });
  }
};

const getRecentForm = (matches, teamId) =>
  matches.map((match) => {
    const isHome = Number(match.home_team_id) === Number(teamId);
    const goalsFor = Number(isHome ? match.home_score : match.away_score);
    const goalsAgainst = Number(isHome ? match.away_score : match.home_score);

    return {
      date: match.match_date,
      opponent: isHome ? match.away_team : match.home_team,
      result: goalsFor > goalsAgainst ? "W" : goalsFor < goalsAgainst ? "L" : "D",
      score: `${goalsFor}-${goalsAgainst}`,
    };
  });

const getOver25Probability = (matches) => {
  if (!matches.length) return null;

  const overMatches = matches.filter(
    (match) => Number(match.home_score) + Number(match.away_score) >= 3,
  ).length;

  return Number((((overMatches + 1) / (matches.length + 2)) * 100).toFixed(2));
};

const getDailyPrediction = (prediction, homeOver25, awayOver25) => {
  if (!prediction) return null;

  const overProbabilities = [homeOver25, awayOver25].filter(
    (probability) => probability !== null,
  );
  const over25 = overProbabilities.length
    ? overProbabilities.reduce((sum, probability) => sum + probability, 0) /
      overProbabilities.length
    : null;
  const candidates = [
    { label: "1WIN", confidence: Number(prediction.homeWin) },
    { label: "2WIN", confidence: Number(prediction.awayWin) },
    { label: "XDRAW", confidence: Number(prediction.draw) },
  ];

  if (over25 !== null) {
    candidates.push({ label: "OVER", confidence: over25 });
  }

  const selected = candidates.reduce((best, candidate) =>
    candidate.confidence > best.confidence ? candidate : best,
  );

  return {
    ...prediction,
    label: selected.label,
    predictedOutcome: selected.label,
    confidence: Math.min(99, Number(selected.confidence.toFixed(2))),
    over25: over25 === null ? null : Number(over25.toFixed(2)),
  };
};

const summarizeHeadToHead = (matches, homeTeamId) => {
  const summary = { played: matches.length, homeWins: 0, draws: 0, awayWins: 0 };

  for (const match of matches) {
    const homeScore = Number(match.home_score);
    const awayScore = Number(match.away_score);
    const homeTeamWasHome = Number(match.home_team_id) === Number(homeTeamId);
    const selectedHomeScore = homeTeamWasHome ? homeScore : awayScore;
    const selectedAwayScore = homeTeamWasHome ? awayScore : homeScore;

    if (selectedHomeScore > selectedAwayScore) summary.homeWins++;
    else if (selectedHomeScore < selectedAwayScore) summary.awayWins++;
    else summary.draws++;
  }

  return summary;
};

const explainDailyPrediction = (
  fixture,
  prediction,
  homeStats,
  awayStats,
  headToHead,
  homeOver25,
  awayOver25,
) => {
  if (prediction.label === "1WIN") {
    return `1WIN has the strongest estimate (${prediction.confidence}%). ${fixture.home_team} recent form is ${homeStats.form} with ${homeStats.pointsPerMatch} points per match; ${fixture.away_team} form is ${awayStats.form}.`;
  }
  if (prediction.label === "2WIN") {
    return `2WIN has the strongest estimate (${prediction.confidence}%). ${fixture.away_team} recent form is ${awayStats.form} with ${awayStats.pointsPerMatch} points per match; ${fixture.home_team} form is ${homeStats.form}.`;
  }
  if (prediction.label === "XDRAW") {
    return `XDRAW has the strongest estimate (${prediction.confidence}%). The teams have drawn ${headToHead.draws} of ${headToHead.played} recent head-to-head matches; recent forms are ${homeStats.form} and ${awayStats.form}.`;
  }

  return `OVER has the strongest estimate (${prediction.confidence}%). Recent Over 2.5 estimates are ${homeOver25 ?? "N/A"}% for ${fixture.home_team} and ${awayOver25 ?? "N/A"}% for ${fixture.away_team}.`;
};

// Get today's top 10 statistical match estimates
export const getTopToday = async (req, res) => {
  try {
    const [fixtures] = await db.query(`
      SELECT
        m.id,
        m.match_date,
        m.league_id,
        l.league_name,
        m.home_team_id,
        m.away_team_id,
        home.team_name AS home_team,
        home.logo AS home_logo,
        away.team_name AS away_team,
        away.logo AS away_logo
      FROM matches m
      INNER JOIN leagues l ON l.id = m.league_id
      INNER JOIN teams home ON home.id = m.home_team_id
      INNER JOIN teams away ON away.id = m.away_team_id
      WHERE m.status = 'upcoming'
        AND DATE(m.match_date) = DATE(
          CONVERT_TZ(UTC_TIMESTAMP(), '+00:00', '+02:00')
        )
      ORDER BY m.match_date ASC
    `);

    const results = [];

    for (const fixture of fixtures) {
      const [[homeMatches], [awayMatches], [headToHeadMatches]] = await Promise.all([
        db.execute(`
        SELECT m.*, home.team_name AS home_team, away.team_name AS away_team
        FROM matches m
        INNER JOIN teams home ON home.id = m.home_team_id
        INNER JOIN teams away ON away.id = m.away_team_id
        WHERE m.league_id = ?
          AND m.status = 'finished'
          AND m.home_score IS NOT NULL
          AND m.away_score IS NOT NULL
          AND (m.home_team_id = ? OR m.away_team_id = ?)
          AND m.match_date < ?
        ORDER BY m.match_date DESC
        LIMIT 5
      `, [
          fixture.league_id,
          fixture.home_team_id,
          fixture.home_team_id,
          fixture.match_date,
        ]),
        db.execute(`
        SELECT m.*, home.team_name AS home_team, away.team_name AS away_team
        FROM matches m
        INNER JOIN teams home ON home.id = m.home_team_id
        INNER JOIN teams away ON away.id = m.away_team_id
        WHERE m.league_id = ?
          AND m.status = 'finished'
          AND m.home_score IS NOT NULL
          AND m.away_score IS NOT NULL
          AND (m.home_team_id = ? OR m.away_team_id = ?)
          AND m.match_date < ?
        ORDER BY m.match_date DESC
        LIMIT 5
      `, [
          fixture.league_id,
          fixture.away_team_id,
          fixture.away_team_id,
          fixture.match_date,
        ]),
        db.execute(`
        SELECT m.*
        FROM matches m
        WHERE m.league_id = ?
          AND m.status = 'finished'
          AND m.home_score IS NOT NULL
          AND m.away_score IS NOT NULL
          AND (
            (m.home_team_id = ? AND m.away_team_id = ?)
            OR (m.home_team_id = ? AND m.away_team_id = ?)
          )
          AND m.match_date < ?
        ORDER BY m.match_date DESC
        LIMIT 5
      `, [
          fixture.league_id,
          fixture.home_team_id,
          fixture.away_team_id,
          fixture.away_team_id,
          fixture.home_team_id,
          fixture.match_date,
        ]),
      ]);

      const homeStats = analyzeTeam(
        homeMatches,
        fixture.home_team_id
      );

      const awayStats = analyzeTeam(
        awayMatches,
        fixture.away_team_id
      );

      const hasEnoughData = homeMatches.length > 0 && awayMatches.length > 0;
      const basePrediction = hasEnoughData
        ? predictMatch(homeStats, awayStats)
        : null;
      const homeOver25 = getOver25Probability(homeMatches);
      const awayOver25 = getOver25Probability(awayMatches);
      const prediction = getDailyPrediction(
        basePrediction,
        homeOver25,
        awayOver25,
      );
      const homeForm = getRecentForm(homeMatches, fixture.home_team_id);
      const awayForm = getRecentForm(awayMatches, fixture.away_team_id);
      const headToHead = summarizeHeadToHead(
        headToHeadMatches,
        fixture.home_team_id,
      );
      const confidenceLevel =
        !prediction ||
        homeMatches.length < 5 ||
        awayMatches.length < 5 ||
        headToHeadMatches.length === 0
          ? "LOW CONFIDENCE"
          : "STATISTICAL ESTIMATE";
      const analysisReason = !prediction
        ? "Insufficient finished match history to calculate a responsible prediction."
        : explainDailyPrediction(
            fixture,
            prediction,
            homeStats,
            awayStats,
            headToHead,
            homeOver25,
            awayOver25,
          );

      results.push({
        ...fixture,
        homeStats,
        awayStats,
        prediction,
        confidenceLevel,
        analysis: {
          reason: analysisReason,
          homeRecentForm: homeForm,
          awayRecentForm: awayForm,
          headToHead,
          over25: {
            homeRecentEstimate: homeOver25,
            awayRecentEstimate: awayOver25,
          },
          injuries: {
            available: false,
            message: "No injury or suspension feed is connected to this data source.",
          },
        },
        dataQuality: {
          homeMatches: homeMatches.length,
          awayMatches: awayMatches.length,
          headToHeadMatches: headToHeadMatches.length,
        },
      });
    }

    results.sort(
      (a, b) => (b.prediction?.confidence ?? -1) - (a.prediction?.confidence ?? -1),
    );

    res.json({
      success: true,
      date: new Date().toLocaleDateString("en-CA", {
        timeZone: "Africa/Kigali"
      }),
      totalFixtures: fixtures.length,
      totalAnalyzed: results.filter((result) => result.prediction).length,
      totalInsufficientData: results.filter((result) => !result.prediction).length,
      predictions: results.slice(0, 10),
      note: "Predictions are experimental estimates based on recent finished match data, not guarantees. Injury and suspension data is unavailable."
    });

  } catch (error) {
    console.error("Today's Top 10 error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to generate today's predictions."
    });
  }
};
