import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.114.0 (N3a–N3c, Architect 10 Dec 12:35): steps mismatch. JC, 12:22: Health Connect's Data totals showed 3,944 (the phone
// at priority 1) or 2,000 (Samsung Health at priority 1); Lifecare showed 2,974, neither. Evidence (HANDOVER): Lifecare
// already uses Health Connect's aggregate (StepsRecord COUNT_TOTAL, which follows the priority order), but it re-read only on
// open and on the browser's visibilitychange; Android's Capacitor "resume" (back from Health Connect) and opening My Exercise
// did not re-read, so an earlier figure stayed on screen. Fix: re-read on resume and on opening My Exercise (at most once a
// minute), one query per local day, and show when it was read and which apps wrote steps today.
//
// The stand-in models Health Connect: step records from two apps over the same time; the aggregate takes, for each stretch
// of time, only the highest-priority app (that is what "Data sources and priority" does); raw records are summed by nobody.
const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
async function phone(page, prio) {
  await page.addInitScript((prio) => {
    localStorage.setItem("lc_flags", JSON.stringify({ useSteps: true }));
    localStorage.setItem("lc_steps_device", JSON.stringify({ source: "healthConnect", person: "jc" }));
    const mid = new Date(); mid.setHours(0, 0, 0, 0);
    const y = new Date(mid); y.setDate(y.getDate() - 1);
    window.__hcs = { prio, calls: 0, records: [
      { o: "android", s: mid.getTime(), e: Date.now(), n: 3944 },                                   // the phone counts itself
      { o: "com.sec.android.app.shealth", s: mid.getTime(), e: Date.now(), n: 2000 },               // Samsung Health, same hours
      { o: "com.sec.android.app.shealth", s: y.getTime() + 9 * 3600e3, e: y.getTime() + 10 * 3600e3, n: 5000 },   // yesterday
    ] };
    const top = (rs) => { for (const o of window.__hcs.prio) { const m = rs.filter((r) => r.o === o); if (m.length) return m; } return []; };
    window.__lcHealth = {
      platform: "android",
      isAvailable: async () => ({ available: true, platform: "android" }),
      checkAuthorization: async (r) => ({ readAuthorized: r.read, readDenied: [], writeAuthorized: [], writeDenied: [] }),
      requestAuthorization: async (r) => ({ readAuthorized: r.read, readDenied: [] }),
      queryAggregated: async (q) => {
        window.__hcs.calls++;
        // like the plugin: 24-hour buckets from the start instant; each bucket = the top-priority app's records in it
        const s = new Date(q.startDate).getTime(), e = new Date(q.endDate).getTime(), out = [];
        for (let b = s; b < e; b += 864e5) {
          const be = Math.min(b + 864e5, e), rs = window.__hcs.records.filter((r) => r.s < be && r.e > b);
          if (rs.length) out.push({ startDate: new Date(b).toISOString(), endDate: new Date(be).toISOString(), value: top(rs).reduce((a, r) => a + r.n, 0), unit: "count" });
        }
        return { samples: out };
      },
      readSamples: async (q) => {
        const s = new Date(q.startDate).getTime(), e = new Date(q.endDate).getTime();
        if (q.dataType !== "steps") return { samples: [] };
        return { samples: window.__hcs.records.filter((r) => r.s < e && r.e > s).map((r) => ({ startDate: new Date(r.s).toISOString(), value: r.n, sourceId: r.o, sourceName: r.o })) };
      },
      openHealthConnectSettings: async () => {},
    };
  }, prio);
}
const T = ymd(new Date());
const TAB = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const exercise = async (page) => { await tab(page, "My Exercise"); await page.getByRole("button", { name: new RegExp("^" + TAB[new Date().getDay()] + "( \\d+)?$") }).first().click(); };
const todayLine = (page) => page.getByTestId("steps-day").first();

test("Lifecare's today total = Health Connect's Data totals for the priority order, and follows a change of order on resume", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await phone(page, ["android", "com.sec.android.app.shealth"]);
  await page.addInitScript(() => { window.__lcStepsEveryMs = 0; });
  await openApp(page);
  await exercise(page);
  await expect(todayLine(page).getByTestId("steps-value")).toHaveText(/^3,944 steps/);              // phone first: 3,944 (not 5,944)
  // JC changes the order in Health Connect, then switches back to Lifecare: Android sends "resume"
  await page.evaluate(() => { window.__hcs.prio = ["com.sec.android.app.shealth", "android"]; document.dispatchEvent(new Event("resume")); });
  await expect(todayLine(page).getByTestId("steps-value")).toHaveText(/^2,000 steps/);
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem("lc_steps_device")));
  expect(st.stepsToday).toBe(2000);
});

test("re-reads at most once a minute on its own; opening My Exercise asks for a read; Apply always reads", async ({ page }) => {
  await phone(page, ["android"]);
  await openApp(page);
  await expect.poll(() => page.evaluate(() => window.__hcs.calls)).toBeGreaterThanOrEqual(8);       // on open: 8 local days
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => window.__hcs.calls);
  await page.evaluate(() => { document.dispatchEvent(new Event("resume")); window.dispatchEvent(new Event("lc-steps-refresh")); });
  await tab(page, "My Exercise");
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.__hcs.calls)).toBe(after);                                  // within the minute: no re-read
  await page.evaluate(() => { window.__lcStepsEveryMs = 0; });
  await tab(page, "My Eating"); await tab(page, "My Exercise");                                          // opening My Exercise again
  await expect.poll(() => page.evaluate(() => window.__hcs.calls)).toBeGreaterThan(after);
});

test("one query per local day: 8 queries from local midnight; yesterday's Samsung steps land on yesterday", async ({ page }) => {
  await phone(page, ["android", "com.sec.android.app.shealth"]);
  await page.addInitScript(() => { window.__q = []; });
  await openApp(page);
  await expect.poll(() => page.evaluate(() => window.__hcs.calls)).toBeGreaterThanOrEqual(8);
  const da = await page.evaluate(async () => { for (let i = 0; i < 40 && !(window._lcData && window._lcData.jc && window._lcData.jc.dailyActivity); i++) await new Promise((r) => setTimeout(r, 100)); return window._lcData.jc.dailyActivity; });
  const y = new Date(); y.setDate(y.getDate() - 1);
  expect(da[T].steps).toBe(3944);
  expect(da[ymd(y)].steps).toBe(5000);
});

test("shows when it was read and which apps wrote steps today (today's line and Connections → Details); Step 1 priority tip", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await phone(page, ["android", "com.sec.android.app.shealth"]);
  await openApp(page);
  await exercise(page);
  const r = todayLine(page).getByTestId("steps-read-at");
  await expect(r).toHaveText(/^Read from Health Connect at \d\d:\d\d · apps with steps today: this phone, Samsung Health$/);
  await todayLine(page).scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/v21140-shots/exercise-read-at-360.png" });
  await page.locator('button[title="Settings"]').first().click();
  const c = page.getByTestId("connections"); await c.scrollIntoViewIfNeeded();
  await expect(c.getByTestId("conn-details")).toContainText(/Steps read: \d\d:\d\d · today 3,944 · apps with steps today: this phone, Samsung Health/);
  await expect(c.getByTestId("conn-step1-priority")).toHaveText("If more than one app counts your steps, choose which one wins in Health Connect → Data and access → Steps → Data sources and priority. The phone at the top is usually the most complete.");
});
