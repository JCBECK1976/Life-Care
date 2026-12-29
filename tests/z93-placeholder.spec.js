import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
// Z9.3-4 (JC 28 Dec 21:58): ONE placeholder style everywhere, matching "e.g. fusilli, porridge, Aldi pasta bake"
// (same size and grey), including the meal form's "e.g. '28g bar', 'small bowl'…" field (was 16 px).
const read = (page) => page.evaluate(() => [...document.querySelectorAll("input[placeholder],textarea[placeholder]")]
  .filter((e) => e.offsetParent && e.placeholder).map((e) => { const c = getComputedStyle(e, "::placeholder"); return { ph: e.placeholder.slice(0, 40), size: c.fontSize, color: c.color }; }));

test("Z9.3-4: every placeholder matches the 'e.g. fusilli…' style", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.addInitScript(() => localStorage.setItem("lc_flags", JSON.stringify({ usePilotFeatures: true })));   // Symptoms, HRT, GP prep tabs
  await openApp(page);
  await tab(page, "My Eating");
  await page.getByRole("button", { name: /Update Eating Lists/ }).click();
  const ref = (await read(page)).find((r) => r.ph.startsWith("e.g. fusilli"));
  expect(ref).toEqual({ ph: "e.g. fusilli, porridge, Aldi pasta bake", size: "13px", color: "rgb(117, 117, 117)" });
  const seen = [];
  const check = async () => { for (const r of await read(page)) seen.push(r); };
  await check();
  await page.getByRole("tab", { name: "Build a meal" }).click(); await check();
  await page.getByRole("tab", { name: "My own" }).click(); await check();
  await page.getByRole("button", { name: "✕ Close" }).click();
  await page.getByTestId("picker-trigger").filter({ hasText: /Add dinner/ }).first().click();
  await page.getByTestId("picker-results").locator("[role=option]").first().click();
  await expect(page.getByPlaceholder(/28g bar/).first()).toBeVisible();
  await check();
  await page.reload();   // leave the meal sheet
  for (const t of ["Home", "My Body", "My Exercise", "My Shop", "My Health"]) { await tab(page, t); await check(); }
  for (const id of ["symptoms", "hrt", "gp"]) { await page.getByTestId("health-tab-" + id).click(); await check(); }
  expect(seen.some((r) => r.ph.startsWith("e.g. '28g bar'"))).toBe(true);
  expect(seen.length).toBeGreaterThan(10);
  const off = seen.filter((r) => r.size !== ref.size || r.color !== ref.color);
  expect(off).toEqual([]);
});
