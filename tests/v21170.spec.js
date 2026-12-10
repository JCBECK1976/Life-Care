import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";

// v2.117.0 (F5, JC / Architect 10 Dec 13:10): at the top of Settings → Connections (Android), above Step 1, a grey box
// "About Health Connect" (wording exactly as JC approved). Step 1's priority tip is short and links up to it.
async function phone(page, o = {}) {
  await page.addInitScript((o) => {
    window.__hc = { asked: [], granted: o.granted || [] };
    window.__lcHealth = {
      platform: "android",
      isAvailable: async () => ({ available: true, platform: "android" }),
      checkAuthorization: async (r) => ({ readAuthorized: r.read.filter((t) => window.__hc.granted.includes(t)), readDenied: r.read.filter((t) => !window.__hc.granted.includes(t)), writeAuthorized: [], writeDenied: [] }),
      requestAuthorization: async (r) => { window.__hc.asked.push(r.read.join("+")); r.read.forEach((t) => { if (!window.__hc.granted.includes(t)) window.__hc.granted.push(t); }); return { readAuthorized: r.read, readDenied: [] }; },
      queryAggregated: async (q) => { const s = new Date(q.startDate), out = []; for (let i = 0; i < 8; i++) { const d = new Date(s); d.setDate(d.getDate() + i); out.push({ startDate: d.toISOString(), endDate: d.toISOString(), value: 5932, unit: "count" }); } return { samples: out }; },
      readSamples: async (q) => ({ samples: q.dataType === "weight" ? [{ startDate: new Date().toISOString(), value: 82.4, sourceName: "com.fitdays.fitdays" }] : [] }),
      openHealthConnectSettings: async () => {},
    };
  }, o);
}
async function connections(page) {
  await page.setViewportSize({ width: 360, height: 780 });
  await openApp(page);
  await page.locator('button[title="Settings"]').first().click();
  const c = page.getByTestId("connections"); await c.scrollIntoViewIfNeeded();
  const who = c.getByTestId("connections-whose"); if (await who.count()) await who.getByLabel(/JC/).check();
  return c;
}

const BOX = [
  "About Health Connect",
  "Health Connect is part of Android on your phone. It gathers health data in one place: the steps your phone counts itself, plus data from apps you've allowed to share with it (for example Samsung Health or Fitdays).",
  "Lifecare Companion only reads from Health Connect. It doesn't connect to those other apps directly.",
  "You choose, in Health Connect's settings on your phone:",
  "Which apps can share data with Health Connect.",
  "Which app comes first when more than one counts the same thing, such as steps. Health Connect uses the app at the top, so nothing is counted twice.",
  "If Lifecare's numbers don't match what you expect, check here first: Health Connect → Data and access → Steps (or Weight) → Data sources and priority.",
];
test("Android: the About Health Connect box, exact wording, above Step 1; Step 1's tip links up to it; fits 360 px", async ({ page }) => {
  await phone(page);
  const c = await connections(page);
  const box = c.getByTestId("conn-about-hc");
  await expect(box).toHaveText(BOX.join(""));
  await expect(box.locator("ol > li")).toHaveCount(2);
  const [b, s1] = await Promise.all([box.boundingBox(), c.getByTestId("conn-step-1").boundingBox()]);
  expect(b.y + b.height).toBeLessThanOrEqual(s1.y);
  expect(b.width).toBeLessThanOrEqual(360);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await box.scrollIntoViewIfNeeded(); await box.screenshot({ path: "test-results/v21170-shots/about-hc-360.png" });
  await c.getByTestId("conn-step-1").scrollIntoViewIfNeeded();
  await c.getByTestId("conn-about-link").click();
  await expect(box).toBeInViewport();
});

test("iPhone: no Health Connect box", async ({ page }) => {
  await page.addInitScript(() => {
    window.__lcHealth = { platform: "ios", isAvailable: async () => ({ available: true, platform: "ios" }), checkAuthorization: async (r) => ({ readAuthorized: [], readDenied: r.read }), requestAuthorization: async (r) => ({ readAuthorized: r.read, readDenied: [] }), queryAggregated: async () => ({ samples: [] }), readSamples: async () => ({ samples: [] }) };
  });
  const c = await connections(page);
  await expect(c.getByTestId("conn-step-1")).toBeVisible();
  await expect(c.getByTestId("conn-about-hc")).toHaveCount(0);
});
