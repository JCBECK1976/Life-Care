import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { get, put } from "./fbnext-helpers.js";

// v2.146.0 — Y4 (Architect 18 Dec 19:45, JC): text boxes sized to their content, app-wide. A box with text in it grows to
// fit that text (up to a sensible maximum, then it scrolls); an empty box keeps its current height. One installer
// (lib/autoSize.js) covers every textarea: pre-filled ones (generator Add form, Add Exercise / Log notes and progression,
// My Profile …) and ones you type in. Synthetic data only; AI mocked.
const reply = (o) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text: JSON.stringify(o) }], stop_reason: "end_turn", usage: { input_tokens: 10, output_tokens: 10 } }) });
const LONG_PROG = "Start with two sets and add the third once all reps feel steady. Add one rep per set each week until you reach twelve. Then add 1 kg and drop back to eight reps. Keep the last two reps slow and controlled. Stop the set early if your wrist aches.";
const LONG_NOTES = "Use the flat bench at home. Keep your elbows at about 45 degrees and the dumbbells over your chest. Breathe out as you press. Keep a neutral grip to spare the left wrist.";
const BATCH = { recommendations: [{ name: "Dumbbell Floor Press", works: "Chest", why: "Test.", exerciseType: "weights", sets: 3, metric1: 12, metric2: 10, repRange: "8–12 reps", progression: LONG_PROG, notes: LONG_NOTES, equipment: ["dumbbells"] }] };
const size = (loc) => loc.evaluate((el) => ({ h: el.clientHeight, sh: el.scrollHeight, oh: el.offsetHeight }));

test("pre-filled boxes in the generator's Add form grow to show all their text (no inner scrolling)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  const d = await get("dashboard:data");
  d.jc.onboarding = Object.assign({}, d.jc.onboarding, { equipment: "dumbbells, bench" });
  await put("dashboard:data", d);
  await page.route("https://api.anthropic.com/**", async (route) => /EXGEN_BATCH/.test(route.request().postData() || "") ? route.fulfill(reply(BATCH)) : route.fallback());
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Exercise");
  await page.getByTestId("exgen-open").first().click();
  await page.getByTestId("exgen-find").click();   // v2.149.0 (Y11): nothing is fetched until Find
  await page.getByRole("button", { name: "Add Dumbbell Floor Press" }).click();
  const f = page.getByTestId("exgen-add-form");
  for (const label of ["Progression Rules", "My Notes (equipment / form)"]) {
    const box = f.getByLabel(label);
    await expect(box).not.toHaveValue("");
    await expect.poll(async () => { const s = await size(box); return s.sh <= s.h + 1; }, { message: label + " shows all its text" }).toBe(true);
    expect((await size(box)).oh).toBeGreaterThan(70);
  }
  await f.screenshot({ path: "test-results/v21460-shots/generator-add-form-sized-360.png" });
  expect(errors).toEqual([]);
});

test("Add Exercise: an empty notes/progression box keeps its height; typed text makes it grow; very long text stops at the maximum and scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  await tab(page, "My Exercise");
  await page.getByRole("button", { name: "+ Add Exercise", exact: true }).first().click();
  await page.getByPlaceholder("Search exercises or type new name...").fill("Running");
  await page.getByTestId("ex-match").filter({ hasText: "Running" }).first().click();
  const box = page.locator("textarea:visible").first();
  await expect(box).toHaveValue("");
  const empty = (await size(box)).oh;
  await box.fill(LONG_PROG);
  await expect.poll(async () => { const s = await size(box); return s.sh <= s.h + 1 && s.oh > empty; }).toBe(true);
  await box.fill(Array.from({ length: 40 }, (_, i) => "Line " + (i + 1)).join("\n"));
  await expect.poll(async () => (await size(box)).oh).toBeLessThanOrEqual(320);
  const capped = await size(box);
  expect(capped.oh).toBeGreaterThan(200);
  expect(capped.sh).toBeGreaterThan(capped.h);                                  // scrolls inside beyond the maximum
  await box.fill("");
  await expect.poll(async () => (await size(box)).oh).toBe(empty);               // empty again → its normal height
  expect(errors).toEqual([]);
});

test("a box filled in by the app after it appears (My comments restored) grows too", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  await tab(page, "Home");
  const box = page.getByTestId("my-comments-home").locator("textarea");
  const empty = (await size(box)).oh;
  await page.evaluate(async (t) => { const m = await import("/Life-Care/src/lib/myComments.js"); m.setMyComment("home", t); }, LONG_PROG + " " + LONG_NOTES);
  await expect.poll(async () => { const s = await size(box); return s.sh <= s.h + 1 && s.oh > empty; }).toBe(true);
  expect(errors).toEqual([]);
});
