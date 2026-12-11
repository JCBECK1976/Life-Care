import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { currentWeek } from "../scripts/make-fixture.mjs";

// v2.61.0 (Architect 30 Nov, A2b): a Companion exercise recommendation's "Remove" used to DELETE the exercise. Now, once
// decided, "↩ Undo" puts it back to undecided (Accept / Decline / note again) and restores the exercise as it was. Never deletes.
const KEY = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const get = async (k) => { const v = await (await fetch(KEY(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const put = (k, v) => fetch(KEY(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(v)) });
const CW = currentWeek();
const D = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][new Date().getDay()];
const PRESS = { name: "Chest Press", exType: "weights", status: "consolidating", current: "29kg", reps: "12x3", sets: 3, prog: [{ wk: CW - 1, w: "29kg", r: "12x3" }] };
const CURL = { name: "Bicep Curl", exType: "weights", status: "consolidating", current: "10kg", reps: "12x3", sets: 3, prog: [{ wk: CW - 1, w: "10kg", r: "12x3" }] };

for (const choice of ["Accept", "Decline"]) test(`${choice} then Undo: back to undecided, the exercise as it was, nothing deleted; no Remove`, async ({ page }) => {
  const { errors } = await openApp(page);
  page.on("dialog", (d) => d.accept());
  await put("session_feedback_all", { ["jc_" + D]: { summary: "Good", nextSession: "", exercises: [{ name: "Chest Press", verdict: "Form slipped.", icon: "star", newStatus: "reduce", recommendation: "Drop a step" }], _feedbackWeek: 0, _generatedAt: "now" } });
  const dash = await get("dashboard:data"); dash.jc.exercises[D] = [PRESS, CURL]; await put("dashboard:data", dash);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Exercise");
  await page.getByRole("button", { name: "▼ Show Feedback" }).first().click();
  await page.getByRole("button", { name: /Exercise Feedback & Recommendations/ }).click();
  await expect(page.getByRole("button", { name: /🗑 remove/i })).toHaveCount(0);                       // never a delete here
  const btn = () => choice === "Accept" ? page.getByTestId("rec-accept") : page.getByRole("button", { name: choice, exact: true });   // v2.120.0 (E5): Accept shows what it saves
  await btn().click();
  if (choice === "Accept") await expect.poll(async () => (await get("dashboard:data")).jc.exercises[D][0].status).toBe("reduce");
  await page.getByTestId("rec-undo").click();
  await expect(page.getByTestId("rec-undo")).toHaveCount(0);
  await expect(btn()).toBeVisible();                                                                // undecided again
  await expect.poll(async () => (await get("dashboard:data")).jc.exercises[D].map((e) => e.name + ":" + e.status)).toEqual(["Chest Press:consolidating", "Bicep Curl:consolidating"]);   // as it was, nothing deleted
  expect(errors).toEqual([]);
});
