import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";
import { firstName } from "../src/lib/firstName.js";

// v2.75.0 (Architect 1 Dec 09:05, header change APPROVED): under the cog — signed in: the account's first name (prod:
// in the pill spot; beta/build: next to the BETA/BUILD pill); Look around (signed out): "Sign in / Sign up".
test("first name: the first word of the account name, nothing without one", () => {
  expect(firstName({ displayName: "JC Tester" })).toBe("JC");
  expect(firstName({ displayName: "  Becks  " })).toBe("Becks");
  expect(firstName({ displayName: null, email: "someone@example.com" })).toBe("");   // never from the email address
  expect(firstName(null)).toBe("");
});

test("signed in: the first name sits under the cog", async ({ page }) => {
  await openApp(page);
  await expect(page.getByTestId("header-name")).toHaveText("JC");
});

test("Look around: 'Sign in / Sign up' under the cog goes back to the sign-in screen", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("lc_flags", JSON.stringify({ useLookAround: true })));
  await page.goto("./");
  await page.getByTestId("sign-in").waitFor({ timeout: 20000 });
  await page.getByTestId("look-around").click();
  await expect(page.getByTestId("header-name")).toHaveCount(0);
  await page.getByTestId("header-signin").click();
  await expect(page.getByTestId("sign-in")).toBeVisible();
});
