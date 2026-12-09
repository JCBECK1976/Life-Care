import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";

// v2.112.0 (Architect 8 Dec 21:50, JC's design): Settings → 🔗 Connections on the phone.
// ROOT CAUSE of "granted in Health Connect, but the app doesn't see it" (and of "Applying…" / "Checking…" never ending):
// getHealth() is an async function that returned the Capacitor plugin object. That object is a Proxy that answers EVERY
// property, including `then`, so `await getHealth()` treats it as a promise and calls Health.then(resolve, reject) — a native
// method that doesn't exist. Capacitor rejects that call internally and never calls resolve, so `await getHealth()` waits for
// ever on a real phone. The tests' stand-in was a plain object, so they never saw it. This stand-in behaves like Capacitor's.
async function capacitorPhone(page, o = {}) {
  await page.addInitScript((o) => {
    window.__lcHcTimeoutMs = 1500;
    if (o.device) localStorage.setItem("lc_steps_device", JSON.stringify(o.device));
    window.__hc = { asked: [], checked: 0, queried: [], opened: 0, granted: o.granted || [], thenCalls: 0 };
    const impl = {
      isAvailable: async () => (o.missing ? { available: false, platform: "android", reason: "Health Connect is unavailable on this device." } : { available: true, platform: "android" }),
      checkAuthorization: (r) => { window.__hc.checked++; if (o.checkHang) return new Promise(() => {}); return Promise.resolve({ readAuthorized: r.read.filter((t) => window.__hc.granted.includes(t)), readDenied: r.read.filter((t) => !window.__hc.granted.includes(t)), writeAuthorized: [], writeDenied: [] }); },
      requestAuthorization: (r) => {
        window.__hc.asked.push(r.read.join("+"));
        if (o.hang) return new Promise(() => {});
        (o.grantOnAsk || []).forEach((t) => { if (!window.__hc.granted.includes(t)) window.__hc.granted.push(t); });
        return Promise.resolve({ readAuthorized: r.read.filter((t) => window.__hc.granted.includes(t)), readDenied: r.read.filter((t) => !window.__hc.granted.includes(t)) });
      },
      queryAggregated: async (q) => {
        window.__hc.queried.push(q.dataType);
        if (!window.__hc.granted.includes(q.dataType)) throw new Error("SecurityException: Caller doesn't have android.permission.health.READ_STEPS");
        const s = new Date(q.startDate), out = []; for (let i = 0; i < 8; i++) { const d = new Date(s); d.setDate(d.getDate() + i); out.push({ startDate: d.toISOString(), endDate: d.toISOString(), value: o.noSteps ? 0 : 6000 + i, unit: "count" }); } return { samples: o.noSteps ? [] : out };
      },
      readSamples: async (q) => {
        window.__hc.queried.push(q.dataType);
        if (q.dataType === "weight" && o.weigh && window.__hc.granted.includes("weight")) return { samples: [{ startDate: new Date().toISOString(), value: 82.4, sourceName: "com.fitdays.fitdays" }] };
        return { samples: [] };
      },
      openHealthConnectSettings: async () => { window.__hc.opened++; },
    };
    // Like @capacitor/core's registerPlugin proxy: any property is a method; an unknown one (such as `then`) returns a promise
    // that rejects with "not implemented", and the arguments it was given (resolve, reject) are never called.
    window.__lcHealth = new Proxy({}, { get(_, p) {
      if (p === "$$typeof") return undefined;
      if (p === "toJSON") return () => ({});
      return (...args) => { if (p === "then") window.__hc.thenCalls++; return impl[p] ? Promise.resolve().then(() => impl[p](...args)) : Promise.reject(new Error('"Health.' + String(p) + '()" is not implemented on android')).catch(() => {}); };
    } });
  }, o);
}
async function connections(page, h = 780) {
  await page.setViewportSize({ width: 360, height: h });
  await openApp(page);
  await page.locator('button[title="Settings"]').first().click();
  const c = page.getByTestId("connections"); await c.scrollIntoViewIfNeeded();
  const who = c.getByTestId("connections-whose"); if (await who.count()) await who.getByLabel(/JC/).check();
  return c;
}

test("root cause: Steps + Weigh-ins allowed by hand in Health Connect → the app sees them (Capacitor-like plugin object)", async ({ page }) => {
  await capacitorPhone(page, { granted: ["steps", "weight", "bodyFat"] });
  const c = await connections(page);
  await c.getByTestId("conn-tick-steps").check(); await c.getByTestId("conn-tick-weighins").check();
  await c.getByTestId("conn-apply").click();
  await expect(c.getByTestId("conn-result-steps")).toContainText("✓ Connected", { timeout: 5000 });
  await expect(c.getByTestId("conn-result-weighins")).toContainText("✓ Connected");
  expect(await page.evaluate(() => window.__hc.thenCalls)).toBe(0);   // the plugin object is never awaited as a promise
  expect(await page.evaluate(() => window.__hc.asked)).toEqual([]);   // already allowed: no permission screen
});

