import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { get, put, D, weekNow } from "./fbnext-helpers.js";

// v2.143.0 — X1–X5 (Architect 17 Dec 09:25, JC design): "My Companion Generate Exercises" under "+ Add Exercise", Silver and
// up (tier helpers). Batches of 3 from THIS person's data; never an exercise they already do or one already shown; only their
// equipment; More Options = the next batch (fewer is fine, with a note); Add → a pre-filled form by type with days of the week
// (the day it was pressed on ticked) — the first target = the starting values; a chat whose settled proposal becomes a card
// and is saved to their Companion chat; on Exit the warm-up / cool-down is refreshed once per day that got an exercise.
// AI mocked; synthetic data only.
const NS = "?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const putPath = (path, v) => fetch("http://127.0.0.1:9000/" + path + ".json" + NS, { method: "PUT", headers: H, body: JSON.stringify(v) });
const ME = "test-uid-member";
const OTHER = { sunday: "monday", monday: "thursday", tuesday: "thursday", wednesday: "friday", thursday: "monday", friday: "monday", saturday: "monday" }[D];
const CAP = (d) => d.charAt(0).toUpperCase() + d.slice(1);
const reply = (text) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text: typeof text === "string" ? text : JSON.stringify(text) }], stop_reason: "end_turn", usage: { input_tokens: 10, output_tokens: 10 } }) });
const R = (name, type, m1, m2, equipment = [], extra = {}) => ({ name, works: "Test muscles", why: "Suits a synthetic test person.", exerciseType: type, sets: 3, metric1: m1, metric2: m2, repRange: "8–12 reps", progression: "Add reps, then weight.", notes: "Keep a neutral grip.", equipment, ...extra });
const BATCH1 = { recommendations: [R("Standing Calf Raise", "weights", 20, 10, ["dumbbells"]), R("Cable Face Pull", "weights", 15, 12, ["cable machine"]),
  R("Dumbbell Floor Press", "weights", 12, 10, ["dumbbells"]), R("Wall Sit", "timed_hold", 0, 30), R("Brisk Walk", "walking", 25, 2.5), R("Band Pull Apart", "bodyweight", 0, 15, ["resistance band"])], note: "" };
const BATCH2 = { recommendations: [R("Wall Sit", "timed_hold", 0, 30), R("Glute Bridge", "bodyweight", 0, 12, ["mat"])], note: "Fewer good fits left for you now." };
const CHAT = { reply: "A seated dumbbell lateral raise at 4 kg suits you — on Monday and Thursday.", proposal: R("Seated Lateral Raise", "weights", 4, 12, ["dumbbells"], { days: ["monday", "thursday"] }) };

test("pure: the equipment check and the other code checks behind the prompt", async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(async () => {
    const g = await import("/Life-Care/src/lib/exGenerator.js");
    const eq = "dumbbells, resistance bands, bench";
    const rec = (name, equipment) => ({ name, equipment });
    return {
      ok: [g.equipmentOk(["dumbbells"], eq), g.equipmentOk(["dumbbell", "bench"], eq), g.equipmentOk(["resistance band"], eq), g.equipmentOk([], eq), g.equipmentOk(["mat"], ""), g.equipmentOk(["none"], "")],
      no: [g.equipmentOk(["cable machine"], eq), g.equipmentOk(["barbell"], eq), g.equipmentOk(["dumbbells"], "")],
      gym: [g.equipmentOk(["cable machine"], "gym membership"), g.equipmentOk(["leg press machine"], "Marcy home gym")],
      check: g.checkRecs([rec("Leg Press (machine)", []), rec("Wall Sit", []), rec("Cable Row", ["cable machine"]), rec("Glute Bridge", []), rec("Wall Sit", []), rec("Bird Dog", []), rec("Dead Bug", [])],
        { existing: ["Leg Press"], shown: ["Glute Bridge"], equipment: eq, max: 3 }),
    };
  });
  expect(r.ok).toEqual([true, true, true, true, true, true]);
  expect(r.no).toEqual([false, false, false]);
  expect(r.gym).toEqual([true, true]);
  expect(r.check.keep.map((x) => x.name)).toEqual(["Wall Sit", "Bird Dog", "Dead Bug"]);
  expect(r.check.dropped).toEqual([{ name: "Leg Press (machine)", why: "already in your plan" }, { name: "Cable Row", why: "needs equipment you haven't listed" },
    { name: "Glute Bridge", why: "already shown" }, { name: "Wall Sit", why: "already shown" }]);
});

