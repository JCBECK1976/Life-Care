import { GRAD_PRIMARY } from "../constants/tokens.js";
import Button from "./Button.jsx";
import React from "react";
import NutriNum from "./NutriNum.jsx";
import Additives, { AdditivesBox } from "./Additives.jsx";
import NutriKey from "./NutriKey.jsx";
import { NO_FOOD_MSG, basisLine, gramsLine, noFood, recheckLine, recheckQuestion } from "../lib/snap.js";
import { rateByPortion } from "../lib/rag.js";
import { ratingColor, ratingLabel } from "../lib/rating.js";
import { CHECKING } from "../lib/checking.js";
import { layer } from "../constants/layers.js";   // Z9: the shared container layers

// v2.89.0 (H1, JC 2 Dec, Architect 16:15): ONE confirm card for every way of choosing food — a list pick (Favourites /
// list / Add New), My Eating's Snap and Upload, and the Home overlay (Snap / share-in). It shows the same things everywhere:
// name, label/portions line, coloured values, Add., Portions with = kcal, rating, assumed line, the key, the Re-check box
// with the detail field, and Confirm / Re-check / Cancel. Test ids default to the My Eating ones (snap-*); `ids` keeps a
// caller's older ids (e.g. the Home overlay's wit-eat-*) so nothing that already works changes name.
var DEF_IDS = { card: "food-card", result: "food-card-result", values: "snap-values", confirm: "card-confirm", recheck: "snap-recheck" };
// v2.96.0 (K2, Architect 3 Dec 10:45): one complete card everywhere — Portions chips + typed, the Additives box, the
// "differences" box (what Re-check uses), Re-check, and the note under the buttons. Set Defaults too (JC 3 Dec).
export var DIFF_LABEL = "Enter any differences in weight or information";
export var CARD_NOTE = "Updated information only applies to this selection. Update your lists for permanent changes.";
// v2.100.0 (K6, Architect 3 Dec 15:05): on a list pick (and Edit Item on a list row) a Re-check offers this tick; the note says so.
export var SAVE_TICK = "Also save to my list (per 1 portion)";
export var SAVE_NOTE = "Updated information only applies to this selection unless you tick 'Also save to my list'.";
var CHIPS = [["0.5", "½"], ["1", "1"], ["1.5", "1½"], ["2", "2"], ["3", "3"]];
var b = { minHeight: 44, padding: "8px 12px", borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: "pointer" };
var primary = Object.assign({}, b, { flex: 1, background: GRAD_PRIMARY, color: "#fff", border: "none" });
var muted = Object.assign({}, b, { flex: 1, background: "#f1f5f9", color: "#334155", border: "1px solid #cbd5e1" });

