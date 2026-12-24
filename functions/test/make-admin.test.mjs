// v2.129.0 (A1, Architect 13 Dec 18:10): scripts/make-admin.mjs, run by the "Make me admin (go-live switches)" workflow.
// Emulator only. It writes exactly platform/admins/<household uid> = true (boolean) and nothing else; the dry run only reads;
// the output never contains the uid.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { asOwner, DBH } from "./helpers.mjs";
process.env.LOCKED_UIDS = "test-locked-uid";   // SEC-REPO P1: from the environment (the workflow sets it from LC_LOCKED_UIDS)
const LOCKED_UIDS = ["test-locked-uid"];

const NS = "lc-make-admin";
const SCRIPT = new URL("../../scripts/make-admin.mjs", import.meta.url).pathname;
const env = { ...process.env, FIREBASE_DATABASE_EMULATOR_HOST: DBH.replace("http://", ""), LC_DB_URL: DBH + "?ns=" + NS };
const run = (...args) => execFileSync(process.execPath, [SCRIPT, ...args], { env, encoding: "utf8" });
const all = async () => (await asOwner(NS, "")).json();

test("make-admin: dry run reads only; the real run sets exactly the household admin entry (boolean true); the uid is never printed", async () => {
  await asOwner(NS, "", "PUT", { platform: { publicFlags: { useSteps: false } }, data: { keep: "x" } });
  const before = await all();
  const dry = run("--dry-run");
  assert.match(dry, /Dry run \(read only\)\. admin: false/);
  assert.deepEqual(await all(), before);                                                     // nothing written
  const real = run();
  assert.match(real, /^admin: true$/m);
  const after = await all();
  assert.equal(after.platform.admins[LOCKED_UIDS[0]], true);                                 // boolean, not "true"
  assert.deepEqual(Object.keys(after.platform.admins), [LOCKED_UIDS[0]]);
  const rest = structuredClone(after); delete rest.platform.admins;
  assert.deepEqual(rest, before);                                                            // nothing else changed
  assert.ok(!(dry + real).includes(LOCKED_UIDS[0]));
  assert.match(run("--dry-run"), /admin: true/);                                             // runs again safely
  await asOwner(NS, "", "DELETE");
});
