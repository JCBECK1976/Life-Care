import React from "react";
import { analyzeSnap } from "../lib/snapCheck.js";
import { NO_FOOD_MSG, basisLine, gramsLine, noFood, recheckLine, scaleSnap } from "../lib/snap.js";
import { EAT_CATEGORIES } from "../lib/eatShare.js";
import NutriNum from "./NutriNum.jsx";
import Additives from "./Additives.jsx";
import NutriKey from "./NutriKey.jsx";
import { CHECKING } from "../lib/checking.js";

// v2.62.0 (Architect 30 Nov, B1/B2): "Add to today's eating" INSIDE the "What is this?" overlay (from Home Snap and from
// share-in): today's category, the details box, the Companion's check of the photo already taken, the result with
// Portions, then Confirm / Re-check / Cancel. Confirm saves a NEW row and hands back { who, slot }.
var TIP = "💡 Additional Information – for improved accuracy, you may provide any known weight, calories or portion sizes to help your companion analysis";
var RETIP = "💡 Re-check – for improved accuracy, you may provide any known weight, calories or portion sizes to help your companion analysis";
var yellow = { marginBottom: 8, padding: 6, border: "2px solid #f59e0b", background: "#fffbeb", borderRadius: 8 };
var tipText = { fontSize: 10, color: "#78350f", fontWeight: 600, marginBottom: 4 };
var detail = { width: "100%", boxSizing: "border-box", padding: "6px 8px", border: "1px solid #f59e0b", borderRadius: 8, fontSize: 12 };
var b = { minHeight: 44, padding: "8px 12px", borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: "pointer" };
var primary = Object.assign({}, b, { flex: 1, background: "linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)", color: "#fff", border: "none" });
var muted = Object.assign({}, b, { flex: 1, background: "#f1f5f9", color: "#334155", border: "1px solid #cbd5e1" });

