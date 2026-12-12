// v2.120.0–v2.122.0 (Architect 11 Dec 21:55, E5–E7): shared seeding for the Companion exercise feedback "Set my next session" tests.
import { expect } from "@playwright/test";
import { tab } from "./helpers.js";

const KEY = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
export const get = async (k) => { const v = await (await fetch(KEY(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
export const put = (k, v) => fetch(KEY(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(v)) });
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
export const D = DAYS[new Date().getDay()];
export async function weekNow(page) { return page.evaluate(async () => { const u = await import("/Life-Care/src/lib/utils.js"); return u.calcWeek(window._lcData.config.trainingStart); }); }
/** A logged week: weight w (kg number, "Plate 7", or a type's own first measure) and per-set second measure r. */
export const E = (wk, w, r, n = 3) => ({ wk, w: typeof w === "number" ? w + "kg" : String(w), r: Array(n).fill(String(r)).join(","), sets: Array(n).fill(0).map(() => ({ w: String(w).replace(/^Plate\s*/i, ""), r: String(r) })) });
/** Seed the exercises (built from the current week) and the session feedback, open My Exercise → feedback → recommendations. */
export async function seedFb(page, exs, recs) {
  const wk = await weekNow(page);
  await put("session_feedback_all", { ["jc_" + D]: { summary: "Good", nextSession: "", exercises: recs, _feedbackWeek: 0, _generatedAt: "now" } });
  const dash = await get("dashboard:data"); dash.jc.exercises[D] = exs(wk); await put("dashboard:data", dash);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Exercise");
  await page.getByRole("button", { name: "▼ Show Feedback" }).first().click();
  await page.getByRole("button", { name: /Exercise Feedback & Recommendations/ }).click();
  return wk;
}
export const box = (page, i = 0) => page.locator('[id^="rec-' + i + '-"]').getByTestId("set-next");
export const field = (page, i, k) => page.locator('[id^="set-next-' + k + "-" + i + '-"]');
export const accept = (page, i = 0) => page.locator('[id^="rec-' + i + '-"]').getByTestId("rec-accept");
export const stored = async (i = 0) => (await get("dashboard:data")).jc.exercises[D][i];
/** The Log form's number boxes for exercise i on the card, in order. */
export async function logValues(page, i = 0) {
  await page.getByRole("button", { name: "📋 Log", exact: true }).nth(i).click();
  const v = await page.locator('[data-testid="log-sets"] input[type="number"]').evaluateAll((els) => els.map((e) => e.value));
  const ph = await page.locator('[data-testid="log-sets"] input[type="number"]').evaluateAll((els) => els.map((e) => e.placeholder));
  return { v, ph };
}
