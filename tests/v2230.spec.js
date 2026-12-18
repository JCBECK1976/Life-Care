import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { openApp } from "./helpers.js";

// v2.23.0 (N6): steps from Health Connect. The health store is a stand-in (window.__lcHealth, development only).
const DB = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const getKey = async (k) => { const v = await (await fetch(DB(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const TODAY = iso(new Date());

// The stand-in: steps 9,000 + day index (by date: 7 days ago = 0, today = 7); active calories 300; permission answers set per test.
async function fakeHealth(page, opts) {
  await page.addInitScript((o) => {
    localStorage.setItem("lc_flags", JSON.stringify({ useSteps: true }));
    if (o.device) localStorage.setItem("lc_steps_device", JSON.stringify(o.device));
    window.__hc = { asked: [] };
    window.__lcHealth = {
      platform: "android",
      isAvailable: async () => (o.available === false ? { available: false, reason: o.reason || "Health Connect is not installed" } : { available: true }),
      requestAuthorization: async (r) => { window.__hc.asked.push(r); return { readAuthorized: o.deny ? [] : r.read, readDenied: o.deny ? r.read : [], writeAuthorized: [], writeDenied: [] }; },
      queryAggregated: async (q) => {
        window.__hc.asked.push(q.dataType);
        const start = new Date(q.startDate), out = [];
        // v2.114.0 (N3b): the day index is by DATE (0 = 7 days ago … 7 = today), so one query per local day gets the same figures
        const mid = new Date(); mid.setHours(0, 0, 0, 0);
        for (let i = 0; i < 8; i++) { const d = new Date(start); d.setDate(d.getDate() + i); if (d >= new Date(q.endDate)) break; const back = Math.round((mid - new Date(d).setHours(0, 0, 0, 0)) / 864e5); out.push({ startDate: d.toISOString(), endDate: d.toISOString(), value: q.dataType === "steps" ? 9000 + 7 - back : 300, values: {}, unit: "count" }); }
        return { samples: out };
      },
      openHealthConnectSettings: async () => { window.__hc.opened = true; },
    };
  }, opts || {});
}
const settings = (page) => page.locator('button[title="Settings"]').first().click();

test("calorie model: no steps → activity factor; steps → BMR × 1.15 + steps above the allowance + exercise; active calories → used as-is; source shown", async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(async (today) => {
    const g = await import("/Life-Care/src/lib/goals.js");
    const data = window._lcData; const p = JSON.parse(JSON.stringify(data.jc));
    p.dailyActivity = {}; p.googleDaily = {};
    const a = g.dayTable(p, today);
    p.dailyActivity[today] = { steps: 12000, source: "Health Connect" };
    const b = g.dayTable(p, today);
    p.dailyActivity[today] = { steps: 12000, activeKcal: 400, source: "Health Connect" };
    const c = g.dayTable(p, today);
    return { a: [a.measured, a.exercise.mode, a.burn, a.bmr], b: [b.measured, b.exercise.mode, b.burn, b.bmr, b.exercise.steps, b.exercise.source], c: [c.exercise.mode, c.exercise.actual, c.exercise.activeKcal, c.goal.actual - c.burn - c.aim.kcal] };
  }, TODAY);
  expect(r.a[0]).toBe(false); expect(r.a[1]).toBe("parts");
  expect(r.b[0]).toBe(true); expect(r.b[2]).toBe(Math.round(r.b[3] * 1.15));             // steps override the activity factor
  expect(r.b[4]).toBeGreaterThan(0); expect(r.b[5]).toBe("Health Connect");
  expect(r.c[0]).toBe("active"); expect(r.c[2]).toBe(400);
  expect(r.c[1]).toBeGreaterThan(0);
});

test("joint account: 'Whose steps are on this phone?' → Becks → Connect: steps (only) read, written to Becks only; JC untouched", async ({ page }) => {
  await fakeHealth(page);
  const { errors } = await openApp(page);
  const jcBefore = JSON.stringify(((await getKey("dashboard:data")).jc.dailyActivity) || {});
  await settings(page);
  const card = page.getByTestId("connections");   // v2.95.0 (K4): the Connections section
  await card.getByTestId("conn-tick-steps").check();
  await expect(card.getByTestId("conn-apply")).toBeDisabled();                             // choose whose data first
  await card.getByLabel("Becks").check();
  await card.getByTestId("conn-allow").click();                                            // v2.112.0: step 2 asks, step 4 reads
  expect(await page.evaluate(() => window.__hc.asked[0])).toEqual({ read: ["steps"], write: [] });   // steps only; nothing written
  await card.getByTestId("conn-apply").click();
  await expect(card.getByTestId("conn-result-steps")).toContainText("✓ Connected · last reading today, 9,007 steps");
  await expect.poll(async () => (((await getKey("dashboard:data")).becks.dailyActivity || {})[TODAY] || {}).steps).toBe(9007);
  const d = await getKey("dashboard:data");
  expect(d.becks.dailyActivity[TODAY]).toMatchObject({ steps: 9007, source: "Health Connect" });
  expect(d.becks.dailyActivity[TODAY].activeKcal).toBeUndefined();
  expect(JSON.stringify(d.jc.dailyActivity || {})).toBe(jcBefore);                         // per-person isolation
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem("lc_steps_device"))).person).toBe("becks");   // per device
  expect(errors).toEqual([]);
});

