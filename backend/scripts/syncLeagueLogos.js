import db from "../config/db.js";
import {
  getLeagueLogoUrl,
  LEAGUE_LOGOS,
} from "../services/leagueLogoApi.js";

const applyChanges = process.argv.includes("--apply");

try {
  for (const league of LEAGUE_LOGOS) {
    const [rows] = await db.execute(
      `SELECT id, logo
       FROM leagues
       WHERE league_name = ? AND country = ?
       ORDER BY id`,
      [league.name, league.country],
    );

    if (!rows.length) {
      throw new Error(`No database league found for ${league.name}.`);
    }

    const logoUrl = getLeagueLogoUrl(league.code);
    let updated = 0;
    let alreadyCorrect = 0;

    for (const row of rows) {
      if (row.logo === logoUrl) {
        alreadyCorrect++;
        continue;
      }

      if (applyChanges) {
        const [result] = await db.execute(
          "UPDATE leagues SET logo = ? WHERE id = ?",
          [logoUrl, row.id],
        );
        updated += result.affectedRows;
      } else {
        updated++;
      }
    }

    console.log(
      `${league.name}: ${updated} ${applyChanges ? "updated" : "ready to update"}, ${alreadyCorrect} already correct.`,
    );
  }

  if (!applyChanges) {
    console.log("Dry run complete. Use --apply to save the logo URLs.");
  }
} catch (error) {
  console.error("League logo synchronization failed:", error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
