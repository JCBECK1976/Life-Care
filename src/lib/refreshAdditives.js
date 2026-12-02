// v2.82.0 (F7, Architect 1 Dec 23:45): "Refresh additives" for the items already in the lists (they all show "?").
// For each item whose additives aren't known: home-made / whole food → "–"; a packaged product → an Open Food Facts
// match by brand + name. The person sees every proposal and saves only what they tick; a WEAK match is never offered
// (it stays "?"). Only the additives fields change — never the rating, the values or anything else.
import { addOf, bestCandidate, setAdditives } from "./additives.js";

export function needsRefresh(item) { return !!item && addOf(item).source === "unknown"; }
/** One request for all the items: packaged or not, and the brand if the name shows one. */
export function classifyPrompt(names) {
  return "For each food below, decide whether it is a branded or packaged/processed product (\"packaged\": true) or home-made food or a whole food such as fruit, vegetables, plain meat or fish, eggs, porridge oats or a home-cooked meal (\"packaged\": false), and give the brand if the name shows one. Return ONLY JSON: [{\"i\":index,\"packaged\":true/false,\"brand\":\"\"}]. Foods: "
    + names.map(function(n, i) { return i + ". " + n; }).join("; ");
}
export function parseClasses(txt, n) {
  var m = String(txt || "").replace(/```json|```/g, "").match(/\[[\s\S]*\]/); var out = new Array(n).fill(null);
  if (!m) return out;
  try { JSON.parse(m[0]).forEach(function(c) { var i = parseInt(c && c.i, 10); if (i >= 0 && i < n) out[i] = { packaged: c.packaged === true || c.packaged === "true" ? true : c.packaged === false || c.packaged === "false" ? false : null, brand: String(c.brand || "") }; }); } catch (e) { /* none */ }
  return out;
}
/** What to propose for one item: { kind: "na" | "match" | "none", tick, text, tags?, match? } */
export function proposalFor(item, cls, products) {
  if (cls && cls.packaged === false) return { kind: "na", tick: true, text: "Home-made or whole food → Add. –" };
  var c = cls && cls.packaged === true ? bestCandidate(item.name, cls.brand, products) : null;
  if (c && c.confident) {
    var name = [c.product.brands, c.product.product_name].filter(Boolean).join(" ");
    return { kind: "match", tick: true, tags: c.product.additives_tags, match: name, text: "Add. " + c.product.additives_tags.length + " · matched: " + name };
  }
  return { kind: "none", tick: false, text: cls && cls.packaged === true ? "No confident match on Open Food Facts → stays ?" : "Not sure what it is → stays ?" };
}
/** The item with ONLY its additives changed. */
export function applyProposal(item, p) {
  if (p.kind === "na") return setAdditives(item, null, "n/a");
  if (p.kind === "match") return setAdditives(item, p.tags, "off-match", p.match);
  return item;
}
