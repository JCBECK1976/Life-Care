// v2.97.0 (K1, Architect 3 Dec 10:45): Edit Item on a filled meal row uses the shared confirm card (FoodConfirmCard), in the
// slot above the list, pre-filled with the row's CURRENT values. These pure helpers turn a meal selection (a child) into the
// card's starting point and the card's result back into the child. The list item is never changed here.
import { addFields } from "./additives.js";

var NUTR = ["kcal", "protein", "fat", "satFat", "addedSugar", "carbs", "fibre", "salt"];
var num = function(v) { return parseFloat(v) || 0; };
var scale = function(pv, f) { var sc = {}; NUTR.forEach(function(k) { var v = num(pv[k]); sc[k] = k === "kcal" ? Math.round(v * f) : Math.round(v * f * 10) / 10; }); return sc; };

/** Pure: the child's values for ONE portion (its own checked values when it has them, else the list snapshot). */
export function perPortion(c) {
  var p = (c && c.portion) || {};
  if (p.values) {
    if (p.photoValues) return p.photoValues;
    var f = num(p.factor) || 1, pv = {}; NUTR.forEach(function(k) { pv[k] = k === "kcal" ? Math.round(num(p.values[k]) / f) : Math.round(num(p.values[k]) / f * 10) / 10; }); return pv;
  }
  var s = (c && c.snapshot) || {}, out = {}; NUTR.forEach(function(k) { out[k] = num(s[k]); }); return out;
}

/** Pure: the card's starting point — { qty, info } (info = per-portion values the card shows; qty = the row's portion). */
export function editStart(c) {
  var p = (c && c.portion) || {}, s = (c && c.snapshot) || {};
  return { qty: String(num(p.factor) || 1), info: Object.assign({}, s, perPortion(c), { name: s.name || "Food", assumed: p.assumed || s.servingSize || s.servingDesc || "" }) };
}

/** Pure: the child after Save. qty = portions; res = the card's values when re-checked or given an additives count, else null. */
export function editPatch(c, qty, res) {
  var f = num(qty) > 0 ? num(qty) : 1, n = Object.assign({}, c), p = c.portion || {};
  var changed = !!(res && res._deep && !res._unchanged && res.isFood !== false);
  if (changed) {
    var pv = {}; NUTR.forEach(function(k) { pv[k] = num(res[k]); });
    n.portion = { factor: f, source: "recheck", photoValues: pv, values: scale(pv, f), assumed: res.assumed || p.assumed || "", check: "re-check" };
  } else if (p.values) {
    var base = perPortion(c);   // v2.11.1: a checked portion scales from its OWN values, never from the list
    n.portion = Object.assign({}, p, { factor: f, photoValues: base, values: scale(base, f) });
  } else n.portion = Object.assign({}, p, { factor: f });
  if (res && (changed || res.additivesSource === "user")) n.snapshot = Object.assign({}, c.snapshot || {}, addFields(res));
  return n;
}
