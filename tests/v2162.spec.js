import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { mockReplyFor } from "./mock-ai.js";
import { applyAiAdj, decideSuggestion, pendingSuggestion, r5PromptContext, recordAdj } from "../src/lib/calories.js";  // v2.17.1: R6 maths moved to tests/v2171.spec.js

// v2.16.2: R6 calorie target from measured burn, R4 Google Health rebuilt (fake Google service), R5 activity adjustment.
const DB = "http://127.0.0.1:9000/data/dashboard:data.json?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const readData = async () => JSON.parse(await (await fetch(DB, { headers: H })).json());
const writeData = async (d) => fetch(DB, { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(d)) });
const body = { weight: [{ wk: 1, v: 13 }, { wk: 2, v: 13.2 }, { wk: 3, v: 13.1 }, { wk: 4, v: 13.1 }], bodyFat: [{ wk: 2, v: 20 }, { wk: 3, v: 21 }, { wk: 4, v: 22 }] };

test("R5: manual change acknowledged once; suggestion accept/decline; a decline is respected for 4 weeks", () => {
  const p = { body };
  recordAdj(p, { kind: "manual", value: 80 });
  expect(p.calorieSettings.adjPct).toBe(80);
  expect(r5PromptContext(p)).toContain("acknowledge this ONCE");
  applyAiAdj(p, { value: 90, reason: "Weight fell faster than predicted." });
  expect(r5PromptContext(p)).not.toContain("acknowledge this ONCE");
  expect(pendingSuggestion(p)).toMatchObject({ kind: "suggestion", value: 90 });
  decideSuggestion(p, "declined");
  expect(p.calorieSettings.adjPct).toBe(80);
  expect(r5PromptContext(p)).toContain("do NOT suggest again yet");
  expect(r5PromptContext(p, new Date(Date.now() + 30 * 86400000))).toContain("compare the predicted weight change");
  applyAiAdj(p, { value: 95, reason: "x" }); decideSuggestion(p, "accepted");
  expect(p.calorieSettings.adjPct).toBe(95);
  expect(p.calorieSettings.adjHistory.every((e) => Object.keys(e).every((k) => ["date", "kind", "value", "reason", "decision", "decidedOn", "acknowledged"].includes(k)))).toBe(true);
});

// v2.95.0 (K4, Architect 3 Dec 10:45): the web Google Health (Fit) connection is removed, so its R4 tests are removed with it.
// Stored googleDaily totals are still read (calories.js / goals.js); tests v2171 cover that maths.

test("UI R5: Body feedback's suggestion appears on Home; Decline is recorded and kept", async ({ page }) => {
  const { errors } = await openApp(page);
  await page.route("https://api.anthropic.com/**", async (route) => {
    let b = null; try { b = route.request().postDataJSON(); } catch {}
    const prompt = JSON.stringify(b || {});
    if (/ACTIVITY CALORIE ADJUSTMENT/.test(prompt)) {
      const r = mockReplyFor(b); r.content[0].text = JSON.stringify({ wins: ["w"], tweaks: ["t"], outlook: "o", adjSuggestion: { value: 85, reason: "Weight is falling slower than predicted." } });
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(r) });
    }
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(mockReplyFor(b)) });
  });
  await tab(page, "My Body");
  await page.getByRole("button", { name: "My Companion Body Feedback" }).click();
  await expect.poll(async () => { const d = await readData(); return d.jc.calorieSettings && d.jc.calorieSettings.adjHistory && d.jc.calorieSettings.adjHistory.length; }).toBe(1);
  await tab(page, "Home");
  const sug = page.getByTestId("today-card").getByTestId("adj-suggestion");
  await sug.scrollIntoViewIfNeeded();
  await expect(sug).toContainText("Companion suggests an activity adjustment of 85% — Weight is falling slower than predicted.");
  await sug.getByRole("button", { name: "Decline" }).click();
  await expect(page.getByTestId("today-card").getByTestId("adj-suggestion")).toHaveCount(0);
  const h = (await readData()).jc.calorieSettings;
  expect(h.adjHistory[0]).toMatchObject({ kind: "suggestion", value: 85, decision: "declined" });
  await page.getByTestId("today-card").getByRole("button", { name: /How this is calculated/ }).click();
  await expect(page.getByTestId("today-card").getByTestId("adj-pct")).toHaveText("100%");
  expect(errors).toEqual([]);
});
