import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { get, put, D } from "./fbnext-helpers.js";

// v2.145.0 — Y1–Y3 (Architect 18 Dec 19:45, JC): in "My Companion Generate Exercises"
// Y1 "Your equipment" at the top, pre-filled from My Profile → Lifestyle → "Equipment available" (onboarding.equipment —
//    one source: editing it updates that field and the next batch uses it); empty → it asks first (None = bodyweight only).
// Y2 Focus: Cardio / Resistance / Both (default Both), sent with each batch and the chat, and code-checked by type;
//    changing it starts a fresh batch and nothing already shown repeats.
// Y3 Exit at the top of the panel and right under a card once it's added — same as the bottom Exit (warm-up refresh).
// Household account (plans off = all on). Synthetic data only; AI mocked.
const OTHER = { sunday: "monday", monday: "thursday", tuesday: "thursday", wednesday: "friday", thursday: "monday", friday: "monday", saturday: "monday" }[D];
const CAP = (d) => d.charAt(0).toUpperCase() + d.slice(1);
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
  const prompts = { batch: [], chat: [], warm: 0 };
  await page.route("https://api.anthropic.com/**", async (route) => {
    const body = route.request().postData() || "";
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

test("Y1: 'Your equipment' is pre-filled from My Profile; editing it updates that profile field and the next batch uses it", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors, prompts } = await setup(page, "dumbbells, bench");
  await page.getByTestId("exgen-open").first().click();
  await page.getByTestId("exgen-find").click();   // v2.149.0 (Y11): nothing is fetched until Find
  await expect(equipBox(page)).toHaveValue("dumbbells, bench");
  await expect(cards(page)).toHaveCount(2);
  expect(await names(page)).toEqual(["Goblet Squat", "Brisk Walk"]);           // no cable machine listed → Cable Row dropped
  expect(prompts.batch[0]).toContain("THEIR EQUIPMENT: dumbbells, bench");
  await page.getByTestId("exgen-panel").screenshot({ path: "test-results/v21450-shots/generator-equipment-focus-360.png" });
  await equipBox(page).fill("dumbbells, bench, cable machine");
  await equipBox(page).blur();
  await expect.poll(async () => (await get("dashboard:data")).jc.onboarding.equipment).toBe("dumbbells, bench, cable machine");
  await page.getByTestId("exgen-more").click();
  await expect.poll(() => prompts.batch.length).toBe(2);
  expect(prompts.batch[1]).toContain("THEIR EQUIPMENT: dumbbells, bench, cable machine");
  await expect(cards(page).filter({ hasText: "Cable Row" })).toHaveCount(1);     // now allowed
  expect(errors).toEqual([]);
});

test("Y1: with no equipment listed it asks first (placeholder), suggests nothing until answered; None = bodyweight only", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors, prompts } = await setup(page, "");
  await page.getByTestId("exgen-open").first().click();
  await expect(equipBox(page)).toHaveValue("");
  await expect(equipBox(page)).toHaveAttribute("placeholder", "Tell me what equipment you have (e.g. home multi gym, dumbbells, bands)");
  await expect(page.getByTestId("exgen-equip-ask")).toBeVisible();
  await page.waitForTimeout(500);
  expect(prompts.batch.length).toBe(0);
  await expect(cards(page)).toHaveCount(0);
  await page.getByTestId("exgen-panel").screenshot({ path: "test-results/v21450-shots/generator-asks-equipment-360.png" });
  await page.getByRole("button", { name: "None (bodyweight only)" }).click();
  await page.getByTestId("exgen-find").click();   // v2.149.0 (Y11): None fills the box; Find asks
  await expect.poll(() => prompts.batch.length).toBe(1);
  expect(prompts.batch[0]).toContain("THEIR EQUIPMENT: None");
  await expect(cards(page)).toHaveCount(1);                                      // v2.149.0: wait for the cards before reading them
  expect(await names(page)).toEqual(["Wall Sit"]);                              // dumbbells dropped
  await expect.poll(async () => (await get("dashboard:data")).jc.onboarding.equipment).toBe("None");
  expect(errors).toEqual([]);
});

test("Y1: typing equipment when asked then 'Find exercises' saves it and suggests (v2.149.0: was 'Show suggestions')", async ({ page }) => {
  const { errors, prompts } = await setup(page, "");
  await page.getByTestId("exgen-open").first().click();
  await equipBox(page).fill("dumbbells");
  await page.getByTestId("exgen-find").click();
  await expect.poll(() => prompts.batch.length).toBe(1);
  expect(prompts.batch[0]).toContain("THEIR EQUIPMENT: dumbbells");
  await expect(cards(page)).toHaveCount(2);
  await expect.poll(async () => (await get("dashboard:data")).jc.onboarding.equipment).toBe("dumbbells");
  expect(errors).toEqual([]);
});

