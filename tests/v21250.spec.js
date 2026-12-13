import { test, expect } from "@playwright/test";
import { openApp, ensureUser, USERS, mockAnthropic } from "./helpers.js";

// v2.125.0 (H4, Architect 11 Dec 23:15; evidence docs/support/TESTER_INSTALL_AND_HEALTH_CONNECT_LOG_2026-12-11.md §2): the
// tester typed her own Gmail and got "This account isn't your household account", with nothing saying which email to use.
// While personal accounts are off (prod: the one household account), the sign-in screens say "Use the email your household
// uses for Lifecare." and a refusal says the same in plain words, with ONE button to try again.
const HINT = "Use the email your household uses for Lifecare.";
const signInAs = (page, who) => page.evaluate(([e, pw]) => window.__lcTestSignIn(e, pw), [USERS[who].email, USERS[who].password]);

test("H4: the phone app's sign-in screen says which email to use (personal accounts off)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => { window.__lcNativeSignIn = { login: async () => { throw new Error("no Google"); }, appInfo: async () => ({}) }; });
  await mockAnthropic(page);
  await page.goto("./");
  const scr = page.getByTestId("native-sign-in");
  await expect(scr).toBeVisible({ timeout: 20000 });
  await expect(scr.getByTestId("household-email-hint")).toHaveText(HINT);
  await page.screenshot({ path: "test-results/v21250-shots/h4-phone-sign-in-360.png" });
});

test("H4: the website's sign-in screen says it too; not when personal accounts are on", async ({ browser }) => {
  for (const [flags, shown] of [[{}, true], [{ useAccounts: true }, false]]) {
    const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
    await page.addInitScript((f) => localStorage.setItem("lc_flags", JSON.stringify(f)), flags);
    await mockAnthropic(page);
    await page.goto("./");
    await expect(page.getByTestId("sign-in")).toBeVisible({ timeout: 20000 });
    await expect(page.getByTestId("household-email-hint")).toHaveCount(shown ? 1 : 0);
    if (shown) await expect(page.getByTestId("household-email-hint")).toHaveText(HINT);
    await page.close();
  }
});

test("H4: another account → plain words, which email to use, ONE button 'Try again' → back to sign-in", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => localStorage.setItem("lc_flags", JSON.stringify({ useLookAround: true })));
  const { errors } = await openApp(page);
  await ensureUser("other");
  await page.getByRole("button", { name: /Settings/ }).first().click();
  await page.getByTestId("account-card").getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page.getByTestId("sign-in")).toBeVisible();
  await signInAs(page, "other");
  const d = page.getByTestId("access-denied");
  await expect(d).toBeVisible();
  await expect(d.getByRole("alert")).toHaveText("This isn't the email your household uses for Lifecare.");
  await expect(d.getByTestId("denied-account")).toHaveText("Signed in as o***@e***.com");
  await expect(d.getByTestId("household-email-hint")).toHaveText(HINT);
  await expect(d.getByRole("button")).toHaveCount(1);
  await expect(d.getByRole("button")).toHaveText("Try again");
  await page.screenshot({ path: "test-results/v21250-shots/h4-refusal-360.png" });
  await d.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByTestId("sign-in")).toBeVisible();
  expect(errors).toEqual([]);
});