export default function FoodConfirmCard(props) {
  var ids = Object.assign({}, DEF_IDS, props.ids || {});
  var info = props.info || {}, none = noFood(info), qty = props.qty == null ? "1" : props.qty, planned = props.planned;
  var total = Math.round((parseFloat(info.kcal) || 0) * (parseFloat(qty) || 1));
  var rr = !none ? rateByPortion(info, props.limits) : null;
  return (<div data-testid={ids.card} style={{ position: "relative" }}>
    <div data-testid={ids.result}>
      <b style={{ display: "block", fontSize: 13, color: "#0f172a", marginBottom: 4, paddingRight: props.fav && !none ? 48 : undefined, minHeight: props.fav && !none ? 40 : undefined }}>{none ? "📷 No food found" : props.title || ((info._deep ? "🔎 " : props.icon || "📷 ") + (info.name || "Food"))}</b>
      {basisLine(info) && <div data-testid="snap-basis" style={{ fontSize: 12, fontWeight: 700, color: "var(--lc-heading, #1e3a5f)", marginBottom: 4 }}>{basisLine(info)}</div>}
      {recheckLine(info) && <div data-testid="snap-change" style={{ fontSize: 11, fontWeight: 600, color: "#334155", marginBottom: 4 }}>{recheckLine(info)}</div>}
      {recheckQuestion(info) && <div role="status" style={{ display: "flex", fontSize: 12, fontWeight: 700, color: "var(--lc-banner-text2, #1e3a8a)", background: "var(--lc-banner-bg, #eff6ff)", border: "1px solid var(--lc-banner-border, #bfdbfe)", borderRadius: 6, padding: "4px 8px", marginBottom: 6 }}><span aria-hidden="true" style={{ marginRight: 4 }}>💬</span><span data-testid="recheck-question">{recheckQuestion(info)}</span></div>}{/* v2.99.0 (K5): the AI's one question */}
      {none ? <div data-testid="snap-no-food" role="alert" data-layer="info" style={layer("info", { fontSize: 12, fontWeight: 600, color: "#92400e", background: "var(--lc-note-bg, #c9d6f8)", border: "1px solid var(--lc-banner-border, #bfdbfe)", borderRadius: 6, padding: 8, marginBottom: 6 })}>{NO_FOOD_MSG}</div>
        : planned ? (<div data-testid="snap-planned" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 4, fontSize: 11, marginBottom: 6 }}>
            <div></div><div style={{ fontWeight: 600, color: "#475569", textAlign: "center" }}>Planned</div><div style={{ fontWeight: 600, color: "#475569", textAlign: "center" }}>Actual</div>
            <div style={{ color: "#475569" }}>kcal</div><div style={{ textAlign: "center" }}>{planned.kcal}</div><div style={{ textAlign: "center", fontWeight: 600 }}>{info.kcal}</div>
            <div style={{ color: "#475569" }}>Protein</div><div style={{ textAlign: "center" }}>{planned.protein}g</div><div style={{ textAlign: "center", fontWeight: 600 }}>{info.protein}g</div>
            <div style={{ color: "#475569" }}>Sat fat</div><div style={{ textAlign: "center" }}>{planned.satFat}g</div><div style={{ textAlign: "center", fontWeight: 600 }}>{info.satFat}g</div>
          </div>)
        : <div data-testid={ids.values} style={{ display: "flex", gap: 8, flexWrap: "wrap", fontSize: 12, marginBottom: 6 }}><span><b>{info.kcal}</b> kcal</span><span><NutriNum k="protein" info={info}>{info.protein || 0}g</NutriNum> prot</span><span><NutriNum k="satFat" info={info} drink={props.drink}>{info.satFat || 0}g</NutriNum> s/fat</span><span><NutriNum k="addedSugar" info={info} drink={props.drink}>{info.addedSugar || 0}g</NutriNum> added sugar</span></div>}
      {!none && <div data-testid="additives-row" style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, fontSize: 12, marginBottom: 6 }}>
        {props.onAddCount ? <AdditivesBox info={info} id={(ids.qty || "snap-qty") + "-add"} onChange={props.onAddCount} /> : null}
        {props.additivesNode || <Additives info={info} fontSize={12} />}
      </div>}{/* v2.90.0 (H2): the Additives box */}
      {!none && props.showPortions !== false && (<div data-testid="snap-portions" style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, fontSize: 12, marginBottom: 6 }}>
        <label htmlFor={ids.qty || "snap-qty"} style={{ fontWeight: 700, color: "#334155" }}>Portions</label>
        <span role="group" aria-label="Portions" style={{ display: "inline-flex", gap: 4 }}>{CHIPS.map(function(c) { var on = String(parseFloat(qty)) === c[0]; return <Button variant="select" on={on} key={c[0]} type="button" aria-pressed={on} onClick={function() { props.setQty(c[0]); }} style={{ minWidth: 32, minHeight: 32, padding: "4px 6px", borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: "pointer", border: "1px solid " + (on ? "#1e3a5f" : "#cbd5e1"), background: on ? "#e0e7ff" : "#fff", color: "var(--lc-heading, #1e3a5f)" }}>{c[1]}</Button>; })}</span>
        <input id={ids.qty || "snap-qty"} data-testid="snap-qty" type="number" inputMode="decimal" min="0.25" step="0.25" value={qty} onChange={function(e) { props.setQty(e.target.value); }} style={{ width: 70, padding: "6px 8px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 16 }} />
        {info.countSeen > 1 && <span data-testid="snap-count-seen" style={{ color: "#475569" }}>{info.countSeen} seen in photo</span>}
        <span data-testid="snap-qty-total" style={{ marginLeft: "auto", fontWeight: 700 }}>= {total} kcal</span>
      </div>)}
      {!none && props.matchedName && <div data-testid="snap-matched" style={{ fontSize: 11, fontWeight: 600, color: "#15803d", marginBottom: 6 }}>✓ Matched: {props.matchedName}</div>}
      {!none && info.portionNote && <div style={{ fontSize: 11, color: "#6b21a8", fontStyle: "italic", marginBottom: 6 }}>{info.portionNote}</div>}
      {rr && <div data-testid="snap-rating" style={{ fontSize: 11, fontWeight: 700, marginBottom: 4, color: ratingColor(rr.rating) }}>{ratingLabel(rr.rating + " · " + rr.freqLabel)}</div>}
      {!none && props.compareText && <div data-testid="deep-compare" style={{ fontSize: 11, color: "#475569", marginBottom: 4 }}>{props.compareText}</div>}
      {!none && (gramsLine(info) || info.assumed || info.servingDesc) && <div data-testid="portion-assumed" style={{ fontSize: 11, fontWeight: 600, color: "#0f172a", marginBottom: 6 }}>Assumed: {gramsLine(info) || info.assumed || info.servingDesc} — {info.kcal} kcal</div>}
      {!none && <div style={{ marginBottom: 8 }}><NutriKey shown={planned ? ["kcal"] : ["kcal", "prot", "s/fat", "Add."]} marginTop={0} /></div>}
      {props.showRecheck !== false && <div data-testid="snap-recheck-hint" data-layer="info" style={layer("info", { marginBottom: 8, padding: 6, border: "2px solid var(--lc-banner-border, #bfdbfe)", background: "var(--lc-note-bg, #c9d6f8)", borderRadius: 8 })}><label htmlFor={(ids.qty || "snap-qty") + "-diff"} style={{ display: "block", fontSize: 11, color: "#78350f", fontWeight: 700, marginBottom: 4 }}>{DIFF_LABEL}</label><input id={(ids.qty || "snap-qty") + "-diff"} value={props.desc || ""} onChange={function(e) { props.setDesc(e.target.value); }} placeholder="e.g. '28g bar', 'small bowl', 'half eaten', 'made with whole milk', 'brand'" style={{ width: "100%", boxSizing: "border-box", padding: "6px 8px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 16 }} /></div>}
      {props.setSaveList && !none && info._deep && !info._unchanged && <label data-testid="save-to-list" style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 44, fontSize: 13, fontWeight: 700, color: "var(--lc-heading, #1e3a5f)", marginBottom: 6, cursor: "pointer" }}>
        <input type="checkbox" checked={!!props.saveList} onChange={function(e) { props.setSaveList(e.target.checked); }} style={{ width: 20, height: 20 }} />{SAVE_TICK}</label>}
      {props.children}
      <div data-testid="snap-actions" style={{ display: "flex", gap: 6, alignItems: "stretch" }}>
        <Button variant="primary" type="button" data-testid={ids.confirm} disabled={props.busy || none || props.confirmDisabled} onClick={props.onConfirm} style={Object.assign({}, primary, none ? { opacity: 0.45, cursor: "not-allowed" } : {})}>{props.confirmLabel || "Confirm"}</Button>
        {props.showRecheck !== false && <Button variant="recheck" type="button" data-testid={ids.recheck} disabled={props.busy} onClick={props.onRecheck} style={muted}>{props.busy ? CHECKING : "↻ Re-check"}</Button>}
        <Button variant="cancel" type="button" onClick={props.onCancel} style={muted}>{props.cancelLabel || "Cancel"}</Button>
      </div>
      {props.onDanger && <Button variant="danger-soft" type="button" data-testid={ids.danger || "card-remove"} onClick={props.onDanger} style={Object.assign({}, muted, { width: "100%", marginTop: 6, color: "#b91c1c", borderColor: "#fecaca", background: "#fff" })}>{props.dangerLabel || "🗑 Remove from this meal"}</Button>}{/* v2.97.0 (K1): Edit Item keeps Remove */}
      {!none && <div data-testid="card-note" style={{ marginTop: 6, fontSize: 11, color: "#475569" }}>{props.note || CARD_NOTE}</div>}
    </div>
      {props.fav && !none && <Button variant="add" type="button" data-testid="card-fav" aria-pressed={props.fav.on ? "true" : "false"} aria-label={props.fav.on ? "Added to Favourites" : "Add to Favourites"} title={props.fav.on ? "Added to Favourites" : "Add to Favourites"} onClick={props.fav.toggle} style={{ position: "absolute", top: 0, right: 0, width: 40, height: 40, padding: 0, borderRadius: 8, display: "inline-flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1, fontSize: 10, fontWeight: 700, lineHeight: 1.1, boxSizing: "border-box" }}><span>{props.fav.on ? "Added" : "Add"}</span><span aria-hidden="true" style={{ fontSize: 14, lineHeight: 1 }}>{props.fav.on ? "♥" : "♡"}</span></Button>}   {/* Z9-6 (JC 27 Dec 20:42): a square navy Add button, "Add" over a heart, top right; saves at once as before */}{/* UI_CHANGES_v2 #22: top right, beside the item name, a small link-style heart (was a full-width button under Confirm) */}
  </div>);
}
