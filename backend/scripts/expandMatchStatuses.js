import db from "../config/db.js";

const MATCH_STATUS_ENUM = [
  "upcoming",
  "finished",
  "live",
  "postponed",
  "canceled",
  "suspended",
  "delayed",
  "unknown",
];

try {
  const [columns] = await db.query("SHOW COLUMNS FROM matches LIKE 'status'");
  if (!columns.length) {
    throw new Error("The matches.status column does not exist.");
  }

  const currentType = String(columns[0].Type);
  if (!/^enum\(/i.test(currentType)) {
    console.log("matches.status is not an enum; no schema change is needed.");
  } else {
    const enumBody = currentType.slice(currentType.indexOf("(") + 1, -1);
    const existingStatuses = Array.from(
      enumBody.matchAll(/'((?:[^']|'')*)'/g),
      (match) => match[1].replace(/''/g, "'"),
    );
    const statuses = [...new Set([...existingStatuses, ...MATCH_STATUS_ENUM])];
    const missingStatuses = MATCH_STATUS_ENUM.filter(
      (status) => !existingStatuses.includes(status),
    );

    if (!missingStatuses.length) {
      console.log("The matches.status enum already supports provider statuses.");
    } else {
      const enumValues = statuses
        .map((status) => `'${status.replace(/'/g, "''")}'`)
        .join(", ");
      await db.query(
        `ALTER TABLE matches
         MODIFY COLUMN status ENUM(${enumValues}) NULL DEFAULT 'upcoming'`,
      );
      console.log("Expanded matches.status to support football API statuses.");
    }
  }
} catch (error) {
  console.error("Could not expand match statuses:", error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
