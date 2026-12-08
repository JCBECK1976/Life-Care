import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { mockAnthropic } from "./mock-ai.js";
import * as native from "../src/lib/native.js";

// v2.103.1 (P1 [16], Architect 3 Dec 22:50): native Google sign-in fails on JC's phone with "[16] Account reauth failed".
// Step 1: after a native sign-in failure the sign-in screen shows a "Details" expander with what Google checks — the
// RUNNING app's package and signing SHA-1 (native LcAppInfo), the web client ID this build uses (masked), the flow tried
// and the error — for JC to screenshot. Step 4: "Try the other Google sign-in" uses the plugin's bottom-sheet flow, and
// both flows pass filterByAuthorizedAccounts:false + autoSelectEnabled:false explicitly. The native plugins are stood in
// for with window.__lcNativeSignIn (never set in the app).
const INFO = { package: "com.companionappsstudio.lifecare", signingSha1: "BB:F3:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11", versionName: "2.103.1", versionCode: 1004, sdk: 35 };

async function nativeFailing(page) {
  await page.addInitScript((info) => {
    window.__lcLoginCalls = [];
    window.__lcNativeSignIn = {
      login: async (o) => { window.__lcLoginCalls.push(o); const e = new Error("[16] Account reauth failed."); e.code = "UNKNOWN"; throw e; },
      appInfo: async () => info,
    };
  }, INFO);
  await mockAnthropic(page);
  await page.goto("./");
  await expect(page.getByTestId("sign-in")).toBeVisible({ timeout: 20000 });
}

// v2.109.0 (A1, Architect 8 Dec 09:40): the phone app no longer OFFERS Google sign-in (parked: Play's quantum-ready signing
// key isn't accepted by Google Sign-In). The parked code stays tested directly, so it's ready when it can come back.
test("the phone app offers no Google sign-in (A1); the parked native Google code still reports Details and the flow", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await nativeFailing(page);
  await expect(page.getByTestId("native-sign-in")).toBeVisible();
  await expect(page.getByRole("button", { name: /google/i })).toHaveCount(0);
  const r = await page.evaluate(async () => {
    const n = await import("/Life-Care/src/lib/native.js");
    const { default: firebase, auth } = await import("/Life-Care/src/lib/firebase.js");
    let err = null; try { await n.nativeGoogleSignIn(firebase, auth, "standard"); } catch (e) { err = e; }
    const rows = await n.signInDetails(err);
    return Object.fromEntries(rows);
  });
  expect(r["Package"]).toBe(INFO.package);
  expect(r["Signing SHA-1"]).toBe(INFO.signingSha1);
  expect(r["App version"]).toBe("2.103.1 (1004)");
  expect(r["Google flow"]).toBe("standard · filterByAuthorizedAccounts false · autoSelectEnabled false");
  expect(r["Error"]).toBe("[16] Account reauth failed.");
  const calls = await page.evaluate(() => window.__lcLoginCalls);
  expect(calls).toEqual([{ provider: "google", options: { style: "standard", filterByAuthorizedAccounts: false, autoSelectEnabled: false } }]);
});

test("the parked 'other Google sign-in' (bottom sheet) passes the options explicitly", async ({ page }) => {
  await nativeFailing(page);
  await page.evaluate(async () => {
    const n = await import("/Life-Care/src/lib/native.js");
    const { default: firebase, auth } = await import("/Life-Care/src/lib/firebase.js");
    try { await n.nativeGoogleSignIn(firebase, auth, "bottom"); } catch (e) { /* expected: the stand-in fails */ }
  });
  const calls = await page.evaluate(() => window.__lcLoginCalls);
  expect(calls[0]).toEqual({ provider: "google", options: { style: "bottom", filterByAuthorizedAccounts: false, autoSelectEnabled: false } });
});

test("web: the sign-in screen has no Details (the browser sign-in is unchanged)", async ({ page }) => {
  await mockAnthropic(page);
  await page.goto("./");
  await expect(page.getByTestId("sign-in")).toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId("signin-details")).toHaveCount(0);
});

test("the web client ID is shown masked (start and end only); the native app registers LcAppInfo", () => {
  expect(native.maskClientId("464885753789-ptotabcdefghijklmnop.apps.googleusercontent.com")).toBe("464885753789-ptot….apps.googleusercontent.com");
  expect(native.maskClientId("")).toBe("(not set)");
  const main = fs.readFileSync("android/app/src/main/java/com/companionappsstudio/lifecare/MainActivity.java", "utf8");
  expect(main).toMatch(/registerPlugin\(LcAppInfoPlugin\.class\)/);
  const plugin = fs.readFileSync("android/app/src/main/java/com/companionappsstudio/lifecare/LcAppInfoPlugin.java", "utf8");
  expect(plugin).toMatch(/@CapacitorPlugin\(name = "LcAppInfo"\)/);
});
