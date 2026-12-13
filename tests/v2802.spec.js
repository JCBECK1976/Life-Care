import { test, expect } from "@playwright/test";
import { openApp, ensureUser, USERS } from "./helpers.js";

// v2.80.2 (F2, Architect 1 Dec 23:45): sign out → Look around → back → sign in must land the HOUSEHOLD account in the
// household data, with /build/'s switches (useAccounts + useLookAround on). A different Google account must not be a
// dead end: the screen says which account is signed in and offers "Use a different account" (back to the account picker).
const BUILD_FLAGS = () => localStorage.setItem("lc_flags", JSON.stringify({ useLookAround: true, useAccounts: true }));
const signInAs = (page, who) => page.evaluate(([e, pw]) => window.__lcTestSignIn(e, pw), [USERS[who].email, USERS[who].password]);

async function signOutThenLookAround(page) {
  await page.getByRole("button", { name: /Settings/ }).first().click();
  await page.getByTestId("account-card").getByRole("button", { name: "Sign out", exact: true }).click();
  await page.getByTestId("look-around").click();
  await expect(page.getByTestId("look-around-bar")).toBeVisible();
  await page.getByTestId("header-signin").click();                         // the header's "Sign in / Sign up"
  await expect(page.getByTestId("sign-in")).toBeVisible();
}

test("household account: sign out → Look around → Sign in → the household data (not the personal-account screen)", async ({ page }) => {
  await page.addInitScript(BUILD_FLAGS);
  const { errors } = await openApp(page);
  await signOutThenLookAround(page);
  await signInAs(page, "jc");
  await expect(page.getByTestId("access-denied")).toHaveCount(0);
  await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId("header-name")).toHaveText("JC");
  expect(await page.evaluate(() => window._lcIndividual)).toBeNull();     // household routing, never a personal store
  await page.screenshot({ path: "test-results/v2802-shots/f2-household-after-signin.png" });
  expect(errors).toEqual([]);
});

// The emulator's rules already allow personal stores (next rules), so the LIVE situation — the live rules lock everything to
// the household UID — is reproduced with personal accounts off: the household data refuses the other account.
test("another Google account while personal accounts are off: says which account, offers 'Use a different account' (no dead end)", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("lc_flags", JSON.stringify({ useLookAround: true })));
  await openApp(page);
  await ensureUser("other");
  await signOutThenLookAround(page);
  await signInAs(page, "other");
  const d = page.getByTestId("access-denied");
  await expect(d).toBeVisible();
  await expect(d.getByTestId("denied-account")).toHaveText("Signed in as o***@e***.com");      // masked, never in full
  await expect(d.getByTestId("denied-account")).not.toContainText(USERS.other.email);
  await expect(d).toContainText("isn't the email your household uses for Lifecare");   // v2.125.0 (H4)
  await page.screenshot({ path: "test-results/v2802-shots/f2-other-account.png" });
  await d.getByTestId("denied-switch").click();                           // signs out → the sign-in screen again
  await expect(page.getByTestId("sign-in")).toBeVisible();
  await signInAs(page, "jc");
  await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
});
