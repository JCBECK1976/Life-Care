import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.80.1 (F1, Architect 1 Dec 23:45): Snap must add the food to TODAY and open it in My Eating — on JC's phone, i.e. UK time
// in winter. Root cause: "this week" was worked out in milliseconds from 19 Jul (summer time), so after the clocks went back
// it landed on Saturday 23:00 → the row was saved into a week My Eating never shows. The suite ran in UTC, so it never saw it.
// These tests run in Europe/London on Tue 1 Dec 2026 and check the DATABASE, not just the screen.
test.use({ timezoneId: "Europe/London" });
const NOW = new Date("2026-12-01T12:00:00Z");   // Tuesday 1 Dec 2026, 12:00 UK
const NS = "?ns=life-care-app-64d04-default-rtdb";
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const weekDoc = async (date) => {
  const keys = await (await fetch("http://127.0.0.1:9000/data.json" + NS + "&shallow=true", { headers: { Authorization: "Bearer owner" } })).json();
  const k = Object.keys(keys || {}).find((x) => /eat_children/.test(x) && x.includes("jc") && x.endsWith(date));
  if (!k) return null;
  const v = await (await fetch("http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json" + NS, { headers: { Authorization: "Bearer owner" } })).json();
  return typeof v === "string" ? JSON.parse(v) : v;
};
const todayRows = async () => { const d = await weekDoc("2026-11-29"); return Object.values((d && d.children) || {}).filter((c) => c.date === "2026-12-01"); };
const flashed = (page) => page.locator('[data-testid="picker-trigger"][data-flash="true"]');
const inView = async (loc) => loc.evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; });

async function start(page) {
  await page.clock.setFixedTime(NOW);
  await page.setViewportSize({ width: 360, height: 780 });
  return openApp(page);
}
async function confirmInBox(page) {
  const o = page.getByTestId("share-picker");
  await o.getByTestId("share-eat").click();
  const form = o.getByTestId("wit-eat-form");
  await form.locator("#wit-eat-cat").selectOption("d");
  await form.getByTestId("wit-eat-check").click();
  const name = (await form.locator("b").first().innerText()).replace(/^📷 /, "");
  await form.getByTestId("wit-eat-confirm").click();
  await expect(o).toHaveCount(0);
  return name;
}
async function landedToday(page, name) {
  const rows = await todayRows();
  expect(rows.map((r) => r.snapshot && r.snapshot.name)).toContain(name);   // in the DATABASE, in this week, dated today
  await expect(flashed(page)).toContainText(name);                           // My Eating, today, highlighted
  await expect.poll(() => inView(flashed(page))).toBe(true);                 // scrolled to
  await expect(page.getByText(/Tuesday/).first()).toBeVisible();
}

test("Home Snap (Snap → camera) → Add to today's eating → Confirm: saved in TODAY's row in the database, My Eating today, scrolled + highlighted (UK winter time)", async ({ page }) => {
  const { errors } = await start(page);
  await page.getByTestId("home-snap-tile").click();
  await page.getByTestId("wit-take").locator("input").setInputFiles({ name: "p.png", mimeType: "image/png", buffer: PNG });
  await landedToday(page, await confirmInBox(page));
  await page.screenshot({ path: "test-results/v2801-shots/f1-home-snap-today.png" });
  expect(errors).toEqual([]);
});

test("Home Snap (Upload) → the same: today's row in the database and on screen", async ({ page }) => {
  await start(page);
  await page.getByTestId("home-snap-tile").click();
  await page.getByTestId("wit-choose").locator("input").setInputFiles({ name: "p.png", mimeType: "image/png", buffer: PNG });
  await landedToday(page, await confirmInBox(page));
});

test("Share-in (a photo shared from another app) → Add to today's eating → Confirm: today's row in the database and on screen", async ({ page }) => {
  await start(page);
  await page.evaluate((b64) => { const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); const f = new File([bin], "p.png", { type: "image/png" }); window.dispatchEvent(new CustomEvent("lc-whatisthis", { detail: { source: "share", files: [f] } })); }, PNG.toString("base64"));
  await landedToday(page, await confirmInBox(page));
});

test("My Eating's own Snap on today's dinner → Confirm: saved in today's row in the database", async ({ page }) => {
  await start(page);
  await tab(page, "My Eating");
  await expect(page.getByText(/Tuesday/).first()).toBeVisible();
  await page.getByTestId("picker-trigger").filter({ hasText: /Add dinner…/ }).first().click();
  await page.getByTestId("act-snap").click();
  const box = page.getByTestId("picker-sheet").getByTestId("picker-snap");
  await box.getByTestId("snap-take").locator("input[type=file]").setInputFiles({ name: "p.png", mimeType: "image/png", buffer: PNG });
  await box.getByRole("button", { name: "Confirm", exact: true }).click();
  await page.getByTestId("yesno-no").click();                                                          // v2.116.0 (F4): the in-app Yes/No (the browser pop-up was auto-dismissed = No)
  await expect.poll(async () => (await todayRows()).length).toBeGreaterThan(0);
});
