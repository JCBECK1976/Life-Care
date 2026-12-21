import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { get, put, D } from "./fbnext-helpers.js";

// v2.149.0 — Y11 (Architect 20 Dec 23:00): "My Companion Generate Exercises" waits for the person.
// Opening shows the equipment box (pre-filled), Focus (default Both) and a "Find exercises" button; nothing is fetched until
// it's pressed. Editing equipment or changing focus never fetches — it re-enables the button ("Find new exercises" after a
// search). More Options is unchanged (shown once a search has been made). Household account; synthetic data; AI mocked.
const OTHER = { sunday: "monday", monday: "thursday", tuesday: "thursday", wednesday: "friday", thursday: "monday", friday: "monday", saturday: "monday" }[D];
const reply = (o) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text: JSON.stringify(o) }], stop_reason: "end_turn", usage: { input_tokens: 10, output_tokens: 10 } }) });
const R = (name, type, m1, m2, equipment = []) => ({ name, works: "Test", why: "Suits a synthetic test person.", exerciseType: type, sets: 3, metric1: m1, metric2: m2, repRange: "", progression: "Add a little.", notes: "", equipment });
const MIXED = { recommendations: [R("Goblet Squat", "weights", 10, 10, ["dumbbells"]), R("Cable Row", "weights", 20, 10, ["cable machine"]), R("Brisk Walk", "walking", 25, 2.5)] };
const CARDIO = { recommendations: [R("Brisk Walk", "walking", 25, 2.5), R("Indoor Rowing", "cardio", 15, 3), R("Kettlebell Swing", "weights", 12, 15, ["kettlebell"])] };
const NONE_BATCH = { recommendations: [R("Wall Sit", "timed_hold", 0, 30), R("Goblet Squat", "weights", 10, 10, ["dumbbells"])] };

async function setup(page, equipment, extra = {}) {
  const r = await openApp(page);
  const d = await get("dashboard:data");
  d.jc.profile = Object.assign({}, d.jc.profile, { equipment: "" });
  d.jc.onboarding = Object.assign({}, d.jc.onboarding, { equipment });
  if (extra.guides) d.jc.sessionGuides = { [D]: { warmup: "old", cooldown: "old" }, [OTHER]: { warmup: "old", cooldown: "old" } };
  await put("dashboard:data", d);
  const prompts = { batch: [], chat: [], warm: 0, all: 0 };
  await page.route("https://api.anthropic.com/**", async (route) => {
    const body = route.request().postData() || ""; prompts.all++;
    if (/EXGEN_BATCH/.test(body)) { prompts.batch.push(body); return route.fulfill(reply(/FOCUS: Cardio/.test(body) ? CARDIO : /THEIR EQUIPMENT: None/.test(body) ? NONE_BATCH : MIXED)); }
    if (/EXGEN_CHAT/.test(body)) { prompts.chat.push(body); return route.fulfill(reply({ reply: "ok", proposal: null })); }
    if (/Generate a warm-up and cool-down/.test(body)) { prompts.warm++; return route.fulfill(reply({ warmup: "new warm-up", cooldown: "new cool-down" })); }
    return route.fallback();
  });
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Exercise");
  return Object.assign(r, { prompts });
}
const cards = (page) => page.getByTestId("exgen-card");
const names = (page) => cards(page).evaluateAll((els) => els.map((e) => e.dataset.name));
const equipBox = (page) => page.getByTestId("exgen-panel").getByLabel("Your equipment");

const find = (page) => page.getByTestId("exgen-find");
const quiet = async (page, prompts, n) => { await page.waitForTimeout(600); expect(prompts.all).toBe(n); };