const SHOTS = "test-results/v21120-shots/";

test("granted by hand: pre-ticked, step 2 says Lifecare is allowed (no Allow button), Apply → ✓ Connected · last reading, all 4 steps done", async ({ page }) => {
  await capacitorPhone(page, { granted: ["steps", "weight", "bodyFat"], weigh: true });
  const c = await connections(page);
  await expect(c.getByTestId("conn-done-1")).toHaveText("✓");
  await expect(c.getByTestId("conn-allowed")).toContainText("Allowed: Lifecare Companion can read Steps, Weight and Body fat");
  await expect(c.getByTestId("conn-allow")).toHaveCount(0);
  await expect(c.getByTestId("conn-tick-steps")).toBeChecked();          // pre-ticked: already allowed
  await expect(c.getByTestId("conn-tick-weighins")).toBeChecked();
  await c.getByTestId("conn-apply").click();
  await expect(c.getByTestId("conn-result-steps")).toContainText(/✓ Connected · last reading today, 6,00\d steps/);
  await expect(c.getByTestId("conn-result-weighins")).toContainText(/✓ Connected · last reading today, 82\.4 kg \(from Fitdays\)/);
  for (const n of [1, 2, 3, 4]) await expect(c.getByTestId("conn-done-" + n)).toHaveText("✓");
  expect(await page.evaluate(() => window.__hc.asked)).toEqual([]);
  await expect(c).not.toContainText(/Applying|Checking/);
  await expect(page.getByTestId("health-setup")).toHaveCount(0);          // no nested duplicate card
  await expect(page.getByTestId("health-setup-open")).toHaveCount(0);     // no "step by step" link
  // v2.113.0: the wording pass (Architect 9 Dec 13:05) makes the card taller than one 360×780 screen, so this checks what the
  // 21:50 rule protects: no hidden or collapsed panels (each step's text and button is on show) and no sideways scrolling.
  for (const n of [1, 2, 3, 4]) await expect(c.getByTestId("conn-step-" + n)).toBeVisible();
  await expect(c.getByTestId("conn-apply")).toBeVisible();
  const box = await c.boundingBox(); expect(box.width).toBeLessThanOrEqual(360);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await c.scrollIntoViewIfNeeded(); await c.screenshot({ path: SHOTS + "granted-360.png" });
});

test("not granted: Allow Lifecare opens the permission screen for the chosen items only → ✓ allowed → Apply → ✓ Connected", async ({ page }) => {
  await capacitorPhone(page, { granted: [], grantOnAsk: ["steps"] });
  const c = await connections(page);
  await expect(c.getByTestId("conn-done-1")).toHaveText("✓");
  await expect(c.getByTestId("conn-done-2")).toHaveText("2");
  await expect(c.getByTestId("conn-tick-steps")).not.toBeChecked();
  await c.getByTestId("conn-tick-steps").check();
  await expect(c.getByTestId("conn-not-allowed")).toContainText("Not allowed yet: Steps");
  await c.scrollIntoViewIfNeeded(); await c.screenshot({ path: SHOTS + "not-granted-360.png" });
  await c.getByTestId("conn-allow").click();
  await expect(c.getByTestId("conn-allowed")).toContainText("Allowed: Lifecare Companion can read Steps");
  expect(await page.evaluate(() => window.__hc.asked)).toEqual(["steps"]);
  await c.getByTestId("conn-apply").click();
  await expect(c.getByTestId("conn-result-steps")).toContainText("✓ Connected · last reading");
  await expect(c.getByTestId("conn-done-4")).toHaveText("✓");
});

test("partly granted: Steps allowed, weigh-ins not → step 2 names what's missing; Apply reads steps and says weigh-ins aren't allowed, with the fix", async ({ page }) => {
  await capacitorPhone(page, { granted: ["steps"] });
  const c = await connections(page);
  await expect(c.getByTestId("conn-tick-steps")).toBeChecked();
  await expect(c.getByTestId("conn-tick-weighins")).not.toBeChecked();
  await c.getByTestId("conn-tick-weighins").check();
  await expect(c.getByTestId("conn-not-allowed")).toContainText("Not allowed yet: Weight and Body fat");
  await c.getByTestId("conn-apply").click();
  await expect(c.getByTestId("conn-result-steps")).toContainText("✓ Connected");
  await expect(c.getByTestId("conn-result-weighins")).toContainText("✗ Not allowed in Health Connect yet. Do step 2, or open Health Connect → App permissions → Lifecare Companion.");
  await expect(c.getByTestId("conn-done-4")).toHaveText("4");
  await c.scrollIntoViewIfNeeded(); await c.screenshot({ path: SHOTS + "partly-360.png" });
});

