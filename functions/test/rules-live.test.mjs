// v2.109.0 (B4, Architect 8 Dec): the go-live switches failed on live with PERMISSION_DENIED — the LIVE rules
// (database.rules.json) had no `platform` section (it was only in database.rules.next.json). These tests load the LIVE
// rules file itself into the emulator: an admin listed in platform/admins can switch platform/publicFlags (booleans only),
// anyone can read them, nobody else can write them, and nobody can add themselves to platform/admins (console only).
// The household data rules (data, data_build) and everything else stay exactly as they were. Emulator only.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { asOwner, asUser, token, DBH } from "./helpers.mjs";

const NS = "lc-rules-live";
const LIVE = JSON.parse(fs.readFileSync(new URL("../../database.rules.json", import.meta.url), "utf8"));
const NEXT = JSON.parse(fs.readFileSync(new URL("../../database.rules.next.json", import.meta.url), "utf8"));
let adm, other;
const ok = async (p) => assert.equal((await p).status, 200);
const denied = async (p) => assert.equal((await p).status, 401);

before(async () => {
  const r = await fetch(`${DBH}/.settings/rules.json?ns=${NS}`, { method: "PUT", headers: { Authorization: "Bearer owner" }, body: JSON.stringify(LIVE) });
  assert.ok(r.ok, "live rules load: " + r.status + " " + await r.text());
  [adm, other] = [await token("liveadmin"), await token("liveother")];
  await asOwner(NS, "platform/admins", "PUT", { [adm.uid]: true });
});

test("live rules: an admin switches platform/publicFlags (booleans only); anyone reads them; others can't write", async () => {
  await ok(asUser(NS, adm, "platform/publicFlags/useSteps", "PUT", true));
  await ok(asUser(NS, adm, "platform/publicFlags/useSteps", "PUT", false));
  await denied(asUser(NS, adm, "platform/publicFlags/useSteps", "PUT", "on"));
  await denied(asUser(NS, other, "platform/publicFlags/useSteps", "PUT", true));
  await ok(fetch(`${DBH}/platform/publicFlags.json?ns=${NS}`));
});

test("live rules: nobody can add themselves to platform/admins (console only); an admin reads only their own entry", async () => {
  await denied(asUser(NS, other, `platform/admins/${other.uid}`, "PUT", true));
  await denied(asUser(NS, adm, `platform/admins/${other.uid}`, "PUT", true));
  await ok(asUser(NS, adm, `platform/admins/${adm.uid}`));
  await denied(asUser(NS, other, `platform/admins/${adm.uid}`));
});

test("live rules: only `platform` was added — data, data_build and the top level are unchanged; `apps` is not live yet", () => {
  assert.deepEqual(LIVE.rules.platform, NEXT.rules.platform);
  for (const k of [".read", ".write", "data", "data_build"]) assert.deepEqual(LIVE.rules[k], NEXT.rules[k], k);
  assert.equal(LIVE.rules.apps, undefined);
  assert.deepEqual(Object.keys(LIVE.rules).sort(), [".read", ".write", "data", "data_build", "platform"].sort());
});
