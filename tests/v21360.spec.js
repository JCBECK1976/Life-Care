import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.136.0 (Architect 14 Dec 21:38 / 21:40, M1 — tidy weigh-ins):
//  - My Body → Weigh In has no "⚖️ Weigh-ins from your scales" list and no "Also recorded" messages; the typed weigh-in wins silently.  (v2.141.0 N6: only for typed entries saved before v2.141.0 — see v21410)
//  - Nothing new under the Weight tile.
//  - Weight → Progress → Open (and Body Fat %): Source and Recorded at the bottom, after My Notes, read-only in View and in Edit.
//    Imported: "Fitdays (Health Connect)" + "Sat 12 Dec 2026, 07:00". Typed: "Typed by you" (no date is stored for a typed weigh-in).
const NS = "?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const dash = async () => JSON.parse(await (await fetch("http://127.0.0.1:9000/data/dashboard:data.json" + NS, { headers: H })).json());
const putDash = (d) => fetch("http://127.0.0.1:9000/data/dashboard:data.json" + NS, { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(d)) });
const ready = (page) => expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
const SHOTS = "test-results/v21360-shots/";

/** A phone with Health Connect and, optionally, scales readings o.weights = [[daysAgo, "HH:MM", kg, fat]] from Fitdays. */
async function phone(page, o = {}) {
  await page.addInitScript((o) => {
    localStorage.setItem("lc_flags", JSON.stringify({ useSteps: true, useWeighIns: true }));
    if (o.device && !localStorage.getItem("lc_steps_device")) localStorage.setItem("lc_steps_device", JSON.stringify(o.device));
    const at = (ago, hm) => { const d = new Date(); d.setDate(d.getDate() - ago); const [h, m] = hm.split(":"); d.setHours(+h, +m, 0, 0); return d.toISOString(); };
    window.__lcHealth = {
      platform: "android",
      isAvailable: async () => ({ available: true }),
      requestAuthorization: async (r) => ({ readAuthorized: r.read, readDenied: [] }),
      queryAggregated: async (q) => ({ samples: [{ startDate: q.startDate, endDate: q.startDate, value: 4200, unit: "count" }] }),
      readSamples: async (q) => ({ samples: (o.weights || []).filter((w) => q.dataType === "weight" || w[3] != null).map((w) => ({ dataType: q.dataType, value: q.dataType === "weight" ? w[2] : w[3], unit: q.dataType === "weight" ? "kilogram" : "percent", startDate: at(w[0], w[1]), endDate: at(w[0], w[1]), sourceName: "com.fitdays.fitdays" })) }),
      openHealthConnectSettings: async () => {},
    };
  }, o);
}
const niceDay = (ago) => { const d = new Date(); d.setDate(d.getDate() - ago); return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).replace(/,/g, ""); };
const openWeek = async (page, title, wk) => {
  await page.getByTitle(title).click();
  await page.getByRole("button", { name: "Open week " + wk }).click();
  return page.getByTestId("body-hist-open-form");
};
/** Synthetic body data only (no real readings in screenshots). */
async function synthetic(wkNow, extra = {}) {
  const d = await dash();
  d.jc.body = Object.assign({ weight: [{ wk: wkNow - 2, v: 13.04, kg: 83.0 }, { wk: wkNow - 1, v: 12.13, kg: 82.1 }], bodyFat: [{ wk: wkNow - 1, v: 22.4 }] }, extra.body || {});
  d.jc.weighIns = extra.weighIns || {};
  await putDash(d);
}
test.afterEach(async () => { await fetch("http://127.0.0.1:9000/apps/lifecare.json" + NS, { method: "PUT", headers: H, body: "null" }); });

test("My Body: no weigh-ins list and no 'Also recorded' — the typed weigh-in wins silently", async ({ page }) => {
  await phone(page, { device: { source: "healthConnect", person: "jc", weighIns: true }, weights: [[0, "07:00", 80.2, 21.0], [1, "07:00", 80.6, 21.2]] });
  const { errors } = await openApp(page);
  await expect.poll(async () => Object.keys((await dash()).jc.weighIns || {}).length).toBe(2);
  const d = await dash(); const wkNow = d.config.week;
  d.jc.body.weight = (d.jc.body.weight || []).filter((e) => e.wk !== wkNow).concat([{ wk: wkNow, v: 12.9 }]);   // typed this week
  await putDash(d); await page.reload(); await ready(page);
  await tab(page, "My Body");
  await expect(page.getByTestId("weighins-panel")).toBeAttached();
  await expect(page.getByTestId("weighins-list")).toHaveCount(0);
  await expect(page.getByTestId("weighin-row")).toHaveCount(0);
  await expect(page.getByTestId("also-recorded")).toHaveCount(0);
  await expect(page.getByText("Weigh-ins from your scales")).toHaveCount(0);
  await expect(page.getByText(/also recorded/i)).toHaveCount(0);
  expect((await dash()).jc.body.weight.find((e) => e.wk === wkNow)).toEqual({ wk: wkNow, v: 12.9 });             // the typed one is still the one used
  expect(errors).toEqual([]);
});