test("timeout: the permission screen never answers → after 20 s (1.5 s here) a red reason, Details open, Open Health Connect settings; the button comes back", async ({ page }) => {
  await capacitorPhone(page, { granted: [], hang: true });
  const c = await connections(page);
  await c.getByTestId("conn-tick-steps").check();
  await c.getByTestId("conn-allow").click();
  await expect(c.getByTestId("conn-allow")).toHaveText("Waiting for Health Connect…");
  const err = c.getByTestId("conn-error");
  await expect(err).toContainText("Health Connect didn't answer within 2 seconds, so Steps isn't allowed yet.", { timeout: 5000 });
  await expect(err.getByTestId("conn-error-open-hc")).toBeVisible();
  await expect(c.getByTestId("conn-allow")).toHaveText("Allow");
  await expect(c.getByTestId("conn-details")).toBeVisible();
  await expect(c.getByTestId("conn-details")).toContainText("permission screen: no answer after 2 s (requestAuthorization)");
  await expect(c.getByTestId("conn-details")).toContainText("Allowed now: nothing");
  await expect(c.getByTestId("conn-tick-steps")).toBeChecked();            // ticks don't clear themselves
  await err.getByTestId("conn-error-open-hc").click();
  expect(await page.evaluate(() => window.__hc.opened)).toBe(1);
  await c.scrollIntoViewIfNeeded(); await c.screenshot({ path: SHOTS + "timeout-360.png" });
});

test("Health Connect missing: step 1 says so with Get Health Connect; Apply says to do step 1", async ({ page }) => {
  await capacitorPhone(page, { missing: true });
  const c = await connections(page);
  await expect(c.getByTestId("conn-hc-missing")).toContainText("Health Connect isn't on this phone.");
  await expect(c.getByTestId("conn-hc-get")).toHaveAttribute("href", "https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata");
  await expect(c.getByTestId("conn-done-1")).toHaveText("1");
  await expect(c.getByTestId("conn-allow")).toHaveCount(0);
  await c.getByTestId("conn-tick-steps").check();
  await c.getByTestId("conn-apply").click();
  await expect(c.getByTestId("conn-msg")).toContainText("isn't ready on this phone: see step 1");
  await expect(c.getByTestId("conn-details")).toContainText("Health Connect is unavailable on this device.");
  await c.scrollIntoViewIfNeeded(); await c.screenshot({ path: SHOTS + "hc-missing-360.png" });
});

test("the ticks are saved on this phone: they survive a reload even when nothing is allowed; coming back from Health Connect checks again", async ({ page }) => {
  await capacitorPhone(page, { granted: [] });
  let c = await connections(page);
  await c.getByTestId("conn-tick-steps").check(); await c.getByTestId("conn-tick-weighins").check();
  await page.reload();
  await page.locator('button[title="Settings"]').first().click();
  c = page.getByTestId("connections"); await c.scrollIntoViewIfNeeded();
  await expect(c.getByTestId("conn-tick-steps")).toBeChecked();
  await expect(c.getByTestId("conn-tick-weighins")).toBeChecked();
  await expect(c.getByTestId("conn-not-allowed")).toBeVisible();
  // JC allows everything by hand in Health Connect, then comes back to the app
  await page.evaluate(() => { window.__hc.granted.push("steps", "weight", "bodyFat"); document.dispatchEvent(new Event("visibilitychange")); });
  await expect(c.getByTestId("conn-allowed")).toContainText("Allowed: Lifecare Companion can read");
});

test("checkAuthorization never answers → step 2 says Health Connect didn't say, with the reason in Details (never 'Checking…' for ever)", async ({ page }) => {
  await capacitorPhone(page, { checkHang: true });
  const c = await connections(page);
  await expect(c.getByTestId("conn-not-allowed")).toContainText("didn't say what's allowed (no answer after 8 s (checkAuthorization))", { timeout: 12000 });
  await expect(c.getByTestId("conn-allow")).toBeVisible();
});

test("web: one line, no steps", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await openApp(page);
  await page.locator('button[title="Settings"]').first().click();
  const c = page.getByTestId("connections");
  await expect(c.getByTestId("connections-web")).toHaveText("📱 Connect steps and weigh-ins in the Lifecare phone app.");
  await expect(c.getByTestId("conn-step-1")).toHaveCount(0);
});
