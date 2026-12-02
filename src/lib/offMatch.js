// v2.81.0 (F6, Architect 1 Dec 23:45 + 23:40): the one network step of the additives rule — for a packaged food that
// has no tags of its own, look it up in Open Food Facts by brand + name and keep it ONLY on a confident match
// (lib/additives.js decides). Whole / home-made food is never looked up ("–"). Never blocks for long: 6 s, then "?".
import { decideAdditives, hasOwnTags, isWholeFood, searchTerm } from "./additives.js";
import { searchOffRaw } from "./off.js";

var LIMIT_MS = 6000;
export async function withAdditives(info) {
  if (!info || typeof info !== "object" || info.isFood === false || info.isFood === "false") return info;
  if (hasOwnTags(info) || isWholeFood(info)) return decideAdditives(info, null);
  var term = searchTerm(info), products = null;
  if (term.length >= 3) {
    try { products = await Promise.race([searchOffRaw(term, { pageSize: 8 }), new Promise(function(r) { setTimeout(function() { r(null); }, LIMIT_MS); })]); }
    catch (e) { products = null; }
  }
  return decideAdditives(info, products);
}
