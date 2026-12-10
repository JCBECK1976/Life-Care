import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";

// v2.113.0 (Architect 9 Dec 13:05, JC): wording pass on the 4-step Connections card. No logic changes.
// Connections works on JC's phone (v2.112.1). Numbered headers; Step 1 says the OTHER apps must write into Health Connect
// (grey box, honest that Lifecare can't check that); Step 2 says Lifecare only READS, with a manual fallback and how to stop;
// Step 3 says exactly what is read and kept, with the Privacy Notice; Step 4 says what Apply does.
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
const marks = (c) => Promise.all([1, 2, 3, 4].map((n) => c.getByTestId("conn-done-" + n).textContent()));

test("wording: numbered headers; Step 1 says the other apps write into Health Connect (grey box); Step 2 Allow text + manual fallback; Step 3 what's read + Privacy Notice; Step 4 Apply text", async ({ page }) => {
  await phone(page);
  const c = await connections(page);
  await expect(c.getByTestId("conn-step-1")).toContainText("Step 1 – Set up Health Connect");
  await expect(c.getByTestId("conn-step-2")).toContainText("Step 2 – Allow Lifecare Companion to read");
  await expect(c.getByTestId("conn-step-3")).toContainText("Step 3 – Choose what to sync");
  await expect(c.getByTestId("conn-step-4")).toContainText("Step 4 – Apply");
  await expect(c.getByTestId("conn-step1-note")).toHaveText("Your step counter (e.g. Samsung Health) and scales app (e.g. Fitdays) need to save their data into Health Connect. Open Health Connect → App permissions → choose each of those apps → allow it to write Steps / Weight / Body fat. Then come back here.");
  await expect(c.getByTestId("conn-step-1")).toContainText("Lifecare can't check this from here");
  await c.getByTestId("conn-tick-steps").check(); await c.getByTestId("conn-tick-weighins").check();
  await expect(c.getByTestId("conn-step2-text")).toHaveText("Tap Allow to let Lifecare Companion read your steps, weight and body fat from Health Connect.");
  await expect(c.getByTestId("conn-allow")).toHaveText("Allow");
  await expect(c.getByTestId("conn-step2-note")).toHaveText("Or in Health Connect → App permissions → Lifecare Companion (it may be under 'See more apps' or 'Not allowed access') → Allow all.");
  await expect(c.getByTestId("conn-step3-text")).toContainText("Only your daily step total and one weigh-in a day (weight and body fat) are read from Health Connect and saved to your Lifecare record. Nothing else is read; nothing is sent to Health Connect.");
  await expect(c.getByTestId("conn-step-4")).toContainText("Tap Apply to save your choice and read now; Lifecare then reads each time you open it.");
  await c.getByTestId("conn-privacy").click();
  await expect(page.getByTestId("legal-privacy")).toBeVisible();
  await page.getByTestId("legal-privacy").getByRole("button", { name: "Close" }).click();
  await c.scrollIntoViewIfNeeded(); await c.screenshot({ path: "test-results/v21130-shots/not-allowed-360.png" });
});

test("ticks from a fresh, not-yet-allowed phone: only Step 1 ✓ → tick (Step 3 ✓) → Allow (Step 2 ✓ + the allowed text) → Apply (Step 4 ✓, ✓ Connected lines)", async ({ page }) => {
  await phone(page);
  const c = await connections(page);
  expect(await marks(c)).toEqual(["✓", "2", "3", "4"]);
  await c.getByTestId("conn-tick-steps").check(); await c.getByTestId("conn-tick-weighins").check();
  expect(await marks(c)).toEqual(["✓", "2", "✓", "4"]);
  await c.getByTestId("conn-allow").click();
  await expect(c.getByTestId("conn-allowed")).toHaveText("✓ Allowed: Lifecare Companion can read Steps, Weight and Body fat. Nothing is written back. You can stop this at any time in Health Connect → App permissions → Lifecare Companion, or by unticking in Step 3 and tapping Apply.");
  expect(await marks(c)).toEqual(["✓", "✓", "✓", "4"]);
  await c.getByTestId("conn-apply").click();
  await expect(c.getByTestId("conn-result-steps")).toContainText("✓ Connected · last reading today, 5,932 steps");
  await expect(c.getByTestId("conn-result-weighins")).toContainText("✓ Connected · last reading today, 82.4 kg (from Fitdays)");
  expect(await marks(c)).toEqual(["✓", "✓", "✓", "✓"]);
  await c.scrollIntoViewIfNeeded(); await c.screenshot({ path: "test-results/v21130-shots/connected-360.png" });
});
