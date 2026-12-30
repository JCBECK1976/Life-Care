// P1b: scripts/mark-protected.mjs (emulator only). A ONE-OFF bootstrap (Architect 25 Dec 12:45): it marks the single
// admin account protected, and refuses with 0 admins, 2+ admins, or when platform/protected already has an entry.
// It changes nothing else and never prints an account ID.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { asOwner, DBH } from "./helpers.mjs";

const NS = "lc-mark-protected";
const SCRIPT = new URL("../../scripts/mark-protected.mjs", import.meta.url).pathname;
const env = { ...process.env, FIREBASE_DATABASE_EMULATOR_HOST: DBH.replace("http://", ""), LC_DB_URL: DBH + "?ns=" + NS };
const run = (...args) => execFileSync(process.execPath, [SCRIPT, ...args], { env, encoding: "utf8", stdio: "pipe" });
const fails = (args) => { try { run(...args); return null; } catch (e) { return String(e.stderr || "") + String(e.stdout || ""); } };
const all = async () => (await asOwner(NS, "")).json();
const ID = "AbCdEfGhIjKlMnOpQrStUvWxYz12", ID2 = "ZyXwVuTsRqPoNmLkJiHgFeDcBa98";   // synthetic 28-character IDs

test("mark-protected: exactly 1 admin and no protected entry → dry run reads only; real run marks that one account; IDs never printed", async () => {
  await asOwner(NS, "", "PUT", { platform: { admins: { [ID]: true, "uid-old": false }, publicFlags: { useSteps: false } }, data: { keep: "x" } });
  const before = await all();
  const dry = run("--dry-run");
  assert.match(dry, /Dry run \(read only\)\. admins: 1, protected: 0, would mark: 1/);
  assert.deepEqual(await all(), before);
  const real = run();
  assert.match(real, /^admins: 1, marked: 1$/m);
  const after = await all();
  assert.deepEqual(after.platform.protected, { [ID]: true });
  const rest = structuredClone(after); delete rest.platform.protected;
  assert.deepEqual(rest, before);                                                  // nothing else changed
  assert.ok(!(dry + real).includes(ID));
  // a re-run is refused (protected already set), even as a dry run, and changes nothing
  const again = fails([]); assert.match(again, /refused: platform\/protected already has 1 entry/); assert.ok(!again.includes(ID));
  assert.match(fails(["--dry-run"]), /already has 1 entry/);
  assert.deepEqual(await all(), after);
  await asOwner(NS, "", "DELETE");
});

for (const [name, admins, want] of [["0 admins", {}, /found 0/], ["2 admins", { [ID]: true, [ID2]: true }, /found 2/]]) {
  test("mark-protected refuses with " + name + ": counts only, nothing written", async () => {
    await asOwner(NS, "", "PUT", { platform: { admins: Object.keys(admins).length ? admins : { x: false } }, data: { keep: "x" } });
    const before = await all();
    for (const a of [[], ["--dry-run"]]) { const out = fails(a); assert.match(out, want); assert.match(out, /expected exactly 1 admin/); assert.ok(!out.includes(ID) && !out.includes(ID2)); }
    assert.deepEqual(await all(), before);
    await asOwner(NS, "", "DELETE");
  });
}
