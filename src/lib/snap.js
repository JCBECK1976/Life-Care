// v2.6.5 D15 (JC, 10 Nov 20:15): photo portion checks.
//  • First check: temperature 0, explicit grams per component.
//  • Re-check: an INDEPENDENT deep dive (no earlier estimate is passed in): component by component, grams each,
//    plate/portion cues, the user's description first. Shown as "Re-check deep dive — re-assessed outcome" with a
//    one-line comparison against the first check. Confirm uses whichever result is shown last.
import { rateByPortion } from "./rag.js";

var JSON_SHAPE = '{"isFood":true/false,"name":"what you see","matchesPlanned":true/false,"portionSize":"small or medium or large","components":[{"name":"component name","grams":estimated_grams}],"totalGrams":total_estimated_grams,"kcal":calories,"protein":grams,"fat":total_fat,"satFat":sat_fat,"addedSugar":added_sugar_grams_only_not_natural_sugars,"carbs":carbs_grams,"fibre":fibre_grams,"salt":salt_grams,"portionNote":"ONE sentence comparing portion size to standard","countSeen":how_many_of_the_same_item_are_in_the_photo}';
/* v2.61.0 (30 Nov B5): a cluster of the same item → the values for ONE item, plus how many were seen (the person sets Portions). */
export var CLUSTER_RULE = " If the photo shows SEVERAL of the SAME item (biscuits, crackers, sweets, nuggets, multipack bars and similar), give the name, components, totalGrams and every nutrition value for ONE single item only, and set countSeen to how many you can see. Otherwise countSeen is 1. If the user's description gives a count or a size (e.g. \"1 biscuit\"), follow the description for the item.";
/** v2.61.0 (B5): the Snap values × Portions (what is saved). */
export function scaleSnap(info, portions) {
  var q = parseFloat(portions); if (!(q > 0)) q = 1; if (!info || q === 1) return info;
  var o = Object.assign({}, info), r1 = function(v) { return Math.round((parseFloat(v) || 0) * q * 10) / 10; };
  ["protein", "fat", "satFat", "addedSugar", "carbs", "fibre", "salt"].forEach(function(k) { if (info[k] != null) o[k] = r1(info[k]); });
  if (info.kcal != null) o.kcal = Math.round((parseFloat(info.kcal) || 0) * q);
  if (info.totalGrams != null) o.totalGrams = Math.round((parseFloat(info.totalGrams) || 0) * q);
  o.portions = q; return o;
}

// v2.14.1: every food photo prompt must say whether there is food at all. With no food the app shows NO_FOOD_MSG,
// no rating and no nutrition, and Confirm is disabled (only Re-check and Cancel).
export var NO_FOOD_RULE = " FIRST decide whether the photo shows food or drink at all. If it does NOT (for example a person, a room, a screen, a blank, dark or blurred photo), set \"isFood\": false, set every nutrition value to 0 and say briefly what you see in \"name\". Otherwise set \"isFood\": true.";
export var NO_FOOD_MSG = "No food found in this photo — try another photo, or add a description and Re-check";
export function noFood(info) { return !info || info.isFood === false || info.isFood === "false"; }

export function snapPrompt(o) {
  var planned = o.plannedName ? "The planned meal was: " + o.plannedName + "." : "Nothing was planned for this slot: identify the food (one combined meal if several foods are on the plate).";
  var desc = o.desc ? " The user describes it as: \"" + o.desc + "\". PREFER the user's description over your own size or product guess." : "";
  if (o.deep) {
    return "Re-check deep dive: give an independent, careful second opinion on this food photo. " + planned + desc
      + " Work component by component: list every food on the plate separately and estimate the weight in grams of each, using the plate size, cutlery, packaging and other portion cues in the photo. Then work out the nutrition of each component and add them up."
      + NO_FOOD_RULE + CLUSTER_RULE + " Return ONLY JSON: " + JSON_SHAPE;
  }
  return "Analyze this food portion. " + planned + desc + " Estimate the ACTUAL portion shown, with an estimated weight in grams for each component." + NO_FOOD_RULE + CLUSTER_RULE + " Return ONLY JSON: " + JSON_SHAPE;
}

