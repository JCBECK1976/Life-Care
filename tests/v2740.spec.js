import { test, expect } from "@playwright/test";
import { collectErrors } from "./helpers.js";
import SNAP from "../src/data/lookAround.json" with { type: "json" };

// v2.74.0 (Architect 30 Nov DECISIONS D): signed out → "👀 Look around first" → the whole app READ-ONLY on the bundled
// snapshot (SYNTHETIC for now): one person ("Alex"), no Becks, no database reads or writes, no AI; every write says
// "Sign up to use this"; Sign in / Sign up returns to the sign-in screen.
const NS = "?ns=life-care-app-64d04-default-rtdb";

test("the bundled snapshot: one person, named Alex, no Becks, no keys, no account records", () => {
  const d = JSON.parse(SNAP["dashboard:data"]);
  expect(Object.keys(d).filter((k) => k !== "config")).toEqual(["jc"]);
  expect(d.jc.profile.name).toBe("Alex");
  expect(Object.keys(SNAP).some((k) => /becks/.test(k))).toBe(false);
  expect(SNAP.anthropic_api_key).toBeUndefined();
  expect(JSON.stringify(SNAP)).not.toMatch(/@[a-z0-9-]+\.[a-z]/i);   // no email addresses
});

test("Look around: the app with the demo data, read-only; a write says 'Sign up to use this' and nothing is stored", async ({ page }) => {
  const errors = collectErrors(page);
  const dbWrites = [];
  page.on("request", (r) => { if (/127\.0\.0\.1:9000/.test(r.url()) && r.method() !== "GET") dbWrites.push(r.url()); });
  const ai = []; await page.route("https://api.anthropic.com/**", (r) => { ai.push(1); return r.abort(); });
  await page.addInitScript(() => localStorage.setItem("lc_flags", JSON.stringify({ useLookAround: true })));
  await page.goto("./");
  await page.getByTestId("sign-in").waitFor({ timeout: 20000 });
  await page.getByTestId("look-around").click();
  await expect(page.getByTestId("look-around-bar")).toContainText("Looking around a demo (read-only)");
  await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await page.getByRole("button", { name: "My Exercise", exact: true }).first().click();
  await page.getByRole("button", { name: "Mon", exact: true }).first().click();                          // v2.74.1: the demo trains Sun/Mon/Fri; not weekday-dependent
  await expect(page.getByTestId("ex-headline").first()).toBeVisible();                                   // the demo's exercises
  await page.getByRole("button", { name: "📋 Log", exact: true }).first().click();
  await page.getByLabel(/Skipped this session/).check();                                                  // a write that needs no choices
  await page.getByRole("button", { name: /^(Save|Update)$/ }).last().click();
  await expect(page.getByTestId("look-around-msg")).toHaveText("🔒 Sign up to use this");
  expect(dbWrites).toEqual([]); expect(ai).toEqual([]);
  await page.getByTestId("look-around-signin").click();
  await expect(page.getByTestId("sign-in")).toBeVisible();
  expect(errors.filter((e) => !/permission|PERMISSION_DENIED/i.test(e))).toEqual([]);
});

test("without the switch (beta/prod) there is no Look around button", async ({ page }) => {
  await page.goto("./");
  await page.getByTestId("sign-in").waitFor({ timeout: 20000 });
  await expect(page.getByTestId("look-around")).toHaveCount(0);
});
