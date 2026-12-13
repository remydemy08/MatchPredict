
import db from "../config/db.js";

export const getTeams = async (req, res) => {
  try {
    const requestedLeagueId = req.query.leagueId;
    if (requestedLeagueId !== undefined) {
      const leagueId = Number(requestedLeagueId);
      if (!Number.isInteger(leagueId) || leagueId <= 0) {
        return res.status(400).json({ message: "Invalid league ID." });
      }

      const [teams] = await db.execute(`
        SELECT t.*, l.league_name, l.country, l.api_id AS league_api_id
        FROM teams t
        INNER JOIN leagues l ON l.id = ?
        WHERE t.league_id = ?
           OR EXISTS (
             SELECT 1
             FROM league_teams lt
             WHERE lt.league_id = l.id
               AND lt.team_id = t.id
           )
        ORDER BY t.team_name ASC
      `, [leagueId, leagueId]);

      return res.json(teams);
    }

    const [teams] = await db.query(`
      SELECT
        teams.*,
        leagues.league_name,
        leagues.country,
        leagues.api_id AS league_api_id
      FROM teams
      LEFT JOIN leagues ON teams.league_id = leagues.id
      ORDER BY leagues.league_name ASC, teams.team_name ASC
    `);

    return res.json(teams);
  } catch (error) {
    console.error("Get teams error:", error.message);
    res.status(500).json({
      message: "Failed to fetch teams"
    });
  }
};

// Get one team by ID
export const getTeamById = async (req, res) => {
  try {
    const [teams] = await db.query(`
      SELECT
        teams.*,
        leagues.league_name,
        leagues.api_id AS league_api_id
      FROM teams
      LEFT JOIN leagues
        ON teams.league_id = leagues.id
      WHERE teams.id = ?
    `, [req.params.id]);

    if (teams.length === 0) {
      return res.status(404).json({
        message: "Team not found"
      });
    }

    res.json(teams[0]);
  } catch (error) {
    console.error("Get team error:", error.message);
    res.status(500).json({
      message: "Failed to fetch team"
    });
  }
};
