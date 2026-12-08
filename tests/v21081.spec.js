import { test, expect } from "@playwright/test";
import { mockAnthropic } from "./mock-ai.js";
import { ensureUser, USERS } from "./helpers.js";

// v2.108.1 (P1, Architect 7 Dec 22:50): in the phone app, "Sign in" with a pasted email link did NOTHING visible on JC's
// phone. Every failure must show a visible error right by the Sign in button, with a Details box (the Firebase error code,
// whether the paste is a sign-in link, the email used, when the newest link was sent, the auth domain). No silent failures:
// a sign-in that never answers times out with an error; the "paste the link" step survives the app being reloaded (Android
// may restart the app while you're in the mail app) and warns that only the NEWEST email's link works.
const AUTH = "http://127.0.0.1:9099";
const P = "life-care-app-64d04";
async function lastLink(email) {
  const codes = (await (await fetch(AUTH + "/emulator/v1/projects/" + P + "/oobCodes")).json()).oobCodes.filter((c) => c.email === email && c.requestType === "EMAIL_SIGNIN");
  return codes[codes.length - 1].oobLink;
}
async function nativeApp(page, phone) {
  await page.setViewportSize(phone ? { width: 360, height: 420 } : { width: 360, height: 800 });   // 420: a phone with the keyboard up
  await page.addInitScript(() => {
    window.__lcNativeSignIn = { login: async () => { throw new Error("Google Sign-In failed: [16] Account reauth failed."); }, appInfo: async () => ({}) };
  });
  await mockAnthropic(page);
  await page.goto("./");
  await expect(page.getByTestId("sign-in")).toBeVisible({ timeout: 20000 });
}
async function send(page) {   // v2.109.0 (A2): the new phone screen → "Paste link instead" (the fallback)
  const scr = page.getByTestId("native-sign-in");
  await scr.getByLabel("Enter your email address").fill(USERS.jc.email);
  await scr.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(scr.getByTestId("native-sent")).toBeVisible();
  await scr.getByRole("button", { name: "Paste link instead" }).click();
  await expect(scr.getByLabel("Paste the sign-in link")).toBeVisible();
  return scr;
}
const inView = (loc) => loc.evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; });

test("a used or old link: a visible error right under Sign in, with Details (code, it IS a sign-in link, the email, the auth domain)", async ({ page }) => {
  await ensureUser("jc");
  await nativeApp(page, true);
  const box = await send(page);
  const bad = (await lastLink(USERS.jc.email)).replace(/oobCode=[^&]+/, "oobCode=expired-code-123");
  await box.getByLabel("Paste the sign-in link").fill(bad);
  await box.getByLabel("Paste the sign-in link").focus();
  await box.getByTestId("native-link-signin").click();
  const err = box.getByTestId("native-link-error");
  await expect(err).toContainText("Sign-in didn't work");
  await expect(err).toContainText("newest email");                                  // what to do about an old link
  expect(await inView(err)).toBe(true);                                             // visible where the person is looking
  await box.getByTestId("native-link-details").locator("summary").click();
  const d = box.getByTestId("native-link-details");
  await expect(d).toContainText("auth/invalid-action-code");
  await expect(d.getByTestId("link-detail-sign-in-link")).toHaveText("yes");
  await expect(d.getByTestId("link-detail-email-used")).toHaveText(USERS.jc.email);
  await expect(d.getByTestId("link-detail-auth-domain")).toHaveText("life-care-app-64d04.firebaseapp.com");
  await expect(d.getByTestId("link-detail-links-sent")).toContainText("1");
  await expect(page.getByTestId("sign-in")).toBeVisible();
  await page.screenshot({ path: "test-results/v21081-shots/p1-old-link-error-360.png", fullPage: true });
});

test("a paste that isn't a sign-in link: the error and Details say 'Sign-in link: no'", async ({ page }) => {
  await ensureUser("jc");
  await nativeApp(page, true);
  const box = await send(page);
  await box.getByLabel("Paste the sign-in link").fill("https://example.com/hello");
  await box.getByTestId("native-link-signin").click();
  await expect(box.getByTestId("native-link-error")).toContainText("That doesn't look like a sign-in link");
  expect(await inView(box.getByTestId("native-link-error"))).toBe(true);
  await box.getByTestId("native-link-details").locator("summary").click();
  await expect(box.getByTestId("link-detail-sign-in-link")).toHaveText("no");
});

test("no answer from Firebase: after the time limit, a visible error (never a silent wait)", async ({ page }) => {
  await ensureUser("jc");
  await page.addInitScript(() => { window.__lcLinkTimeoutMs = 1500; });
  await nativeApp(page, true);
  const box = await send(page);
  await page.evaluate(async () => { const { auth } = await import("/Life-Care/src/lib/firebase.js"); auth.signInWithEmailLink = () => new Promise(() => {}); });
  await box.getByLabel("Paste the sign-in link").fill(await lastLink(USERS.jc.email));
  await box.getByTestId("native-link-signin").click();
  await expect(box.getByTestId("native-link-signin")).toHaveText(/Signing in/);
  await expect(box.getByTestId("native-link-error")).toContainText("No answer", { timeout: 5000 });
  await expect(box.getByTestId("native-link-signin")).toBeEnabled();
  await box.getByTestId("native-link-details").locator("summary").click();
  await expect(box.getByTestId("link-detail-error-code")).toHaveText("timeout");
});

test("the paste step survives the app reloading (Android restarts it while you're in the mail app); then signs in", async ({ page }) => {
  await ensureUser("jc");
  await nativeApp(page, false);
  await send(page);
  await page.reload();
  await expect(page.getByTestId("sign-in")).toBeVisible({ timeout: 20000 });
  const box = page.getByTestId("native-sign-in");   // v2.109.0: the "Check your email" state comes back
  await expect(box.getByTestId("native-sent")).toContainText(USERS.jc.email);
  await expect(box).toContainText("Only the newest email's link works");
  await box.getByRole("button", { name: "Paste link instead" }).click();
  await box.getByLabel("Paste the sign-in link").fill(await lastLink(USERS.jc.email));
  await box.getByTestId("native-link-signin").click();
  await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  const uid = await page.evaluate(async () => { const { auth } = await import("/Life-Care/src/lib/firebase.js"); return auth.currentUser && auth.currentUser.uid; });
  expect(uid).toBe(USERS.jc.uid);
});
