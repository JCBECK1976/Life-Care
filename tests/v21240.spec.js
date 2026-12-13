import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.124.0 (H6, Architect 11 Dec 23:15; agreed 7 Dec, X2: no "(set by …)" anywhere): the yellow notes box on the exercise
// card still showed JC's "Wk21: next session 7kg · 9×3 (set by you)" on v2.119.1. The stored note keeps the words (the app
// reads the person's own target back from them); only what is shown drops them.
const KEY = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const get = async (k) => { const v = await (await fetch(KEY(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const put = (k, v) => fetch(KEY(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(v)) });
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const D = DAYS[new Date().getDay()];

test("H6: the yellow notes box (card and Log form) shows the note without '(set by you)'; the stored note is unchanged", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  const wk = await page.evaluate(async () => { const u = await import("/Life-Care/src/lib/utils.js"); return u.calcWeek(window._lcData.config.trainingStart); });
  const notes = "keep the back flat; Wk" + wk + ": next session 7kg · 9×3 (set by you); Progression: 8 kg (set by you, Wk" + (wk - 1) + ")";
  const dash = await get("dashboard:data");
  dash.jc.exercises[D] = [{ name: "Lateral Raise", exType: "weights", status: "consolidating", current: "6kg", reps: "9x3", sets: 3, notes,
    prog: [{ wk: wk - 1, w: "6kg", r: "9,9,9", sets: [{ w: "6", r: "9" }, { w: "6", r: "9" }, { w: "6", r: "9" }] }] }];
  await put("dashboard:data", dash);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Exercise");
  const box = page.getByTestId("ex-notes").first();
  await expect(box).toHaveText("📋 keep the back flat; Wk" + wk + ": next session 7kg · 9×3; Progression: 8 kg");
  await expect(page.getByText("(set by", { exact: false })).toHaveCount(0);
  await expect(page.getByTestId("ex-headline").first()).toContainText("7kg");     // still read back as the target
  await box.screenshot({ path: "test-results/v21240-shots/h6-notes-box-360.png" });
  await page.getByRole("button", { name: "📋 Log", exact: true }).first().click();
  await expect(page.getByText("(set by", { exact: false })).toHaveCount(0);
  expect((await get("dashboard:data")).jc.exercises[D][0].notes).toBe(notes);      // stored as it was
  expect(errors).toEqual([]);
});
