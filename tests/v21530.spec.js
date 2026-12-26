// v2.153.0 (Z2, Architect 22 Dec 13:20; JC design): one shared "My comments + My Companion … Feedback" card on Home, My Body
// (body comp + measurements), My Exercise, My Eating (day + week) and My Health, laid out like Home → My Journal: a white card,
// a light-grey inner box, and inside it, in order: My comments, the feedback button, (helper text), Show/Hide Feedback (Home:
// + feedback history), the feedback itself. Same gap above the card everywhere. "+ Add …" buttons: a stronger blue, navy text.
import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

const GREY = "rgb(241, 245, 249)"; // #f1f5f9

// The page's comments box must sit in a shared card whose grey box holds, in order: comments → feedback button → Show Feedback.
async function checkCard(page, commentsId, buttonRe, { show = true, testid, toggleRe = /^(▼ Show|▲ Hide) Feedback$/ } = {}) {
  const comments = page.getByTestId(testid || "my-comments-" + commentsId);
  await expect(comments).toBeVisible();
  const box = page.locator("[data-fb-box]").filter({ has: comments });
  await expect(box, "comments box sits in the shared grey box").toHaveCount(1);
  await expect(box).toHaveCSS("background-color", GREY);
  const card = page.locator("[data-fb-card]").filter({ has: comments });
  // Z7 N1 (UI_BASELINE.md): the grey Panel sits in a white Section: the page's own, or the card's when it has none
  expect(await card.evaluate((e) => { const sec = e.closest('[data-layer="section"]'); return sec ? getComputedStyle(sec).backgroundColor : "no section"; })).toBe("rgb(255, 255, 255)");
  await expect(card, "same gap above the card on every page").toHaveCSS("margin-top", /^(20px)$/);
  const button = box.getByRole("button", { name: buttonRe });
  await expect(button, "feedback button inside the grey box").toBeVisible();
  const ys = [(await comments.boundingBox()).y, (await button.boundingBox()).y];
  if (show) {
    const toggle = box.getByRole("button", { name: toggleRe });
    await expect(toggle, "Show/Hide Feedback inside the grey box").toBeVisible();
    ys.push((await toggle.boundingBox()).y);
  }
  for (let i = 1; i < ys.length; i++) expect(ys[i], "order: comments → button → Show Feedback").toBeGreaterThan(ys[i - 1]);
  return box;
}

test.describe("v2.153.0 Z2 shared feedback card", () => {
  test("Home: card with comments, feedback, Show Feedback and the history inside the grey box", async ({ page }) => {
    const { errors } = await openApp(page, "jc");
    await tab(page, "Home");
    const box = await checkCard(page, "home", /^My Companion Feedback$/);
    await expect(box.getByRole("button", { name: /Show Feedback History/ })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("My Body: body-comp and measurement cards, helper text inside", async ({ page }) => {
    const { errors } = await openApp(page, "jc");
    await tab(page, "My Body");
    const box = await checkCard(page, "body", /My Companion Body Feedback/);
    await expect(box.getByText(/Reviews body comp and measurements/)).toBeVisible();
    await page.getByRole("button", { name: "Measurements", exact: true }).click();
    const mbox = await checkCard(page, "measure", /My Companion Measurement Feedback/);
    await expect(mbox.getByText(/Reviews tape measurements/)).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("My Exercise: session card (Z1 id kept)", async ({ page }) => {
    const { errors } = await openApp(page, "jc");
    await tab(page, "My Exercise");
    await page.getByRole("button", { name: "Sun", exact: true }).click();
    await checkCard(page, "session", /My Companion Session Feedback/);
    await expect(page.getByTestId("ex-session-feedback-card").locator("[data-fb-box]")).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test("My Eating: day card (Y12 id kept) and week card", async ({ page }) => {
    const { errors } = await openApp(page, "jc");
    await tab(page, "My Eating");
    await checkCard(page, "eat-day", /My Companion Eating Feedback/, { show: false, testid: "eat-day-comments" });   // Y12's own comments box (saved on the day)
    await expect(page.getByTestId("eat-day-feedback-card").locator("[data-fb-box]")).toHaveCount(1);
    await page.getByText("Week", { exact: true }).first().click();
    await checkCard(page, "eat-week", /My Companion Week's Feedback/);
    expect(errors).toEqual([]);
  });

  test("My Health: card with the same gap above as every page", async ({ page }) => {
    const { errors } = await openApp(page, "jc");
    await tab(page, "My Health");
    await checkCard(page, "health", /My Companion Health Feedback/);
    expect(errors).toEqual([]);
  });

  test("Home → My Profile: comments + Recommendations in the same card (JC 23 Dec, Architect 14:15)", async ({ page }) => {
    const { errors } = await openApp(page, "jc");
    await tab(page, "Home");
    await page.getByRole("button", { name: "▼ My Profile" }).click();
    const show = (await page.getByRole("button", { name: /Show Recommendations|Hide Recommendations/ }).count()) > 0;
    await checkCard(page, "plan", /^My Companion Recommendations$/, { show, toggleRe: /^(▼ Show|▲ Hide) Recommendations$/ });
    expect(errors).toEqual([]);
  });

  test('"+ Add" buttons: Z6 A2 primary (the electric gradient, white text), same on every page; disabled still looks disabled', async ({ page }) => {
    const { errors } = await openApp(page, "jc");
    const look = async (loc) => loc.evaluate((el) => { const s = getComputedStyle(el); return { bg: s.backgroundColor, img: s.backgroundImage, color: s.color, op: s.opacity }; });
    await tab(page, "Home");
    const journal = page.getByRole("button", { name: "+ Add Journal Entry" });
    const j = await look(journal);
    await expect(journal, "empty journal: the button is disabled").toBeDisabled();
    await tab(page, "My Exercise");
    await page.getByRole("button", { name: "Sun", exact: true }).click();
    const ex = await look(page.getByRole("button", { name: "+ Add Exercise", exact: true }));
    await page.getByRole("button", { name: / progress$/ }).first().click();
    const wk = await look(page.getByRole("button", { name: "+ Add Week", exact: true }));
    await tab(page, "My Body");
    await page.getByRole("button", { name: "Measurements", exact: true }).click();
    const bm = await look(page.getByRole("button", { name: "+ Add Body Measurement" }));
    for (const [name, s] of Object.entries({ ex, wk, bm, j })) {   // Z6 A2 (reverses Z3): every "+ Add …" is primary
      expect(s.img, name + ": the electric gradient").toContain("linear-gradient");
      expect(s.color, name + ": white text").toBe("rgb(255, 255, 255)");
    }
    expect(new Set([ex.img, wk.img, bm.img, j.img]).size, "same look across the app").toBe(1);
    expect(Number(j.op), "empty journal: still visibly disabled").toBeLessThan(1);
    expect(errors).toEqual([]);
  });
});
