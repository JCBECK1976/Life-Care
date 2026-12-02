// v2.71.0 (30 Nov B7): barcodes. The phone reads the barcode from a photo (the browser's own BarcodeDetector — Android's
// WebView / Chrome have it; where it's missing the button is hidden), then Open Food Facts is asked for that product.
// Not found → the person carries on with the photo check / manual entry. The product's values feed C1 (per 100 g is
// known) and C2 (its additives_tags).
import { OFF_HOST, OFF_FIELDS } from "./off.js";
import { offProduct } from "./portion.js";
import { withRuleRating } from "./rag.js";

var FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e"];
export function barcodeSupported() { return typeof window !== "undefined" && typeof window.BarcodeDetector === "function"; }

/** The first product barcode in an image file, or null. */
export async function readBarcode(file) {
  if (!barcodeSupported()) return null;
  var det; try { det = new window.BarcodeDetector({ formats: FORMATS }); } catch (e) { det = new window.BarcodeDetector(); }
  var src = typeof createImageBitmap === "function" ? await createImageBitmap(file) : file;
  var found = await det.detect(src);
  var hit = (found || []).find(function(b) { return /^\d{8,14}$/.test(String(b.rawValue || "")); });
  return hit ? String(hit.rawValue) : null;
}
export function productUrl(code) { return OFF_HOST + "/api/v2/product/" + encodeURIComponent(code) + ".json?fields=" + OFF_FIELDS; }   // OFF_FIELDS includes additives_tags since v2.81.0

/** OFF product for a barcode → a Food Checker result (per serving, else per 100 g), or null when not found. */
export async function lookupBarcode(code) {
  var ctl = new AbortController(), t = setTimeout(function() { ctl.abort(); }, 9000);
  try {
    var r = await fetch(productUrl(code), { signal: ctl.signal }); clearTimeout(t);
    if (!r.ok) return null;
    var d = await r.json(); if (!d || d.status !== 1 || !d.product || !d.product.product_name) return null;
    return resultFrom(d.product);
  } catch (e) { clearTimeout(t); throw new Error("unavailable"); }
}
/** Pure: an OFF product → the Food Checker result shape. */
export function resultFrom(p) {
  var o = offProduct(p), g = o.servingG || 100, f = g / 100, v = function(k) { return Math.round((o.per100[k] || 0) * f * 10) / 10; };
  return withRuleRating({ name: o.name, barcode: o.barcode, assumed: o.servingG ? (o.servingText || g + " g") : "100 g", totalGrams: g,
    kcal: Math.round((o.per100.kcal || 0) * f), protein: v("protein"), fat: v("fat"), satFat: v("satFat"), addedSugar: v("sugar"), carbs: v("carbs"), fibre: v("fibre"), salt: v("salt"),
    rating: "", itemType: "packaged", ingredients: [], suitability: "", additives_tags: Array.isArray(p.additives_tags) ? p.additives_tags : [], source: "barcode" });
}
