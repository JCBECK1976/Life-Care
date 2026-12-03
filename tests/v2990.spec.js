import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import * as snap from "../src/lib/snap.js";
const { snapPrompt, itemRecheckPrompt, settleRecheck, recheckLine } = snap;
const recheckQuestion = (i) => (snap.recheckQuestion ? snap.recheckQuestion(i) : undefined);

// v2.99.0 (K5, Architect 3 Dec 15:05): Re-check when unsure. If the AI can't identify the food or can't improve the values,
// the PREVIOUS values are kept and the card says "Couldn't improve this, so I kept the previous values. Please help by
// providing a bit more information to help your companion analysis." The AI may add ONE short specific question (e.g.
// "Which brand?"), shown under that line. The person answers in the "Enter any differences…" box and taps Re-check again.
// The model's replies are fixtures (mocked); the real model is checked by JC on /build/.
const MSG = "Couldn't improve this, so I kept the previous values. Please help by providing a bit more information to help your companion analysis.";
const NS = "?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const KEY = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json" + NS;
const get = async (k) => { const v = await (await fetch(KEY(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const put = (k, v) => fetch(KEY(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(v)) });
const PNG = { name: "p.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") };
const reply = (obj) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text: JSON.stringify(obj) }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } }) });
const ITEM = { id: "t_k5", name: "Protein Bar K5", jcKcal: 200, beckKcal: 200, protein: 20, fat: 7, satFat: 3, addedSugar: 2, carbs: 20, fibre: 3, salt: 0.3, rating: "GOOD", servingDesc: "1 bar" };
const FOOD = { isFood: true, name: "Pasta bake", kcal: 520, protein: 22, fat: 18, satFat: 8, addedSugar: 2, carbs: 64, fibre: 5, salt: 1.4, basis: "item", portionsOf: 1, countSeen: 1, change: "" };

test("unit: no improvement → the previous values + the message (+ ONE question); not identified on Re-check → the previous values too; prompts ask for it", () => {
  const prev = { ...FOOD };
  const same = settleRecheck(prev, { ...FOOD, kcal: 600, change: "", question: "Which brand?" });
  expect(same.kcal).toBe(520);
  expect(recheckLine(same)).toBe(MSG);
  expect(snap.UNSURE_MSG).toBe(MSG);
  expect(recheckQuestion(same)).toBe("Which brand?");
  const lost = settleRecheck(prev, { isFood: false, name: "unclear", kcal: 0, question: "Roughly what weight?" });
  expect(lost.isFood).toBe(true); expect(lost.kcal).toBe(520);                                       // never wiped by an unsure Re-check
  expect(recheckLine(lost)).toBe(MSG);
  expect(recheckQuestion(lost)).toBe("Roughly what weight?");
  const better = settleRecheck(prev, { ...FOOD, kcal: 610, change: "You said a large dish" });
  expect(better.kcal).toBe(610); expect(recheckQuestion(better)).toBe("");
  for (const p of [snapPrompt({ deep: true, prev, desc: "", plannedName: "" }), itemRecheckPrompt({ name: "Bar" }, "", prev)]) {
    expect(p).toMatch(/ONE short specific question/);
    expect(p).toMatch(/"question"/);
  }
});

test("a list pick: Re-check unsure → previous values kept, the message and the question; answer in the box, Re-check again → improved", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page);
  const bodies = [];
  await page.route("https://api.anthropic.com/**", (r) => { const t = r.request().postData() || ""; if (!/from the person's list \(no photo\)/.test(t)) return r.fallback(); bodies.push(t);
    return r.fulfill(reply(bodies.length === 1 ? { isFood: true, name: ITEM.name, kcal: 200, protein: 20, fat: 7, satFat: 3, addedSugar: 2, carbs: 20, fibre: 3, salt: 0.3, change: "", question: "Which brand?" }
      : { isFood: true, name: ITEM.name, kcal: 230, protein: 21, fat: 9, satFat: 4, addedSugar: 3, carbs: 21, fibre: 3, salt: 0.3, change: "Grenade Carb Killa: 230 kcal", additives: [], additivesSource: "n/a" })); });
  await put("custom_snacks", [ITEM, ...((await get("custom_snacks")) || []).filter((x) => x.id !== ITEM.id)]);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Eating");
  await page.getByTestId("picker-trigger").filter({ hasText: /Add snack/ }).first().click();
  await page.getByTestId("picker-sheet").getByText("Protein Bar K5 (200 kcal)").first().click();
  const f = page.getByTestId("pick-confirm-form");
  await f.getByRole("button", { name: "↻ Re-check" }).click();
  await expect(f.getByTestId("snap-change")).toHaveText(MSG);
  await expect(f.getByTestId("recheck-question")).toHaveText("Which brand?");
  await expect(f.getByTestId("pick-values")).toContainText("200 kcal");
  await f.screenshot({ path: "test-results/v2990-shots/k5-unsure-question.png" });
  await f.getByLabel("Enter any differences in weight or information").fill("Grenade Carb Killa");
  await f.getByRole("button", { name: "↻ Re-check" }).click();
  await expect(f.getByTestId("pick-values")).toContainText("230 kcal");
  await expect(f.getByTestId("recheck-question")).toHaveCount(0);
  expect(bodies[1]).toContain("Grenade Carb Killa");
  expect(errors).toEqual([]);
});

test("a photo (Home overlay): Re-check can't identify it → the previous values stay, Confirm still works, the message is shown", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openApp(page);
  const bodies = [];
  await page.route("https://api.anthropic.com/**", (r) => { const t = r.request().postData() || ""; if (!/"type":"image"/.test(t)) return r.fallback(); bodies.push(t);
    return r.fulfill(reply(bodies.length === 1 ? FOOD : { isFood: false, name: "can't tell", kcal: 0, protein: 0, fat: 0, satFat: 0, addedSugar: 0, carbs: 0, fibre: 0, salt: 0, question: "Roughly what weight?" })); });
  await page.getByTestId("home-snap-tile").click();
  await page.getByTestId("wit-choose").locator("input").setInputFiles(PNG);
  await page.getByTestId("share-eat").click();
  await page.getByTestId("wit-eat-check").click();
  const f = page.getByTestId("wit-eat-form");
  await expect(f.getByTestId("wit-eat-values")).toContainText("520 kcal");
  await f.getByTestId("wit-eat-recheck").click();
  await expect(f.getByTestId("snap-change")).toHaveText(MSG);
  await expect(f.getByTestId("recheck-question")).toHaveText("Roughly what weight?");
  await expect(f.getByTestId("wit-eat-values")).toContainText("520 kcal");
  await expect(f.getByTestId("snap-no-food")).toHaveCount(0);
  await expect(f.getByTestId("wit-eat-confirm")).toBeEnabled();
  expect(bodies[1]).toMatch(/ONE short specific question/);
  await f.screenshot({ path: "test-results/v2990-shots/k5-photo-unsure.png" });
});
