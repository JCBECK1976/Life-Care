import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { deleteExercise, restoreDeleted, purge } from "../src/lib/recentlyDeleted.js";

// v2.73.0 (Architect 30 Nov 19:40, A2-S): deleting an exercise keeps it 30 days in Settings → 🗑 Recently deleted, with
// Restore (refused if one with that name is back on that day); older entries are purged. The 8-second Undo stays.
const KEY = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const get = async (k) => { const v = await (await fetch(KEY(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const put = (k, v) => fetch(KEY(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(v)) });
const EX = { name: "Test Bicep Curl", exType: "weights", current: "10kg", reps: "12x3", sets: 3, prog: [{ wk: 1, w: "10kg", r: "12x3" }, { wk: 2, w: "10kg", r: "12x3" }] };

test("pure: delete keeps it; restore puts it back in place; twice is refused; 31-day-old entries are purged", () => {
  const p = { exercises: { friday: [{ name: "A" }, EX, { name: "B" }] } }, t = Date.parse("2026-11-30T12:00:00Z");
  deleteExercise(p, "friday", 1, t);
  expect(p.exercises.friday.map((x) => x.name)).toEqual(["A", "B"]);
  expect(p.recentlyDeleted).toHaveLength(1);
  const id = p.recentlyDeleted[0].id;
  expect(restoreDeleted(p, id).p.exercises.friday.map((x) => x.name)).toEqual(["A", "Test Bicep Curl", "B"]);
  expect(restoreDeleted(p, id).refuse).toBeTruthy();                                                        // gone from the list
  deleteExercise(p, "friday", 1, t); p.exercises.friday.push({ name: "test bicep curl" });
  expect(restoreDeleted(p, p.recentlyDeleted[0].id).refuse).toContain("already on friday");                // same name back: refused
  expect(purge([{ at: new Date(t - 31 * 864e5).toISOString() }, { at: new Date(t - 29 * 864e5).toISOString() }], t)).toHaveLength(1);
});

test("UI: 🗑 Delete → Settings → Recently deleted → Restore → back with its history; Restore twice refused", async ({ page }) => {
  const { errors } = await openApp(page);
  const dash = await get("dashboard:data"); const d = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][new Date().getDay()];
  dash.jc.exercises[d] = [EX]; delete dash.jc.recentlyDeleted; await put("dashboard:data", dash);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await page.locator("button").nth(1).click(); await expect(page.getByTestId("recently-deleted")).toHaveCount(0);   // Settings: nothing deleted, not shown
  await tab(page, "My Exercise");
  page.on("dialog", (dl) => dl.accept());
  await page.getByRole("button", { name: /Test Bicep Curl progress/ }).click();
  await page.getByRole("button", { name: "🗑 Delete" }).click();
  await expect.poll(async () => ((await get("dashboard:data")).jc.exercises[d] || []).length).toBe(0);
  await page.locator("button").nth(1).click();                                                            // Settings (the gear)
  const rd = page.getByTestId("recently-deleted");
  await expect(rd.getByTestId("rd-row")).toContainText("Test Bicep Curl");
  await expect(rd.getByTestId("rd-row")).toContainText("2 sessions · 30 days left");
  await rd.getByTestId("rd-restore").click();
  await expect.poll(async () => ((await get("dashboard:data")).jc.exercises[d] || []).map((x) => (x.prog || []).length)).toEqual([2]);
  await expect(page.getByTestId("recently-deleted")).toHaveCount(0);                                     // empty again
  expect(errors).toEqual([]);
});
