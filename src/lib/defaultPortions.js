// v2.96.0 (K2, JC 3 Dec): a default meal (Set Defaults) remembers its PORTION and any RE-CHECKED values, and each week planned
// from the defaults starts with them. Stored beside the defaults, per person, by list item: meal_defaults[person].__pf[itemId]
// = { factor, values (per portion, from Re-check) | null, add (the additives fields) | null }. The list item is never changed.
var NUTR = ["kcal", "protein", "fat", "satFat", "addedSugar", "carbs", "fibre", "salt"];
var ADD = ["additives", "additivesSource", "additivesMatch", "additives_tags", "additivesCount"];

/** Pure: what to remember for a confirmed default pick, or null (portion 1, list values: nothing to remember). */
export function pfEntry(qty, res) {
  var f = parseFloat(qty); if (!(f > 0)) f = 1;
  var changed = !!(res && res._deep && !res._unchanged && res.isFood !== false);
  var values = null;
  if (changed) { values = {}; NUTR.forEach(function(k) { values[k] = parseFloat(res[k]) || 0; }); }
  var add = null;
  if (res && (changed || res.additivesSource === "user")) { add = {}; ADD.forEach(function(k) { if (res[k] !== undefined) add[k] = res[k]; }); if (!Object.keys(add).length) add = null; }
  if (f === 1 && !values && !add) return null;
  return { factor: f, values: values, add: add };
}

/** Pure: the per-person map with this item's entry set (or removed when null). */
export function withPf(map, itemId, entry) {
  var m = Object.assign({}, map || {}); if (entry) m[itemId] = entry; else delete m[itemId]; return m;
}

/** Pure: a child (from the defaults) with the remembered portion: re-checked values × factor, or just the factor. */
export function applyPf(c, e) {
  if (!e) return c;
  var n = Object.assign({}, c);
  if (e.values) {
    var sc = {}; NUTR.forEach(function(k) { var v = parseFloat(e.values[k]) || 0; sc[k] = k === "kcal" ? Math.round(v * e.factor) : Math.round(v * e.factor * 10) / 10; });
    n.portion = { factor: e.factor, source: "recheck", photoValues: e.values, values: sc, check: "re-check" };
  } else n.portion = Object.assign({}, c.portion || {}, { factor: e.factor });
  if (e.add) n.snapshot = Object.assign({}, c.snapshot || {}, e.add);
  return n;
}

/** Pure: the card's starting point for a default pick — the remembered portion and values (shown as re-checked). */
export function pfStart(e, info) {
  if (!e) return { qty: "1", res: null };
  return { qty: String(e.factor || 1), res: e.values || e.add ? Object.assign({}, info, e.values || {}, e.add || {}, e.values ? { _deep: true } : {}) : null };
}
