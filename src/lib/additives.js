// v2.81.0 (F6 + 23:40 addition, Architect 1 Dec): additives are a STANDARD part of every nutrition result.
//   additives        — the E-number tags (["en:e250", …]) or null when not known
//   additivesSource  — "label" (the product itself: barcode / Open Food Facts product) | "off-match" (a confident Open Food
//                      Facts match by name + brand) | "n/a" (home-made or whole food: fruit, veg, meat, porridge…) | "unknown"
//   additivesMatch   — the matched product's name (off-match only)
// `additives_tags` (v2.69.0) stays in step with `additives` so older readers keep working.
// Pure: no network here (the Open Food Facts lookup is lib/offMatch.js).

// v2.84.0 (G2, JC 2 Dec): the AI returns the additives IN THE SAME CALL as kcal etc. — "label" (read on a label /
// ingredients list), "estimate" (what the product typically contains), "n/a" (home-made / whole). An Open Food Facts
// match (barcode, or a confident brand + name match) overrides it as "off-match".
export var SOURCES = ["label", "estimate", "off-match", "n/a", "unknown", "user"];   // v2.90.0 (H2): + "user" (the person's own count)
/** Appended to every food-result prompt (centrally, lib/api.js): additives come back WITH the nutrition values. */
export var ADDITIVE_RULE = " For EACH food in the JSON also give: \"packaged\": true for a branded or packaged/processed product (crisps, biscuits, chocolate bars, ready meals, sauces, drinks, protein bars and puddings, sliced bread, ham), false for home-made food or whole foods (fruit, vegetables, plain meat or fish, eggs, porridge oats, a home-cooked meal); \"brand\": the brand if you know or can see it, else \"\"; \"additives\": the additive E-numbers in it as a list like [\"E322\",\"E500\"] — read from the label or ingredients list if one is visible, otherwise the E-numbers this product typically contains ([] for home-made or whole food); \"additivesSource\": \"label\" if you read them on a label or ingredients list, \"estimate\" if from what the product typically contains, \"n/a\" for home-made or whole food.";
/** E-numbers in any form ("E322", "e500 sodium bicarbonate", "en:e330", "E 471") → Open Food Facts tags ["en:e322", …], no repeats. */
export function normTags(list) {
  var out = []; (Array.isArray(list) ? list : []).forEach(function(x) { var m = /e\s?-?(\d{3,4}[a-z]?(?:\([ivx]+\))?)/i.exec(String(x || "")); if (m) { var t = "en:e" + m[1].toLowerCase(); if (out.indexOf(t) < 0) out.push(t); } });
  return out;
}

/** The additives part of an item: { tags, source, match } — older items (only additives_tags) read as label/unknown. */
export function addOf(item) {
  if (!item || typeof item !== "object") return { tags: null, source: "unknown", match: "" };
  var src = SOURCES.indexOf(item.additivesSource) >= 0 ? item.additivesSource : null;
  var tags = Array.isArray(item.additives) ? normTags(item.additives) : Array.isArray(item.additives_tags) ? normTags(item.additives_tags) : null;
  if (src === "n/a") return { tags: null, source: "n/a", match: "" };
  if (src === "user") { var uc = parseInt(item.additivesCount, 10); return isFinite(uc) && uc >= 0 ? { tags: null, source: "user", count: uc, match: "" } : { tags: null, source: "unknown", match: "" }; }
  if (!src) src = tags ? "label" : "unknown";
  if (!tags && src !== "unknown") src = "unknown";
  return { tags: tags, source: src, match: src === "off-match" ? String(item.additivesMatch || "") : "" };
}
/** Write the standard fields onto a result (returns a new object). */
export function setAdditives(info, tags, source, match) {
  var o = Object.assign({}, info);
  o.additivesSource = SOURCES.indexOf(source) >= 0 ? source : "unknown";
  o.additives = o.additivesSource === "label" || o.additivesSource === "estimate" || o.additivesSource === "off-match" ? normTags(tags) : null;
  if (o.additives) o.additives_tags = o.additives.slice(); else delete o.additives_tags;
  if (o.additivesSource === "off-match") o.additivesMatch = String(match || ""); else delete o.additivesMatch;
  return o;
}
/** The product itself came from Open Food Facts (barcode) with its additives → "off-match". */
export function hasOwnTags(info) { return !!info && info.source === "barcode" && Array.isArray(info.additives_tags); }
/** The additives the AI gave in the same reply, to carry onto a result built field by field. */
export function aiAdd(info) { var o = {}; if (!info) return o; ["packaged", "brand", "additives", "additivesSource", "additives_tags", "source"].forEach(function(k) { if (info[k] !== undefined) o[k] = info[k]; }); return o; }
/** Home-made or whole food, from the model's "packaged": false (or the item type the app already stores). */
export function isWholeFood(info) {
  if (!info) return false;
  if (info.packaged === false || info.packaged === "false" || info.additivesSource === "n/a") return true;
  if (info.packaged === true || info.packaged === "true") return false;
  return /^(home-?made|homemade|whole|fresh|recipe)$/i.test(String(info.itemType || ""));
}
export function isPackaged(info) { return !!info && (info.packaged === true || info.packaged === "true" || /^packaged$/i.test(String(info.itemType || ""))); }

