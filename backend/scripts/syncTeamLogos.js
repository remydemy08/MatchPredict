import db from "../config/db.js";
import {
  findUniqueTeamLogo,
  getTeamLogosFromAPI,
} from "../services/teamLogoApi.js";

const LEAGUES = [
  { code: "epl", name: "Premier League" },
  { code: "laliga", name: "La Liga" },
  { code: "ucl", name: "UEFA Champions League" },
  { code: "ligue1", name: "Ligue 1" },
  { code: "seriea", name: "Serie A" },
  { code: "bundesliga", name: "Bundesliga" },
];

const applyChanges = process.argv.includes("--apply");
const unresolved = [];
const plannedLogos = new Map();

try {
  for (const league of LEAGUES) {
    const providerTeams = await getTeamLogosFromAPI(league.code);
    const [leagueRows] = await db.execute(
      "SELECT id FROM leagues WHERE league_name = ? ORDER BY id",
      [league.name],
    );

    if (!leagueRows.length) {
      throw new Error(`No database league found for ${league.name}.`);
    }

    let updated = 0;
    let alreadyHadLogo = 0;
    let examined = 0;

    for (const leagueRow of leagueRows) {
      const [teams] = await db.execute(
        `SELECT DISTINCT t.id, t.team_name, t.logo
         FROM teams t
         WHERE t.league_id = ?
            OR EXISTS (
              SELECT 1
              FROM league_teams lt
              WHERE lt.league_id = ?
                AND lt.team_id = t.id
            )
         ORDER BY t.team_name`,
        [leagueRow.id, leagueRow.id],
      );

      for (const team of teams) {
        examined++;
        if (team.logo) {
          alreadyHadLogo++;
          continue;
        }

        const logo = findUniqueTeamLogo(team.team_name, providerTeams);
        if (!logo) {
          unresolved.push({
            league: league.name,
            leagueId: leagueRow.id,
            teamId: team.id,
            teamName: team.team_name,
          });
          continue;
        }

        if (applyChanges) {
          const [result] = await db.execute(
            `UPDATE teams
             SET logo = ?
             WHERE id = ?
               AND (logo IS NULL OR logo = '')`,
            [logo, team.id],
          );
          updated += result.affectedRows;
        } else {
          const previousLogo = plannedLogos.get(team.id);
          if (previousLogo && previousLogo !== logo) {
            throw new Error(
              `Conflicting crest URLs found for team ID ${team.id}.`,
            );
          }
          if (!previousLogo) {
            plannedLogos.set(team.id, logo);
            updated++;
          }
        }
      }
    }

    console.log(
      `${league.name}: ${examined} team memberships, ${alreadyHadLogo} already had logos, ${updated} ${applyChanges ? "saved" : "ready to save"}.`,
    );
  }

  if (unresolved.length) {
    console.error("Teams without a unique logo match:");
    for (const team of unresolved) {
      console.error(
        `- ${team.league} (league ${team.leagueId}), team ${team.teamId}: ${team.teamName}`,
      );
    }
    process.exitCode = 1;
  } else if (!applyChanges) {
    console.log("Dry run complete. Use --apply to save the logo URLs.");
  }
} catch (error) {
  console.error("Team logo synchronization failed:", error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}