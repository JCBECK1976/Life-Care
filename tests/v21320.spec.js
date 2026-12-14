import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";
import { phone } from "./hc-mock.js";

// v2.132.0 (Architect 13 Dec 22:12, K7; evidence docs/support/TESTER_INSTALL_AND_HEALTH_CONNECT_LOG_2026-12-11.md §5–6):
// on the second tester phone Fitdays had Health Connect access but never wrote anything until its OWN Health Connect sync was
// switched on; Samsung Health's first step share took about two days.
//  K7a: weigh-ins allowed, chosen and read, but Health Connect has no weight in the last 7 days → "Health Connect has no
//       weigh-ins on this phone yet" + the short §6 checklist.
//  K7b: the Companion help chat's checklist covers weigh-ins (§5–6).
//  K7c: the steps box says "The first share from Samsung Health can take a day or two."
const settings = async (page) => { await page.locator('button[title="Settings"]').first().click(); const c = page.getByTestId("connections"); await c.scrollIntoViewIfNeeded(); return c; };
const weighIns = (page, kg) => page.addInitScript((kg) => {
  const d = JSON.parse(localStorage.getItem("lc_steps_device") || "{}"); d.weighIns = true; localStorage.setItem("lc_steps_device", JSON.stringify(d));
  const steps = window.__lcHealth.readSamples;
  window.__lcHealth.readSamples = async (q) => {
    if (q.dataType !== "weight") return q.dataType === "bodyFat" ? { samples: [] } : steps(q);
    return { samples: kg ? [{ startDate: new Date(Date.now() - 3600e3).toISOString(), endDate: new Date(Date.now() - 3600e3).toISOString(), value: kg, unit: "kg", sourceId: "com.fitdays.fitdays", sourceName: "Fitdays" }] : [] };
  };
}, kg);

test("K7a: weigh-ins allowed and read, but none in Health Connect for 7 days → the box with the scales checklist", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await phone(page, ["com.sec.android.app.shealth"]); await weighIns(page, 0);
  const { errors } = await openApp(page);
  const c = await settings(page);
  const box = c.getByTestId("conn-no-weighins");
  await expect(box).toBeVisible({ timeout: 10000 });
  await expect(box.getByRole("heading")).toHaveText("Health Connect has no weigh-ins on this phone yet");
  const items = await box.locator("ol > li").allInnerTexts();
  expect(items.length).toBe(4);
  expect(items[0]).toContain("its own Health Connect sync");
  expect(items[1]).toContain("your own phone nearby");
  expect(items[2]).toContain("your own profile");
  expect(items[3]).toContain("Apply");
  await expect(c.getByTestId("conn-no-steps")).toHaveCount(0);          // steps are arriving
  await box.scrollIntoViewIfNeeded();
  await box.screenshot({ path: "test-results/v21320-shots/k7a-no-weighins-360.png" });
  expect(errors).toEqual([]);
});

test("K7a: a weigh-in arriving → no weigh-ins box", async ({ page }) => {
  await phone(page, ["com.sec.android.app.shealth"]); await weighIns(page, 82.4);
  await openApp(page);
  const c = await settings(page);
  await expect(c.getByTestId("conn-result-weighins")).toBeVisible({ timeout: 10000 });
  await expect(c.getByTestId("conn-no-weighins")).toHaveCount(0);
});

test("K7c: the steps box says the first share from Samsung Health can take a day or two", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await phone(page, ["android"], "android", true);
  await openApp(page);
  const c = await settings(page);
  await expect(c.getByTestId("conn-no-steps")).toContainText("The first share from Samsung Health can take a day or two.");
});

test("K7b: the help chat's checklist covers weigh-ins (scales app's own sync, own phone nearby, own profile)", async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(async () => { const m = await import("/Life-Care/src/lib/supportChat.js"); return { sys: m.supportSystem("weighins: read 0 readings"), w: m.WEIGH_CHECKLIST, h: m.HC_CHECKLIST }; });
  expect(r.w.join(" ")).toMatch(/its own Health Connect sync/);
  expect(r.sys).toContain("weigh-in");
  for (const line of r.w) expect(r.sys).toContain(line);
  for (const line of r.h) expect(r.sys).toContain(line);
});
