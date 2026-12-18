// v2.72.0 (30 Nov, Help Me with What to Eat): its photo request, shared by My Eating and the "What is this?" box.
// Moved here unchanged from Eating.jsx (same prompt, same person context).
import { readImageForAI } from "./image.js";
import { healthBrief } from "./personHealth.js";   // v2.88.0 (F11)
import { withAdditives } from "./offMatch.js";
import { aiAdd } from "./additives.js";
import { handleApiError } from "./api.js";
import { noFood } from "./snap.js";
import { withRuleRating } from "./rag.js";
import { kcalTargetText, dayStatus } from "./goals.js";
import { isoDay } from "./calories.js";
import { fuzzyFind } from "./foodSearch.js";

export function helpEatPrompt(catLabel, where, isJC2, person) {
  var personCtx = isJC2 ? "JC, " + kcalTargetText(person) + ", 110-130g protein, under 20g sat fat, under 25g added sugar, 30-35g fibre. Health: " + healthBrief(person) + "." : "Becks, " + kcalTargetText(person) + ", 90-110g protein, under 20g sat fat (critical), under 25g added sugar, 25-30g fibre. Health: " + healthBrief(person) + ".";
  var locationHint = String(where || "").trim() ? " The user is at or considering: " + String(where).trim() + "." : "";
  return "This person needs help choosing a " + catLabel + " option." + locationHint + " Person profile: " + personCtx + " Analyse the image (menu, buffet, shelf, food options). FIRST decide whether the photo shows any food, drink, menu or food options at all. If it does NOT (for example a person, a room, a blank, dark or blurred photo), set \"isFood\": false, every value 0, and say briefly what you see in \"name\"; otherwise set \"isFood\": true. Recommend the BEST suitable option and explain why. Include portion advice if relevant (e.g. 'have half portion', 'skip the side'). Return ONLY JSON: {\"isFood\":true/false,\"name\":\"recommended food/meal name\",\"kcal\":estimated_calories,\"protein\":grams,\"fat\":total_fat_grams,\"satFat\":saturated_fat_grams,\"addedSugar\":added_sugar_grams_only_not_natural_sugars,\"carbs\":carbs_grams,\"fibre\":fibre_grams,\"salt\":salt_grams,\"rating\":\"GREAT or AMBER or RED\",\"recommendation\":\"2-3 sentences explaining why this is the best choice and any portion/modification advice\",\"alternatives\":\"1 sentence naming one alternative if available\"}";
}
export function helpEatResultFrom(info, cat) {
  if (noFood(info)) return { noFood: true, name: info.name || "" };
  return withRuleRating(Object.assign(aiAdd(info), { name: info.name || "Unknown", kcal: info.kcal || 0, protein: info.protein || 0, fat: info.fat || 0, satFat: info.satFat || 0, addedSugar: info.addedSugar || 0, carbs: info.carbs || 0, fibre: info.fibre || 0, salt: info.salt || 0, rating: info.rating || "AMBER", recommendation: info.recommendation || "", alternatives: info.alternatives || "", category: cat }));
}
export async function runHelpEat(file, cat, where, isJC, person) {
  var img = await readImageForAI(file);
  var resp = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-lc-feature": "snap", "Content-Type": "application/json", "x-api-key": await window.ensureApiKey(), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
    body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 800, messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: img.mediaType, data: img.data } }, { type: "text", text: helpEatPrompt(cat, where, isJC, person) }] }] }) });
  var result = await resp.json();
  var apiErr = handleApiError(result); if (apiErr) throw new Error(apiErr);
  var txt = ""; (result.content || []).forEach(function(c) { if (c.text) txt += c.text; });
  var m = txt.replace(/```json|```/g, "").trim().match(/\{[\s\S]*\}/); if (!m) throw new Error("No JSON found");
  return withAdditives(helpEatResultFrom(JSON.parse(m[0]), cat));   // v2.81.0 (F6)
}

