// P1b (Architect 24 Dec 21:30): mark the household account as protected WITHOUT any account ID in the repo or secrets.
// One-off bootstrap: when there is exactly one admin entry (set by "Make me admin" in v2.129.0) and no protected entry
// yet, it marks that account platform/protected/<uid> = true. Otherwise it refuses. It never changes anything else.
// Run ONLY by the workflow "Mark protected (household account)" (manual, main only, JC approves in `production`).
// Output is counts only: no account ID is ever printed.
// Usage: node scripts/mark-protected.mjs [--dry-run]     (dry run: reads and prints the counts, writes nothing)
// Tests: functions/test/mark-protected.test.mjs (emulator, FIREBASE_DATABASE_EMULATOR_HOST + LC_DB_URL).
import { createRequire } from "node:module";

const require = createRequire(new URL("../functions/package.json", import.meta.url));
const { initializeApp, applicationDefault } = require("firebase-admin/app");
const { getDatabase } = require("firebase-admin/database");

export const DB_URL = "https://life-care-app-64d04-default-rtdb.europe-west1.firebasedatabase.app";

/** One-off bootstrap (Architect 25 Dec 12:45): admin must never mean household-data access, so this refuses unless there
 *  is EXACTLY ONE admin entry (= true) and platform/protected has NO entries yet. Then it marks that one account.
 *  The dry run checks the same conditions and writes nothing. Errors say counts only, never an account ID. */
export async function markProtected({ dryRun = false, dbUrl = process.env.LC_DB_URL || DB_URL } = {}) {
  const emulator = !!process.env.FIREBASE_DATABASE_EMULATOR_HOST;
  const app = initializeApp(emulator ? { projectId: "life-care-app-64d04", databaseURL: dbUrl } : { credential: applicationDefault(), databaseURL: dbUrl }, "mark-protected-" + Date.now());
  const db = getDatabase(app);
  try {
    const admins = (await db.ref("platform/admins").once("value")).val() || {};
    const prot = (await db.ref("platform/protected").once("value")).val() || {};
    const ids = Object.keys(admins).filter((k) => admins[k] === true);
    const existing = Object.keys(prot).length;
    if (existing > 0) throw new Error("refused: platform/protected already has " + existing + " entr" + (existing === 1 ? "y" : "ies") + " (this is a one-off bootstrap; change it in the Firebase console if needed)");
    if (ids.length !== 1) throw new Error("refused: expected exactly 1 admin entry, found " + ids.length + " (admin must never mean household-data access)");
    if (!dryRun) {
      await db.ref("platform/protected/" + ids[0]).set(true);
      if ((await db.ref("platform/protected/" + ids[0]).once("value")).val() !== true) throw new Error("the protected entry did not read back as true");
    }
    return { admins: 1, marked: dryRun ? 0 : 1 };
  } finally { await app.delete(); }
}

if (process.argv[1] && process.argv[1].endsWith("mark-protected.mjs")) {
  const dryRun = process.argv.includes("--dry-run");
  markProtected({ dryRun }).then((r) => {
    console.log(dryRun ? "Dry run (read only). admins: 1, protected: 0, would mark: 1" : "admins: 1, marked: 1");
  }).catch((e) => { console.error("::error::" + String((e && e.message) || e).replace(/[A-Za-z0-9]{28}/g, "<uid>")); process.exit(1); });
}
