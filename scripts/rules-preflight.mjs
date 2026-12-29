// P1b review (Architect 25 Dec 12:45): LOCKOUT GUARD for "Deploy functions + rules". The P1b database rules open the
// household data only to an account with platform/protected/<uid> = true. Deploying them before "Mark protected" has run
// would lock JC and Becks out. So before any rules deploy this reads platform/protected (service account, read only) and
// refuses unless at least one entry is exactly true. Output is counts only: never an account ID.
// Usage: node scripts/rules-preflight.mjs      (exit 0 = safe to deploy the rules; exit 1 = refused)
// Tests: functions/test/rules-preflight.test.mjs (emulator, FIREBASE_DATABASE_EMULATOR_HOST + LC_DB_URL).
import { createRequire } from "node:module";

const require = createRequire(new URL("../functions/package.json", import.meta.url));
const { initializeApp, applicationDefault } = require("firebase-admin/app");
const { getDatabase } = require("firebase-admin/database");

export const DB_URL = "https://life-care-app-64d04-default-rtdb.europe-west1.firebasedatabase.app";

export async function protectedCount({ dbUrl = process.env.LC_DB_URL || DB_URL } = {}) {
  const emulator = !!process.env.FIREBASE_DATABASE_EMULATOR_HOST;
  const app = initializeApp(emulator ? { projectId: "life-care-app-64d04", databaseURL: dbUrl } : { credential: applicationDefault(), databaseURL: dbUrl }, "rules-preflight-" + Date.now());
  try {
    const prot = (await getDatabase(app).ref("platform/protected").once("value")).val() || {};
    return Object.values(prot).filter((v) => v === true).length;
  } finally { await app.delete(); }
}

if (process.argv[1] && process.argv[1].endsWith("rules-preflight.mjs")) {
  protectedCount().then((n) => {
    if (n < 1) { console.error("::error::refused: platform/protected has 0 true entries. Run \"Mark protected (household account)\" first, or the new rules would lock the household out."); process.exit(1); }
    console.log("ok: platform/protected has " + n + " true entr" + (n === 1 ? "y" : "ies") + ": safe to deploy the database rules.");
  }).catch((e) => { console.error("::error::refused: could not read platform/protected (" + String((e && e.message) || e).replace(/[A-Za-z0-9]{28}/g, "<uid>") + ")"); process.exit(1); });
}