// v2.148.0 — Y6 (Architect 18 Dec 19:48, JC): the text-only request (no photo). The text may be a PLACE or a DESCRIPTION
// of what they fancy; a description is answered from their OWN list first, then a general idea that fits their targets and
// what's left today. It never ends empty or with a refusal: helpEatFallback picks from their list in code.
function personLine(isJC2, person) {
  return isJC2 ? "JC, " + kcalTargetText(person) + ", 110-130g protein, under 20g sat fat, under 25g added sugar, 30-35g fibre. Health: " + healthBrief(person) + "." : "Becks, " + kcalTargetText(person) + ", 90-110g protein, under 20g sat fat (critical), under 25g added sugar, 25-30g fibre. Health: " + healthBrief(person) + ".";
}
var kcalOf = function(it, isJC2) { return Number(it.kcal) || Number(isJC2 ? it.jcKcal : it.beckKcal) || 0; };
/** "about 900 kcal left of the 1,960 kcal goal (1,060 eaten so far)" — or why it's unknown. */
export function leftToday(person) {
  var ds = dayStatus(person, isoDay(new Date()), null);
  if (ds.goal == null) return "unknown (calorie goal not set yet)";
  return "about " + Math.max(0, Math.round(ds.goal - ds.kcal)) + " kcal left of the " + Math.round(ds.goal) + " kcal goal (" + Math.round(ds.kcal) + " eaten so far)";
}
export function helpEatTextPrompt(catLabel, text, isJC2, person, own) {
  var list = (own || []).slice(0, 40).map(function(it) { var k = kcalOf(it, isJC2); return it.name + (k ? " (" + k + " kcal)" : ""); }).join("; ");
  return "This person needs help choosing a " + catLabel + " option. They typed: \"" + String(text).trim() + "\". This may be a PLACE (a shop, restaurant, chain or situation) or a DESCRIPTION of what they fancy eating (for example 'something warm and spicy')." +
    " Person profile: " + personLine(isJC2, person) +
    "\nTHEIR OWN " + catLabel.toUpperCase() + " LIST: " + (list || "(empty)") +
    "\nLEFT TODAY: " + leftToday(person) +
    "\nIf it is a place: research what it typically offers and recommend the BEST suitable " + catLabel + " option. Include portion advice if relevant (e.g. 'have half portion', 'skip the side')." +
    " If it is a description: choose from THEIR OWN LIST first when one fits (use its exact name, \"fromList\": true); otherwise suggest a general idea that fits their targets and what's left today (\"fromList\": false)." +
    " Always return ONE concrete option: never refuse, never ask for a place or a photo, never leave \"name\" empty." +
    " Classify as 'packaged' if it is a pre-made supermarket product or 'ingredient' if it is home-made/cooked from scratch. If 'ingredient', list individual ingredients needed." +
    " Return ONLY JSON: {\"name\":\"recommended food/meal name\",\"kcal\":estimated_calories,\"protein\":grams,\"fat\":total_fat_grams,\"satFat\":saturated_fat_grams,\"addedSugar\":added_sugar_grams_only_not_natural_sugars,\"carbs\":carbs_grams,\"fibre\":fibre_grams,\"salt\":salt_grams,\"rating\":\"GREAT or AMBER or RED\",\"itemType\":\"packaged or ingredient\",\"ingredients\":[\"item1\",\"item2\"] (empty array if packaged),\"recommendation\":\"2-3 sentences explaining why this is the best choice and any portion/modification advice\",\"alternatives\":\"1 sentence naming one alternative if available\",\"fromList\":true or false}";
}
/** The answer's JSON if it names a real option, else null (a refusal, no JSON, or an empty name). */
export function usableHelpEat(txt) {
  var m = String(txt || "").replace(/```json|```/g, "").trim().match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { var info = JSON.parse(m[0]); return info && String(info.name || "").trim() ? info : null; } catch (e) { return null; }
}
/** Code fallback: the best match in their own list for what they typed, else their best-rated item, else a general idea. */
export function helpEatFallback(text, own, catLabel, defaults, isJC2) {
  var pool = (own || []).filter(function(it) { return it && it.name; });
  var pick = pool.length ? (fuzzyFind(String(text || ""), pool, function(it) { return it.name; }, 1)[0] || pool.filter(function(it) { return it.rating === "GREAT"; })[0] || pool[0]) : null;
  var fromList = !!pick;
  if (!pick) pick = (defaults || []).filter(function(it) { return it && it.name; })[0] || { name: "A lighter " + catLabel + " with protein and vegetables", rating: "AMBER" };
  return { name: pick.name, kcal: kcalOf(pick, isJC2), protein: pick.protein || 0, fat: pick.fat || 0, satFat: pick.satFat || 0, addedSugar: pick.addedSugar || 0, carbs: pick.carbs || 0, fibre: pick.fibre || 0, salt: pick.salt || 0,
    rating: pick.rating || "AMBER", itemType: pick.itemType || "packaged", ingredients: pick.ingredients || [], fromList: fromList,
    recommendation: fromList ? "From your " + catLabel + " list — the closest to what you described." : "A general " + catLabel + " idea that fits your targets; check it against what's left today.", alternatives: "" };
}
