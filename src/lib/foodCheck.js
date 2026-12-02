// v2.70.0 (30 Nov B2/B3): the Food Checker's photo check, shared by My Shop and the "What is this?" box (so the box runs
// the SAME check and adds to lists the SAME way). Moved here unchanged from Shop.jsx.
import { readImageForAI } from "./image.js";
import { healthBrief } from "./personHealth.js";   // v2.88.0 (F11)
import { withAdditives } from "./offMatch.js";
import { addFields, aiAdd } from "./additives.js";
import { handleApiError } from "./api.js";
import { NO_FOOD_RULE, PORTION_RULES, finishSnap, noFood } from "./snap.js";
import { withRuleRating } from "./rag.js";
import { kcalTargetText } from "./goals.js";

/** The request text (as in Shop since v2.14.1). person = the person's record (for the kcal target). */
export function foodCheckText(descHint, isJC, person) {
  return "Identify this food or product." + descHint + NO_FOOD_RULE + PORTION_RULES + " Read any nutrition label if visible. Classify as 'packaged' if it is a pre-made supermarket product or 'ingredient' if it is a home-made recipe cooked from scratch. If 'ingredient', list the individual ingredients needed. Return ONLY JSON: {\"isFood\":true/false,\"assumed\":\"the size or weight these values are for, e.g. 28g bar\",\"name\":\"product or food name\",\"kcal\":calories_per_serving,\"protein\":grams,\"fat\":total_fat_grams,\"satFat\":saturated_fat_grams,\"addedSugar\":added_sugar_grams_only_not_natural_sugars,\"carbs\":carbs_grams,\"fibre\":fibre_grams,\"salt\":salt_grams,\"rating\":\"GREAT or AMBER or RED based on healthiness\",\"itemType\":\"packaged or ingredient\",\"ingredients\":[\"item1\",\"item2\"] (empty array if packaged),\"suitability\":\"ONE sentence suitability for " + (isJC ? "JC, " + kcalTargetText(person) + ", <20g sat fat; health: " + healthBrief(person) : "Becks, " + kcalTargetText(person) + ", <20g sat fat; health: " + healthBrief(person)) + "\"}";
}
export function descHintOf(desc) { var d = String(desc || "").trim(); return d ? " The user describes this as: \"" + d + "\". PREFER the user's description over your own size or product guess." : ""; }
/** The result shown by the Food Checker (or { noFood: true }). */
export function previewFrom(info, fallbackName) {
  if (noFood(info)) return { noFood: true, name: info.name || "" };
  info = finishSnap(info);   // v2.80.6 (F5): ONE portion (label per-portion / a shareable item ÷ N), kcal
  return withRuleRating(Object.assign(aiAdd(info), { basis: info.basis || "", labelPortion: info.labelPortion || "", portionsOf: info.portionsOf || 1, assumed: info.assumed || "", name: info.name || fallbackName || "Unknown", kcal: info.kcal || 0, protein: info.protein || 0, fat: info.fat || 0, satFat: info.satFat || 0, totalGrams: parseFloat(info.totalGrams) || null, addedSugar: info.addedSugar || 0, rating: info.rating || "AMBER", itemType: info.itemType || "packaged", ingredients: info.ingredients || [], suitability: info.suitability || "" }));
}
/** The new list item from a Food Checker result (dinners also get protein/fat per person, time and a shopping line). */
export function listItemFrom(cp, cat) {
  var it = withRuleRating({ id: "custom_" + Date.now(), name: cp.name, jcKcal: cp.kcal, beckKcal: cp.kcal, protein: cp.protein || 0, fat: cp.fat || 0, satFat: cp.satFat || 0, addedSugar: cp.addedSugar || 0, carbs: cp.carbs || 0, fibre: cp.fibre || 0, salt: cp.salt || 0, rating: cp.rating, itemType: cp.itemType || "packaged", ingredients: cp.ingredients || [], freq: "Daily", isCustom: true }); /* D11: rule rating */
  Object.assign(it, addFields(cp));   // v2.77.0 (E2) / v2.81.0 (F6): the additives (and where they came from) travel with the item
  if (cat === "dinner") { it.jcProt = cp.protein; it.beckProt = cp.protein; it.jcFat = cp.fat; it.beckFat = cp.fat; it.time = 30; it.shop = (cp.itemType === "ingredient" && cp.ingredients && cp.ingredients.length > 0) ? cp.ingredients : [cp.name]; }
  return it;
}
/** The photo check itself → previewFrom(...). */
export async function runFoodCheck(file, desc, isJC, person) {
  var img = await readImageForAI(file);
  var resp = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-lc-feature": "snap", "Content-Type": "application/json", "x-api-key": await window.ensureApiKey(), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
    body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 500, messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: img.mediaType, data: img.data } }, { type: "text", text: foodCheckText(descHintOf(desc), isJC, person) }] }] }) });
  var result = await resp.json();
  var apiErr = handleApiError(result); if (apiErr) throw new Error(apiErr);
  var txt = ""; (result.content || []).forEach(function(c) { if (c.text) txt += c.text; });
  var m = txt.replace(/```json|```/g, "").trim().match(/\{[\s\S]*\}/); if (!m) throw new Error("No JSON found");
  return withAdditives(previewFrom(JSON.parse(m[0]), String(desc || "").trim()));   // v2.81.0 (F6)
}
/** A Food Checker result added to the generated shopping list (as My Shop does). */
export function withShopLine(prev, itemText) {
  if (!Array.isArray(prev)) return [{ zone: "Health & Free From", items: [itemText] }];
  var zoned = prev.length > 0 && typeof prev[0] === "object" && prev[0].zone;
  if (!zoned) return [].concat(prev, [itemText]).sort();
  var found = false, nz = prev.map(function(z) { if (z.zone === "Health & Free From") { found = true; return { zone: z.zone, items: [].concat(z.items, [itemText]).sort() }; } return z; });
  if (!found) nz.push({ zone: "Health & Free From", items: [itemText] });
  return nz;
}
