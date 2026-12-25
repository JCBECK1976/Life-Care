// SEC-REPO P2: the personal-data gate (scripts/pii-scan.mjs). Synthetic values only; the household UID is matched by hash.
import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { scanText } from "../scripts/pii-scan.mjs";

// Test values are joined at runtime so this file itself passes the scan (fictional numbers and addresses).
const MAIL = ["someone.real", "gmail.com"].join("@"), MOB = ["07700", "900123"].join(" "), PC = ["SW1A", "1AA"].join(" "), IP = ["192.168", "1.1"].join(".");
const ids = (file, text) => scanText(file, text).map((h) => h.id);

test("finds personal data in source and docs, and reports file + line + pattern only", () => {
  const hits = scanText("docs/x.md", "Call " + MOB + "\nMail " + MAIL + "\nLives at " + PC + "\n\"dob\": \"1980-01-31\"\nTakes atorvastatin 20mg\nRouter " + IP);
  expect(hits.map((h) => h.id)).toEqual(["uk-mobile", "email", "uk-postcode", "dob-value", "medicine-dose", "private-ip"]);
  expect(hits[1]).toEqual({ file: "docs/x.md", line: 2, id: "email" });
  expect(JSON.stringify(hits)).not.toContain("gmail");                    // never the value
});

test("allows the intended items: example/test domains, git, noreply, the helpline, public Google system accounts", () => {
  expect(ids("a.js", "x@example.com ci@x.iam.gserviceaccount.com git@github.com noreply@anthropic.com jo@samaritans.org a@b.test p@system.gserviceaccount.com")).toEqual([]);
});

test("synthetic test data may use dates of birth and medicines, but never real emails or phones", () => {
  expect(ids("tests/v1.spec.js", "dob: \"1980-01-31\" atorvastatin 20mg")).toEqual([]);
  expect(ids("tests/v1.spec.js", MAIL + " " + MOB)).toEqual(["email", "uk-mobile"]);
});

test("a random 28-character ID is not a hit (only the household's, by hash)", () => {
  expect(ids("a.js", "uid AbCdEfGhIjKlMnOpQrStUvWxYz12")).toEqual([]);
});

test("the checkout has no new personal data (known items listed in scripts/pii-known.json)", () => {
  const out = execFileSync("node", ["scripts/pii-scan.mjs"], { encoding: "utf8" });
  expect(out).toMatch(/^ok: personal-data scan of the checkout: 0 new/m);
});
