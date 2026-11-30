import React from "react";
import { HIGH_RISK, OFF_ATTRIBUTION } from "../data/offHighRiskAdditives.js";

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
export default function Additives(props) {
  var _o = React.useState(false), open = _o[0], setOpen = _o[1];
  var a = additiveInfo(props.tags);
  if (!a) return <span data-testid="additives" data-known="0" title="Additives not known from a photo" style={{ color: GREY, fontSize: props.fontSize || 10 }}>Add. ?</span>;
  return (<span data-testid="additives" data-known="1" style={{ fontSize: props.fontSize || 10 }}>
    <button type="button" data-testid="additives-chip" aria-expanded={open} onClick={function() { setOpen(!open); }}
      style={Object.assign({}, chip, { color: a.high ? AMBER : GREY, borderColor: a.high ? "#f59e0b" : "#cbd5e1" })}>
      Add. {a.count}{a.high ? <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}> ({a.high} high risk of over exposure)</span> : null}
    </button>
    {open && (<div data-testid="additives-list" style={{ marginTop: 4, padding: 6, background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 6, color: GREY, fontWeight: 400 }}>
      {a.count === 0 ? <div>No additives listed.</div> : a.list.map(function(x, i) { return <div key={i} data-high={x.high ? "1" : "0"} style={{ color: x.high ? AMBER : GREY, fontWeight: x.high ? 700 : 400 }}>{x.e}{x.name ? " " + x.name : ""}{x.high ? " · high risk of over exposure" : ""}</div>; })}
      <div style={{ marginTop: 4, fontSize: 9 }}>Source: Open Food Facts / EFSA overexposure assessment. {OFF_ATTRIBUTION}</div>
    </div>)}
  </span>);
}