// ── name + brand matching (confident only) ──
var STOP = { the: 1, a: 1, an: 1, and: 1, with: 1, of: 1, in: 1, "&": 1, x: 1, g: 1, kg: 1, ml: 1, l: 1, pack: 1, multipack: 1 };
export function words(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(function(w) { return w && !STOP[w] && !/^\d+$/.test(w); }); }
/** 0…1: how well an Open Food Facts product matches the food's name and brand. */
export function matchScore(name, brand, product) {
  var want = words(name), pn = words(product && product.product_name), pb = words(product && product.brands);
  if (!want.length || !pn.length) return 0;
  var hit = want.filter(function(w) { return pn.indexOf(w) >= 0 || pb.indexOf(w) >= 0; }).length;
  var cover = hit / want.length, extra = pn.filter(function(w) { return want.indexOf(w) < 0; }).length / pn.length;
  var b = words(brand), brandOk = !b.length ? null : b.every(function(w) { return pb.indexOf(w) >= 0 || pn.indexOf(w) >= 0; });
  var s = cover * 0.8 + (1 - extra) * 0.2;
  if (brandOk === false) s *= 0.4;            // a named brand that doesn't match is never confident
  if (brandOk === true) s = Math.min(1, s + 0.15);
  return Math.round(s * 100) / 100;
}
export var CONFIDENT = 0.75;
/** The best product if the match is CONFIDENT (and it lists its additives), else null. Never a weak match. */
export function confidentMatch(name, brand, products) {
  var best = null, bs = 0;
  (products || []).forEach(function(p) { if (!p || !Array.isArray(p.additives_tags)) return; var s = matchScore(name, brand, p); if (s > bs) { bs = s; best = p; } });
  return best && bs >= CONFIDENT ? { product: best, score: bs } : null;
}
/** The best candidate whatever its score (for Refresh additives to SHOW, never to auto-save). */
export function bestCandidate(name, brand, products) {
  var best = null, bs = 0;
  (products || []).forEach(function(p) { if (!p || !Array.isArray(p.additives_tags)) return; var s = matchScore(name, brand, p); if (s > bs) { bs = s; best = p; } });
  return best ? { product: best, score: bs, confident: bs >= CONFIDENT } : null;
}
/** Decide the additives for a result once any lookup is done. products = OFF search results for name + brand (or null). */
export function decideAdditives(info, products) {
  if (!info || info.isFood === false) return info;
  if (hasOwnTags(info)) return setAdditives(info, info.additives_tags, "off-match", info.name || "");   // barcode → the product on Open Food Facts
  if (isWholeFood(info)) return setAdditives(info, null, "n/a");
  var m = confidentMatch(info.name, info.brand, products);
  if (m) return setAdditives(info, m.product.additives_tags, "off-match", [m.product.brands, m.product.product_name].filter(Boolean).join(" "));
  var src = info.additivesSource;   // G2: what the AI read or estimated in the same reply
  if ((src === "label" || src === "estimate") && Array.isArray(info.additives)) return setAdditives(info, info.additives, src);
  return setAdditives(info, null, "unknown");
}
/** The search term for a packaged food: brand + name. */
export function searchTerm(info) { return [info && info.brand, info && info.name].filter(Boolean).join(" ").trim(); }

