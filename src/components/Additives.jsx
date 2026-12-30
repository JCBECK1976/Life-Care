import React from "react";
import Button from "./Button.jsx";
import { HIGH_RISK, OFF_ATTRIBUTION } from "../data/offHighRiskAdditives.js";
import { addOf, boxValue, userCanEdit } from "../lib/additives.js";
import { layer } from "../constants/layers.js";   // Z9: the shared container layers

// v2.69.0 (Architect 30 Nov DECISIONS + 19:00, C2): additives as a count, "Add. 5" (tap for the E-numbers), neutral grey;
// an additive Open Food Facts marks "High risk of over exposure" (EFSA) is AMBER. No red; never changes the item's dot.
// tags = the product's `additives_tags` (["en:e250", …]) from an Open Food Facts lookup; null/undefined = not known
// (a photo, no match) → "Add. ?" — never guessed.
var AMBER = "#92400e", GREY = "#475569";
var chip = { background: "none", border: "1px solid #cbd5e1", borderRadius: 10, padding: "0 6px", fontSize: 10, fontWeight: 700, cursor: "pointer", minHeight: 24, minWidth: 24 };
export function eNumber(tag) { return String(tag || "").replace(/^[a-z]{2}:/, "").toUpperCase(); }
export function additiveInfo(tags) {
  if (!Array.isArray(tags)) return null;
  var list = tags.map(function(t) { var e = eNumber(t); return { e: e, name: HIGH_RISK[e] || "", high: !!HIGH_RISK[e] }; });
  return { count: list.length, high: list.filter(function(a) { return a.high; }).length, list: list };
}
/* v2.81.0 (F6): props.info = the whole result/item (its additives + additivesSource); props.tags still works (older callers).
   "n/a" (home-made / whole food) → "Add. –"; an Open Food Facts name match says what it matched. */
var adOf = function(props) { return props.info ? addOf(props.info) : { tags: Array.isArray(props.tags) ? props.tags : null, source: Array.isArray(props.tags) ? "label" : "unknown", match: "" }; };
export default function Additives(props) {
  var _o = React.useState(false), open = _o[0], setOpen = _o[1];
  var ad = adOf(props);
  if (ad.source === "n/a") return <span data-testid="additives" data-known="na" title="Home-made or whole food: additives don't apply" style={{ color: GREY, fontSize: props.fontSize || 10 }}>Add. –</span>;
  if (ad.source === "user") return <span data-testid="additives" data-known="user" title="Your own count" style={{ color: GREY, fontSize: props.fontSize || 10 }}>Add. {ad.count} (yours)</span>;
  var a = additiveInfo(ad.tags);
  if (!a) return <span data-testid="additives" data-known="0" title="Additives not known from a photo" style={{ color: GREY, fontSize: props.fontSize || 10 }}>Add. ?</span>;
  return (<span data-testid="additives" data-known="1" style={{ fontSize: props.fontSize || 10 }}>
    <Button variant="keep" keep="status-chip" type="button" data-testid="additives-chip" aria-expanded={open} onClick={function() { setOpen(!open); }}
      style={Object.assign({}, chip, { color: a.high ? AMBER : GREY, borderColor: a.high ? "#f59e0b" : "#cbd5e1" })}>
      Add. {a.count}{ad.source === "estimate" ? " (est.)" : ""}{a.high ? <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}> ({a.high} high risk of over exposure)</span> : null}
    </Button>
    {open && (<div data-testid="additives-list" data-layer="L3" style={layer("L3", { marginTop: 4, padding: 6, background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 6, color: GREY, fontWeight: 400 })}>
      {a.count === 0 ? <div>No additives listed.</div> : a.list.map(function(x, i) { return <div key={i} data-high={x.high ? "1" : "0"} style={{ color: x.high ? AMBER : GREY, fontWeight: x.high ? 700 : 400 }}>{x.e}{x.name ? " " + x.name : ""}{x.high ? " · high risk of over exposure" : ""}</div>; })}
      {ad.source === "estimate" && <div data-testid="additives-estimate" style={{ marginTop: 4 }}>Estimated: what this product usually contains (no label read).</div>}
      {ad.source === "off-match" && <div data-testid="additives-matched" style={{ marginTop: 4, fontWeight: 600 }}>matched: {ad.match || "a product on Open Food Facts"}</div>}
      <div style={{ marginTop: 4, fontSize: 9 }}>Source: Open Food Facts / EFSA overexposure assessment. {OFF_ATTRIBUTION}</div>
    </div>)}
  </span>);
}

