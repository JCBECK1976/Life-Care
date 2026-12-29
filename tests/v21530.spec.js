// v2.153.0 (Z2, Architect 22 Dec 13:20; JC design): one shared "My comments + My Companion … Feedback" card on Home, My Body
// (body comp + measurements), My Exercise, My Eating (day + week) and My Health, laid out like Home → My Journal: a white card,
// a light-grey inner box, and inside it, in order: My comments, the feedback button, (helper text), Show/Hide Feedback (Home:
// + feedback history), the feedback itself. Same gap above the card everywhere. "+ Add …" buttons: a stronger blue, navy text.
import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

const GREY = "rgb(219, 234, 254)"; // UI_CHANGES_v2 #1 (Z8): the theme palette box, as My Journal (Classic blue light #dbeafe)

// The page's comments box must sit in a shared card whose grey box holds, in order: comments → feedback button → Show Feedback.
async function checkCard(page, commentsId, buttonRe, { show = true, testid, toggleRe = /^(▼ Show|▲ Hide) Feedback$/, flat = false } = {}) {
  const comments = page.getByTestId(testid || "my-comments-" + commentsId);
  await expect(comments).toBeVisible();
  const box = page.locator("[data-fb-box]").filter({ has: comments });
  await expect(box, "comments box sits in the shared grey box").toHaveCount(1);
  const card = page.locator("[data-fb-card]").filter({ has: comments });
  if (flat) {   // Z9.4-4 (JC 29 Dec 06:46): My Profile exception — ONE L3 white card, the field straight in it
    await expect(card).toHaveAttribute("data-layer", "L3");
    await expect(card).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(card.locator("[data-layer=L2]")).toHaveCount(0);
  } else {
  await expect(card, "the card is the L2 theme box (no white wrapper)").toHaveCSS("background-color", GREY);
  // Z9.3-1 (JC 28 Dec 21:58, Journal format): the label and a WHITE field sit straight in the theme box — no L3 card, no Form box
  await expect(comments, "Z9.3-1: no white card around My Comments").toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(comments.locator("[data-layer]"), "Z9.3-1: no Form box / card inside").toHaveCount(0);
  await expect(comments.locator("textarea"), "Z9.3-1: the field is white").toHaveCSS("background-color", "rgb(255, 255, 255)");
  // Z9.2-4: the card sits in an L1 white section — the page's own, or (My Health) one of its own that carries the gap
  const own = await card.evaluate((e) => /^fb-section-/.test(e.parentElement.getAttribute("data-testid") || ""));
  await expect(own ? card.locator("xpath=..") : card, "same gap above the card on every page").toHaveCSS("margin-top", /^(20px)$/);
  // the nearest ancestor with a background of its own is white (the L1 section)
  expect(await card.evaluate((e) => { let n = e.parentElement; while (n && getComputedStyle(n).backgroundColor === "rgba(0, 0, 0, 0)") n = n.parentElement; return n ? getComputedStyle(n).backgroundColor : null; }), "Z9.2-4: inside a white L1 section").toBe("rgb(255, 255, 255)");
  }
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
    await checkCard(page, "plan", /^My Companion Recommendations$/, { show, toggleRe: /^(▼ Show|▲ Hide) Recommendations$/, flat: true });
    expect(errors).toEqual([]);
  });

  test('"+ Add" buttons: UI_CHANGES_v2 #6 solid navy #1e3a5f, white text, no gradient, same on every page; Journal Add as + Add Exercise (Z9.3-8)', async ({ page }) => {
    const { errors } = await openApp(page, "jc");
    const look = async (loc) => loc.evaluate((el) => { const s = getComputedStyle(el); return { bg: s.backgroundColor, img: s.backgroundImage, color: s.color, op: s.opacity }; });
    await tab(page, "Home");
    const journal = page.getByRole("button", { name: "+ Add Journal Entry" });
    const j = await look(journal);
    await expect(journal, "Z9.3-8: never half-faded or disabled — an empty tap shows a hint (z93-journal.spec.js)").toBeEnabled();
    await tab(page, "My Exercise");
    await page.getByRole("button", { name: "Sun", exact: true }).click();
    const ex = await look(page.getByRole("button", { name: "+ Add Exercise", exact: true }));
    await page.getByRole("button", { name: / progress$/ }).first().click();
    const wk = await look(page.getByRole("button", { name: "+ Add Week", exact: true }));
    await tab(page, "My Body");
    await page.getByRole("button", { name: "Measurements", exact: true }).click();
    const bm = await look(page.getByRole("button", { name: "+ Add Body Measurement" }));
    for (const [name, s] of Object.entries({ ex, wk, bm, j })) {   // Z6 A2 (reverses Z3): every "+ Add …" is primary
      expect(s.img, name + ": no gradient").toBe("none");
      expect(s.bg, name + ": solid navy").toBe("rgb(30, 58, 95)");
      expect(s.color, name + ": white text").toBe("rgb(255, 255, 255)");
    }
    expect(new Set([ex.img, wk.img, bm.img, j.img]).size, "same look across the app").toBe(1);
    expect(Number(j.op), "Z9.3-8: the Journal Add looks exactly like '+ Add Exercise'").toBe(1);
    expect(errors).toEqual([]);
  });
});
