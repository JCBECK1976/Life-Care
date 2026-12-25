// P1b: scripts/mark-protected.mjs (emulator only). Copies admin entries into platform/protected, changes nothing else,
// never prints an account ID, and refuses when there is no admin entry.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { asOwner, DBH } from "./helpers.mjs";

const NS = "lc-mark-protected";
const SCRIPT = new URL("../../scripts/mark-protected.mjs", import.meta.url).pathname;
const env = { ...process.env, FIREBASE_DATABASE_EMULATOR_HOST: DBH.replace("http://", ""), LC_DB_URL: DBH + "?ns=" + NS };
const run = (...args) => execFileSync(process.execPath, [SCRIPT, ...args], { env, encoding: "utf8" });
const all = async () => (await asOwner(NS, "")).json();
const ID = "AbCdEfGhIjKlMnOpQrStUvWxYz12";   // synthetic 28-character ID

test("mark-protected: dry run reads only; the real run copies admin=true into protected=true and nothing else; IDs never printed", async () => {
  await asOwner(NS, "", "PUT", { platform: { admins: { [ID]: true, "uid-old": false }, publicFlags: { useSteps: false } }, data: { keep: "x" } });
  const before = await all();
  const dry = run("--dry-run");
  assert.match(dry, /Dry run \(read only\)\. admins: 1, already protected: 0, would mark: 1/);
  assert.deepEqual(await all(), before);
  const real = run();
  assert.match(real, /^admins: 1, already protected: 0, marked: 1$/m);
  const after = await all();
  assert.deepEqual(after.platform.protected, { [ID]: true });                       // boolean, only the true admin
  const rest = structuredClone(after); delete rest.platform.protected;
  assert.deepEqual(rest, before);                                                  // nothing else changed
  assert.ok(!(dry + real).includes(ID));
  assert.match(run(), /already protected: 1, marked: 0/);                          // safe to run again
  await asOwner(NS, "", "DELETE");
});

test("mark-protected: no admin entry → error, nothing written", async () => {
  await asOwner(NS, "", "PUT", { data: { keep: "x" } });
  assert.throws(() => run(), /no admin entry found/);
  assert.deepEqual(await all(), { data: { keep: "x" } });
  await asOwner(NS, "", "DELETE");
});