export default function SnapEatForm(props) {
  var _d = React.useState(""), desc = _d[0], setDesc = _d[1];
  var _b = React.useState(false), busy = _b[0], setBusy = _b[1];
  var _r = React.useState(null), res = _r[0], setRes = _r[1];
  var _e = React.useState(""), err = _e[0], setErr = _e[1];
  var _q = React.useState("1"), qty = _q[0], setQty = _q[1];
  var cat = props.cat, setCat = props.setCat;
  var check = async function(deep) {
    setBusy(true); setErr("");
    try { var r = await analyzeSnap(props.file, desc, deep, res); setRes(r); if (!deep) setQty("1"); }
    catch (e) { setErr(window.aiErrorMsg ? window.aiErrorMsg(e) : "Your Companion couldn't check the photo just now."); }
    setBusy(false);
  };
  var confirm = async function() {
    if (!res || noFood(res)) return; setBusy(true);
    try { var done = await props.addSnapToToday(props.who, cat, scaleSnap(res, qty), desc); props.onDone(done, cat); }
    catch (e) { setErr("Couldn't add it: " + String(e.message || e).slice(0, 80)); setBusy(false); }
  };
  return (<div data-testid="wit-eat-form" style={{ background: "#faf5ff", border: "1px solid #ddd6fe", borderRadius: 10, padding: 10, margin: "0 0 8px" }}>
    <label htmlFor="wit-eat-cat" style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>Add to today's</label>
    <select id="wit-eat-cat" value={cat} onChange={function(e) { setCat(e.target.value); }} style={{ width: "100%", padding: "8px 10px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 14, marginBottom: 8, background: "#fff" }}>
      {EAT_CATEGORIES.map(function(o) { return <option key={o[0]} value={o[0]}>{o[1]}</option>; })}
    </select>
    {busy && <div role="status" style={{ fontSize: 12, fontWeight: 600, color: "#1e3a5f", marginBottom: 6 }}>⏳ Your Companion is looking at your photo…</div>}
    {err && <div role="alert" style={{ fontSize: 12, color: "#991b1b", marginBottom: 6 }}>{err}</div>}
    {!res && (<div>
      <div style={yellow}><div style={tipText}>{TIP}</div><input aria-label="Photo description" value={desc} onChange={function(e) { setDesc(e.target.value); }} placeholder="Optional: size and detail, e.g. 'large plate', '2 sausages'" style={detail} /></div>
      <div style={{ display: "flex", gap: 6 }}>
        <button type="button" data-testid="wit-eat-check" disabled={busy} onClick={function() { check(false); }} style={primary}>{busy ? CHECKING : "Check with my Companion"}</button>
        <button type="button" onClick={props.onCancel} style={muted}>Cancel</button>
      </div>
    </div>)}
    {res && (<div data-testid="wit-eat-result">
      <b style={{ display: "block", fontSize: 13, color: "#0f172a", marginBottom: 4 }}>{noFood(res) ? "📷 No food found" : (res._deep ? "🔎 " : "📷 ") + (res.name || "Food")}</b>
      {noFood(res) ? <div role="alert" style={{ fontSize: 12, fontWeight: 600, color: "#92400e", background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 6, padding: 8, marginBottom: 6 }}>{NO_FOOD_MSG}</div>
        : <div data-testid="wit-eat-values" style={{ display: "flex", gap: 8, flexWrap: "wrap", fontSize: 12, marginBottom: 6 }}><span><b>{res.kcal}</b> kcal</span><span><NutriNum k="protein" info={res}>{res.protein || 0}g</NutriNum> prot</span><span><NutriNum k="satFat" info={res} drink={cat === "drink"}>{res.satFat || 0}g</NutriNum> s/fat</span><span><NutriNum k="addedSugar" info={res} drink={cat === "drink"}>{res.addedSugar || 0}g</NutriNum> added sugar</span></div>}
      {basisLine(res) && <div data-testid="snap-basis" style={{ fontSize: 12, fontWeight: 700, color: "#1e3a5f", marginBottom: 6 }}>{basisLine(res)}</div>}{/* v2.80.6 (F5) */}
      {recheckLine(res) && <div data-testid="snap-change" style={{ fontSize: 11, fontWeight: 600, color: "#334155", marginBottom: 6 }}>{recheckLine(res)}</div>}
      {!noFood(res) && <div data-testid="additives-row" style={{ fontSize: 12, marginBottom: 6 }}><Additives tags={res.additives_tags} fontSize={12} /></div>}
      {!noFood(res) && (<div data-testid="snap-portions" style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, fontSize: 12, marginBottom: 6 }}>
        <label htmlFor="wit-qty" style={{ fontWeight: 700, color: "#334155" }}>Portions</label>
        <input id="wit-qty" data-testid="snap-qty" type="number" inputMode="decimal" min="0.25" step="0.25" value={qty} onChange={function(e) { setQty(e.target.value); }} style={{ width: 70, padding: "6px 8px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 16 }} />
        {res.countSeen > 1 && <span data-testid="snap-count-seen" style={{ color: "#475569" }}>{res.countSeen} seen in photo</span>}
        <span data-testid="snap-qty-total" style={{ marginLeft: "auto", fontWeight: 700 }}>= {Math.round((parseFloat(res.kcal) || 0) * (parseFloat(qty) || 1))} kcal</span>
      </div>)}
      {!noFood(res) && gramsLine(res) && <div style={{ fontSize: 11, fontWeight: 600, color: "#0f172a", marginBottom: 6 }}>Assumed: {gramsLine(res)}</div>}
      {!noFood(res) && <div style={{ marginBottom: 8 }}><NutriKey shown={["kcal", "prot", "s/fat", "Add."]} marginTop={0} /></div>}
      <div style={yellow}><div style={tipText}>{RETIP}</div><input aria-label="Photo description" value={desc} onChange={function(e) { setDesc(e.target.value); }} placeholder="Optional: add detail, e.g. '28g bar', 'half eaten'" style={detail} /></div>
      <div style={{ display: "flex", gap: 6 }}>
        <button type="button" data-testid="wit-eat-confirm" disabled={busy || noFood(res)} onClick={confirm} style={Object.assign({}, primary, noFood(res) ? { opacity: 0.45, cursor: "not-allowed" } : {})}>Confirm</button>
        <button type="button" data-testid="wit-eat-recheck" disabled={busy} onClick={function() { check(true); }} style={muted}>{busy ? CHECKING : "↻ Re-check"}</button>{/* v2.80.4 (F3) */}
        <button type="button" onClick={props.onCancel} style={muted}>Cancel</button>
      </div>
    </div>)}
  </div>);
}
