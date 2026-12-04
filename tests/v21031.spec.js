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

test("a native sign-in failure shows 'Details': package, signing SHA-1, web client ID (masked), the flow and the error", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await nativeFailing(page);
  await page.getByTestId("sign-in").getByRole("button", { name: /with Google/ }).click();
  await expect(page.getByRole("alert")).toContainText("[16] Account reauth failed.");
  const d = page.getByTestId("signin-details");
  await expect(d).toBeVisible();
  await d.locator("summary").click();
  await expect(d.getByTestId("signin-detail-package")).toHaveText(INFO.package);
  await expect(d.getByTestId("signin-detail-signing-sha-1")).toHaveText(INFO.signingSha1);
  await expect(d.getByTestId("signin-detail-app-version")).toHaveText("2.103.1 (1004)");
  await expect(d.getByTestId("signin-detail-web-client-id")).toBeVisible();
  await expect(d.getByTestId("signin-detail-google-flow")).toHaveText("standard · filterByAuthorizedAccounts false · autoSelectEnabled false");
  await expect(d.getByTestId("signin-detail-error")).toHaveText("[16] Account reauth failed.");
  await page.screenshot({ path: "test-results/v21031-shots/p1-details-360.png" });
  const calls = await page.evaluate(() => window.__lcLoginCalls);
  expect(calls).toEqual([{ provider: "google", options: { style: "standard", filterByAuthorizedAccounts: false, autoSelectEnabled: false } }]);
});

test("'Try the other Google sign-in' uses the bottom-sheet flow with the options explicit", async ({ page }) => {
  await nativeFailing(page);
  await page.getByTestId("sign-in").getByRole("button", { name: /with Google/ }).click();
  const d = page.getByTestId("signin-details");
  await d.locator("summary").click();
  await d.getByTestId("signin-try-bottom").click();
  await expect(page.getByTestId("signin-details").getByTestId("signin-detail-google-flow")).toHaveText("bottom · filterByAuthorizedAccounts false · autoSelectEnabled false");
  const calls = await page.evaluate(() => window.__lcLoginCalls);
  expect(calls[1]).toEqual({ provider: "google", options: { style: "bottom", filterByAuthorizedAccounts: false, autoSelectEnabled: false } });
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
