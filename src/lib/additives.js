// v2.81.0 (F6 + 23:40 addition, Architect 1 Dec): additives are a STANDARD part of every nutrition result.
//   additives        — the E-number tags (["en:e250", …]) or null when not known
//   additivesSource  — "label" (the product itself: barcode / Open Food Facts product) | "off-match" (a confident Open Food
//                      Facts match by name + brand) | "n/a" (home-made or whole food: fruit, veg, meat, porridge…) | "unknown"
//   additivesMatch   — the matched product's name (off-match only)
// `additives_tags` (v2.69.0) stays in step with `additives` so older readers keep working.
// Pure: no network here (the Open Food Facts lookup is lib/offMatch.js).

export var SOURCES = ["label", "off-match", "n/a", "unknown"];
/** Appended to every nutrition prompt: the model says whether it is a packaged product (and its brand). */
export var ADDITIVE_RULE = " Also set \"packaged\": true for a branded or packaged/processed product (crisps, biscuits, ready meals, sauces, drinks, bars, sliced bread, ham), false for home-made food or whole foods (fruit, vegetables, plain meat or fish, eggs, porridge oats, a home-cooked meal); and \"brand\" to the brand if you know or can see it, else \"\".";

/** The additives part of an item: { tags, source, match } — older items (only additives_tags) read as label/unknown. */
export function addOf(item) {
  if (!item || typeof item !== "object") return { tags: null, source: "unknown", match: "" };
  var src = SOURCES.indexOf(item.additivesSource) >= 0 ? item.additivesSource : null;
  var tags = Array.isArray(item.additives) ? item.additives : Array.isArray(item.additives_tags) ? item.additives_tags : null;
  if (src === "n/a") return { tags: null, source: "n/a", match: "" };
  if (!src) src = tags ? "label" : "unknown";
  if (!tags && (src === "label" || src === "off-match")) src = "unknown";
  return { tags: tags, source: src, match: src === "off-match" ? String(item.additivesMatch || "") : "" };
}
/** Write the standard fields onto a result (returns a new object). */
export function setAdditives(info, tags, source, match) {
  var o = Object.assign({}, info);
  o.additivesSource = SOURCES.indexOf(source) >= 0 ? source : "unknown";
  o.additives = o.additivesSource === "label" || o.additivesSource === "off-match" ? (Array.isArray(tags) ? tags.slice() : []) : null;
  if (o.additives) o.additives_tags = o.additives.slice(); else delete o.additives_tags;
  if (o.additivesSource === "off-match") o.additivesMatch = String(match || ""); else delete o.additivesMatch;
  return o;
}
/** Already has the product's own tags (barcode / OFF product) → "label"; otherwise not yet decided. */
export function hasOwnTags(info) { return !!info && (Array.isArray(info.additives_tags) || Array.isArray(info.additives)) && info.additivesSource !== "off-match" && info.additivesSource !== "n/a"; }
/** Home-made or whole food, from the model's "packaged": false (or the item type the app already stores). */
export function isWholeFood(info) {
  if (!info) return false;
  if (info.packaged === false || info.packaged === "false") return true;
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
  if (hasOwnTags(info)) return setAdditives(info, info.additives || info.additives_tags, "label");
  if (isWholeFood(info)) return setAdditives(info, null, "n/a");
  var m = confidentMatch(info.name, info.brand, products);
  if (m) return setAdditives(info, m.product.additives_tags, "off-match", [m.product.brands, m.product.product_name].filter(Boolean).join(" "));
  return setAdditives(info, null, "unknown");
}
/** The search term for a packaged food: brand + name. */
export function searchTerm(info) { return [info && info.brand, info && info.name].filter(Boolean).join(" ").trim(); }

/** v2.81.0 (23:40): every AI request that asks for a FOOD RESULT (it wants JSON back and mentions kcal / calories) also
 *  gets ADDITIVE_RULE, so no nutrition prompt can leave out packaged / brand. Applied centrally in lib/api.js, like the
 *  medication rule — but added to the end of the last user text, so the cached system part is never touched. */
export function withAdditiveRule(body) {
  if (typeof body !== "string" || body.indexOf("for a branded or packaged/processed product") >= 0 || !/kcal|calorie/i.test(body) || !/Return ONLY JSON|ONLY JSON|return only json/i.test(body)) return body;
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
  ["additives", "additivesSource", "additivesMatch", "additives_tags"].forEach(function(k) { if (info[k] !== undefined && info[k] !== null) o[k] = info[k]; });
  if (info.additivesSource === "n/a") o.additives = null;
  return o;
}
