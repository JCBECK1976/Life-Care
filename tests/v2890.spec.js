import { test, expect } from "@playwright/test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { scrub, counts, refusal, where } from "../scripts/make-lookaround.mjs";
import { makeFixture } from "../scripts/make-fixture.mjs";

// v2.88.1 (H3, Architect 2 Dec 16:15): the demo-snapshot run #46920287892 stopped at Scrub — "Refused: an email address or
// an API key is still in it". Root cause: only fields NAMED exactly "email"/"emails" were dropped; an email or a key held
// anywhere else (a differently named field, free text, a key name) survived, so the safety check refused (correctly).
// Fix (the data, not the rules): every email and API key is removed wherever it is; fields named like *email*, *apiKey*,
// *token*, secret, password are dropped; the log names WHERE anything was found (key paths only, never values).
function planted() {
  const f = makeFixture(), d = JSON.parse(f["dashboard:data"]);
  d.config.ownerEmail = "someone@example.com";
  d.jc.onboarding = { ...(d.jc.onboarding || {}), contact: "Email me at someone@example.com please" };
  d.jc.healthNotes = "GP said call; my key was sk-ant-api03-abcdefghij1234 by mistake";
  f["dashboard:data"] = JSON.stringify(d);
  f["consent:jc"] = JSON.stringify({ at: "2026-11-01", by: "someone@example.com" });
  f.companion_energy = JSON.stringify({ pct: 80, apiKey: "sk-ant-api03-zzzzzzzzzz9999", keyStatus: "active" });
  f["favourites:someone@example.com"] = JSON.stringify(["x"]);
  return { data: f };   // the backup's shape: { data: { flat keys } }
}

test("a backup with emails and an API key in odd places: scrubbed, not refused; nothing left", () => {
  const { out } = scrub(planted().data), c = counts(out), all = JSON.stringify(out);
  expect(refusal(c)).toBe("");
  expect(all).not.toMatch(/@example\.com|sk-ant-/);
  expect(JSON.parse(JSON.parse(out["dashboard:data"]).jc.onboarding ? out["dashboard:data"] : "{}").jc.onboarding.contact).toBe("Email me at (email removed) please");
  expect(JSON.parse(out.companion_energy)).toEqual({ pct: 80, keyStatus: "active" });
});

test("where(): names the key paths that still hold an email / key (paths only, never the value)", () => {
  const w = where({ "dashboard:data": JSON.stringify({ jc: { a: { b: "x y@z.co" } } }), k2: "fine" }, /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  expect(w).toEqual(["dashboard:data › jc › a › b"]);
  expect(JSON.stringify(w)).not.toContain("y@z.co");
});

test("the real-mode command (as the workflow runs it) now writes the snapshot for that backup", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "la-")), src = path.join(dir, "backup.json"), out = path.join(dir, "out.json"), flags = path.join(dir, "flags.json");
  fs.writeFileSync(src, JSON.stringify(planted()));
  const log = execFileSync("node", ["scripts/make-lookaround.mjs"], { env: { ...process.env, LA_REAL: "1", LA_SRC: src, LA_OUT: out, LA_FLAGS: flags } }).toString();
  expect(log).not.toMatch(/Refused/); expect(log).not.toMatch(/@example\.com|sk-ant-/);
  expect(fs.existsSync(out)).toBe(true);
  fs.rmSync(dir, { recursive: true, force: true });
});