test("Y2: Focus Cardio / Resistance / Both (default Both) is sent and code-checked; changing it starts a fresh batch without repeats", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors, prompts } = await setup(page, "dumbbells, bench");
  await page.getByTestId("exgen-open").first().click();
  await page.getByTestId("exgen-find").click();   // v2.149.0 (Y11): nothing is fetched until Find
  const focus = page.getByRole("group", { name: "Focus" });
  await expect(focus.getByRole("button")).toHaveText(["Cardio", "Resistance", "Both"]);
  await expect(focus.getByRole("button", { name: "Both" })).toHaveAttribute("aria-pressed", "true");
  await expect(cards(page)).toHaveCount(2);
  expect(prompts.batch[0]).toContain("FOCUS: Both");
  await focus.getByRole("button", { name: "Cardio" }).click();
  await expect(focus.getByRole("button", { name: "Cardio" })).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("exgen-find").click();   // v2.149.0 (Y11): a focus change waits for Find
  await expect.poll(() => prompts.batch.length).toBe(2);
  expect(prompts.batch[1]).toContain("FOCUS: Cardio");
  expect(prompts.batch[1]).toContain("ALREADY SHOWN in this session (never repeat): Goblet Squat, Brisk Walk");
  await expect(cards(page)).toHaveCount(1);
  expect(await names(page)).toEqual(["Indoor Rowing"]);                         // Brisk Walk already shown; Kettlebell Swing not cardio
  await page.getByLabel("Message your Companion").fill("anything else?");
  await page.getByTestId("exgen-send").click();
  await expect.poll(() => prompts.chat.length).toBe(1);
  expect(prompts.chat[0]).toContain("FOCUS: Cardio");
  // the pure check
  const r = await page.evaluate(async () => {
    const g = await import("/Life-Care/src/lib/exGenerator.js");
    const recs = ["weights", "bodyweight", "timed_hold", "cardio", "walking", "sports", "stretching"].map((t) => ({ name: t, type: t, equipment: [] }));
    const k = (focus) => g.checkRecs(recs, { existing: [], shown: [], equipment: "", max: 9, focus }).keep.map((x) => x.name);
    return { cardio: k("Cardio"), resistance: k("Resistance"), both: k("Both"), why: g.checkRecs([recs[0]], { focus: "Cardio", max: 3 }).dropped[0].why };
  });
  expect(r).toEqual({ cardio: ["cardio", "walking", "sports"], resistance: ["weights", "bodyweight", "timed_hold"], both: ["weights", "bodyweight", "timed_hold", "cardio", "walking", "sports", "stretching"], why: "not your focus (Cardio)" });
  expect(errors).toEqual([]);
});

test("Y3: Exit at the top of the panel, and right under a card once it's added — both refresh the warm-up like the bottom Exit", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors, prompts } = await setup(page, "dumbbells, bench", { guides: true });
  await page.getByTestId("exgen-open").first().click();
  await page.getByTestId("exgen-find").click();   // v2.149.0 (Y11): nothing is fetched until Find
  await expect(cards(page)).toHaveCount(2);
  await expect(page.getByTestId("exgen-exit-top")).toBeVisible();
  await expect(page.getByTestId("exgen-card-exit")).toHaveCount(0);
  await page.getByTestId("exgen-exit-top").click();                             // nothing added → no refresh
  await expect(page.getByTestId("exgen-panel")).toHaveCount(0);
  await page.waitForTimeout(500);
  expect(prompts.warm).toBe(0);
  await page.getByTestId("exgen-open").first().click();
  await page.getByTestId("exgen-find").click();   // v2.149.0 (Y11): nothing is fetched until Find
  await expect(cards(page)).toHaveCount(2);
  await page.getByRole("button", { name: "Add Goblet Squat" }).click();
  const f = page.getByTestId("exgen-add-form");
  await f.getByRole("button", { name: CAP(OTHER) }).click();
  await f.getByTestId("exgen-add-confirm").click();
  const card = cards(page).filter({ hasText: "Goblet Squat" });
  await expect(card.getByTestId("exgen-card-added")).toContainText("✓ Added to");
  await expect(card.getByTestId("exgen-card-exit")).toBeVisible();
  await card.screenshot({ path: "test-results/v21450-shots/generator-exit-under-card-360.png" });
  await card.getByTestId("exgen-card-exit").click();
  await expect(page.getByTestId("exgen-panel")).toHaveCount(0);
  await expect.poll(() => prompts.warm).toBe(2);
  expect(errors).toEqual([]);
});
