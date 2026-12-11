import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";

// v2.113.3 (N2, Architect 10 Dec 09:25): the consent screens say what is really read: daily steps and one weigh-in a day
// (weight and body fat). Active calories have not been read since v2.111.0.
const SAYS = "Read your daily steps and one weigh-in a day (weight and body fat) from Health Connect / Apple Health";
test("pilot consent and account consent: health choice names steps + one weigh-in a day, never active calories", async ({ page }) => {
  await openApp(page);
  const got = await page.evaluate(async () => {
    const a = (await import("/Life-Care/src/lib/consent.js")).CHOICES.find((c) => c.k === "health");
    const b = (await import("/Life-Care/src/lib/accountConsent.js")).optins().find((c) => c.k === "health");
    return [a, b];
  });
  for (const c of got) { expect(c.hint).toContain(SAYS); expect(c.hint).toContain("nothing is ever written there"); expect(c.hint).not.toMatch(/active calories/i); }
  expect(got[1].label).toBe("Health sync (steps and weigh-ins)");
});
