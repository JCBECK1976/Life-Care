// v2.72.0 (30 Nov, Help Me with What to Eat): its photo request, shared by My Eating and the "What is this?" box.
// Moved here unchanged from Eating.jsx (same prompt, same person context).
import { readImageForAI } from "./image.js";
import { withAdditives } from "./offMatch.js";
import { aiAdd } from "./additives.js";
import { handleApiError } from "./api.js";
import { noFood } from "./snap.js";
import { withRuleRating } from "./rag.js";
import { kcalTargetText } from "./goals.js";

export function helpEatPrompt(catLabel, where, isJC2, person) {
  var personCtx = isJC2 ? "JC, male 49, " + kcalTargetText(person) + ", 110-130g protein, under 20g sat fat, under 25g added sugar, 30-35g fibre. Thyroid issues (TSH 14.2), statin 20mg, HbA1c 43." : "Becks, female 48, " + kcalTargetText(person) + ", 90-110g protein, under 20g sat fat (critical — LDL 7.2, Total Cholesterol 9.6, suspected FH), under 25g added sugar, 25-30g fibre. Perimenopausal, citalopram, atorvastatin.";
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
