import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.137.0 — N2 (Architect 17 Dec 07:20; JC on the phone: the new Home feedback stayed collapsed behind "▼ Show Feedback").
// Whenever Companion feedback is generated — Home, session, eating (day and week), body, measurements, health — its panel opens
// by itself and the new feedback is scrolled into view (its top visible, not under the sticky header). No extra tap.
// "Show/Hide" still works afterwards. AI mocked; synthetic data.
const Z = (k) => "ZQ " + k + " — new feedback";
const REPLY = { wins: [Z("wins")], tweaks: [Z("tweaks")], outlook: Z("outlook"), chat: Z("chat"), good: [Z("good")], opportunities: [Z("opp")], focus: [Z("focus")],
  summary: Z("summary"), nextSession: Z("next"), exercises: [], overall: Z("overall"), positives: [Z("positives")], concerns: [], suggestions: [Z("suggestions")], targets: null };
async function mockAi(page, delayMs = 400) {
  await page.route("https://api.anthropic.com/**", async (route) => {
    await new Promise((r) => setTimeout(r, delayMs));                              // the loading state is visible while it generates
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6",
      content: [{ type: "text", text: JSON.stringify(REPLY) }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } }) });
  });
}
const AREAS = [
  { id: "home", name: "My Companion Feedback", go: async (page) => { await tab(page, "Home"); } },
  { id: "body", name: "My Companion Body Feedback", go: async (page) => { await tab(page, "My Body"); } },
  { id: "measure", name: "My Companion Measurement Feedback", go: async (page) => { await tab(page, "My Body"); await page.getByRole("button", { name: "Measurements", exact: true }).click(); } },
  { id: "health", name: "My Companion Health Feedback", go: async (page) => { await tab(page, "My Health"); } },
  { id: "session", name: /My Companion Session Feedback/, go: async (page) => { await tab(page, "My Exercise"); await page.getByRole("button", { name: "Sun", exact: true }).click(); } },
  { id: "eat-day", name: "My Companion Eating Feedback", go: async (page) => { await tab(page, "My Eating"); } },
  { id: "eat-week", name: "My Companion Week's Feedback", go: async (page) => { await tab(page, "My Eating"); await page.getByText("Week", { exact: true }).first().click(); } },
];
/** The first piece of new feedback text on the page is visible, inside the viewport and not covered (by the sticky header). */
async function newTextInView(page) {
  const el = page.getByText(/ZQ .* — new feedback/).first();
  await expect(el).toBeVisible({ timeout: 15000 });
  await expect.poll(() => el.evaluate((n) => {
    const r = n.getBoundingClientRect(); if (r.top < 0 || r.top > window.innerHeight - 10) return "out of view: top " + Math.round(r.top);
    const hit = document.elementFromPoint(r.left + Math.min(20, r.width / 2), r.top + Math.min(6, r.height / 2));
    return hit && (n === hit || n.contains(hit) || hit.contains(n)) ? "ok" : "covered by " + (hit ? hit.tagName + "." + (hit.getAttribute("data-testid") || "") : "nothing");
  }), { timeout: 5000 }).toBe("ok");
}

test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 800 }); });

for (const a of AREAS) test(`N2 ${a.id}: generating opens the feedback and scrolls the new text into view — no extra tap; Hide/Show still work`, async ({ page }) => {
  const { errors } = await openApp(page);
  await mockAi(page);
  await a.go(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("button", { name: a.name }).first().click();
  await newTextInView(page);
  const hide = page.getByRole("button", { name: "▲ Hide Feedback" }).first();
  await expect(hide).toBeVisible();
  if (a.id === "home") await page.screenshot({ path: "test-results/v21370-shots/home-after-generate-360.png", clip: { x: 0, y: 0, width: 360, height: 560 } });
  await hide.click();                                                                                     // Hide/Show still work afterwards
  await expect(page.getByText(/ZQ .* — new feedback/)).toHaveCount(0);
  await page.getByRole("button", { name: "▼ Show Feedback" }).first().click();
  await expect(page.getByText(/ZQ .* — new feedback/).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("N2 home (JC's case): leaving Home while the feedback generates and coming back → the new feedback is open, no extra tap", async ({ page }) => {
  const { errors } = await openApp(page);
  await mockAi(page, 2500);                                                                               // the reply arrives while the person is elsewhere
  await tab(page, "Home");
  await page.getByRole("button", { name: "My Companion Feedback" }).first().click();
  await tab(page, "My Body");                                                                             // section change closes the panel
  await page.waitForTimeout(3500);
  await tab(page, "Home");
  await expect(page.getByRole("button", { name: "▲ Hide Feedback" }).first()).toBeVisible();
  await expect(page.getByText(/ZQ .* — new feedback/).first()).toBeVisible();
  expect(errors).toEqual([]);
});
