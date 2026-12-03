// v2.6.5 D15 (JC, 10 Nov 20:15): photo portion checks.
//  • First check: temperature 0, explicit grams per component.
//  • Re-check: an INDEPENDENT deep dive (no earlier estimate is passed in): component by component, grams each,
//    plate/portion cues, the user's description first. Shown as "Re-check deep dive — re-assessed outcome" with a
//    one-line comparison against the first check. Confirm uses whichever result is shown last.
import { rateByPortion } from "./rag.js";

var JSON_SHAPE = '{"isFood":true/false,"name":"what you see","matchesPlanned":true/false,"portionSize":"small or medium or large","components":[{"name":"component name","grams":estimated_grams}],"totalGrams":total_estimated_grams,"kcal":calories,"protein":grams,"fat":total_fat,"satFat":sat_fat,"addedSugar":added_sugar_grams_only_not_natural_sugars,"carbs":carbs_grams,"fibre":fibre_grams,"salt":salt_grams,"portionNote":"ONE sentence comparing portion size to standard","countSeen":how_many_of_the_same_item_are_in_the_photo,"basis":"label or share or item","labelPortion":"the label own portion, e.g. per 1/4 pizza bread (label only, else empty)","portionsOf":usual_number_of_portions_in_the_whole_item_(share_only_else_1),"change":"Re-check only: what you changed and why, else empty"}';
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

/* v2.80.6 (F5, Architect 1 Dec 23:45): portion rules for every food photo.
   1 label visible → the label's PER-PORTION values and its portion definition, in kcal (never kJ): basis "label".
   2 several identical separate items → ONE item + countSeen (CLUSTER_RULE): basis "item".
   3 one large shareable item (garlic bread, pizza, cake, family pack) → values for the WHOLE item + portionsOf N; the app
     divides every value by N (finishSnap) so the result is ONE portion: basis "share". */
export var PORTION_RULES = " PORTIONS: (1) If a NUTRITION LABEL is visible, use the label's PER-PORTION values and the label's own portion definition exactly (e.g. 'per 1/4 pizza bread: 206 kcal'); always kcal, never kJ; set basis \"label\" and labelPortion to that portion (e.g. \"per 1/4 pizza bread\")."
  + " (2) Several identical separate items (biscuits, sweets): values for ONE item, countSeen as above; basis \"item\"."
  + " (3) ONE large shareable item (garlic bread, pizza, a cake, a family pack, a whole loaf): give every value for the WHOLE item and set portionsOf to its usual number of portions (e.g. 4 or 6); basis \"share\". The app divides by portionsOf."
  + " Otherwise basis \"item\" and portionsOf 1. Energy is ALWAYS kcal.";
var NUTRI = ["kcal", "protein", "fat", "satFat", "addedSugar", "carbs", "fibre", "salt", "totalGrams"];
/** The model's reply → what the app shows and saves: ONE portion. kJ → kcal; a shareable item ÷ portionsOf (every value). */
export function finishSnap(info) {
  if (!info || typeof info !== "object") return info;
  var o = Object.assign({}, info);
  if ((o.kcal == null || o.kcal === "") && parseFloat(o.kJ) > 0) o.kcal = Math.round(parseFloat(o.kJ) / 4.184);
  var n = parseFloat(o.portionsOf);
  if (o.basis === "share" && n > 1 && !o._perPortion) {
    o._raw = info; o._wholeKcal = Math.round(parseFloat(info.kcal) || 0);
    NUTRI.forEach(function(k) { if (o[k] != null && o[k] !== "") o[k] = k === "kcal" || k === "totalGrams" ? Math.round((parseFloat(o[k]) || 0) / n) : Math.round((parseFloat(o[k]) || 0) / n * 10) / 10; });
    if (Array.isArray(o.components)) o.components = o.components.map(function(c) { return Object.assign({}, c, { grams: Math.round((parseFloat(c.grams) || 0) / n) }); });
    o._perPortion = true;
  }
  return o;
}
/** The line under the name: "Label: per 1/4 pizza bread" / "1 of ~6 portions" / "" */
export function basisLine(info) {
  if (!info || noFood(info)) return "";
  if (info.basis === "label" && info.labelPortion) return "Label: " + String(info.labelPortion).replace(/^label:\s*/i, "");
  if (info.basis === "share" && parseFloat(info.portionsOf) > 1) return "1 of ~" + Math.round(parseFloat(info.portionsOf)) + " portions";
  return "";
}
/* v2.99.0 (K5, Architect 3 Dec 15:05): Re-check when unsure — the AI can't identify the food or can't improve the values →
   the PREVIOUS values stay, this message is shown, and the AI may add ONE short specific question (shown under it). The
   person answers in the "Enter any differences…" box and taps Re-check again. */
