import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { mockAnthropic } from "./mock-ai.js";
import { ensureUser, USERS } from "./helpers.js";
import { appLinkFor, isAuthAppLink } from "../src/lib/appLink.js";
import { assetLinks } from "../scripts/make-assetlinks.mjs";

const BASE = readFileSync("src/constants/version.js", "utf8").match(/APP_VERSION_BASE = "(v[\d.]+)"/)[1];

// v2.109.0 (Architect 8 Dec 09:40, SIGN-IN REDESIGN, pilot standard):
//  A1 no "Sign in with Google" in the phone app (the website keeps it);
//  A2 a new sign-in screen: logo, "Sign in or create your account", a large email field, ONE primary button "Email me a
//     sign-in link" → "Check your email…" with Resend (cooldown) and "Use a different email"; "👀 Look around first";
//     the app version at the bottom; "Paste link instead" only as a small fallback;
//  A3 tapping the email link OPENS THE APP and signs in (Android App Links on the Firebase auth domain); opened on another
//     device → "Open this link on the phone where you asked for it" (or type the email);
//  A4 signed out (app start and after Sign out) = this screen;  A5 Look around always on this screen.
// The native app is stood in for with window.__lcNativeSignIn (as v21031/v21040); app links via its `appLinks`.
const AUTH = "http://127.0.0.1:9099";
const P = "life-care-app-64d04";
async function lastLink(email) {
  const codes = (await (await fetch(AUTH + "/emulator/v1/projects/" + P + "/oobCodes")).json()).oobCodes.filter((c) => c.email === email && c.requestType === "EMAIL_SIGNIN");
  return codes[codes.length - 1].oobLink;
}
// The real email's link: the action URL on the auth domain, with the same code (what the phone hands the app).
const asReal = (emu) => { const u = new URL(emu); return "https://life-care-app-64d04.firebaseapp.com/__/auth/action" + u.search; };
async function phone(page, opts) {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.addInitScript((o) => {
    window.__lcNativeSignIn = {
      login: async () => { throw new Error("Google must not be offered in the phone app"); },
      appInfo: async () => ({ versionName: "2.109.0", versionCode: 1009 }),
      appLinks: { launchUrl: o && o.launchUrl ? o.launchUrl : null, listen: (cb) => { window.__lcOpenAppLink = cb; return () => {}; } },
    };
  }, opts || {});
  await mockAnthropic(page);
  await page.goto("./");
  await expect(page.getByTestId("native-sign-in")).toBeVisible({ timeout: 20000 });
  return page.getByTestId("native-sign-in");
}
const ask = async (scr) => { await scr.getByLabel("Enter your email address").fill(USERS.jc.email); await scr.getByRole("button", { name: "Email me a sign-in link" }).click(); await expect(scr.getByTestId("native-sent")).toBeVisible(); };
const household = async (page) => {
  await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  return page.evaluate(async () => { const { auth } = await import("/Life-Care/src/lib/firebase.js"); return auth.currentUser && auth.currentUser.uid; });
};

test("A1/A2/A5: the phone's sign-in screen — heading, big email field, one button, Look around, version; no Google", async ({ page }) => {
  await ensureUser("jc");
  const scr = await phone(page);
  await expect(scr.getByRole("heading", { name: "Sign in or create your account" })).toBeVisible();
  await expect(scr.getByLabel("Enter your email address")).toBeVisible();
  await expect(scr.getByRole("button", { name: "Email me a sign-in link" })).toBeVisible();
  await expect(scr.getByRole("button", { name: "👀 Look around first" })).toBeVisible();    // A5: whatever the switches say
  await expect(scr.getByTestId("native-version")).toHaveText(`${BASE} (1009)`);   // the current version, not a fixed one
  await expect(page.getByRole("button", { name: /google/i })).toHaveCount(0);               // A1
  await expect(scr.getByLabel("Paste the sign-in link")).toHaveCount(0);                    // no paste box in the normal flow
  await expect(scr.getByRole("button", { name: "Paste link instead" })).toBeVisible();      // only a small fallback
  const h = await scr.getByLabel("Enter your email address").evaluate((e) => [e.getBoundingClientRect().height, parseFloat(getComputedStyle(e).fontSize)]);
  expect(h[0]).toBeGreaterThanOrEqual(48); expect(h[1]).toBeGreaterThanOrEqual(16);        // a large field
  await page.screenshot({ path: "test-results/v21090-shots/a2-sign-in-360.png", fullPage: true });
});

