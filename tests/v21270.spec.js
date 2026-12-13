import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";
import { phone } from "./hc-mock.js";

// v2.127.0 (H5, Architect 11 Dec 23:15; evidence docs/support/TESTER_INSTALL_AND_HEALTH_CONNECT_LOG_2026-12-11.md §3): the
// tester's phone had Lifecare's permissions granted and a read ran, but Health Connect held no steps at all (Samsung Health
// hadn't shared any: its health-data consent was off). Connections only said "no steps have arrived yet". Now, when steps are
// allowed and read but Health Connect returns none today: "Health Connect has no steps on this phone yet" + the short
// checklist (Samsung Health consent, write Steps, battery Unrestricted, open Samsung Health, then Apply).
const settings = async (page) => { await page.locator('button[title="Settings"]').first().click(); const c = page.getByTestId("connections"); await c.scrollIntoViewIfNeeded(); return c; };

test("H5: allowed and read, but no steps in Health Connect → the box with the checklist", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await phone(page, ["android"], "android", true);
  const { errors } = await openApp(page);
  const c = await settings(page);
  const box = c.getByTestId("conn-no-steps");
  await expect(box).toBeVisible({ timeout: 10000 });
  await expect(box.getByRole("heading")).toHaveText("Health Connect has no steps on this phone yet");
  const items = await box.locator("ol > li").allInnerTexts();
  expect(items.length).toBe(4);
  expect(items[0]).toContain("Consent to the processing of health and wellness data");
  expect(items[1]).toContain("write Steps");
  expect(items[2]).toContain("Unrestricted");
  expect(items[3]).toContain("Open Samsung Health");
  await box.scrollIntoViewIfNeeded();
  await box.screenshot({ path: "test-results/v21270-shots/h5-no-steps-360.png" });
  expect(errors).toEqual([]);
});

test("H5: steps arriving → no box", async ({ page }) => {
  await phone(page, ["android", "com.sec.android.app.shealth"]);
  await openApp(page);
  const c = await settings(page);
  await expect(c.getByTestId("conn-details")).toContainText(/today 3,944/);                  // a read ran and found steps
  await expect(c.getByTestId("conn-no-steps")).toHaveCount(0);
});