// v2.111.0 (JC 8 Dec): Active calories are removed from Connections and never read (exercise is logged in the app; reading
// them would double-count). A phone that had them on reads steps only. (Was: "active calories toggle: asks for both".)
test("active calories are never read, even on a phone that had them on; the person can be changed later", async ({ page }) => {
  await fakeHealth(page, { device: { source: "none", person: "jc", activeCalories: true } });
  await openApp(page);
  await settings(page);
  const card = page.getByTestId("connections");
  await expect(card.getByTestId("conn-tick-calories")).toHaveCount(0);
  await card.getByTestId("conn-tick-steps").check();
  await card.getByTestId("conn-apply").click();
  await expect(card.getByTestId("conn-result-steps")).toContainText("✓ Connected");
  expect(JSON.stringify(await page.evaluate(() => window.__hc.asked))).not.toContain("calories");
  await expect.poll(async () => (((await getKey("dashboard:data")).jc.dailyActivity || {})[TODAY] || {}).steps).toBe(9007);
  expect((((await getKey("dashboard:data")).jc.dailyActivity || {})[TODAY] || {}).activeKcal).toBeUndefined();
  await card.getByLabel("Becks").check();                                                  // change whose phone
  await card.getByTestId("conn-apply").click();                                            // v2.112.0: Apply reads once now (no separate Sync now)
  await expect.poll(async () => (((await getKey("dashboard:data")).becks.dailyActivity || {})[TODAY] || {}).steps).toBe(9007);
});

test("app open syncs a connected phone; Disconnect keeps the totals, or deletes only what Health Connect wrote", async ({ page }) => {
  await fakeHealth(page, { device: { source: "healthConnect", person: "becks", activeCalories: false } });
  await openApp(page);
  await expect.poll(async () => (((await getKey("dashboard:data")).becks.dailyActivity || {})[TODAY] || {}).steps).toBe(9007);   // on open
  await settings(page);
  const card = page.getByTestId("connections");
  await expect(card.getByTestId("conn-tick-steps")).toBeChecked();
  await card.getByTestId("conn-delete").check();
  await card.getByTestId("conn-tick-steps").uncheck();
  await card.getByTestId("conn-apply").click();
  await expect(card.getByTestId("conn-msg")).toContainText("8 stored daily totals deleted");
  await expect.poll(async () => JSON.stringify((await getKey("dashboard:data")).becks.dailyActivity || {})).not.toContain("Health Connect");
  await expect(card.getByTestId("conn-tick-steps")).not.toBeChecked();
});