test("A2: sent → 'Check your email', Resend waits (cooldown), 'Use a different email' goes back", async ({ page }) => {
  await ensureUser("jc");
  await page.addInitScript(() => { window.__lcResendCooldownS = 2; });
  const scr = await phone(page);
  await ask(scr);
  await expect(scr.getByTestId("native-sent")).toContainText("Check your email: we've sent a link to " + USERS.jc.email + ". Tap it on this phone to sign in.");
  const resend = scr.getByRole("button", { name: /Resend/ });
  await expect(resend).toBeDisabled(); await expect(resend).toContainText(/Resend in \d+ s/);
  await page.screenshot({ path: "test-results/v21090-shots/a2-check-email-360.png", fullPage: true });
  await expect(resend).toBeEnabled({ timeout: 5000 }); await expect(resend).toHaveText("Resend");
  await resend.click();
  await expect(resend).toBeDisabled();
  await scr.getByRole("button", { name: "Use a different email" }).click();
  await expect(scr.getByLabel("Enter your email address")).toHaveValue("");
  await expect(scr.getByRole("button", { name: "Email me a sign-in link" })).toBeVisible();
});

test("A3: tapping the email's link opens the app and signs in — the SAME account (household data)", async ({ page }) => {
  await ensureUser("jc");
  let body = null;
  await page.route("**/accounts:sendOobCode**", async (route) => { body = route.request().postDataJSON(); await route.continue(); });
  const scr = await phone(page);
  await ask(scr);
  await expect(scr.getByTestId("native-sent")).toBeVisible();
  expect(body).toMatchObject({ canHandleCodeInApp: true, androidPackageName: "com.companionappsstudio.lifecare", androidInstallApp: false });   // the link is set up for the app
  const link = await lastLink(USERS.jc.email);
  await page.evaluate((u) => window.__lcOpenAppLink({ url: u }), link);                     // Android hands the app the link
  expect(await household(page)).toBe(USERS.jc.uid);
});

test("A3: the app STARTED by the link (cold start) signs in too", async ({ page, context }) => {
  await ensureUser("jc");
  const scr = await phone(page);
  await ask(scr);
  await expect(scr.getByTestId("native-sent")).toBeVisible();
  const link = await lastLink(USERS.jc.email);
  await page.close();                                                                         // the app is closed
  const again = await context.newPage();                                                      // the link starts it
  await again.setViewportSize({ width: 360, height: 780 });
  await again.addInitScript((u) => {
    window.__lcNativeSignIn = { login: async () => { throw new Error("no Google"); }, appInfo: async () => ({}), appLinks: { launchUrl: u, listen: () => () => {} } };
  }, link);
  await mockAnthropic(again);
  await again.goto("./");
  expect(await household(again)).toBe(USERS.jc.uid);
});

test("A3: opened on another device (no email remembered) → 'Open this link on the phone where you asked for it', or type the email", async ({ page }) => {
  await ensureUser("jc");
  const scr = await phone(page);
  await ask(scr);
  const link = await lastLink(USERS.jc.email);
  await page.evaluate(() => localStorage.clear());                                           // a different phone
  await page.evaluate((u) => window.__lcOpenAppLink({ url: u }), link);
  const other = scr.getByTestId("native-other-device");
  await expect(other).toContainText("Open this link on the phone where you asked for it");
  await page.screenshot({ path: "test-results/v21090-shots/a3-other-device-360.png", fullPage: true });
  await other.getByLabel("The email address you used").fill(USERS.jc.email);
  await other.getByRole("button", { name: "Sign in" }).click();
  expect(await household(page)).toBe(USERS.jc.uid);
});

test("A3: a used or old link opened in the app → a visible error with Details (never silent)", async ({ page }) => {
  await ensureUser("jc");
  const scr = await phone(page);
  await ask(scr);
  const bad = (await lastLink(USERS.jc.email)).replace(/oobCode=[^&]+/, "oobCode=used-123");
  await page.evaluate((u) => window.__lcOpenAppLink({ url: u }), bad);
  await expect(scr.getByTestId("native-link-error")).toContainText("newest email");
  await scr.getByTestId("native-link-details").locator("summary").click();
  await expect(scr.getByTestId("link-detail-error-code")).toHaveText("auth/invalid-action-code");
});

