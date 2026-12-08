import { test, expect } from "@playwright/test";
import { mockAnthropic } from "./mock-ai.js";
import { ensureUser, USERS } from "./helpers.js";
import { findSignInLink } from "../src/lib/signInLink.js";

// v2.108.2 (P1, Architect 8 Dec 08:55): on JC's phone (v2.108.1) tapping "Sign in" did NOTHING — no "Signing in…", no
// error — so the tap never reached the code. Root cause: the button was DISABLED whenever the app's copy of the pasted text
// was empty (it looked exactly like an enabled button), so a paste the app didn't register made the tap do nothing.
// Now: the button is never disabled before a tap; every tap shows "Tap received"; the pasted text is read from the box
// itself; every branch shows a message (empty, not a link — with the first 40 characters shown back, Firebase errors);
// wrapped links are accepted (google.com/url?q=, link=, continueUrl=, &amp;, whitespace, newlines).
const AUTH = "http://127.0.0.1:9099";
const P = "life-care-app-64d04";
async function lastLink(email) {
  const codes = (await (await fetch(AUTH + "/emulator/v1/projects/" + P + "/oobCodes")).json()).oobCodes.filter((c) => c.email === email && c.requestType === "EMAIL_SIGNIN");
  return codes[codes.length - 1].oobLink;
}
async function nativeApp(page) {
  await page.setViewportSize({ width: 360, height: 800 });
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
const REAL = "https://life-care-app-64d04.firebaseapp.com/__/auth/action?apiKey=AIzaFAKE&mode=signIn&oobCode=ABC123xyz&continueUrl=https%3A%2F%2Fjcbeck1976.github.io%2FLife-Care%2F&lang=en";
const WANT = "https://life-care-app-64d04.firebaseapp.com/__/auth/action?apiKey=AIzaFAKE&mode=signIn&oobCode=ABC123xyz&continueUrl=https%3A%2F%2Fjcbeck1976.github.io%2FLife-Care%2F&lang=en";

test("the link inside every pasted form: plain, google.com/url?q=, whitespace, newlines, text around, &amp;, link= / continueUrl= wrappers", () => {
  const forms = {
    plain: REAL,
    google: "https://www.google.com/url?q=" + encodeURIComponent(REAL) + "&sa=D&source=editors&ust=1733650000000&usg=AOvVaw",
    spaces: "   " + REAL + "  \t ",
    newlines: "\n" + REAL + "\n\n",
    splitLine: REAL.slice(0, 60) + "\n" + REAL.slice(60),
    textAround: "Sign in to Lifecare: " + REAL + " (this link expires)",
    ampEntity: REAL.replace(/&/g, "&amp;"),
    linkParam: "https://lifecare.page.link/?link=" + encodeURIComponent(REAL) + "&apn=com.companionappsstudio.lifecare",
    continueParam: "https://example.app/open?continueUrl=" + encodeURIComponent(REAL),
    doubleEncoded: "https://www.google.com/url?q=" + encodeURIComponent(encodeURIComponent(REAL)),
  };
  for (const [k, v] of Object.entries(forms)) expect(findSignInLink(v), k).toBe(WANT);
  expect(findSignInLink("hello")).toBeNull();
  expect(findSignInLink("https://jcbeck1976.github.io/Life-Care/")).toBeNull();
});

test("an empty box: the tap is received and says to paste the link (the button is never dead)", async ({ page }) => {
  await ensureUser("jc");
  await nativeApp(page);
  const box = await send(page);
  const btn = box.getByTestId("native-link-signin");
  await expect(btn).toBeEnabled();
  await btn.click();
  await expect(box.getByTestId("native-link-tap")).toContainText("Tap received");
  await expect(box.getByTestId("native-link-error")).toContainText("Paste the link from the email first");
});

test("a paste the app didn't register (the box shows text, the app's copy is empty): the tap still signs in", async ({ page }) => {
  await ensureUser("jc");
  await nativeApp(page);
  const box = await send(page);
  const link = await lastLink(USERS.jc.email);
  // put the text in the box WITHOUT an input event (as some Android paste paths do)
  await box.getByLabel("Paste the sign-in link").evaluate((el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, v); }, link);
  await box.getByTestId("native-link-signin").click();
  await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  const uid = await page.evaluate(async () => { const { auth } = await import("/Life-Care/src/lib/firebase.js"); return auth.currentUser && auth.currentUser.uid; });
  expect(uid).toBe(USERS.jc.uid);
});

for (const form of ["google", "spaces", "newline"]) test(`signs in with a pasted ${form} form of the link`, async ({ page }) => {
  await ensureUser("jc");
  await nativeApp(page);
  const box = await send(page);
  const link = await lastLink(USERS.jc.email);
  const v = form === "google" ? "https://www.google.com/url?q=" + encodeURIComponent(link) + "&sa=D" : form === "spaces" ? "  " + link + "  " : link + "\n";
  await box.getByLabel("Paste the sign-in link").fill(v);
  await box.getByTestId("native-link-signin").click();
  await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
});

test("not a sign-in link: the message shows the first 40 characters back; Details has 'Tap received'", async ({ page }) => {
  await ensureUser("jc");
  await nativeApp(page);
  const box = await send(page);
  const junk = "https://mail.google.com/mail/u/0/#inbox/FMfcgzQXJkVbPpQwRtNZ";
  await box.getByLabel("Paste the sign-in link").fill(junk);
  await box.getByTestId("native-link-signin").click();
  await expect(box.getByTestId("native-link-error")).toContainText("That doesn't look like a sign-in link");
  await expect(box.getByTestId("native-link-error")).toContainText(junk.slice(0, 40));
  await box.getByTestId("native-link-details").locator("summary").click();
  await expect(box.getByTestId("link-detail-tap-received")).toContainText("yes");
  await expect(box.getByTestId("link-detail-pasted-length")).toHaveText(String(junk.length));
  await page.screenshot({ path: "test-results/v21082-shots/p1-not-a-link-360.png", fullPage: true });
});

test("a Firebase error after the tap: 'Tap received', then the red error (never silent)", async ({ page }) => {
  await ensureUser("jc");
  await nativeApp(page);
  const box = await send(page);
  const bad = (await lastLink(USERS.jc.email)).replace(/oobCode=[^&]+/, "oobCode=used-code");
  await box.getByLabel("Paste the sign-in link").fill(bad);
  await box.getByTestId("native-link-signin").click();
  await expect(box.getByTestId("native-link-tap")).toContainText("Tap received");
  await expect(box.getByTestId("native-link-error")).toContainText("newest email");
});
