// v2.82.0 (F7) → v2.85.0 (G1, JC 2 Dec): "Refresh additives" for the items already in the lists.
// Root cause of "Not sure what it is → stays ?" for EVERY item (JC's test of v2.83.0): ALL the items went in ONE request
// and the reply was parsed all-or-nothing, so a reply cut off at the token limit (a real list is 100+ items), or one with
// any text after the array, gave nothing for any item. Now: batches of BATCH items, and every complete row in a reply
// counts. The same request returns the additives too (G2): what the label/ingredients say or, for a packaged product,
// what it typically contains (an estimate); "–" for home-made / whole food. A confident Open Food Facts match overrides.
// The person sees every proposal (ticked by default) and saves what stays ticked; nothing to propose → kept as "?".
// Only the additives fields change — never the rating, the values or anything else.
import { addOf, bestCandidate, normTags, setAdditives } from "./additives.js";

export var BATCH = 20;
export function needsRefresh(item) { return !!item && addOf(item).source === "unknown"; }
/** One request per batch: packaged or not, the brand, and the additives (same call). */
export function classifyPrompt(names) {
  return "For each food below decide: \"packaged\": true for a branded or packaged/processed product (crisps, biscuits, chocolate bars such as KitKat, ready meals, sauces, drinks, protein bars and puddings, sliced bread, ham), false for home-made food or whole foods (fruit, vegetables, plain meat or fish, eggs, porridge oats, a home-cooked meal); \"brand\" if the name shows one; \"additives\": the additive E-numbers it typically contains as a list like [\"E322\",\"E500\"] ([] for home-made or whole food); \"additivesSource\": \"estimate\" for a product, \"n/a\" for home-made or whole food. Return ONLY a JSON array, one object per food, nothing else: [{\"i\":index,\"packaged\":true/false,\"brand\":\"\",\"additives\":[],\"additivesSource\":\"estimate\"}]. Foods: "
    + names.map(function(n, i) { return i + ". " + n; }).join("; ");
}
/** Every COMPLETE {…} row in the reply counts, even if the array was cut off or wrapped in text. */
export function parseClasses(txt, n) {
  var out = new Array(n).fill(null), t = String(txt || "").replace(/```json|```/g, "");
  var re = /\{[^{}]*\}/g, m;
  while ((m = re.exec(t))) {
    var c; try { c = JSON.parse(m[0]); } catch (e) { continue; }
    var i = parseInt(c && c.i, 10); if (!(i >= 0 && i < n)) continue;
    var pk = c.packaged === true || c.packaged === "true" ? true : c.packaged === false || c.packaged === "false" ? false : null;
    out[i] = { packaged: pk, brand: String(c.brand || ""), additives: Array.isArray(c.additives) ? c.additives : null, additivesSource: String(c.additivesSource || "") };
  }
  return out;
}
/** What to propose for one item: { kind: "na" | "match" | "estimate" | "none", tick, text, tags?, match? } */
export function proposalFor(item, cls, products) {
  if (cls && (cls.packaged === false || cls.additivesSource === "n/a")) return { kind: "na", tick: true, text: "Add. – home-made/whole" };
  var c = cls && cls.packaged === true ? bestCandidate(item.name, cls.brand, products) : null;
  if (c && c.confident) {
    var name = [c.product.brands, c.product.product_name].filter(Boolean).join(" ");
    return { kind: "match", tick: true, tags: c.product.additives_tags, match: name, text: "Add. " + normTags(c.product.additives_tags).length + ": matched " + name };
  }
  if (cls && cls.packaged === true && Array.isArray(cls.additives)) {
    var tags = normTags(cls.additives);
    return { kind: "estimate", tick: true, tags: tags, text: "Add. " + tags.length + " (est.)" + (tags.length ? ": " + tags.map(function(x) { return x.replace(/^en:/, "").toUpperCase(); }).join(", ") : "") };
  }
  return { kind: "none", tick: false, text: "" };
}
/** The item with ONLY its additives changed. */
export function applyProposal(item, p) {
  if (p.kind === "na") return setAdditives(item, null, "n/a");
  if (p.kind === "match") return setAdditives(item, p.tags, "off-match", p.match);
  if (p.kind === "estimate") return setAdditives(item, p.tags, "estimate");
  return item;
}