async function setup(page, opts = {}) {
  const r = await openApp(page);
  const d = await get("dashboard:data");
  d.jc.profile = Object.assign({}, d.jc.profile, { equipment: "dumbbells, resistance bands, bench" });
  d.jc.onboarding = Object.assign({}, d.jc.onboarding, { medications: "MED-MARKER-NEVER-SENT", injuries: "sore left wrist", equipment: "" });
  d.becks.profile = Object.assign({}, d.becks.profile, { notes: "OTHER-PERSON-MARKER" });
  d.jc.exercises[D] = [{ name: "Standing Calf Raise", exType: "weights", status: "building", current: "70kg", reps: "12x3", sets: 3, prog: [], notes: "arm pain on the last set" }];
  if (opts.guides) d.jc.sessionGuides = { [D]: { warmup: "old", cooldown: "old" }, [OTHER]: { warmup: "old", cooldown: "old" } };
  await put("dashboard:data", d);
  const prompts = { batch: [], chat: [], warm: 0 };
  await page.route("https://api.anthropic.com/**", async (route) => {
    const body = route.request().postData() || "";
    if (/EXGEN_BATCH/.test(body)) { prompts.batch.push(body); return route.fulfill(reply(/never repeat\): none/.test(body) ? BATCH1 : BATCH2)); }
    if (/EXGEN_CHAT/.test(body)) { prompts.chat.push(body); return route.fulfill(reply(CHAT)); }
    if (/Generate a warm-up and cool-down/.test(body)) { prompts.warm++; return route.fulfill(reply({ warmup: "new warm-up", cooldown: "new cool-down" })); }
    return route.fallback();
  });
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Exercise");
  return Object.assign(r, { prompts });
}
const cards = (page) => page.getByTestId("exgen-card");

test("batches of 3 from this person's data: what they already do, what needs equipment they don't have and anything shown are never shown; More Options gives the next (fewer, with a note)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors, prompts } = await setup(page);
  await expect(page.getByRole("button", { name: "+ Add Exercise", exact: true }).first()).toBeVisible();
  await page.getByTestId("exgen-open").first().click();
  await expect(cards(page)).toHaveCount(3);
  expect(await cards(page).evaluateAll((els) => els.map((e) => e.dataset.name))).toEqual(["Dumbbell Floor Press", "Wall Sit", "Brisk Walk"]);
  const p1 = prompts.batch[0];
  expect(p1).toContain("dumbbells, resistance bands, bench");                // their equipment
  expect(p1).toContain("sore left wrist");                                     // injuries
  expect(p1).toContain("arm pain on the last set");                            // pain notes from their exercises
  expect(p1).toContain("Standing Calf Raise");                                 // what they already do
  expect(p1).toContain("Never mention medication");
  expect(p1).not.toContain("MED-MARKER-NEVER-SENT");                           // medication never sent
  expect(p1).not.toContain("OTHER-PERSON-MARKER");                             // never the other person's data
  expect(p1).toContain("pressed the button on " + CAP(D));
  await page.getByTestId("exgen-panel").screenshot({ path: "test-results/v21430-shots/generator-batch-360.png" });
  await page.getByTestId("exgen-more").click();
  await expect(cards(page)).toHaveCount(4);                                     // Wall Sit again is dropped; Glute Bridge added
  await expect(cards(page).last()).toHaveAttribute("data-name", "Glute Bridge");
  await expect(page.getByTestId("exgen-note")).toHaveText("Fewer good fits left for you now.");
  expect(prompts.batch[1]).toContain("ALREADY SHOWN in this session (never repeat): Dumbbell Floor Press, Wall Sit, Brisk Walk");
  expect(errors).toEqual([]);
});