test("guide: Health Connect missing → Play Store link + Samsung Health steps; permission denied → open Health Connect settings", async ({ page }) => {
  await fakeHealth(page, { available: false, device: { person: "jc" } });
  await openApp(page);
  await settings(page);
  const card = page.getByTestId("connections");
  await card.getByTestId("conn-tick-steps").check();
  await card.getByTestId("conn-apply").click();
  const g = card.getByTestId("conn-step-1");                                               // v2.112.0: step 1 says so
  await expect(g).toContainText("Health Connect isn't on this phone");
  await expect(g).toContainText("step counter (e.g. Samsung Health)");
  await expect(g.getByRole("link", { name: /Get Health Connect/ })).toHaveAttribute("href", "https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata");
});

test("guide when steps are refused; Bronze sees 'part of Silver' instead of Connect", async ({ page }) => {
  await fakeHealth(page, { deny: true, device: { person: "jc" } });
  await openApp(page);
  await settings(page);
  const card = page.getByTestId("connections");
  await card.getByTestId("conn-tick-steps").check();
  await card.getByTestId("conn-allow").click();                                            // v2.112.0: step 2
  await expect(card.getByTestId("conn-not-allowed")).toContainText("Not allowed yet: Steps");
  await card.getByTestId("conn-apply").click();
  await expect(card.getByTestId("conn-result-steps")).toContainText("✗ Not allowed");
  await expect(card.getByTestId("conn-step-1")).toContainText("Your step counter (e.g. Samsung Health) and scales app (e.g. Fitdays) need to save their data into Health Connect.");   // v2.113.0 wording
  await card.getByTestId("conn-fix-steps").click();
  expect(await page.evaluate(() => window.__hc.opened)).toBe(true);
  // Bronze (an ordinary account with plans on)
  await page.evaluate(async () => { localStorage.setItem("lc_flags", JSON.stringify({ useSteps: true, useTiers: true })); });
});

test("Bronze: Connect my steps is part of Silver", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("lc_flags", JSON.stringify({ useSteps: true, useTiers: true })));
  await page.addInitScript(() => { window.__lcHealth = { platform: "android" }; });   // v2.95.0 (K4): the phone app (the web only says "use the phone app")
  await openApp(page, "member");
  await page.waitForFunction(() => window._lcPlan && window._lcPlan.loaded);
  await settings(page);
  await expect(page.getByTestId("connections").getByTestId("plan-gate-healthSync")).toContainText("Steps and health sync is part of Silver, Gold and Platinum.");   // v2.144.0 (Y9)
});

test("Android: only READ_STEPS and (v2.32.0) READ_WEIGHT + READ_BODY_FAT are requested (v2.111.0: no active calories); the rationale screen links the privacy policy; minSdk 26", () => {
  const m = fs.readFileSync("android/app/src/main/AndroidManifest.xml", "utf8");
  const kept = [...m.matchAll(/<uses-permission android:name="(android\.permission\.health\.[A-Z0-9_]+)" \/>/g)].map((x) => x[1]);
  expect(kept.sort()).toEqual(["android.permission.health.READ_BODY_FAT", "android.permission.health.READ_STEPS", "android.permission.health.READ_WEIGHT"]);   // v2.32.0: + weight, body fat (read only)
  const plugin = fs.readFileSync("node_modules/@capgo/capacitor-health/android/src/main/AndroidManifest.xml", "utf8");
  for (const p of [...plugin.matchAll(/android:name="(android\.permission\.health\.[A-Z0-9_]+)"/g)].map((x) => x[1]))
    if (!kept.includes(p)) expect(m, p).toContain('"' + p + '" tools:node="remove"');
  expect(fs.readFileSync("android/app/src/main/res/values/strings.xml", "utf8")).toContain("https://jcbeck1976.github.io/Life-Care/privacy-policy.html");
  expect(fs.readFileSync("android/variables.gradle", "utf8")).toMatch(/minSdkVersion = 26/);
});
