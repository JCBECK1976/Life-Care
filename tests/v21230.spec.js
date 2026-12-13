import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { phone } from "./hc-mock.js";

// v2.123.0 (H1, Architect 11 Dec 23:15; evidence docs/support/TESTER_INSTALL_AND_HEALTH_CONNECT_LOG_2026-12-11.md): the
// steps line under the day says only when and where it was read: "6,303 steps (Health Connect · 23:04)". The apps that
// wrote steps today move to Settings → Connections → Details, with friendly names: the phone's own records (Health Connect
// gives them the id com.android.healthconnect.phone.<hash> on the tester's phone) read "This phone"; known apps by name.
const TAB = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const exercise = async (page) => { await tab(page, "My Exercise"); await page.getByRole("button", { name: new RegExp("^" + TAB[new Date().getDay()] + "( \\d+)?$") }).first().click(); };
const todayLine = (page) => page.getByTestId("steps-day").first();
const PHONE_ID = "com.android.healthconnect.phone.4f7a2c9e1b";

test("H1: steps line, and Connections → Details lists the apps with friendly names", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 360, height: 900 } });
  await phone(page, [PHONE_ID, "com.sec.android.app.shealth"], PHONE_ID);
  const { errors } = await openApp(page);
  await exercise(page);
  const line = todayLine(page);
  await expect(line.getByTestId("steps-read-at")).toHaveText(/^\(Health Connect · \d\d:\d\d\)$/);
  await expect(line).toContainText("3,944 steps");
  await expect(line).not.toContainText("apps with steps");
  await expect(line).not.toContainText("Read from");
  const h = await line.evaluate((e) => e.getBoundingClientRect().height);
  expect(h).toBeLessThan(30);                                                              // one line
  await line.scrollIntoViewIfNeeded();
  await line.screenshot({ path: "test-results/v21230-shots/h1-steps-line-360.png" });
  await page.locator('button[title="Settings"]').first().click();
  const c = page.getByTestId("connections"); await c.scrollIntoViewIfNeeded();
  const d = c.getByTestId("conn-details");
  await expect(d).toContainText(/Steps read: \d\d:\d\d · today 3,944 · apps with steps today: This phone, Samsung Health/);
  await expect(d).not.toContainText("com.android.healthconnect");
  expect(errors).toEqual([]);
  await page.close();
});

test("H1: friendly names for known step apps; an unknown app keeps its id", async ({ page }) => {
  await openApp(page);
  const names = await page.evaluate(async () => {
    const s = await import("/Life-Care/src/lib/steps.js");
    return ["com.android.healthconnect.phone.4f7a2c9e1b", "android", "com.google.android.apps.healthdata", "com.sec.android.app.shealth", "com.google.android.apps.fitness",
      "com.fitbit.FitbitMobile", "com.garmin.android.apps.connectmobile", "com.huawei.health", "com.mi.health", "com.strava", "com.fitdays.fitdays", "com.example.unknown"].map(s.originName);
  });
  expect(names).toEqual(["This phone", "This phone", "This phone", "Samsung Health", "Google Fit", "Fitbit", "Garmin Connect", "Huawei Health", "Mi Fitness", "Strava", "Fitdays", "com.example.unknown"]);
});
