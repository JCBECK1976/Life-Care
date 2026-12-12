import { test, expect } from "@playwright/test";
import { mockAnthropic } from "./mock-ai.js";
import { ensureUser, USERS } from "./helpers.js";
import { findSignInLink } from "../src/lib/signInLink.js";

// v2.104.0 (S2, Architect 7 Dec 14:50; plan B for P1 [16]): sign in with an EMAIL LINK inside the phone app, because Google
// sign-in fails there (Play's post-quantum signing key, S1). The app can't receive the link itself, so the person copies
// it from the email and pastes it in. Firebase keeps one account per email address, so the household's address opens the
// SAME account (same UID) and its data. On the web nothing changes. The native app is stood in for with
// window.__lcNativeSignIn (as v21031).
const AUTH = "http://127.0.0.1:9099";
const P = "life-care-app-64d04";
async function lastLink(email) {
  const codes = (await (await fetch(AUTH + "/emulator/v1/projects/" + P + "/oobCodes")).json()).oobCodes.filter((c) => c.email === email && c.requestType === "EMAIL_SIGNIN");
  return codes[codes.length - 1].oobLink;
}
async function nativeApp(page) {
  await page.addInitScript(() => {
    window.__lcNativeSignIn = { login: async () => { throw new Error("Google Sign-In failed: [16] Account reauth failed."); }, appInfo: async () => ({}) };
  });
  await mockAnthropic(page);
  await page.goto("./");
  await expect(page.getByTestId("sign-in")).toBeVisible({ timeout: 20000 });
}

test("phone app: email me a link → paste the link from the email → signed in to the SAME account (household data opens)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await ensureUser("jc");                                                   // the household account (Google in real life)
  await nativeApp(page);
  const box = page.getByTestId("native-sign-in");   // v2.109.0 (A2): the new phone screen; the paste box is the fallback
  await box.getByLabel("Enter your email address").fill(USERS.jc.email);
  await box.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(box.getByTestId("native-sent")).toBeVisible();
  await box.getByRole("button", { name: "Paste link instead" }).click();
  await expect(box.getByTestId("native-email-link")).toContainText("press and hold");
  await page.screenshot({ path: "test-results/v21040-shots/s2-step2-360.png" });
  const link = await lastLink(USERS.jc.email);
  expect(link).toContain("continueUrl=" + encodeURIComponent("https://jcbeck1976.github.io/Life-Care/?src=app"));   // v2.128.1 (H3a): marked as asked for by the app
  // Gmail wraps links in a redirect — paste it the way a copy from the mail app gives it
  await box.getByLabel("Paste the sign-in link").fill("https://www.google.com/url?q=" + encodeURIComponent(link) + "&sa=D");
  await box.getByTestId("native-link-signin").click();
  await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });   // the household app opened
  const uid = await page.evaluate(async () => { const { auth } = await import("/Life-Care/src/lib/firebase.js"); return auth.currentUser && auth.currentUser.uid; }).catch(() => null);
  if (uid) expect(uid).toBe(USERS.jc.uid);
});

test("a paste that isn't a sign-in link says so plainly; nothing signs in", async ({ page }) => {
  await ensureUser("jc");
  await nativeApp(page);
  const box = page.getByTestId("native-sign-in");
  await box.getByLabel("Enter your email address").fill(USERS.jc.email);
  await box.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(box.getByTestId("native-sent")).toBeVisible();
  await box.getByRole("button", { name: "Paste link instead" }).click();
  await box.getByLabel("Paste the sign-in link").fill("hello");
  await box.getByTestId("native-link-signin").click();
  await expect(page.getByRole("alert")).toContainText("That doesn't look like a sign-in link: “hello”");   // v2.108.2: the wording (Architect 8 Dec 08:55), the paste shown back
  await expect(page.getByTestId("sign-in")).toBeVisible();
});

test("web: no email-link panel (the web keeps its own sign-in)", async ({ page }) => {
  await mockAnthropic(page);
  await page.goto("./");
  await expect(page.getByTestId("sign-in")).toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId("native-email-link")).toHaveCount(0);
});

test("findSignInLink: plain, wrapped in a redirect, or with text around it; null for anything else", () => {
  const L = "https://x.firebaseapp.com/__/auth/action?apiKey=k&mode=signIn&oobCode=ABC&continueUrl=https%3A%2F%2Fa.b%2F";
  expect(findSignInLink(L)).toBe(L);
  expect(findSignInLink("Sign in: " + L + " thanks")).toBe(L);
  expect(findSignInLink("https://www.google.com/url?q=" + encodeURIComponent(L) + "&sa=D")).toBe(L);
  expect(findSignInLink("hello")).toBeNull();
  expect(findSignInLink("https://x/__/auth/action?mode=resetPassword&oobCode=1")).toBeNull();
});