test("Add pre-fills by type (weights, hold, walking) with the day it was pressed on ticked; adding to two days sets the first target to the starting values", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await setup(page);
  const wk = await weekNow(page);
  await page.getByTestId("exgen-open").first().click();
  await expect(cards(page)).toHaveCount(3);
  // hold: seconds only
  await page.getByRole("button", { name: "Add Wall Sit" }).click();
  let f = page.getByTestId("exgen-add-form");
  await expect(f.getByLabel("Duration (sec)")).toHaveValue("30");
  await expect(f.getByLabel("Weight (kg)")).toHaveCount(0);
  await f.getByRole("button", { name: "Back" }).click();
  // walking: minutes + km
  await page.getByRole("button", { name: "Add Brisk Walk" }).click();
  await expect(f.getByLabel("Duration (min)")).toHaveValue("25");
  await expect(f.getByLabel("Distance (km)")).toHaveValue("2.5");
  await f.getByRole("button", { name: "Back" }).click();
  // weights: kg + reps, sets, progression, notes; today ticked
  await page.getByRole("button", { name: "Add Dumbbell Floor Press" }).click();
  await expect(f.getByLabel("Weight (kg)")).toHaveValue("12");
  await expect(f.getByLabel("Reps")).toHaveValue("10");
  await expect(f.getByLabel("Sets")).toHaveValue("3");
  await expect(f.getByLabel("Progression Rules")).toHaveValue("8–12 reps. Add reps, then weight.");
  await expect(f.getByLabel("My Notes (equipment / form)")).toHaveValue("Keep a neutral grip.");
  await expect(f.getByRole("button", { name: CAP(D) })).toHaveAttribute("aria-pressed", "true");
  await expect(f.getByRole("group", { name: "Days" }).locator("[aria-pressed=true]")).toHaveCount(1);
  await f.getByRole("button", { name: CAP(OTHER) }).click();
  await f.screenshot({ path: "test-results/v21430-shots/generator-add-form-360.png" });
  await f.getByTestId("exgen-add-confirm").click();
  await expect(page.getByTestId("exgen-msg")).toContainText("Dumbbell Floor Press added to");
  const d = await get("dashboard:data");
  for (const day of [D, OTHER]) {
    const ex = d.jc.exercises[day].find((e) => e.name === "Dumbbell Floor Press");
    expect(ex).toMatchObject({ exType: "weights", current: "12", reps: "10x3", sets: 3, progressionNotes: "8–12 reps. Add reps, then weight.", notes: "Keep a neutral grip." });
    expect(ex.next).toMatchObject({ m1: "12", m2: "10", source: "Companion", forWk: wk });
  }
  await expect(page.getByTestId("exgen-card-added")).toContainText("✓ Added to");
  await page.getByTestId("exgen-exit").click();
  await expect(page.locator(`[id^="ex-${D}-"]`).filter({ hasText: "Dumbbell Floor Press" }).first()).toContainText("Set for this session");
  expect(errors).toEqual([]);
});

