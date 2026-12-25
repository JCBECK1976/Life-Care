// P1b (Architect 24 Dec 21:30): mark the household account as protected WITHOUT any account ID in the repo or secrets.
// It copies every platform/admins/<uid> = true into platform/protected/<uid> = true (the admin entry was set by
// "Make me admin" in v2.129.0, so it is already in live data). It never removes or changes anything else.
// Run ONLY by the workflow "Mark protected (household account)" (manual, main only, JC approves in `production`).
// Output is counts only: no account ID is ever printed.
// Usage: node scripts/mark-protected.mjs [--dry-run]     (dry run: reads and prints the counts, writes nothing)
// Tests: functions/test/mark-protected.test.mjs (emulator, FIREBASE_DATABASE_EMULATOR_HOST + LC_DB_URL).
import { createRequire } from "node:module";

const require = createRequire(new URL("../functions/package.json", import.meta.url));
const { initializeApp, applicationDefault } = require("firebase-admin/app");
const { getDatabase } = require("firebase-admin/database");

export const DB_URL = "https://life-care-app-64d04-default-rtdb.europe-west1.firebasedatabase.app";

export async function markProtected({ dryRun = false, dbUrl = process.env.LC_DB_URL || DB_URL } = {}) {
  const emulator = !!process.env.FIREBASE_DATABASE_EMULATOR_HOST;
  const app = initializeApp(emulator ? { projectId: "life-care-app-64d04", databaseURL: dbUrl } : { credential: applicationDefault(), databaseURL: dbUrl }, "mark-protected-" + Date.now());
  const db = getDatabase(app);
  try {
    const admins = (await db.ref("platform/admins").once("value")).val() || {};
    const prot = (await db.ref("platform/protected").once("value")).val() || {};
    const ids = Object.keys(admins).filter((k) => admins[k] === true);
    const todo = ids.filter((k) => prot[k] !== true);
    if (!dryRun && todo.length) {
      const up = {}; for (const k of todo) up[k] = true;
      await db.ref("platform/protected").update(up);
      const back = (await db.ref("platform/protected").once("value")).val() || {};
      if (todo.some((k) => back[k] !== true)) throw new Error("a protected entry did not read back as true");
    }
    return { admins: ids.length, already: ids.length - todo.length, marked: dryRun ? 0 : todo.length, wouldMark: todo.length };
  } finally { await app.delete(); }
}

if (process.argv[1] && process.argv[1].endsWith("mark-protected.mjs")) {
  const dryRun = process.argv.includes("--dry-run");
  markProtected({ dryRun }).then((r) => {
    console.log((dryRun ? "Dry run (read only). " : "") + "admins: " + r.admins + ", already protected: " + r.already + ", " + (dryRun ? "would mark: " + r.wouldMark : "marked: " + r.marked));
    if (!r.admins) { console.error("::error::no admin entry found: nothing to protect (the rules would lock the household out)"); process.exit(1); }
  }).catch((e) => { console.error("::error::" + String((e && e.message) || e).replace(/[A-Za-z0-9]{28}/g, "<uid>")); process.exit(1); });
}