test("A2 fallback: 'Paste link instead' still signs in", async ({ page }) => {
  await ensureUser("jc");
  const scr = await phone(page);
  await ask(scr);
  await scr.getByRole("button", { name: "Paste link instead" }).click();
  await scr.getByLabel("Paste the sign-in link").fill(await lastLink(USERS.jc.email));
  await scr.getByTestId("native-link-signin").click();
  expect(await household(page)).toBe(USERS.jc.uid);
});

test("A4: after Sign out the phone lands on this screen; A5 Look around opens the empty read-only tour", async ({ page }) => {
  await ensureUser("jc");
  const scr = await phone(page);
  await ask(scr);
  await page.evaluate((u) => window.__lcOpenAppLink({ url: u }), await lastLink(USERS.jc.email));
  await household(page);
  await page.evaluate(async () => { const m = await import("/Life-Care/src/components/AuthGate.jsx"); await m.signOut(); });
  await expect(page.getByTestId("native-sign-in")).toBeVisible({ timeout: 20000 });
  await expect(page.getByRole("button", { name: /google/i })).toHaveCount(0);
  await page.getByRole("button", { name: "👀 Look around first" }).click();
  await expect(page.getByTestId("native-sign-in")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /sign in/i }).first()).toBeVisible();
});

test("web: unchanged — Google sign-in, no phone screen", async ({ page }) => {
  await mockAnthropic(page);
  await page.goto("./");
  await expect(page.getByTestId("sign-in")).toBeVisible({ timeout: 20000 });
  await expect(page.getByRole("button", { name: /google/i })).toBeVisible();
  await expect(page.getByTestId("native-sign-in")).toHaveCount(0);
});

test("app links (unit): which URLs the app takes, the inner link of a /__/auth/links wrapper, the manifest and assetlinks.json", () => {
  const action = "https://life-care-app-64d04.firebaseapp.com/__/auth/action?apiKey=K&mode=signIn&oobCode=C1&continueUrl=https%3A%2F%2Fjcbeck1976.github.io%2FLife-Care%2F&lang=en";
  expect(isAuthAppLink(action)).toBe(true);
  expect(isAuthAppLink("https://life-care-app-64d04.firebaseapp.com/__/auth/links?link=" + encodeURIComponent(action))).toBe(true);
  expect(isAuthAppLink("https://life-care-app-64d04.web.app/__/auth/action?mode=signIn&oobCode=C1")).toBe(true);
  expect(isAuthAppLink("https://evil.example/__/auth/action?mode=signIn&oobCode=C1")).toBe(false);
  expect(isAuthAppLink("https://life-care-app-64d04.firebaseapp.com/__/auth/action?mode=resetPassword&oobCode=C1")).toBe(false);
  expect(appLinkFor("https://life-care-app-64d04.firebaseapp.com/__/auth/links?link=" + encodeURIComponent(action))).toBe(action);
  expect(appLinkFor("https://jcbeck1976.github.io/Life-Care/")).toBeNull();
  // the Android manifest: a verified (autoVerify) https filter for the auth domain's action + links paths
  const man = readFileSync("android/app/src/main/AndroidManifest.xml", "utf8");
  expect(man).toMatch(/<intent-filter android:autoVerify="true">[\s\S]*?android.intent.action.VIEW[\s\S]*?android.intent.category.BROWSABLE[\s\S]*?android:host="life-care-app-64d04.firebaseapp.com"[\s\S]*?android:pathPrefix="\/__\/auth\/action"[\s\S]*?android:pathPrefix="\/__\/auth\/links"[\s\S]*?<\/intent-filter>/);
  // assetlinks.json: the package with every key's SHA-256 (Play classical + PQC app-signing keys and the upload key)
  const fp = ["AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99", "11:22:33:44:55:66:77:88:99:00:AA:BB:CC:DD:EE:FF:11:22:33:44:55:66:77:88:99:00:AA:BB:CC:DD:EE:FF"];
  expect(assetLinks("com.companionappsstudio.lifecare", fp)).toEqual([{ relation: ["delegate_permission/common.handle_all_urls"], target: { namespace: "android_app", package_name: "com.companionappsstudio.lifecare", sha256_cert_fingerprints: fp } }]);
  expect(() => assetLinks("com.companionappsstudio.lifecare", ["not-a-fingerprint"])).toThrow();
});