/** v2.81.0 (23:40): every AI request that asks for a FOOD RESULT (it wants JSON back and mentions kcal / calories) also
 *  gets ADDITIVE_RULE, so no nutrition prompt can leave out packaged / brand. Applied centrally in lib/api.js, like the
 *  medication rule — but added to the end of the last user text, so the cached system part is never touched. */
var FOOD_FEATURES = /^(snap|foodRatings|myOwnItem)$/;
export function withAdditiveRule(body, feature) {
  if (feature && !FOOD_FEATURES.test(feature) && String(body).indexOf("perPortion") < 0) return body;   // v2.84.0: food requests only (goals, exercise, health never)
  if (typeof body !== "string" || body.indexOf("for a branded or packaged/processed product") >= 0 || body.indexOf("\"additivesSource\"") >= 0 || !/kcal|calorie/i.test(body) || !/only (?:a |the )?json/i.test(body)) return body;
  var j; try { j = JSON.parse(body); } catch (e) { return body; }
  if (!j || !Array.isArray(j.messages) || !j.messages.length) return body;
  var m = j.messages[j.messages.length - 1]; if (!m || m.role !== "user") return body;
  if (typeof m.content === "string") m.content = m.content + ADDITIVE_RULE;
  else if (Array.isArray(m.content)) { var t = null; m.content.forEach(function(c) { if (c && c.type === "text") t = c; }); if (!t) return body; t.text = t.text + ADDITIVE_RULE; }
  else return body;
  return JSON.stringify(j);
}
/** The additives fields of a result, to copy onto a saved item / child. */
export function addFields(info) {
  var o = {}; if (!info) return o;
  ["additives", "additivesSource", "additivesMatch", "additives_tags", "additivesCount"].forEach(function(k) { if (info[k] !== undefined && info[k] !== null) o[k] = info[k]; });
  if (info.additivesSource === "n/a") o.additives = null;
  return o;
}

/** v2.90.0 (H2, JC 2 Dec): can the person type their own count? Only when it isn't known ("?"), home-made / whole ("–"),
 *  or already their own count. Known ones (label, Open Food Facts, an estimate with a number) are shown read-only. */
export function userCanEdit(info) { var s = addOf(info).source; return s === "unknown" || s === "n/a" || s === "user"; }
/** The number the box shows: the known count, the person's count, 0 for "–", "" for "?". */
export function boxValue(info) { var a = addOf(info); return a.source === "user" ? String(a.count) : a.source === "n/a" ? "0" : a.tags ? String(a.tags.length) : ""; }
/** The person's own count (additivesSource "user"); "" puts back what it was before. "–" items keep "–" while the box says 0. */
export function setUserAdditives(info, value) {
  var keep = info._addBefore || { additives: info.additives, additivesSource: info.additivesSource, additivesMatch: info.additivesMatch, additives_tags: info.additives_tags, additivesCount: info.additivesCount };
  var n = parseInt(value, 10), o = Object.assign({}, info, { _addBefore: keep });
  ["additives", "additivesSource", "additivesMatch", "additives_tags", "additivesCount"].forEach(function(k) { delete o[k]; });
  if (String(value).trim() === "" || !(n >= 0) || (n === 0 && keep.additivesSource === "n/a")) { Object.keys(keep).forEach(function(k) { if (keep[k] !== undefined) o[k] = keep[k]; }); return o; }
  o.additivesSource = "user"; o.additivesCount = n; o.additives = null; return o;
}