test("chat: a settled proposal becomes a card (with its days); Add opens it with those days; the chat is saved to their Companion chat", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors, prompts } = await setup(page);
  await page.getByTestId("exgen-open").first().click();
  await expect(cards(page)).toHaveCount(3);
  await page.getByLabel("Message your Companion").fill("Something for my shoulders that's easy on my wrist");
  await page.getByTestId("exgen-send").click();
  await expect(page.getByTestId("exgen-chat-companion")).toContainText("seated dumbbell lateral raise");
  await expect(cards(page).last()).toHaveAttribute("data-name", "Seated Lateral Raise");
  await expect(cards(page).last()).toContainText("from your chat");
  expect(prompts.chat[0]).toContain("dumbbells, resistance bands, bench");
  expect(prompts.chat[0]).not.toContain("MED-MARKER-NEVER-SENT");
  await page.getByTestId("exgen-chat").screenshot({ path: "test-results/v21430-shots/generator-chat-360.png" });
  await page.getByRole("button", { name: "Add Seated Lateral Raise" }).click();
  const f = page.getByTestId("exgen-add-form");
  await expect(f.getByRole("button", { name: "Monday" })).toHaveAttribute("aria-pressed", "true");
  await expect(f.getByRole("button", { name: "Thursday" })).toHaveAttribute("aria-pressed", "true");
  await expect(f.getByLabel("Weight (kg)")).toHaveValue("4");
  await expect.poll(async () => JSON.stringify((await get("qa_history")) || {})).toContain("[Generate Exercises] Something for my shoulders");
  expect(errors).toEqual([]);
});

test("exit: the warm-up / cool-down is refreshed once per day that got an exercise — and not at all when nothing was added", async ({ page }) => {
  const { prompts } = await setup(page, { guides: true });
  await page.getByTestId("exgen-open").first().click();
  await expect(cards(page)).toHaveCount(3);
  await page.getByTestId("exgen-exit").click();                               // nothing added
  await page.waitForTimeout(800);
  expect(prompts.warm).toBe(0);
  await page.getByTestId("exgen-open").first().click();
  await expect(cards(page)).toHaveCount(3);
  for (const name of ["Dumbbell Floor Press", "Wall Sit"]) {
    await page.getByRole("button", { name: "Add " + name }).click();
    const f = page.getByTestId("exgen-add-form");
    await f.getByRole("button", { name: CAP(OTHER) }).click();
    await f.getByTestId("exgen-add-confirm").click();
    await expect(page.getByTestId("exgen-msg")).toContainText(name + " added to");
  }
  expect(prompts.warm).toBe(0);                                                 // nothing refreshes until Exit
  await page.getByTestId("exgen-exit").click();
  await expect.poll(() => prompts.warm).toBe(2);                                // two days, once each
  await page.waitForTimeout(800);
  expect(prompts.warm).toBe(2);
  await expect.poll(async () => { const d = await get("dashboard:data"); return [d.jc.sessionGuides[D].warmup, d.jc.sessionGuides[OTHER].warmup]; }).toEqual(["new warm-up", "new warm-up"]);
});

async function asTier(page, tier) {
  await putPath("apps/lifecare", { entitlements: { [ME]: { tier, source: "admin" } } });
  await page.addInitScript(() => { localStorage.setItem("lc_flags", JSON.stringify({ useTiers: true })); });
  const r = await openApp(page, "member");
  await page.waitForFunction(() => window._lcPlan && window._lcPlan.loaded);
  await tab(page, "My Exercise");
  return r;
}
test.afterAll(async () => { await putPath("apps/lifecare", null); });

test("tiers: Bronze has the manual '+ Add Exercise' only — no generate button; Silver has the generate button", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await asTier(page, "bronze");
  await expect(page.getByRole("button", { name: "+ Add Exercise", exact: true }).first()).toBeVisible();
  await expect(page.getByTestId("exgen-open")).toHaveCount(0);
  await page.screenshot({ path: "test-results/v21430-shots/bronze-my-exercise-360.png" });
  await putPath("apps/lifecare", { entitlements: { [ME]: { tier: "silver", source: "admin" } } });
  await page.evaluate(async () => { const m = await import("/Life-Care/src/lib/myPlan.js"); await m.loadPlan(); });
  await expect(page.getByTestId("exgen-open").first()).toBeVisible();
  expect(errors).toEqual([]);
});
