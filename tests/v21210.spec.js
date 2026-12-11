import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { seedFb, field, accept, stored, logValues, E, put, D } from "./fbnext-helpers.js";

// v2.121.0 (E6, Architect 11 Dec 21:55): the "Set my next session" boxes must match the advice. JC's evidence (v2.119.1):
// Tricep Pushdown "Increase load by 2.5–5%, drop reps back to around 8–9×3" showed 25 kg × 8 (25 = last weight); Face Pull
// "Increase load by 2.5–5%, bring reps back to 10–12×3" showed 36 kg × 10. The Companion now also returns numbers; the app
// checks them against the advice (increase → more than last, decrease → less, same → same). Missing or inconsistent → last
// × 1.05 rounded UP to the exercise's step (smallest step in its history, else 2.5 kg), never equal to last; reps = bottom
// of the suggested range. An Alternative with numbers gets a "Use alternative" link that fills the boxes with them.
const TRICEP = (wk) => ({ name: "Tricep Pushdown", exType: "weights", status: "consolidating", current: "25kg", reps: "12x3", sets: 3, prog: [E(wk - 3, 20, 12), E(wk - 2, 22.5, 12), E(wk - 1, 25, 12)] });
const FACE = (wk) => ({ name: "Face Pull", exType: "weights", status: "consolidating", current: "36kg", reps: "12x3", sets: 3, prog: [E(wk - 3, 32, 12), E(wk - 2, 34, 12), E(wk - 1, 36, 12)] });
const T_REC = { name: "Tricep Pushdown", verdict: "12s clean at 25 kg.", icon: "arrow", newStatus: "ready to progress", recommendation: "Increase load by 2.5–5%, drop reps back to around 8–9×3", alternative: "", targetWeight: "+2.5–5%", targetReps: "8–9x3" };
const F_REC = { name: "Face Pull", verdict: "Solid.", icon: "arrow", newStatus: "ready to progress", recommendation: "Increase load by 2.5–5%, bring reps back to 10–12×3", alternative: "Stay at 36 kg for one more week at 15×3 — more reps in the bank first", targetWeight: "+2.5–5%", targetReps: "10–12x3" };

test("E6: JC's Tricep Pushdown case — 'increase' with no numbers pre-fills more than 25 kg (27.5 kg × 8), through to the Log", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  await seedFb(page, (wk) => [TRICEP(wk)], [T_REC]);
  await expect(field(page, 0, "m1")).toHaveValue("27.5");
  await expect(field(page, 0, "m2")).toHaveValue("8");
  await expect(accept(page)).toHaveText("Accept 27.5 kg × 8");
  await page.locator('[id^="rec-0-"]').screenshot({ path: "test-results/v21210-shots/e6-tricep-360.png" });
  await accept(page).click();
  await expect.poll(async () => (await stored()).next).toMatchObject({ m1: "27.5", m2: "8" });
  expect((await logValues(page)).v).toEqual(["27.5", "8", "27.5", "8", "27.5", "8"]);
  expect(errors).toEqual([]);
});

test("E6: JC's Face Pull case — more than 36 kg (38 kg, its 2 kg step) × 10; 'Use alternative' fills 36 kg × 15", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openApp(page);
  await seedFb(page, (wk) => [FACE(wk)], [F_REC]);
  await expect(field(page, 0, "m1")).toHaveValue("38");
  await expect(field(page, 0, "m2")).toHaveValue("10");
  await page.locator('[id^="rec-0-"]').screenshot({ path: "test-results/v21210-shots/e6-face-pull-360.png" });
  await page.getByTestId("fb-use-alt").click();
  await expect(field(page, 0, "m1")).toHaveValue("36");
  await expect(field(page, 0, "m2")).toHaveValue("15");
  await expect(accept(page)).toHaveText("Accept 36 kg × 15");
  await page.locator('[id^="rec-0-"]').screenshot({ path: "test-results/v21210-shots/e6-face-pull-alternative-360.png" });
  await accept(page).click();
  await expect.poll(async () => (await stored()).next).toMatchObject({ m1: "36", m2: "15" });
});

test("E6: the Companion's own numbers are used when they match the advice; replaced when they don't", async ({ page }) => {
  await openApp(page);
  const ok = { ...T_REC, loadChange: "increase", next: { weight: 30, reps: 9 } };
  const bad = { ...F_REC, name: "Face Pull", loadChange: "increase", next: { weight: 36, reps: 10 } };   // "increase" but the same weight
  await seedFb(page, (wk) => [TRICEP(wk), FACE(wk)], [ok, bad]);
  await expect(field(page, 0, "m1")).toHaveValue("30"); await expect(field(page, 0, "m2")).toHaveValue("9");
  await expect(field(page, 1, "m1")).toHaveValue("38"); await expect(field(page, 1, "m2")).toHaveValue("10");
});

test("E6: decrease → less than last; same load → the same weight", async ({ page }) => {
  await openApp(page);
  const down = { ...T_REC, newStatus: "reduce", recommendation: "Reduce the load by about 5% and rebuild form at 10×3", targetWeight: "-5%", targetReps: "10x3" };
  const keep = { ...F_REC, newStatus: "consolidate", recommendation: "Keep the same load and build to 12×3", alternative: "", targetWeight: "same load", targetReps: "12x3" };
  await seedFb(page, (wk) => [TRICEP(wk), FACE(wk)], [down, keep]);
  await expect(field(page, 0, "m1")).toHaveValue("22.5"); await expect(field(page, 0, "m2")).toHaveValue("10");
  await expect(field(page, 1, "m1")).toHaveValue("36"); await expect(field(page, 1, "m2")).toHaveValue("12");
});

test("E6: the feedback request asks the Companion for the numbers, and a real reply fills the boxes", async ({ page }) => {
  const { aiCalls } = await openApp(page);
  await seedFb(page, (wk) => [TRICEP(wk)], [T_REC]);
  await put("session_feedback_all", {});
  const reply = { exercises: [{ ...T_REC, loadChange: "increase", next: { weight: 27.5, reps: 8 }, altNext: null }], summary: "Good work.", nextSession: "Push the triceps." };
  await page.route("https://api.anthropic.com/**", async (route) => {
    let body = null; try { body = route.request().postDataJSON(); } catch {} aiCalls.push(body);
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text: JSON.stringify(reply) }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } }) });
  });
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Exercise");
  const n0 = aiCalls.length;
  await page.getByRole("button", { name: "My Companion Session Feedback" }).first().click();
  await expect.poll(() => aiCalls.length).toBeGreaterThan(n0);
  const sent = JSON.stringify(aiCalls.slice(n0));
  expect(sent).toContain('\\"loadChange\\"');
  expect(sent).toContain('\\"next\\"');
  expect(sent).toContain('\\"altNext\\"');
  await page.getByRole("button", { name: /Exercise Feedback & Recommendations/ }).click();
  await expect(field(page, 0, "m1")).toHaveValue("27.5"); await expect(field(page, 0, "m2")).toHaveValue("8");
  void D;
});