// v2.77.0 (Architect 1 Dec 12:10, E2): the "Add." column of the Nutrition Overview tables.
/** Distinct additives over several items' tag lists: { n, high, unknown, known } (unknown = an item's additives aren't known). */
// v2.81.0 (F6): an entry is a tag list (older callers), null (not known) or an item/result; a home-made / whole food ("n/a")
// counts as known with none, so "?" appears only for a packaged (or not yet classified) item whose additives aren't known.
var entryOf = function(t) { return Array.isArray(t) ? { tags: t, source: "label" } : t && typeof t === "object" ? addOf(t) : { tags: null, source: "unknown" }; };
// v2.90.0 (H2): a person's own count can't be told apart by E-number, so totals add it on top of the distinct ones
export function distinctAdditives(lists) {
  var set = {}, unknown = false, known = false;
  var user = 0;
  (lists || []).forEach(function(t0) { var e = entryOf(t0); if (e.source === "n/a") { known = true; return; } if (e.source === "user") { known = true; user += e.count; return; } var t = e.tags; if (!Array.isArray(t)) { unknown = true; return; } known = true; t.forEach(function(x) { set[eNumber(x)] = 1; }); });
  var all = Object.keys(set);
  return { n: all.length + user, high: all.filter(function(e) { return HIGH_RISK[e]; }).length, unknown: unknown, known: known };
}
/** An item row: its additive count (grey; amber with a high-risk one), "?" when not known. */
export function AddCell(props) {
  var e = props.info ? addOf(props.info) : entryOf(props.tags);
  if (e.source === "n/a") return <span data-testid="add-cell" data-known="na" title="Home-made or whole food" style={{ color: GREY }}>–</span>;
  if (e.source === "user") return <span data-testid="add-cell" data-known="user" title="Your own count" style={{ color: GREY }}>{e.count}</span>;
  var a = additiveInfo(e.tags);
  if (!a) return <span data-testid="add-cell" data-known="0" title="Additives not known" style={{ color: GREY }}>?</span>;
  return <span data-testid="add-cell" data-known="1" title={(e.source === "estimate" ? "estimated · " : "") + (a.high ? a.high + " high risk of over exposure" : "")} style={{ color: a.high ? AMBER : GREY, fontWeight: a.high ? 700 : undefined }}>{e.source === "estimate" ? "~" : ""}{a.count}</span>;
}
/** A total row: the number of DISTINCT additives, "+?" when an item's are not known; "?" when none are known. */
export function addTotalText(lists) { if (!lists || !lists.length) return "-"; var d = distinctAdditives(lists); return !d.known ? "?" : d.n + (d.unknown ? " +?" : ""); }
export function AddTotal(props) {
  var d = distinctAdditives(props.lists);
  return <span data-testid="add-total" style={{ color: d.high ? AMBER : GREY, fontWeight: d.high ? 700 : undefined, whiteSpace: props.wrap ? "normal" : undefined }}>{addTotalText(props.lists)}</span>;
}

/** v2.85.0 (G5, JC 2 Dec): the "Additives" row of an item card (Update Lists item, My Eating row): "N: E322, E500"
 *  (amber where high risk; "(est.)" for an estimate; "matched …" for Open Food Facts), "– home-made/whole", "? not known yet". */
export function AdditivesLine(props) {
  var ad = addOf(props.info);
  if (ad.source === "n/a") return <span data-testid="additives-line" data-known="na">– home-made/whole</span>;
  if (ad.source === "user") return <span data-testid="additives-line" data-known="user">{ad.count} (your count)</span>;
  var a = additiveInfo(ad.tags);
  if (!a) return <span data-testid="additives-line" data-known="0" style={{ color: GREY }}>? not known yet</span>;
  return (<span data-testid="additives-line" data-known="1">{a.count}{a.count ? ": " : ""}
    {a.list.map(function(x, i) { return <span key={i} data-high={x.high ? "1" : "0"} style={{ color: x.high ? AMBER : undefined, fontWeight: x.high ? 700 : undefined }}>{i ? ", " : ""}{x.e}{x.name ? " " + x.name : ""}{x.high ? " (high risk of over exposure)" : ""}</span>; })}
    {a.count === 0 ? "none listed" : ""}{ad.source === "estimate" ? " (est.)" : ""}{ad.source === "off-match" && ad.match ? " · matched " + ad.match : ""}
  </span>);
}

/** v2.90.0 (H2): the Additives box, like Portions — read-only grey when the count is known (label, Open Food Facts, an
 *  estimate); editable when it isn't ("?"), for home-made / whole ("–", shows 0) or the person's own count. */
export function AdditivesBox(props) {
  var edit = userCanEdit(props.info), v0 = boxValue(props.info), id = props.id || "add-box";
  var _l = React.useState(v0), v = _l[0], setV = _l[1];
  React.useEffect(function() { setV(v0); }, [v0, setV]);   // follows the item when it changes elsewhere
  return (<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
    <label htmlFor={id} style={{ fontWeight: 700, color: "#334155" }}>Additives</label>
    <input id={id} data-testid="add-box" type="number" inputMode="numeric" min="0" step="1" value={v} readOnly={!edit} aria-readonly={!edit}
      placeholder={edit ? "?" : undefined} title={edit ? "Your own count (optional)" : "Known count"}
      onChange={function(e) { if (!edit) return; setV(e.target.value); if (props.onChange) props.onChange(e.target.value); }}
      style={{ width: 60, padding: "6px 8px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 16, background: edit ? "#fff" : "#f1f5f9", color: edit ? "#0f172a" : "#64748b" }} />
  </span>);
}
