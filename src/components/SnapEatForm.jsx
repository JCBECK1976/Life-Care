import { GRAD_PRIMARY } from "../constants/tokens.js";
import Button from "./Button.jsx";
import React from "react";
import { analyzeSnap } from "../lib/snapCheck.js";
import { NO_FOOD_MSG, basisLine, gramsLine, noFood, recheckLine, scaleSnap } from "../lib/snap.js";
import { EAT_CATEGORIES } from "../lib/eatShare.js";
import NutriNum from "./NutriNum.jsx";
import Additives from "./Additives.jsx";
import NutriKey from "./NutriKey.jsx";
import FoodConfirmCard from "./FoodConfirmCard.jsx";
import { setUserAdditives } from "../lib/additives.js";
import { CHECKING } from "../lib/checking.js";
import { layer } from "../constants/layers.js";   // Z9: the shared container layers

// v2.62.0 (Architect 30 Nov, B1/B2): "Add to today's eating" INSIDE the "What is this?" overlay (from Home Snap and from
// share-in): today's category, the details box, the Companion's check of the photo already taken, the result with
// Portions, then Confirm / Re-check / Cancel. Confirm saves a NEW row and hands back { who, slot }.
var TIP = "💡 Additional Information – for improved accuracy, you may provide any known weight, calories or portion sizes to help your companion analysis";
var RETIP = "💡 Re-check – for improved accuracy, you may provide any known weight, calories or portion sizes to help your companion analysis";
var yellow = layer("info", { marginBottom: 8, padding: 6, border: "2px solid var(--lc-banner-border, #bfdbfe)", background: "var(--lc-note-bg, #c9d6f8)", borderRadius: 8 });
var tipText = { fontSize: 10, color: "#78350f", fontWeight: 600, marginBottom: 4 };
var detail = { width: "100%", boxSizing: "border-box", padding: "6px 8px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 12 };
var b = { minHeight: 44, padding: "8px 12px", borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: "pointer" };
var primary = Object.assign({}, b, { flex: 1, background: GRAD_PRIMARY, color: "#fff", border: "none" });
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
    {busy && <div role="status" style={{ fontSize: 12, fontWeight: 600, color: "var(--lc-heading, #1e3a5f)", marginBottom: 6 }}>⏳ Your Companion is looking at your photo…</div>}
    {err && <div role="alert" style={{ fontSize: 12, color: "#991b1b", marginBottom: 6 }}>{err}</div>}
    {!res && (<div>
      <div data-layer="info" style={yellow}><div style={tipText}>{TIP}</div><input aria-label="Photo description" value={desc} onChange={function(e) { setDesc(e.target.value); }} placeholder="Optional: size and detail, e.g. 'large plate', '2 sausages'" style={detail} /></div>
      <div style={{ display: "flex", gap: 6 }}>
        <Button variant="ai" type="button" data-testid="wit-eat-check" disabled={busy} onClick={function() { check(false); }} style={primary}>{busy ? CHECKING : "Check with my Companion"}</Button>
        <Button variant="cancel" type="button" onClick={props.onCancel} style={muted}>Cancel</Button>
      </div>
    </div>)}
    {res && <FoodConfirmCard info={res} onAddCount={function(v) { setRes(setUserAdditives(res, v)); }} qty={qty} setQty={setQty} drink={cat === "drink"} limits={props.limits} desc={desc} setDesc={setDesc} busy={busy}
      onConfirm={confirm} onRecheck={function() { check(true); }} onCancel={props.onCancel}
      ids={{ card: "wit-eat-card", result: "wit-eat-result", values: "wit-eat-values", confirm: "wit-eat-confirm", recheck: "wit-eat-recheck", qty: "wit-qty" }} />}{/* v2.89.0 (H1): the shared confirm card */}
  </div>);
}
