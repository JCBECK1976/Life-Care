import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";

// v2.118.4 (G3, Architect 10 Dec 18:55): the in-app Privacy Notice (and the public privacy-policy page built from it)
// carries the Architect's 10 Dec F6 lines: feedback device details and feedback screenshots. The consent screen's
// photo-analysis hint names feedback screenshots, so with photo analysis off the screenshot can't be attached.
const NS = "?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const put = (path, v) => fetch("http://127.0.0.1:9000/" + path + ".json" + NS, { method: "PUT", headers: H, body: JSON.stringify(v) });
const ME = "test-uid-member";
const ALL = { accepted: true, adult: true, termsVersion: "pilot-2026-11-14", privacyVersion: "pilot-2026-11-14", ai: true, photos: true, health: true, bodyBalance: true };
async function member(page, consent) {
  await put("apps/lifecare", { users: { [ME]: { consent } } });
  await page.addInitScript(() => localStorage.setItem("lc_flags", JSON.stringify({ useOnboarding: true })));
  const r = await openApp(page, "member");
  await page.waitForFunction(() => window._lcPlan && window._lcPlan.loaded);
  return r;
}
test.afterAll(async () => { await put("apps/lifecare", null); });

test("G3: the in-app Privacy Notice has the feedback device details and the feedback screenshots line; no review notes", async ({ page }) => {
  await openApp(page);
  const md = await page.evaluate(async () => (await fetch(new URL("legal/privacy-notice.md", document.baseURI))).text());
  expect(md).toContain("feedback screenshots and device details");
  expect(md).toContain("device details added automatically: app version and build, web or Android app, phone model or browser");
  expect(md).toContain("**Feedback screenshots:** a screenshot you attach to 💬 Send Feedback is sent once for AI analysis");
  expect(md).toContain("Pilot version");
  expect(md).not.toContain("DRAFT");
});

test("G3: the photo-analysis consent names feedback screenshots", async ({ page }) => {
  await openApp(page);
  const hint = await page.evaluate(async () => (await import("/Life-Care/src/lib/accountConsent.js")).OPTINS.find((c) => c.k === "photos").hint);
  expect(hint).toContain("feedback screenshots");
});

test("G3: photo analysis off → no screenshot button, the usual 'Photo checks are off' note; on → the button", async ({ page }) => {
  await member(page, { ...ALL, photos: false, bodyBalance: false });
  await page.getByRole("button", { name: "💬 Send Feedback" }).click();
  await expect(page.getByTestId("feedback-shot-btn")).toHaveCount(0);
  await expect(page.getByTestId("feedback-shot-off")).toHaveText("Photo checks are off in your privacy choices. You can turn photo analysis on in Settings → Privacy & your data.");
  await page.screenshot({ path: "test-results/v21184-shots/feedback-photos-off-360.png" });
});

test("G3: photo analysis on → the screenshot button is there", async ({ page }) => {
  await member(page, ALL);
  await page.getByRole("button", { name: "💬 Send Feedback" }).click();
  await expect(page.getByTestId("feedback-shot-btn")).toBeVisible();
  await expect(page.getByTestId("feedback-shot-off")).toHaveCount(0);
});
