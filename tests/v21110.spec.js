import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openApp } from "./helpers.js";

// v2.111.0 (Architect 8 Dec 14:15, P1 + JC 8 Dec): Settings → 🔗 Connections in the phone app.
//  - Apply hung on "Applying…" for 10+ minutes on JC's phone (Android 17): the Health Connect permission request never
//    answered. Now: ask Health Connect first what is already allowed (JC allowed Steps + Body measurements by hand) and
//    open the permission screen only for what's missing; a 20 s timeout; a visible error with Details; "Open Health
//    Connect settings"; coming back to the app checks again.
//  - JC: the list is Steps and Weigh-ins only, always (no go-live switch needed). Active calories are removed: exercise is
//    logged in the app, so reading them would double-count. Steps as now (only steps above the daily allowance count).
//  - Each connected item shows "✓ Connected · Last read …".
// No lc_flags in these tests: the prod phone app has the go-live switches off.
async function phone(page, o = {}) {
  await page.addInitScript((o) => {
    window.__lcHcTimeoutMs = 1500;
    if (o.device) localStorage.setItem("lc_steps_device", JSON.stringify(o.device));
    window.__hc = { asked: [], checked: 0, queried: [], opened: 0, granted: o.granted || [] };
    window.__lcHealth = {
      platform: "android",
      isAvailable: async () => ({ available: true, platform: "android" }),
      checkAuthorization: async (r) => { window.__hc.checked++; return { readAuthorized: r.read.filter((t) => window.__hc.granted.includes(t)), readDenied: r.read.filter((t) => !window.__hc.granted.includes(t)), writeAuthorized: [], writeDenied: [] }; },
      requestAuthorization: (r) => {
        window.__hc.asked.push(r.read.join("+"));
        if (o.hang) return new Promise(() => {});                       // what JC's phone did: no answer, ever
        if (o.fail) return Promise.reject(new Error("Failed to launch Health Connect permission request."));
        (o.grantOnAsk || []).forEach((t) => window.__hc.granted.push(t));
        return Promise.resolve({ readAuthorized: r.read.filter((t) => window.__hc.granted.includes(t)), readDenied: [] });
      },
      queryAggregated: async (q) => { window.__hc.queried.push(q.dataType); const s = new Date(q.startDate), out = []; for (let i = 0; i < 8; i++) { const d = new Date(s); d.setDate(d.getDate() + i); out.push({ startDate: d.toISOString(), endDate: d.toISOString(), value: q.dataType === "steps" ? 6000 + i : 300, unit: "count" }); } return { samples: out }; },
      readSamples: async (q) => { window.__hc.queried.push(q.dataType); return { samples: [] }; },
      openHealthConnectSettings: async () => { window.__hc.opened++; },
    };
  }, o);
}
async function connections(page) {
  await page.setViewportSize({ width: 360, height: 900 });
  await openApp(page);
  await page.locator('button[title="Settings"]').first().click();
  const c = page.getByTestId("connections"); await c.scrollIntoViewIfNeeded();
  const who = c.getByTestId("connections-whose"); if (await who.count()) await who.getByLabel(/JC/).check();
  return c;
}

test("P1: the list is Steps and Weigh-ins (no switches on); Active calories is gone", async ({ page }) => {
  await phone(page);
  const c = await connections(page);
  await expect(c.getByTestId("conn-tick-steps")).toBeVisible();
  await expect(c.getByTestId("conn-tick-weighins")).toBeVisible();
  await expect(c.getByTestId("conn-tick-calories")).toHaveCount(0);
  await expect(c).not.toContainText(/active calories/i);
});

test("P1: already allowed in Health Connect → Apply doesn't open the permission screen → ✓ Connected · Last read, and both are read", async ({ page }) => {
  await phone(page, { granted: ["steps", "weight", "bodyFat"] });
  const c = await connections(page);
  await c.getByTestId("conn-tick-steps").check(); await c.getByTestId("conn-tick-weighins").check();
  await c.getByTestId("conn-apply").click();
  for (const k of ["steps", "weighins"]) {
    await expect(c.getByTestId("conn-result-" + k)).toContainText("✓ Connected");
    await expect(c.getByTestId("conn-result-" + k)).toContainText(k === "steps" ? /last reading today, 6,00\d steps/ : /no weigh-ins yet/);   // v2.112.0 wording
  }
  expect(await page.evaluate(() => window.__hc.asked)).toEqual([]);                  // no permission screen needed
  const q = await page.evaluate(() => window.__hc.queried);
  expect(q).toContain("steps"); expect(q).toContain("weight");                         // read without any go-live switch
  expect(q).not.toContain("calories");
  await expect(c.getByTestId("conn-apply")).toHaveText("Apply");
  await c.screenshot({ path: "test-results/v21110-shots/connected.png" });
});

