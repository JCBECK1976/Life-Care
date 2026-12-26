// P1b review: scripts/rules-preflight.mjs (emulator only) — the rules deploy is refused unless platform/protected has a
// true entry; counts only, never an account ID. Plus: the deploy workflow runs it before any rules deploy.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { asOwner, DBH } from "./helpers.mjs";

const NS = "lc-rules-preflight";
const SCRIPT = new URL("../../scripts/rules-preflight.mjs", import.meta.url).pathname;
const env = { ...process.env, FIREBASE_DATABASE_EMULATOR_HOST: DBH.replace("http://", ""), LC_DB_URL: DBH + "?ns=" + NS };
const run = () => { try { return { ok: true, out: execFileSync(process.execPath, [SCRIPT], { env, encoding: "utf8", stdio: "pipe" }) }; } catch (e) { return { ok: false, out: String(e.stderr || "") + String(e.stdout || "") }; } };
const ID = "AbCdEfGhIjKlMnOpQrStUvWxYz12";

test("rules preflight: refuses with no protected entry or only non-true values; passes with one true entry; never prints an ID", async () => {
  await asOwner(NS, "", "PUT", { platform: { admins: { [ID]: true } } });
  let r = run(); assert.equal(r.ok, false); assert.match(r.out, /refused: platform\/protected has 0 true entries/);
  await asOwner(NS, "platform/protected", "PUT", { [ID]: "true" });                   // a string is not the flag
  r = run(); assert.equal(r.ok, false); assert.match(r.out, /0 true entries/);
  await asOwner(NS, "platform/protected", "PUT", { [ID]: true });
  r = run(); assert.equal(r.ok, true); assert.match(r.out, /has 1 true entry: safe to deploy/); assert.ok(!r.out.includes(ID));
  await asOwner(NS, "", "DELETE");
});

test("deploy workflow: the lockout guard runs before the deploy for every target with rules, not for functions only", () => {
  const w = fs.readFileSync(new URL("../../.github/workflows/deploy-functions.yml", import.meta.url), "utf8");
  const guard = w.indexOf("node scripts/rules-preflight.mjs"), deploy = w.indexOf("npx firebase deploy");
  assert.ok(guard > 0 && deploy > guard, "guard before deploy");
  assert.match(w, /- name: Lockout guard[^\n]*\n\s+if: inputs\.target != 'functions'\n/);
});
