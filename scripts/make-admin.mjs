// v2.129.0 (A1, Architect 13 Dec 18:10): make the household account an admin for the go-live switches, in one click.
// Run ONLY by the workflow "Make me admin (go-live switches)" (manual, main only, JC approves in the `production` environment),
// with the deploy service account (FIREBASE_DEPLOY_SERVICE_ACCOUNT → GOOGLE_APPLICATION_CREDENTIALS). The Coder never runs it on live.
// It writes exactly one value: platform/admins/<household uid> = true (boolean), then reads it back. Nothing else.
// The uid comes from LOCKED_UIDS in the environment (the workflow sets it from the repo secret LC_LOCKED_UIDS; SEC-REPO P1:
// never in this public repo); it is never printed.
// Usage: node scripts/make-admin.mjs [--dry-run]     (dry run: only reads and prints the current value)
// Tests: with FIREBASE_DATABASE_EMULATOR_HOST set and LC_DB_URL pointing at an emulator namespace (functions/test/make-admin.test.mjs).
import { createRequire } from "node:module";
import { lockedUids } from "../functions/src/config.js";

const require = createRequire(new URL("../functions/package.json", import.meta.url));
const { initializeApp, applicationDefault } = require("firebase-admin/app");
const { getDatabase } = require("firebase-admin/database");

export const DB_URL = "https://life-care-app-64d04-default-rtdb.europe-west1.firebasedatabase.app";
export const ADMIN_UID = lockedUids()[0];

export async function makeAdmin({ dryRun = false, dbUrl = process.env.LC_DB_URL || DB_URL } = {}) {
  if (!ADMIN_UID || typeof ADMIN_UID !== "string") throw new Error("no household uid: set LOCKED_UIDS (from the repo secret LC_LOCKED_UIDS)");
  const emulator = !!process.env.FIREBASE_DATABASE_EMULATOR_HOST;
  const app = initializeApp(emulator ? { projectId: "life-care-app-64d04", databaseURL: dbUrl } : { credential: applicationDefault(), databaseURL: dbUrl }, "make-admin-" + Date.now());
  const ref = getDatabase(app).ref("platform/admins/" + ADMIN_UID);
  try {
    if (!dryRun) await ref.set(true);
    const v = (await ref.once("value")).val();
    return v;
  } finally { await app.delete(); }
}

if (process.argv[1] && process.argv[1].endsWith("make-admin.mjs")) {
  const dryRun = process.argv.includes("--dry-run");
  makeAdmin({ dryRun }).then((v) => {
    console.log((dryRun ? "Dry run (read only). " : "") + "admin: " + (v === true));
    if (!dryRun && v !== true) { console.error("::error::the admin entry did not read back as true"); process.exit(1); }
  }).catch((e) => { console.error("::error::" + String((e && e.message) || e).split(ADMIN_UID).join("<household uid>")); process.exit(1); });   // never print the uid
}
