// v2.68.0 (Architect 30 Nov DECISIONS, C1): colour the nutrient NUMBERS only (food items; never kcal, never the day/week
// totals, never the item's overall dot). UK FSA/DH front-of-pack thresholds — ONE table, unit-tested at the boundaries.
//   per 100 g (food) / per 100 ml (drinks):  LOW ≤ a · MEDIUM > a … ≤ b · HIGH > b
//   portion rule: HIGH whenever one portion has > 30% of the reference intake, whatever the per-100 colour.
// Per-100 figures come from the label / Open Food Facts, or from the Snap's estimated grams. No grams → only the portion rule.
// "sugars" uses the app's sugar figure (addedSugar where that's all there is).
export var FSA = {
  food:  { fat: [3, 17.5], satFat: [1.5, 5], sugars: [5, 22.5], salt: [0.3, 1.5] },
  drink: { fat: [1.5, 8.75], satFat: [0.75, 2.5], sugars: [2.5, 11.25], salt: [0.3, 0.75] },
  portionHigh: { fat: 21, satFat: 6, sugars: 27, salt: 1.8 },   // > 30% of the reference intake
};
export var LEVEL = {
  low:    { color: "#15803d", word: "Low" },      // AA on white (5.0:1)
  medium: { color: "#92400e", word: "Medium" },   // amber text, AA on white (7.1:1)
  high:   { color: "#b91c1c", word: "High" },     // AA on white (6.5:1)
  good:   { color: "#15803d", word: "High in" },  // protein / fibre claim met
};
var n = function(v) { var x = parseFloat(v); return isFinite(x) ? x : null; };

/** "low" | "medium" | "high" | null for fat / satFat / sugars / salt. */
export function fsaLevel(k, portion, grams, drink) {
  var p = n(portion); if (p == null) return null;
  if (FSA.portionHigh[k] != null && p > FSA.portionHigh[k]) return "high";
  var g = n(grams); if (!g || g <= 0) return null;   // no per-100 figure: never guessed
  var t = (drink ? FSA.drink : FSA.food)[k]; if (!t) return null;
  var per100 = p * 100 / g;
  return per100 <= t[0] ? "low" : per100 <= t[1] ? "medium" : "high";
}
/** C1b: protein ≥ 20% of energy; fibre ≥ 6 g/100 g or ≥ 3 g/100 kcal → "good"; otherwise plain (null). Never amber/red. */
export function claimLevel(k, portion, kcal, grams) {
  var p = n(portion), e = n(kcal), g = n(grams); if (p == null || p <= 0) return null;
  if (k === "protein") return e && p * 4 / e >= 0.2 ? "good" : null;
  if (k === "fibre") return (g && p * 100 / g >= 6) || (e && p * 100 / e >= 3) ? "good" : null;
  return null;
}
/** The level for any nutrient key the app shows (addedSugar counts as sugars). */
export function levelFor(k, info, drink) {
  if (!info) return null;
  var grams = info.totalGrams != null ? info.totalGrams : info.grams;
  if (k === "protein" || k === "fibre") return claimLevel(k, info[k], info.kcal, grams);
  var fk = k === "addedSugar" || k === "sugar" ? "sugars" : k;
  return fsaLevel(fk, info[k], grams, drink);
}
