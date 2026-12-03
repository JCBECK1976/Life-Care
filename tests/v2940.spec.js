import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.94.0 (I4, Architect 2 Dec 22:45): "Import my weigh-ins" — on the WEB the tick is disabled with the phone-app message (the
// web has no Health Connect); in the ANDROID app (the health stand-in: the bridge) ticking asks Health Connect for weight + body fat
// and then shows its status: "Connected", or "Not allowed" + "Open Health Connect".
const NS = "?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const dash = async () => JSON.parse(await (await fetch("http://127.0.0.1:9000/data/dashboard:data.json" + NS, { headers: H })).json());
const putDash = (d) => fetch("http://127.0.0.1:9000/data/dashboard:data.json" + NS, { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(d)) });
const ready = (page) => expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });

/** A phone with Health Connect: steps (o.steps per day, 0 = none arriving) and weigh-ins o.weights = [[daysAgo, "HH:MM", kg, fat?, app]]. */
async function phone(page, o = {}) {
  await page.addInitScript((o) => {
    localStorage.setItem("lc_flags", JSON.stringify(Object.assign({ useSteps: true, useWeighIns: true }, o.flags || {})));
    if (o.device && !localStorage.getItem("lc_steps_device")) localStorage.setItem("lc_steps_device", JSON.stringify(o.device));   // the phone's settings survive a reload
    window.__hc = { asked: [] };
    const at = (ago, hm) => { const d = new Date(); d.setDate(d.getDate() - ago); const [h, m] = hm.split(":"); d.setHours(+h, +m, 0, 0); return d.toISOString(); };
    window.__lcHealth = {
      platform: o.platform || "android",
      isAvailable: async () => (o.available === false ? { available: false, reason: "Health Connect is not installed" } : { available: true }),
      requestAuthorization: async (r) => { window.__hc.asked.push(r.read.join("+")); return { readAuthorized: o.denyWeight && r.read.includes("weight") ? [] : r.read, readDenied: [] }; },
      queryAggregated: async (q) => {
        const start = new Date(q.startDate), out = [];
        for (let i = 0; i < 8; i++) { const d = new Date(start); d.setDate(d.getDate() + i); out.push({ startDate: d.toISOString(), endDate: d.toISOString(), value: q.dataType === "steps" ? (o.steps == null ? 4200 + i : o.steps) : 300, unit: "count" }); }
        return { samples: out };
      },
      readSamples: async (q) => {
        window.__hc.asked.push("read:" + q.dataType + ":" + Math.ceil((new Date(q.endDate) - new Date(q.startDate)) / 86400000));
        const ws = o.weights || [];
        return { samples: ws.filter((w) => q.dataType === "weight" || w[3] != null).map((w) => ({ dataType: q.dataType, value: q.dataType === "weight" ? w[2] : w[3], unit: q.dataType === "weight" ? "kilogram" : "percent", startDate: at(w[0], w[1]), endDate: at(w[0], w[1]), sourceName: w[4] || "com.fitdays.fitdays" })) };
      },
      openHealthConnectSettings: async () => { window.__hc.asked.push("open-settings"); },
    };
  }, o);
}


test("web: the weigh-ins tick is disabled and says it's in the phone app; no 'use Google Health below' text left", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => localStorage.setItem("lc_flags", JSON.stringify({ useSteps: true, useWeighIns: true })));
  await openApp(page);
  await page.locator('button[title="Settings"]').first().click();
  const w = page.getByTestId("weighins-settings");
  await w.scrollIntoViewIfNeeded();
  await expect(w.getByTestId("weighins-toggle")).toBeDisabled();
  await expect(w.getByTestId("weighins-web")).toContainText("Available in the Lifecare phone app (Android)");
  await expect(page.getByText(/On the web, use Google Health below/)).toHaveCount(0);
  await w.screenshot({ path: "test-results/v2940-shots/i4-web-weighins.png" });
});

test("Android (bridge): ticking asks for weight + body fat, then shows 'Connected'", async ({ page }) => {
  await phone(page, { device: { source: "healthConnect", person: "jc" }, weights: [[0, "07:02", 80.2, 21]] });
  await openApp(page);
  await page.locator('button[title="Settings"]').first().click();
  await page.getByTestId("weighins-toggle").check();
  await expect(page.getByTestId("weighins-status")).toContainText("Connected");
  expect(await page.evaluate(() => window.__hc.asked)).toContain("weight+bodyFat");
});

test("Android (bridge): weight not allowed → 'Not allowed' + 'Open Health Connect' (opens it); the tick stays off", async ({ page }) => {
  await phone(page, { device: { source: "healthConnect", person: "jc" }, denyWeight: true });
  await openApp(page);
  await page.locator('button[title="Settings"]').first().click();
  await page.getByTestId("weighins-toggle").click();                                   // a tap (it stays off: not allowed)
  const st = page.getByTestId("weighins-status");
  await expect(st).toContainText("Not allowed");
  await expect(page.getByTestId("weighins-toggle")).not.toBeChecked();
  await st.getByRole("button", { name: "Open Health Connect" }).click();
  await expect.poll(() => page.evaluate(() => window.__hc.asked)).toContain("open-settings");
});