export var UNSURE_MSG = "Couldn't improve this, so I kept the previous values. Please help by providing a bit more information to help your companion analysis.";
export var UNSURE_RULE = " If you can't identify the food, or can't improve the previous values, return the previous values exactly, set \"change\" to \"\", and you may add ONE short specific question for the person in \"question\" (e.g. \"Which brand?\" or \"Roughly what weight?\"); otherwise set \"question\" to \"\".";
var question = function(next) { return String((next && next.question) || "").trim().substring(0, 140); };
/** Re-check consistency: with no change stated, the previous values stay (the same photo must not jump 620 → 820 kcal).
 *  v2.99.0 (K5): a Re-check that can't identify the food (no food) keeps the previous values too, with its question. */
export function settleRecheck(prev, next) {
  if (!prev || noFood(prev) || !next) return next;
  var why = noFood(next) ? "" : String(next.change || "").trim();
  if (!why) return Object.assign({}, prev, { _deep: true, change: "", _unchanged: true, _question: question(next) });
  return Object.assign({}, next, { _deep: true, change: why, _question: "" });
}
/** The Re-check line: what changed, or (K5) that it couldn't improve it. */
export function recheckLine(info) {
  if (!info || !info._deep || noFood(info)) return "";
  return info._unchanged ? UNSURE_MSG : "Re-check: " + info.change;
}
/** v2.99.0 (K5): the AI's one question when it couldn't improve the values, else "". */
export function recheckQuestion(info) { return info && info._deep && info._unchanged ? String(info._question || "") : ""; }

// v2.14.1: every food photo prompt must say whether there is food at all. With no food the app shows NO_FOOD_MSG,
// no rating and no nutrition, and Confirm is disabled (only Re-check and Cancel).
export var NO_FOOD_RULE = " FIRST decide whether the photo shows food or drink at all. If it does NOT (for example a person, a room, a screen, a blank, dark or blurred photo), set \"isFood\": false, set every nutrition value to 0 and say briefly what you see in \"name\". Otherwise set \"isFood\": true.";
export var NO_FOOD_MSG = "No food found in this photo — try another photo, or add a description and Re-check";
export function noFood(info) { return !info || info.isFood === false || info.isFood === "false"; }

export function snapPrompt(o) {
  var planned = o.plannedName ? "The planned meal was: " + o.plannedName + "." : "Nothing was planned for this slot: identify the food (one combined meal if several foods are on the plate).";
  var desc = o.desc ? " The user describes it as: \"" + o.desc + "\". PREFER the user's description over your own size or product guess." : "";
  if (o.deep) {   // v2.80.6 (F5): Re-check STARTS FROM the previous result (consistency), temperature 0
    var prev = o.prev ? " The previous result was: " + JSON.stringify(o.prev) + ". START FROM IT. Only change a value if the user's description adds information or you find a CLEAR error in the previous result; if you change anything, say what and why in \"change\". If nothing needs changing, return the previous values exactly and set \"change\" to \"\"." + UNSURE_RULE : "";
    return "Re-check: a careful second look at this food photo. " + planned + desc + prev
      + " Work component by component (grams each, using plate size, cutlery and packaging cues)."
      + NO_FOOD_RULE + CLUSTER_RULE + PORTION_RULES + " Return ONLY JSON: " + JSON_SHAPE;
  }
  return "Analyze this food portion. " + planned + desc + " Estimate the ACTUAL portion shown, with an estimated weight in grams for each component." + NO_FOOD_RULE + CLUSTER_RULE + PORTION_RULES + " Return ONLY JSON: " + JSON_SHAPE;
}

/** v2.89.0 (H1): Re-check a food chosen from a list (no photo) — the same F5 rules: start from the saved values, change
 *  only with a stated reason, label / shareable rules, kcal. */
export function itemRecheckPrompt(item, desc, prev) {
  return "Re-check: a careful second look at the nutrition of ONE portion of this food from the person's list (no photo): \"" + (item.name || "Food") + "\"" + (item.assumed ? " — portion: " + item.assumed : "") + "."
    + (desc ? " The user adds: \"" + desc + "\". PREFER the user's description." : "")
    + " The previous result was: " + JSON.stringify(prev) + ". START FROM IT. Only change a value if the user's description adds information or you find a CLEAR error in the previous result; if you change anything, say what and why in \"change\". If nothing needs changing, return the previous values exactly and set \"change\" to \"\"." + UNSURE_RULE
    + PORTION_RULES + " Return ONLY JSON: " + JSON_SHAPE;
}
export function requestBody(o, image) {
  var body = { model: "claude-sonnet-4-6", max_tokens: o.deep ? 1000 : 700, messages: [{ role: "user", content: [image, { type: "text", text: snapPrompt(o) }] }] };
  body.temperature = 0;          // v2.80.6 (F5): first check AND Re-check — as repeatable as possible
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
