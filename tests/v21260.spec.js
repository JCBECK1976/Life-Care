import { test, expect } from "@playwright/test";
import { mockAnthropic } from "./helpers.js";

// v2.126.0 (H3 part 1, Architect 11 Dec 23:15; evidence docs/support/TESTER_INSTALL_AND_HEALTH_CONNECT_LOG_2026-12-11.md §2):
// the tester tapped the sign-in link in Gmail; it opened in Chrome and signed the WEBSITE in, not the app. Until Android has
// verified the app's links (assetlinks.json with the Play SHA-256s, part 2, needs JC), and as a safety net afterwards: a
// sign-in link opened in a browser on an Android phone shows ONE big "Open in the Lifecare app" button (an Android intent
// link to the same sign-in link, for the Lifecare package) and does not sign the website in.
const ANDROID = "Mozilla/5.0 (Linux; Android 14; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const Q = "apiKey=test-key&oobCode=abc123XYZ&mode=signIn&lang=en";

test("H3: a sign-in link opened in Chrome on Android → one big 'Open in the Lifecare app' button; the website isn't signed in", async ({ browser }) => {
  const page = await browser.newPage({ userAgent: ANDROID, viewport: { width: 360, height: 800 } });
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  await mockAnthropic(page);
  await page.goto("./?src=app&" + Q);   // v2.128.1 (H3a): a link the app asked for
  const box = page.getByTestId("open-in-app");
  await expect(box).toBeVisible({ timeout: 20000 });
  const btn = box.getByRole("link", { name: "Open in the Lifecare app" });
  await expect(btn).toBeVisible();
  await expect(box.getByRole("link")).toHaveCount(1);
  await expect(box.getByRole("button")).toHaveCount(0);
  const href = await btn.getAttribute("href");
  expect(href).toBe("intent://life-care-app-64d04.firebaseapp.com/__/auth/action?" + Q + "#Intent;scheme=https;package=com.companionappsstudio.lifecare;S.browser_fallback_url=" + encodeURIComponent("https://play.google.com/store/apps/details?id=com.companionappsstudio.lifecare") + ";end");
  const h = await btn.evaluate((e) => e.getBoundingClientRect().height);
  expect(h).toBeGreaterThanOrEqual(48);                                                    // big
  await expect(page.getByTestId("sign-in")).toHaveCount(0);                                // no website sign-in screen
  expect(page.url()).toContain("oobCode=abc123XYZ");                                       // the link wasn't used up here
  // the app accepts the link the button opens (its App Links handler)
  const ok = await page.evaluate(async (q) => { const m = await import("/Life-Care/src/lib/appLink.js"); return !!m.appLinkFor("https://life-care-app-64d04.firebaseapp.com/__/auth/action?" + q); }, Q);
  expect(ok).toBe(true);
  await page.screenshot({ path: "test-results/v21260-shots/h3-open-in-app-360.png" });
  expect(errors).toEqual([]);
  await page.close();
});

test("H3: not on Android (or not a sign-in link) → the website as before", async ({ browser }) => {
  for (const [ua, url] of [[undefined, "./?src=app&" + Q], [ANDROID, "./"], [ANDROID, "./?" + Q]]) {   // v2.128.1: + a website link on Android
    const page = await browser.newPage(ua ? { userAgent: ua } : {});
    await mockAnthropic(page);
    await page.goto(url);
    await expect(page.getByTestId("sign-in")).toBeVisible({ timeout: 20000 });
    await expect(page.getByTestId("open-in-app")).toHaveCount(0);
    await page.close();
  }
});