test("Weight → Progress → Open: an imported week shows Source and Recorded after My Notes, read-only in View and Edit; nothing under the tile", async ({ page }) => {
  await phone(page, { device: { source: "healthConnect", person: "jc", weighIns: true } });
  const { errors } = await openApp(page);
  const wkNow = (await dash()).config.week;
  const day = new Date(); day.setDate(day.getDate() - 2); const iso = day.toISOString().slice(0, 10);
  const nice = niceDay(2);
  await synthetic(wkNow, {
    body: { weight: [{ wk: wkNow - 2, v: 13.04, kg: 83.0 }, { wk: wkNow - 1, v: 12.13, kg: 82.1, src: "Fitdays", day: iso }], bodyFat: [{ wk: wkNow - 1, v: 22.4, src: "Fitdays", day: iso }] },
    weighIns: { [iso]: { kg: 82.1, fatPct: 22.4, source: "Fitdays", time: "10:03", at: Date.now() } },
  });
  await page.reload(); await ready(page); await tab(page, "My Body");
  await expect(page.getByText(/Fitdays/)).toHaveCount(0);                                                       // no source line under the Weight tile
  const f = await openWeek(page, "View Weight detail", wkNow - 1);
  await expect(f.getByTestId("body-hist-f-source").locator("xpath=..")).toContainText("Source");              // the label sits beside the value
  await expect(f.getByTestId("body-hist-f-source")).toContainText("Fitdays (Health Connect)");
  await expect(f.getByTestId("body-hist-f-recorded").locator("xpath=..")).toContainText("Recorded");
  await expect(f.getByTestId("body-hist-f-recorded")).toContainText(nice + ", 10:03");
  const order = await f.locator('[data-testid^="body-hist-f-"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")));
  expect(order).toEqual(["body-hist-f-wk", "body-hist-f-v", "body-hist-f-note", "body-hist-f-source", "body-hist-f-recorded"]);   // at the bottom, after My Notes
  await f.screenshot({ path: SHOTS + "weight-open-view-imported-360.png" });
  await f.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(f.getByTestId("body-hist-f-source")).toContainText("Fitdays (Health Connect)");
  await expect(f.getByTestId("body-hist-f-recorded")).toContainText(nice + ", 10:03");
  await expect(f.getByTestId("body-hist-f-source").locator("input, textarea, select")).toHaveCount(0);           // read-only in Edit
  await expect(f.getByTestId("body-hist-f-recorded").locator("input, textarea, select")).toHaveCount(0);
  await f.screenshot({ path: SHOTS + "weight-open-edit-imported-360.png" });
  expect(errors).toEqual([]);
});

test("Weight → Open on a typed week says 'Typed by you'; Body Fat % → Open on an imported week shows its Source and Recorded", async ({ page }) => {
  await phone(page, { device: { source: "healthConnect", person: "jc", weighIns: true } });
  const { errors } = await openApp(page);
  const wkNow = (await dash()).config.week;
  const day = new Date(); day.setDate(day.getDate() - 2); const iso = day.toISOString().slice(0, 10);
  await synthetic(wkNow, {
    body: { weight: [{ wk: wkNow - 2, v: 13.04, kg: 83.0 }, { wk: wkNow - 1, v: 12.13, kg: 82.1, src: "Fitdays", day: iso }], bodyFat: [{ wk: wkNow - 2, v: 23.0 }, { wk: wkNow - 1, v: 22.4, src: "Fitdays", day: iso }] },
    weighIns: { [iso]: { kg: 82.1, fatPct: 22.4, source: "Fitdays", time: "10:03", at: Date.now() } },
  });
  await page.reload(); await ready(page); await tab(page, "My Body");
  let f = await openWeek(page, "View Weight detail", wkNow - 2);
  await expect(f.getByTestId("body-hist-f-source")).toContainText("Typed by you");
  await expect(f.getByTestId("body-hist-f-recorded")).toHaveCount(0);                                           // a typed weigh-in has no stored date
  await f.screenshot({ path: SHOTS + "weight-open-view-typed-360.png" });
  await page.getByRole("button", { name: "Close history" }).click();
  f = await openWeek(page, "View Body Fat % detail", wkNow - 1);
  await expect(f.getByTestId("body-hist-f-source")).toContainText("Fitdays (Health Connect)");
  await expect(f.getByTestId("body-hist-f-recorded")).toContainText(niceDay(2) + ", 10:03");
  await f.screenshot({ path: SHOTS + "bodyfat-open-view-imported-360.png" });
  expect(errors).toEqual([]);
});

test("screenshot: My Body → Weigh In with synthetic scales readings (no list panel)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await phone(page, { device: { source: "healthConnect", person: "jc", weighIns: true } });
  await openApp(page);
  const wkNow = (await dash()).config.week;
  const days = [1, 2, 9].map((a) => { const d = new Date(); d.setDate(d.getDate() - a); return d.toISOString().slice(0, 10); });
  await synthetic(wkNow, {
    body: { weight: [{ wk: wkNow - 1, v: 13.04, kg: 83.0, src: "Fitdays", day: days[2] }, { wk: wkNow, v: 12.13, kg: 82.1 }], bodyFat: [{ wk: wkNow - 1, v: 22.4, src: "Fitdays", day: days[2] }] },
    weighIns: { [days[0]]: { kg: 82.3, fatPct: 22.2, source: "Fitdays", time: "07:02", at: 1 }, [days[1]]: { kg: 82.5, fatPct: 22.3, source: "Fitdays", time: "07:05", at: 1 }, [days[2]]: { kg: 83.0, fatPct: 22.4, source: "Fitdays", time: "07:10", at: 1 } },
  });
  await page.reload(); await ready(page); await tab(page, "My Body");
  await expect(page.getByTestId("weighins-panel")).toBeAttached();
  await page.screenshot({ path: SHOTS + "mybody-weighin-360.png", clip: { x: 0, y: 0, width: 360, height: 560 } });
});
