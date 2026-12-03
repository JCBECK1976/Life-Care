import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";
import { snapPrompt, requestBody, finishSnap, settleRecheck, basisLine, recheckLine } from "../src/lib/snap.js";

// v2.80.6 (F5, Architect 1 Dec 23:45): portions and Re-check consistency.
//  1 label → the label's per-portion values + "Label: per 1/4"; kcal never kJ
//  2 several identical items → ONE item + countSeen (B5)
//  3 one large shareable item → whole ÷ N for EVERY value, "1 of ~N portions", Portions = 1
//  4 Re-check starts from the previous result, temperature 0; no change stated → the values stay (garlic bread 620 → 820 was the bug)
// The model's replies are FIXTURES (mocked): the app's handling is tested here; the model itself is checked by JC on /build/.
const PNG = { name: "p.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") };
const reply = (obj) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text: JSON.stringify(obj) }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } }) });
const FIX = {
  label: { isFood: true, name: "Garlic pizza bread", basis: "label", labelPortion: "per 1/4 pizza bread", portionsOf: 1, kcal: 206, protein: 6.1, fat: 7.9, satFat: 3.2, addedSugar: 1.1, carbs: 27, fibre: 1.4, salt: 0.9, countSeen: 1, change: "" },
  biscuits: { isFood: true, name: "Digestive biscuit", basis: "item", portionsOf: 1, kcal: 80, protein: 1, fat: 3.5, satFat: 1.6, addedSugar: 2.5, carbs: 10, fibre: 0.5, salt: 0.15, countSeen: 7, change: "" },
  garlicWhole: { isFood: true, name: "Garlic bread", basis: "share", portionsOf: 4, totalGrams: 280, components: [{ name: "garlic bread", grams: 280 }], kcal: 840, protein: 20, fat: 36, satFat: 16, addedSugar: 4, carbs: 108, fibre: 6, salt: 3.2, countSeen: 1, change: "" },
  garlicDrift: { isFood: true, name: "Garlic bread", basis: "share", portionsOf: 4, totalGrams: 380, kcal: 1120, protein: 26, fat: 50, satFat: 22, addedSugar: 6, carbs: 140, fibre: 8, salt: 4.2, countSeen: 1, change: "" },
};
async function snapWith(page, first, second) {
  const bodies = [];
  await page.route("https://api.anthropic.com/**", (r) => { const t = r.request().postData() || ""; if (!/"type":"image"/.test(t)) return r.fallback(); bodies.push(JSON.parse(t)); return r.fulfill(reply(bodies.length === 1 ? first : second || first)); });
  await page.getByTestId("home-snap-tile").click();
  await page.getByTestId("wit-choose").locator("input").setInputFiles(PNG);
  await page.getByTestId("share-eat").click();
  await page.getByTestId("wit-eat-check").click();
  await expect(page.getByTestId("wit-eat-result")).toBeVisible();
  return bodies;
}

test("unit: the prompt carries the label / identical items / shareable rules, kcal not kJ; first check AND Re-check at temperature 0; Re-check starts from the previous result", () => {
  const p = snapPrompt({ plannedName: "", desc: "" });
  expect(p).toContain("PER-PORTION values"); expect(p).toContain("never kJ"); expect(p).toContain("portionsOf"); expect(p).toContain("countSeen");
  const img = { type: "image", source: { type: "base64", media_type: "image/png", data: "x" } };
  expect(requestBody({ deep: false }, img).temperature).toBe(0);
  const deep = requestBody({ deep: true, prev: { name: "Garlic bread", kcal: 210 } }, img);
  expect(deep.temperature).toBe(0);
  expect(deep.messages[0].content[1].text).toContain('The previous result was: {"name":"Garlic bread","kcal":210}');
  expect(deep.messages[0].content[1].text).toContain("START FROM IT");
});

test("unit: a shareable item → ONE portion = whole ÷ N for every value; label values untouched; kJ → kcal; Re-check with no change keeps the values", () => {
  const g = finishSnap(FIX.garlicWhole);
  expect([g.kcal, g.protein, g.fat, g.satFat, g.addedSugar, g.carbs, g.fibre, g.salt, g.totalGrams]).toEqual([210, 5, 9, 4, 1, 27, 1.5, 0.8, 70]);
  expect(g.components[0].grams).toBe(70); expect(basisLine(g)).toBe("1 of ~4 portions");
  expect(finishSnap(FIX.label).kcal).toBe(206); expect(basisLine(finishSnap(FIX.label))).toBe("Label: per 1/4 pizza bread");
  expect(finishSnap({ isFood: true, kJ: 862 }).kcal).toBe(206);
  const again = settleRecheck(g, finishSnap(FIX.garlicDrift));                                    // the same photo, no stated change
  expect(again.kcal).toBe(210); expect(recheckLine(again)).toBe("Couldn't improve this, so I kept the previous values. Please help by providing a bit more information to help your companion analysis.");
  const changed = settleRecheck(g, Object.assign(finishSnap(FIX.garlicDrift), { change: "You said it was the large one (380 g)" }));
  expect(changed.kcal).toBe(280); expect(recheckLine(changed)).toBe("Re-check: You said it was the large one (380 g)");
});

test("label photo → the label's per-portion values and 'Label: per 1/4 pizza bread'", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openApp(page);
  await snapWith(page, FIX.label);
  const f = page.getByTestId("wit-eat-form");
  await expect(f.getByTestId("wit-eat-values")).toContainText("206 kcal");
  await expect(f.getByTestId("snap-basis")).toHaveText("Label: per 1/4 pizza bread");
  await f.screenshot({ path: "test-results/v2806-shots/f5-label.png" });
});

test("7 biscuits → ONE biscuit (~80 kcal), '7 seen in photo', Portions 1", async ({ page }) => {
  await openApp(page);
  await snapWith(page, FIX.biscuits);
  const f = page.getByTestId("wit-eat-form");
  await expect(f.getByTestId("wit-eat-values")).toContainText("80 kcal");
  await expect(f.getByTestId("snap-count-seen")).toHaveText("7 seen in photo");
  await expect(f.getByTestId("snap-qty")).toHaveValue("1");
});

test("whole garlic bread → one portion (840 ÷ 4 = 210 kcal), '1 of ~4 portions', Portions 1; Re-check with nothing new keeps 210 and says so", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openApp(page);
  const bodies = await snapWith(page, FIX.garlicWhole, FIX.garlicDrift);
  const f = page.getByTestId("wit-eat-form");
  await expect(f.getByTestId("wit-eat-values")).toContainText("210 kcal");
  await expect(f.getByTestId("snap-basis")).toHaveText("1 of ~4 portions");
  await expect(f.getByTestId("snap-qty")).toHaveValue("1");
  await f.getByTestId("wit-eat-recheck").click();
  await expect(f.getByTestId("snap-change")).toHaveText("Couldn't improve this, so I kept the previous values. Please help by providing a bit more information to help your companion analysis.");
  await expect(f.getByTestId("wit-eat-values")).toContainText("210 kcal");                        // not 280 (the 620 → 820 jump)
  expect(bodies[1].temperature).toBe(0);
  expect(bodies[1].messages[0].content[1].text).toContain('"portionsOf":4');                      // the previous (whole) result was sent
  await f.screenshot({ path: "test-results/v2806-shots/f5-garlic-bread-recheck.png" });
});
