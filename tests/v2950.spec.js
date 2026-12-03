import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";

// v2.95.0 (K4, Architect 3 Dec 10:45): ONE "Connections" section in Settings replaces the steps card's Connect button,
// the calories tick, the weigh-ins tick, the step-by-step button and the web Google Health (Fit) card. JC's web sign-in
// was blocked by Google Advanced Protection, and the Fit API is being retired, so the web connection is removed.
//   Phone app: ticks (Steps · Active calories · Weigh-ins) + one Apply → per item ✓ Connected / ✗ Not allowed + how to
//   allow / Health Connect not installed + Play Store link; "Whose data is on this phone"; "Last synced".
//   Web: only "Connections are made in the Lifecare phone app (Android)", no ticks.
//   The iPhone (Apple Health) bridge is kept: the same section speaks Apple Health there (JC 3 Dec).
async function phone(page, o = {}) {
  await page.addInitScript((o) => {
    localStorage.setItem("lc_flags", JSON.stringify({ useSteps: true, useWeighIns: true }));
    window.__hc = { asked: [] };
    window.__lcHealth = {
      platform: o.platform || "android",
      isAvailable: async () => (o.missing ? { available: false, reason: "Health Connect is not installed" } : { available: true }),
      requestAuthorization: async (r) => { window.__hc.asked.push(r.read.join("+")); return { readAuthorized: r.read.filter((t) => !(o.deny || []).includes(t)), readDenied: [] }; },
      queryAggregated: async (q) => { const s = new Date(q.startDate), out = []; for (let i = 0; i < 8; i++) { const d = new Date(s); d.setDate(d.getDate() + i); out.push({ startDate: d.toISOString(), endDate: d.toISOString(), value: q.dataType === "steps" ? 5000 + i : 300, unit: "count" }); } return { samples: out }; },
      readSamples: async () => ({ samples: [] }),
      openHealthConnectSettings: async () => { window.__hc.asked.push("open-settings"); },
    };
  }, o);
}
const settings = async (page) => { await page.locator('button[title="Settings"]').first().click(); const c = page.getByTestId("connections"); await c.scrollIntoViewIfNeeded(); return c; };

test("web: the Connections section says it's in the phone app, with no ticks; the Google Health card is gone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => localStorage.setItem("lc_flags", JSON.stringify({ useSteps: true, useWeighIns: true })));
  const { errors } = await openApp(page);
  const c = await settings(page);
  await expect(c.getByTestId("connections-web")).toHaveText("📱 Connections are made in the Lifecare phone app (Android).");
  await expect(c.locator("input")).toHaveCount(0);
  await expect(c.getByRole("button")).toHaveCount(0);
  await expect(page.getByTestId("gh-card")).toHaveCount(0);
  await expect(page.getByText(/Google Health/)).toHaveCount(0);
  await expect(page.getByTestId("steps-card")).toHaveCount(0);
  await expect(page.getByTestId("weighins-settings")).toHaveCount(0);
  await c.screenshot({ path: "test-results/v2950-shots/k4-web.png" });
  expect(errors).toEqual([]);
});

test("phone: tick Steps, Active calories and Weigh-ins → one Apply asks for all of them → ✓ Connected each, last synced", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await phone(page);
  await openApp(page);
  const c = await settings(page);
  await expect(c.getByTestId("connections-whose")).toContainText("Whose data is on this phone");
  await c.getByTestId("connections-whose").getByLabel(/JC/).check();
  await c.getByTestId("conn-tick-steps").check(); await c.getByTestId("conn-tick-calories").check(); await c.getByTestId("conn-tick-weighins").check();
  await c.getByTestId("conn-apply").click();
  for (const k of ["steps", "calories", "weighins"]) await expect(c.getByTestId("conn-result-" + k)).toContainText("✓ Connected");
  expect(await page.evaluate(() => window.__hc.asked)).toEqual(["steps+calories+weight+bodyFat"]);   // one request
  await expect(c.getByTestId("conn-last")).toContainText("Last synced");
  await c.screenshot({ path: "test-results/v2950-shots/k4-phone-connected.png" });
});

test("phone: weigh-ins not allowed → ✗ Not allowed + how to allow it + Open Health Connect; the others stay connected", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await phone(page, { deny: ["weight", "bodyFat"] });
  await openApp(page);
  const c = await settings(page);
  await c.getByTestId("connections-whose").getByLabel(/JC/).check();
  await c.getByTestId("conn-tick-steps").check(); await c.getByTestId("conn-tick-weighins").check();
  await c.getByTestId("conn-apply").click();
  await expect(c.getByTestId("conn-result-steps")).toContainText("✓ Connected");
  const w = c.getByTestId("conn-result-weighins");
  await expect(w).toContainText("✗ Not allowed");
  await expect(w).toContainText("Open Health Connect → Lifecare Companion → allow Weight and Body fat");
  await c.screenshot({ path: "test-results/v2950-shots/k4-phone-denied.png" });
  await w.getByRole("button", { name: "Open Health Connect" }).click();
  await expect.poll(() => page.evaluate(() => window.__hc.asked)).toContain("open-settings");
});

test("phone: Health Connect not installed → each ticked item says so, with a Play Store link; nothing is asked", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await phone(page, { missing: true });
  await openApp(page);
  const c = await settings(page);
  await c.getByTestId("connections-whose").getByLabel(/JC/).check();
  await c.getByTestId("conn-tick-steps").check();
  await c.getByTestId("conn-apply").click();
  const r = c.getByTestId("conn-result-steps");
  await expect(r).toContainText("Health Connect not installed");
  await expect(r.getByRole("link", { name: /Play Store/ })).toHaveAttribute("href", /play\.google\.com.*healthdata/);
  expect(await page.evaluate(() => window.__hc.asked)).toEqual([]);
  await c.screenshot({ path: "test-results/v2950-shots/k4-phone-not-installed.png" });
});

test("iPhone (bridge kept): the same section speaks Apple Health — tick Steps → Apply → ✓ Connected; never Health Connect", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await phone(page, { platform: "ios" });
  await openApp(page);
  const c = await settings(page);
  await c.getByTestId("connections-whose").getByLabel(/JC/).check();
  await c.getByTestId("conn-tick-steps").check();
  await c.getByTestId("conn-apply").click();
  await expect(c.getByTestId("conn-result-steps")).toContainText("✓ Connected");
  await expect(c).toContainText("Apple Health");
  await expect(c).not.toContainText("Health Connect");
});
