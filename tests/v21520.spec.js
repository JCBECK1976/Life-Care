import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.152.0 (Z1, Architect 22 Dec 12:40): My Exercise mirrors My Eating (Y12). "My comments (optional)", My Companion Session
// Feedback, Show/Hide Feedback and the feedback itself move out of the session card into their own card below it
// (white, radius 12, grey border, clear gap). Generate Exercises and Regenerate Warm-Up & Cool-Down stay in the session card.
// Behaviour unchanged.
test("Z1: session comments + feedback sit in their own card below the session card", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors, aiCalls } = await openApp(page, "jc");
  await tab(page, "My Exercise");
  await page.getByRole("button", { name: "Sun", exact: true }).click();
  const card = page.getByTestId("ex-session-feedback-card");
  await expect(card).toHaveCount(1);
  await expect(card.getByTestId("my-comments-session")).toBeVisible();
  await expect(card.getByRole("button", { name: /My Companion Session Feedback/ })).toBeVisible();
  await expect(card.getByRole("button", { name: /Show Feedback|Hide Feedback/ })).toBeVisible();
  // Z7 N1 (UI_BASELINE.md): the grey Panel sits in a white Section: the page's own, or the card's when it has none
  expect(await card.evaluate((e) => { const sec = e.closest('[data-layer="section"]'); return sec ? getComputedStyle(sec).backgroundColor : "no section"; })).toBe("rgb(255, 255, 255)");
  // the session card keeps the generator and the warm-up button, and the feedback card is not inside it
  const warm = page.getByRole("button", { name: /Warm-Up & Cool-Down/ });
  await expect(warm).toBeVisible();
  await expect(card.getByRole("button", { name: /Warm-Up & Cool-Down/ })).toHaveCount(0);
  await expect(card.getByRole("button", { name: /Generate Exercises/ })).toHaveCount(0);
  const gap = await page.evaluate(() => {
    const c = document.querySelector('[data-testid="ex-session-feedback-card"]');
    const w = [...document.querySelectorAll("button")].find((b) => /Warm-Up & Cool-Down/.test(b.textContent));
    let s = w; while (s && !(s.getAttribute && s.getAttribute("data-layer") === "panel" && s.style.margin === "8px")) s = s.parentElement;   // the session card (Z7: the day Panel)
    return { inside: !!(s && s.contains(c)), gap: s ? c.getBoundingClientRect().top - s.getBoundingClientRect().bottom : -1 };
  });
  expect(gap.inside).toBe(false);
  expect(gap.gap).toBeGreaterThanOrEqual(12);
  // behaviour unchanged: the feedback is generated and shown in the new card
  await card.getByTestId("my-comments-session").locator("textarea").fill("tired after a long week");
  await card.getByRole("button", { name: /My Companion Session Feedback/ }).click();
  await expect(card.locator('[data-fb-new="session"]')).toBeVisible({ timeout: 20000 });
  expect(aiCalls.length).toBeGreaterThan(0);
  expect(JSON.stringify(aiCalls[aiCalls.length - 1])).toContain("tired after a long week");
  expect(errors).toEqual([]);
});