test("P1: the permission screen never answers → after the timeout: Allow Lifecare again, a red error with Details and Open Health Connect settings", async ({ page }) => {
  // v2.112.0: asking is step 2 ("Allow Lifecare"); the timeout, the red reason and Details are the same idea
  await phone(page, { hang: true, granted: ["steps"] });
  const c = await connections(page);
  await c.getByTestId("conn-tick-steps").check(); await c.getByTestId("conn-tick-weighins").check();
  await c.getByTestId("conn-allow").click();
  await expect(c.getByTestId("conn-allow")).toHaveText("Waiting for Health Connect…");
  const err = c.getByTestId("conn-error");
  await expect(err).toContainText("Health Connect didn't answer", { timeout: 5000 });
  await expect(c.getByTestId("conn-allow")).toHaveText("Allow Lifecare");
  const d = c.getByTestId("conn-details");
  for (const t of ["Health Connect: available", "asked for: weight, bodyFat", "Allowed now: steps", "permission screen: no answer after 2 s (requestAuthorization)", "App: v2."]) await expect(d).toContainText(t);
  await err.getByRole("button", { name: "Open Health Connect settings" }).click();
  expect(await page.evaluate(() => window.__hc.opened)).toBe(1);
  await c.screenshot({ path: "test-results/v21110-shots/timeout.png" });

  // JC allows Body measurements in Health Connect and comes back → checked again → allowed
  await page.evaluate(() => { window.__hc.granted.push("weight", "bodyFat"); document.dispatchEvent(new Event("visibilitychange")); });
  await expect(c.getByTestId("conn-allowed")).toContainText("Lifecare is allowed to read Steps, Weight and Body fat");
  await c.getByTestId("conn-apply").click();
  await expect(c.getByTestId("conn-result-weighins")).toContainText("✓ Connected");
});

test("P1: the permission request fails → the plugin's error in Details; nothing spins", async ({ page }) => {
  await phone(page, { fail: true });
  const c = await connections(page);
  await c.getByTestId("conn-tick-steps").check();
  await c.getByTestId("conn-allow").click();                                          // v2.112.0: step 2
  const err = c.getByTestId("conn-error");
  await expect(err).toContainText("Health Connect couldn't show its permission screen");
  await expect(c.getByTestId("conn-details")).toContainText("permission screen: Failed to launch Health Connect permission request.");
  await expect(c.getByTestId("conn-allow")).toHaveText("Allow Lifecare");
  await c.getByTestId("conn-apply").click();
  await expect(c.getByTestId("conn-result-steps")).toContainText("✗ Not allowed");
});

test("P1: a phone that had Active calories on never reads them again", async ({ page }) => {
  await phone(page, { granted: ["steps", "calories"], device: { source: "healthConnect", person: "jc", activeCalories: true } });
  const c = await connections(page);
  await c.getByTestId("conn-apply").click();                                          // v2.112.0: Apply reads once now
  await expect(c.getByTestId("conn-result-steps")).toContainText("✓ Connected");
  const q = await page.evaluate(() => window.__hc.queried);
  expect(q).toContain("steps"); expect(q).not.toContain("calories");
});

test("P1 (2): the Android app declares the three health reads (steps, weight, body fat), and Health Connect's screens come from the plugin", () => {
  const m = readFileSync("android/app/src/main/AndroidManifest.xml", "utf8");
  for (const p of ["READ_STEPS", "READ_WEIGHT", "READ_BODY_FAT"]) expect(m).toMatch(new RegExp('android\\.permission\\.health\\.' + p + '" />'));
  expect(m).toMatch(/health\.READ_ACTIVE_CALORIES_BURNED" tools:node="remove"/);   // JC 8 Dec: never read
  expect(m).not.toMatch(/PermissionsRationaleActivity|ViewPermissionUsageActivity|<queries/);   // nothing of the plugin's is removed
  const p = readFileSync("node_modules/@capgo/capacitor-health/android/src/main/AndroidManifest.xml", "utf8");
  expect(p).toContain('<package android:name="com.google.android.apps.healthdata" />');
  expect(p).toContain("androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE");
  expect(p).toMatch(/activity-alias[\s\S]*ViewPermissionUsageActivity[\s\S]*VIEW_PERMISSION_USAGE[\s\S]*HEALTH_PERMISSIONS/);
});

test("P1: the step-by-step check never waits for ever either: no answer → a message with Open Health Connect settings", async ({ page }) => {
  // v2.112.0 (JC's design): Settings no longer has the step-by-step link or the nested card; the guided setup now runs only
  // in onboarding, so it is reached there.
  const NS = "?ns=life-care-app-64d04-default-rtdb", H = { Authorization: "Bearer owner" };
  await page.addInitScript(() => localStorage.setItem("lc_flags", JSON.stringify({ useOnboarding: true, useWeighIns: true })));
  await phone(page, { hang: true, device: { person: "jc" } });
  await fetch("http://127.0.0.1:9000/apps/lifecare.json" + NS, { method: "PUT", headers: H, body: "null" });
  try {
    await page.setViewportSize({ width: 360, height: 900 });
    await openApp(page, "member");
    const ob = page.getByTestId("onboarding");
    await ob.getByTestId("ob-adult").check(); await ob.getByTestId("ob-next-1").click();
    await ob.getByTestId("ob-agree").check(); await ob.getByTestId("ob-next-2").click();
    await ob.getByTestId("ob-health").check(); await ob.getByTestId("ob-finish").click();
    await ob.getByTestId("ob-path-quick").click();
    await page.getByTestId("hs-allow").click();
    await expect(page.getByTestId("hs-msg")).toContainText("Health Connect didn't answer within 2 seconds", { timeout: 5000 });
    await expect(page.getByTestId("hs-allow")).toHaveText("Allow");
    await page.getByTestId("hs-msg-open-hc").click();
    expect(await page.evaluate(() => window.__hc.opened)).toBe(1);
  } finally { await fetch("http://127.0.0.1:9000/apps/lifecare.json" + NS, { method: "PUT", headers: H, body: "null" }); }
});

test("v2.112.0: Settings → Connections has no step-by-step link and no nested card", async ({ page }) => {
  await phone(page, { granted: ["steps"] });
  const c = await connections(page);
  await expect(c.getByTestId("health-setup-open")).toHaveCount(0);
  await expect(page.getByTestId("health-setup")).toHaveCount(0);
  await expect(c).not.toContainText("Data not arriving");
});
