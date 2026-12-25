import { test, expect } from "@playwright/test";
import { execSync } from "node:child_process";
import { gotoSignedIn } from "./helpers.js";

// v2.154.0 (SEC-LOCK2, Architect 24 Dec 09:10): with "Lock the app" on for this phone, the app switcher (recent apps)
// shows no preview: the app asks the native plugin setRecentsPreview({ hidden: true }) at every start (Android 13+
// applies it; the setting belongs to the activity, so it must be set again each start) and { hidden: false } once
// the lock is turned off. The go-live switch off means no hiding either. No FLAG_SECURE (own screenshots keep working).
const NS = "?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const put = (p, v) => fetch("http://127.0.0.1:9000/" + p + ".json" + NS, { method: "PUT", headers: H, body: JSON.stringify(v) });
test.afterEach(async () => { await put("platform/publicFlags", null); });

/** A phone stand-in that records every setRecentsPreview call; "Lock the app" on for this phone when lockOn. */
async function phone(page, lockOn) {
  await page.addInitScript((on) => {
    if (!sessionStorage.getItem("lockSet")) { localStorage.setItem("lc_app_lock", JSON.stringify({ on, minutes: 5 })); sessionStorage.setItem("lockSet", "1"); }
    window.__recents = [];
    window.__lcAppLock = {
      isAvailable: async () => ({ available: true, biometry: "fingerprint", reason: "" }),
      authenticate: async () => ({ ok: true }),
      setRecentsPreview: async ({ hidden }) => { window.__recents.push(hidden); return { applied: true, hidden }; },
    };
  }, lockOn);
}
async function start(page) { execSync("node scripts/seed-emulator.mjs", { stdio: "ignore" }); await gotoSignedIn(page); }
const calls = (page) => page.evaluate(() => window.__recents);

test("lock on → no app-switcher preview from the start; turning the lock off shows the preview again", async ({ page }) => {
  await put("platform/publicFlags", { useAppLock: true });
  await phone(page, true);
  await start(page);
  await expect.poll(() => calls(page), { timeout: 20000 }).toContain(true);
  expect((await calls(page))[0], "first call at start hides the preview").toBe(true);
  await page.locator('button[title="Settings"]').first().click({ timeout: 30000 });
  const toggle = page.getByTestId("app-lock-toggle");
  await expect(toggle).toBeChecked();
  await toggle.uncheck();
  await expect.poll(async () => (await calls(page)).slice(-1)[0]).toBe(false);
  await toggle.check();                                   // the phone confirms it's you, then the lock is on again
  await expect.poll(async () => (await calls(page)).slice(-1)[0]).toBe(true);
});

test("switch off for everyone → the preview is never hidden, even with 'Lock the app' saved on", async ({ page }) => {
  await put("platform/publicFlags", { useAppLock: false });
  await phone(page, true);
  await start(page);
  await expect(page.locator('button[title="Settings"]').first()).toBeVisible({ timeout: 30000 });
  await expect.poll(() => calls(page)).not.toEqual([]);
  expect(await calls(page)).not.toContain(true);
});

test("no lock on this phone → the preview stays (hidden: false)", async ({ page }) => {
  await put("platform/publicFlags", { useAppLock: true });
  await phone(page, false);
  await start(page);
  await expect(page.locator('button[title="Settings"]').first()).toBeVisible({ timeout: 30000 });
  await expect.poll(() => calls(page)).not.toEqual([]);
  expect(await calls(page)).not.toContain(true);
});

// v2.154.6 (Architect 24 Dec 21:30, nit): the switch read answers only after the 3 s start-up wait. The app starts
// without the switch, then, when the read arrives, the preview setting is applied again with the real value.
test("switch arriving late: the preview setting is applied again when the read settles", async ({ page }) => {
  await put("platform/publicFlags", { useAppLock: true });
  await page.routeWebSocket(/127\.0\.0\.1:9000/, (ws) => {
    const server = ws.connectToServer();
    ws.onMessage((m) => { if (typeof m === "string" && m.includes('"p":"/platform/publicFlags"')) { setTimeout(() => server.send(m), 5000); return; } server.send(m); });
  });
  await phone(page, true);
  await start(page);
  await expect.poll(() => calls(page), { timeout: 15000 }).toContain(true);   // the late read re-applied it…
  const c = await calls(page);
  expect(c[0]).toBe(false);                               // …after starting without the switch (no last value on this phone)
  await put("platform/publicFlags", null);
});