test("Y11: opening asks nothing; typing equipment or changing focus asks nothing; 'Find exercises' makes exactly one call", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors, prompts } = await setup(page, "dumbbells, bench");
  await page.getByTestId("exgen-open").first().click();
  await expect(equipBox(page)).toHaveValue("dumbbells, bench");
  await expect(page.getByRole("group", { name: "Focus" }).getByRole("button", { name: "Both" })).toHaveAttribute("aria-pressed", "true");
  await expect(find(page)).toHaveText("Find exercises");
  await expect(find(page)).toBeEnabled();
  await quiet(page, prompts, 0);
  await expect(cards(page)).toHaveCount(0);
  await expect(page.getByTestId("exgen-more")).toHaveCount(0);
  await page.getByTestId("exgen-panel").screenshot({ path: "test-results/v21490-shots/generator-waits-360.png" });
  await equipBox(page).fill("dumbbells, bench, cable machine");
  await equipBox(page).blur();
  await quiet(page, prompts, 0);
  await page.getByRole("group", { name: "Focus" }).getByRole("button", { name: "Resistance" }).click();
  await quiet(page, prompts, 0);
  await find(page).click();
  await expect.poll(() => prompts.batch.length).toBe(1);
  expect(prompts.batch[0]).toContain("THEIR EQUIPMENT: dumbbells, bench, cable machine");
  expect(prompts.batch[0]).toContain("FOCUS: Resistance");
  await expect(cards(page)).toHaveCount(2);                                     // Brisk Walk isn't resistance
  await quiet(page, prompts, 1);
  await expect(find(page)).toHaveText("Find new exercises");
  await expect(find(page)).toBeDisabled();                                       // nothing changed since
  await expect.poll(async () => (await get("dashboard:data")).jc.onboarding.equipment).toBe("dumbbells, bench, cable machine");
  await page.getByTestId("exgen-panel").screenshot({ path: "test-results/v21490-shots/generator-after-find-360.png" });
  expect(errors).toEqual([]);
});

test("Y11: after a search, changing focus only re-enables 'Find new exercises'; pressing it makes one fresh call; More Options unchanged", async ({ page }) => {
  const { errors, prompts } = await setup(page, "dumbbells, bench");
  await page.getByTestId("exgen-open").first().click();
  await find(page).click();
  await expect(cards(page)).toHaveCount(2);
  await page.getByRole("group", { name: "Focus" }).getByRole("button", { name: "Cardio" }).click();
  await quiet(page, prompts, 1);
  await expect(cards(page)).toHaveCount(2);                                     // nothing replaced yet
  await expect(find(page)).toBeEnabled();
  await find(page).click();
  await expect.poll(() => prompts.batch.length).toBe(2);
  expect(prompts.batch[1]).toContain("FOCUS: Cardio");
  expect(prompts.batch[1]).toContain("ALREADY SHOWN in this session (never repeat): Goblet Squat, Brisk Walk");
  await expect(cards(page)).toHaveCount(1);
  expect(await names(page)).toEqual(["Indoor Rowing"]);                         // fresh: the cards not added are replaced
  await page.getByTestId("exgen-more").click();
  await expect.poll(() => prompts.batch.length).toBe(3);
  expect(prompts.all).toBe(3);
  expect(errors).toEqual([]);
});

test("Y11: with no equipment listed, Find waits for an answer; None fills the box without asking; Find then asks once", async ({ page }) => {
  const { errors, prompts } = await setup(page, "");
  await page.getByTestId("exgen-open").first().click();
  await expect(page.getByTestId("exgen-equip-ask")).toBeVisible();
  await expect(find(page)).toBeDisabled();
  await page.getByRole("button", { name: "None (bodyweight only)" }).click();
  await expect(equipBox(page)).toHaveValue("None");
  await expect.poll(async () => (await get("dashboard:data")).jc.onboarding.equipment).toBe("None");
  await quiet(page, prompts, 0);
  await find(page).click();
  await expect.poll(() => prompts.batch.length).toBe(1);
  expect(prompts.batch[0]).toContain("THEIR EQUIPMENT: None");
  await expect(cards(page)).toHaveCount(1);
  expect(await names(page)).toEqual(["Wall Sit"]);
  expect(errors).toEqual([]);
});
