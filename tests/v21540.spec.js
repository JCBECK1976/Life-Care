import { test, expect } from "@playwright/test";
import { execSync } from "node:child_process";
import { openApp, gotoSignedIn } from "./helpers.js";

// v2.154.0 (SEC-LOCK, Architect 23 Dec 14:15; JC agrees): app lock for the pilot, behind its own go-live switch.
// 1. The go-live switches get "App lock + Sign out everywhere" (useAppLock, last): an everyone-switch like the others.
// 2. With the switch on for everyone, a phone with no local flags gets the lock (the person still turns it on per phone).
// 3. SECURITY: the switch is read from the server at start-up (the app waits at most 3 s). When that read fails or is
//    slow, the phone uses the last value it read, so the lock can't be skipped that way. Switching it off on the server still turns it off
//    (the rollback) the next time the phone reads it.
const NS = "?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const put = (p, v) => fetch("http://127.0.0.1:9000/" + p + ".json" + NS, { method: "PUT", headers: H, body: JSON.stringify(v) });
const get = async (p) => (await fetch("http://127.0.0.1:9000/" + p + ".json" + NS, { headers: H })).json();
test.afterEach(async () => { await put("platform/publicFlags", null); await put("platform/admins/test-uid-jc", null); });

/** A phone stand-in (the dev server's window.__lcAppLock), the lock turned on for THIS phone, and no local flags. */
async function phoneWithLockOn(page) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("lockSet")) { localStorage.setItem("lc_app_lock", JSON.stringify({ on: true, minutes: 5 })); sessionStorage.setItem("lockSet", "1"); }
    window.__prompts = [];
    window.__lcAppLock = {
      isAvailable: async () => ({ available: true, biometry: "fingerprint", reason: "" }),
      authenticate: async ({ reason }) => { window.__prompts.push(reason); return { ok: sessionStorage.getItem("deny") !== "1" }; },
    };
  });
}
/** Fresh data and signed in, without waiting for the screen (the lock hides it). */
async function start(page) { execSync("node scripts/seed-emulator.mjs", { stdio: "ignore" }); await gotoSignedIn(page); }
/** The read of the go-live switches never answers (a slow or failed read: the app gives up after 3 s), while the rest
 *  of the database works, so the app opens with its data. Fully offline the app stays on its loading screen. */
async function switchReadFails(page) {
  await page.routeWebSocket(/127\.0\.0\.1:9000/, (ws) => {
    const server = ws.connectToServer();
    ws.onMessage((m) => { if (typeof m === "string" && m.includes('"p":"/platform/publicFlags"')) return; server.send(m); });
  });
}

test("1: the go-live switches have 'App lock + Sign out everywhere' (useAppLock), last; it flips the everyone-switch", async ({ page }) => {
  await put("platform/admins/test-uid-jc", true);
  await openApp(page, "jc");
  await page.locator('button[title="Settings"]').first().click(); await page.locator('[data-testid="section-loading"]').waitFor({ state: "detached", timeout: 15000 });   // v2.155.0: Settings loads on first open
  const card = page.getByTestId("go-live-switches");
  const labels = (await card.locator("label b").allInnerTexts()).map((l) => l.replace(/^\d+\. /, ""));
  expect(labels[labels.length - 1]).toBe("App lock + Sign out everywhere");
  await card.getByTestId("golive-useAppLock").check();
  await expect(card.getByTestId("golive-msg")).toContainText("✓ On: App lock + Sign out everywhere");
  expect(await get("platform/publicFlags")).toEqual({ useAppLock: true });
  await card.getByTestId("golive-useAppLock").uncheck();
  expect(await get("platform/publicFlags")).toEqual({ useAppLock: false });
});

test("2: switched on for everyone → a phone with no local flags gets 'Lock the app', and locks when it opens", async ({ page }) => {
  await put("platform/publicFlags", { useAppLock: true });
  await phoneWithLockOn(page);
  await page.addInitScript(() => sessionStorage.setItem("deny", "1"));   // the phone's prompt says no: it stays locked
  await start(page);                                                      // the app is hidden under the lock
  await expect(page.getByTestId("app-lock")).toBeVisible({ timeout: 20000 });
  expect(await page.evaluate(() => localStorage.getItem("lc_flags"))).toBeNull();
});

test("3 SECURITY: the switch read fails or is slow → the lock still comes on (the phone remembers the switch it last read)", async ({ page }) => {
  await put("platform/publicFlags", { useAppLock: true });
  await phoneWithLockOn(page);
  await start(page);
  await page.waitForFunction(() => window.__prompts.length > 0, null, { timeout: 20000 });   // online: locked when it opens …
  await expect(page.getByTestId("app-lock")).toHaveCount(0);                                   // … and the phone's prompt unlocked it
  await switchReadFails(page);
  await page.addInitScript(() => sessionStorage.setItem("deny", "1"));
  await page.reload();
  await expect(page.getByTestId("app-lock"), "a failed switch read must not skip the lock").toBeVisible({ timeout: 20000 });
});

test("3b rollback: switched off on the server → the next start (online) has no lock and no 'Lock the app'", async ({ page }) => {
  await put("platform/publicFlags", { useAppLock: true });
  await phoneWithLockOn(page);
  await start(page);
  await page.waitForFunction(() => window.__prompts.length > 0, null, { timeout: 20000 });   // switch on: the lock asked the phone
  await put("platform/publicFlags", { useAppLock: false });
  await page.reload();
  await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId("app-lock")).toHaveCount(0);
  await page.getByRole("button", { name: /Settings/ }).first().click();
  await expect(page.getByTestId("app-lock-settings")).toHaveCount(0);
});
