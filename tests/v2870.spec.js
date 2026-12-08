import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";

// v2.87.0 (G3, JC 2 Dec): "Connect steps / Connect my health data does nothing". On the WEB (/build/ in a browser) there
// is no Health Connect: the option must not pretend — "Available in the Lifecare phone app (Android)", no Connect/Allow.
// (The Android flow with the phone's own health stand-in still works — tests v2230/v2320 — and the real Android
// permission screen needs a phone; see HANDOVER.)
test("web: Settings → steps card says it's in the phone app; no Connect button and no step-by-step Allow", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => localStorage.setItem("lc_flags", JSON.stringify({ useSteps: true, useWeighIns: true })));
  const { errors } = await openApp(page);
  await page.getByRole("button", { name: /Settings/ }).first().click();
  const card = page.getByTestId("connections");   // v2.95.0 (K4): the Connections section
  await card.scrollIntoViewIfNeeded();
  await expect(card.getByTestId("connections-web")).toContainText("Connect steps and weigh-ins in the Lifecare phone app.");   // v2.112.0 wording
  await expect(card.getByTestId("conn-apply")).toHaveCount(0);
  await expect(card.getByTestId("health-setup-open")).toHaveCount(0);
  await card.screenshot({ path: "test-results/v2870-shots/g3-web-steps-card.png" });
  expect(errors).toEqual([]);
});