export function requestBody(o, image) {
  var body = { model: "claude-sonnet-4-6", max_tokens: o.deep ? 1000 : 700, messages: [{ role: "user", content: [image, { type: "text", text: snapPrompt(o) }] }] };
  if (!o.deep) body.temperature = 0;          // first check: as repeatable as possible
  return body;
}

// "~450g — rice 200g, sausages 120g, beans 130g"
export function gramsLine(info) {
  if (!info) return "";
  var comps = Array.isArray(info.components) ? info.components.filter(function(c) { return c && c.name; }) : [];
  var total = parseFloat(info.totalGrams) || comps.reduce(function(a, c) { return a + (parseFloat(c.grams) || 0); }, 0);
  var parts = comps.map(function(c) { return c.name + (parseFloat(c.grams) ? " " + Math.round(parseFloat(c.grams)) + "g" : ""); });
  if (total || parts.length) return (total ? "~" + Math.round(total) + "g" : "") + (parts.length ? (total ? " — " : "") + parts.join(", ") : "");
  return info.assumed || "";
}

export function sizeAndRag(info) {
  var r = rateByPortion({ jcKcal: info.kcal, beckKcal: info.kcal, satFat: info.satFat, addedSugar: info.addedSugar, fibre: info.fibre, protein: info.protein });
  return (info.portionSize || "—") + " · " + r.rating;
}
export function compareLine(first, deep) { return "First check: " + sizeAndRag(first) + " → Deep dive: " + sizeAndRag(deep); }

/* v2.67.0 (Architect 30 Nov 19:00, B6): does a matched list item differ from the Snap's PER-PORTION values?
   kcal: by more than 5% AND more than 10 kcal (the larger tolerance); protein / sat fat / sugar / salt: by more than 0.5 g.
   → [{ k, label, list, snap }] (empty = the same). */
var DIFF_G = [["protein", "protein", ["protein", "jcProt"]], ["satFat", "sat fat", ["satFat"]], ["addedSugar", "sugar", ["addedSugar", "sugar"]], ["salt", "salt", ["salt"]]];
var firstNum = function(o, ks) { for (var i = 0; i < ks.length; i++) { var v = parseFloat(o && o[ks[i]]); if (isFinite(v)) return v; } return null; };
export function listDiff(item, per, isJC) {
  var out = [], lk = firstNum(item, isJC === false ? ["beckKcal", "kcal", "jcKcal"] : ["jcKcal", "kcal", "beckKcal"]), sk = parseFloat(per && per.kcal);
  if (lk != null && isFinite(sk) && Math.abs(sk - lk) > Math.max(10, lk * 0.05)) out.push({ k: "kcal", label: "kcal", list: Math.round(lk), snap: Math.round(sk) });
  DIFF_G.forEach(function(d) { var l = firstNum(item, d[2]), v = parseFloat(per && per[d[0]]); if (l != null && isFinite(v) && Math.abs(v - l) > 0.5) out.push({ k: d[0], label: d[1], list: l, snap: v }); });
  return out;
}
export function diffLines(diff) { return diff.map(function(d) { return "Your list: " + d.list + (d.k === "kcal" ? " kcal" : "g " + d.label) + " · Snap: " + d.snap + (d.k === "kcal" ? " kcal" : "g " + d.label); }).join("\n"); }
/** The list item with the Snap's PER-PORTION values (never × Portions). */
export function withSnapValues(item, per) {
  var n = function(v) { var x = parseFloat(v); return isFinite(x) ? x : 0; }, k = Math.round(n(per.kcal));
  return Object.assign({}, item, { kcal: k, jcKcal: k, beckKcal: k, protein: n(per.protein), jcProt: n(per.protein), beckProt: n(per.protein), fat: n(per.fat), jcFat: n(per.fat), beckFat: n(per.fat),
    satFat: n(per.satFat), addedSugar: n(per.addedSugar), carbs: n(per.carbs), fibre: n(per.fibre), salt: n(per.salt) });
}
