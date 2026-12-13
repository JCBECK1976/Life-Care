import { test, expect } from "@playwright/test";
import { mockAnthropic } from "./helpers.js";

// v2.128.1 (H3a, Architect 12 Dec 13:55 code review): the open-in-app page must only catch sign-in links the phone APP asked
// for. The app's links carry src=app in their continue URL (accounts.js EMAIL_LINK_CONTINUE); a link asked for on the
// website (someone using the website in Chrome on an Android phone, once personal accounts are on) signs the website in as before.
const ANDROID = "Mozilla/5.0 (Linux; Android 14; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const DESKTOP = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const Q = "apiKey=test-key&oobCode=abc123XYZ&mode=signIn&lang=en";
const open = async (browser, ua, url) => {
  const page = await browser.newPage({ userAgent: ua, viewport: { width: 360, height: 800 } });
  await mockAnthropic(page);
  await page.goto(url);
  return page;
};
const unit = (page, href, ua) => page.evaluate(async ([h, u]) => (await import("/Life-Care/src/lib/appLink.js")).openInAppLink(h, u), [href, ua]);

test("H3a: a link the app asked for (src=app) + Android browser → the open-in-app page", async ({ browser }) => {
  const page = await open(browser, ANDROID, "./?src=app&" + Q);
  await expect(page.getByTestId("open-in-app")).toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId("sign-in")).toHaveCount(0);
  // the app's sends are marked; the mark also counts inside a continueUrl parameter (the firebaseapp.com action link)
  const cont = await page.evaluate(async () => (await import("/Life-Care/src/lib/accounts.js")).EMAIL_LINK_CONTINUE);
  expect(cont).toBe("https://jcbeck1976.github.io/Life-Care/?src=app");
  expect(await unit(page, "https://life-care-app-64d04.firebaseapp.com/__/auth/action?" + Q + "&continueUrl=" + encodeURIComponent(cont), ANDROID)).toMatch(/^intent:\/\//);
  await page.close();
});

test("H3a: a link the website asked for (no mark) + Android browser → the normal web sign-in", async ({ browser }) => {
  const page = await open(browser, ANDROID, "./?" + Q);
  await expect(page.getByTestId("sign-in")).toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId("open-in-app")).toHaveCount(0);
  expect(await unit(page, "https://jcbeck1976.github.io/Life-Care/?" + Q, ANDROID)).toBeNull();
  expect(await unit(page, "https://life-care-app-64d04.firebaseapp.com/__/auth/action?" + Q + "&continueUrl=" + encodeURIComponent("https://jcbeck1976.github.io/Life-Care/"), ANDROID)).toBeNull();
  await page.close();
});

test("H3a: a link the app asked for + desktop browser → no open-in-app page (null)", async ({ browser }) => {
  const page = await open(browser, DESKTOP, "./?src=app&" + Q);
  await expect(page.getByTestId("sign-in")).toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId("open-in-app")).toHaveCount(0);
  expect(await unit(page, "https://jcbeck1976.github.io/Life-Care/?src=app&" + Q, DESKTOP)).toBeNull();
  await page.close();
});
