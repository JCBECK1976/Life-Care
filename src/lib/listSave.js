// v2.100.0 (K6, Architect 3 Dec 15:05). Portion model (JC, final): every list item = 1 portion; the card's Portions is the only
// multiplier; anything saved back to a list is stored PER 1 PORTION (= the meal's value ÷ the Portions chosen). The card's
// values are already one portion (it shows "= N kcal" for Portions × them), so they are what the list item gets.
import { addFields } from "./additives.js";
import { noFood, withSnapValues } from "./snap.js";

/** Pure: the card's result was re-checked to NEW values (a Re-check that changed something, about food). */
export function recheckChanged(res) { return !!(res && res._deep && !res._unchanged && !noFood(res)); }

/** Pure: the list item with the person's own Additives count (K6a; as H2 did): source "user", the count, no E-numbers. */
export function listWithCount(item, res) {
  var o = Object.assign({}, item, addFields(res)); delete o.additives_tags; o.additives = null; delete o._addBefore; return o;
}

/** Pure: the list item with the re-checked nutrition and additives, per 1 portion (K6b). Name, id, category stay. */
export function listWithRecheck(item, res) {
  var o = Object.assign(withSnapValues(item, res), addFields(res));
  if (!res.additives_tags) delete o.additives_tags;
  return o;
}
