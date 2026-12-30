import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { get, put, E, D, weekNow } from "./fbnext-helpers.js";
// Z9.4 (JC 29 Dec 06:46; Z9.4-3 approved 29 Dec). Synthetic data only.

// Z9.4-1: the Journal box shows no scroll bar unless the text is longer than the box.
test("Z9.4-1: the Journal box has no scroll bar when empty, and scrolls only when the text is longer than the box", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page);
  await tab(page, "Home");
  const ta = page.locator("#journal-text");
  const st = () => ta.evaluate((e) => ({ ov: getComputedStyle(e).overflowY, sh: e.scrollHeight, ch: e.clientHeight, h: e.offsetHeight }));
  const empty = await st();
  expect(empty.ov === "hidden" || empty.sh <= empty.ch, JSON.stringify(empty)).toBe(true);   // no bar on an empty box
  expect(empty.h, "box size unchanged (min 60 px)").toBe(60);
  await ta.fill("A short synthetic note.");
  const short = await st();
  expect(short.sh <= short.ch, "short text fits: no bar").toBe(true);
  await ta.fill(Array(60).fill("A long synthetic journal line for the test.").join("\n"));
  await page.waitForTimeout(200);
  const long = await st();
  expect(long.ov, "long text: the bar appears when needed").toBe("auto");
  expect(long.sh).toBeGreaterThan(long.ch);
});

// Z9.4-3: Progress and Log the same width, an 8 px gap, 19 px tall; the card (and everything else on it) exactly as in
// v2.156.5. The v2.156.5 button style is put back in the page to compare the same cards in the same data.
const OLD = "html body [data-ex-btns]{gap:4px !important;align-items:flex-end !important}html body [data-ex-btns]>button{padding-top:4px !important;padding-bottom:4px !important}";   // more specific than the app's own rule
test("Z9.4-3: exercise cards keep their exact height (plain, with a note, with a pill); only the two buttons change", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page);
  const wk = await weekNow(page);
  const base = { exType: "weights", status: "move up", current: "40kg", reps: "10x3", sets: 3 };
  const d = await get("dashboard:data");
  d.jc.exercises[D] = [
    { ...base, name: "Synthetic Plain Press", prog: [E(wk - 1, 40, 10)] },
    { ...base, name: "Synthetic Noted Row", notes: "keep the back flat", prog: [E(wk - 1, 40, 10)] },
    { ...base, name: "Synthetic Pill Curl", prog: [E(wk - 1, 20, 10), E(wk, 22.5, 10)] },   // logged this week, heavier → "Moved up"
  ];
  delete d.jc.weekPlans;
  await put("dashboard:data", d);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Exercise");
  const cards = page.locator(`[id^="ex-${D}-"]`).filter({ has: page.getByTestId("ex-headline") });
  await expect(cards).toHaveCount(3);
  await expect(cards.nth(1)).toContainText("keep the back flat");
  await expect(cards.nth(2).getByTestId("ex-status")).toBeVisible();
  const measure = () => cards.evaluateAll((els) => els.map((c) => {
    const col = c.querySelector("[data-ex-btns]"), rel = (e) => { const r = e.getBoundingClientRect(), o = c.getBoundingClientRect(); return [r.x - o.x, r.y - o.y, r.width, r.height].map((v) => Math.round(v * 10) / 10); };
    const others = [...c.querySelectorAll("*")].filter((e) => !col.contains(e) && e.offsetParent && e.tagName !== "STYLE").map(rel);
    return { card: c.getBoundingClientRect().height, col: col.getBoundingClientRect().height, others, btns: [...col.querySelectorAll("button")].map(rel), gap: getComputedStyle(col).rowGap };
  }));
  const now = await measure();
  await page.addStyleTag({ content: OLD });
  const before = await measure();
  expect(before[0].btns[0][3], "the v2.156.5 style really is back (21 px buttons)").toBe(21);
  for (let i = 0; i < 3; i++) {
    expect(now[i].card, "card " + i + ": height identical to v2.156.5").toBe(before[i].card);
    expect(now[i].col, "card " + i + ": button column identical").toBe(before[i].col);
    expect(now[i].others, "card " + i + ": nothing else moves or resizes").toEqual(before[i].others);
    const [p, l] = now[i].btns;
    expect(now[i].gap).toBe("8px");
    expect(p[2], "same width").toBe(l[2]);
    expect(p[2], "the wider of the two").toBe(Math.max(before[i].btns[0][2], before[i].btns[1][2]));
    expect(p[3]).toBe(19); expect(l[3]).toBe(19);
    expect((l[1] + l[3] / 2) - (p[1] + p[3] / 2), "centres at least 24 px apart").toBeGreaterThanOrEqual(24);
  }
});

// Z9.4-2: Full Breakdown looks like Re-rate all lists.
test("Z9.4-2: Full Breakdown (week and day) has the Re-rate all lists look", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page);
  await tab(page, "My Eating");
  const look = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return [s.backgroundColor, s.borderTopColor, s.borderTopWidth, s.color, s.boxShadow, Math.round(e.getBoundingClientRect().height), s.borderTopLeftRadius, s.fontSize].join("|"); });
  const ref = await look(page.getByRole("button", { name: "🔄 Re-rate all lists" }));
  expect(await look(page.getByRole("button", { name: "Day full breakdown" }))).toBe(ref);
  await page.getByRole("button", { name: "Week", exact: true }).first().click();
  expect(await look(page.getByRole("button", { name: "Week full breakdown" }))).toBe(ref);
});

// Z9.4-4: My Profile My Comments = one L3 white card, white field straight in it (the My Profile exception).
test("Z9.4-4: My Profile My Comments is one white card with no inner box", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page);
  await tab(page, "Home");
  const c = page.getByTestId("my-comments-plan");
  if (!(await c.isVisible())) await page.getByRole("button", { name: /My Profile/ }).first().click();
  await expect(c).toBeVisible();
  const card = page.locator("[data-fb-card=plan]");
  await expect(card).toHaveAttribute("data-layer", "L3");
  expect(await card.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe("rgb(255, 255, 255)");
  expect(await c.locator("textarea").evaluate((e) => { let n = e.parentElement; while (getComputedStyle(n).backgroundColor === "rgba(0, 0, 0, 0)") n = n.parentElement; return n.getAttribute("data-fb-card"); })).toBe("plan");
  await expect(card.locator("[data-layer=L2]")).toHaveCount(0);
  await expect(card.getByRole("button", { name: /Recommendations/ }).first()).toBeVisible();
});
