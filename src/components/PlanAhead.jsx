import React, { useState } from "react";
import Button from "./Button.jsx";
import { measureBoxes } from "./SetNextSession.jsx";
import { SheetSelect } from "./BottomSheet.jsx";
import { btnMuted, btnP, btnS, btnAdd } from "../constants/styles.js";
import { layer } from "../constants/layers.js";   // Z9: the shared container layers

// v2.134.0 (L3, Architect 14 Dec 13:05): plan ahead on a future week in My Exercise.
//  PlanPanel — change the planned target (the same boxes as Set my next session) and remove the exercise from the plan
//              ("Just this week" / "This week and after").
//  PlanAdd   — "+ Add to week N's plan" from the existing exercise list, with the same choice.
var box = { width: "100%", padding: 6, border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 12, boxSizing: "border-box" };
var panel = layer("form", { marginTop: 8, padding: 8, border: "1px solid", borderRadius: 8 });   // Z9: a form (plan ahead)
var choice = Object.assign({}, btnS, { flex: 1, fontSize: 11, minHeight: 36 });

export function PlanPanel({ ex, wk, init, onSave, onRemove, onClose }) {
  var boxes = measureBoxes(ex);
  var [v, setV] = useState({ m1: (init && init.m1) || "", m2: (init && init.m2) || "" });
  var [rm, setRm] = useState(false);
  var slug = String(ex.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return (<div data-testid="plan-panel" data-layer="form" style={panel}>
    {boxes.length > 0 && <>
      <div style={{ fontSize: 11, fontWeight: 700, color: "var(--lc-heading, #1e3a5f)", marginBottom: 4 }}>Plan for week {wk}</div>
      <div style={{ display: "flex", gap: 6, alignItems: "flex-end" }}>
        {boxes.map(function(b) { var id = "plan-" + b.key + "-" + slug; return (<div key={b.key} style={{ flex: 1, minWidth: 0 }}>
          <label htmlFor={id} style={{ display: "block", fontSize: 10, color: "#475569", marginBottom: 2 }}>{b.label}</label>
          <input id={id} type="number" inputMode="decimal" value={v[b.key]} onChange={function(e) { var nv = Object.assign({}, v); nv[b.key] = e.target.value; setV(nv); }} style={box} />
        </div>); })}
        <Button variant="primary" type="button" data-testid="plan-save" onClick={function() { onSave(v.m1, v.m2); }} style={Object.assign({}, btnP, { fontSize: 12, padding: "6px 12px", minHeight: 32 })}>Save</Button>
      </div>
    </>}
    {!rm ? <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
        <Button variant="danger-soft" type="button" data-testid="plan-remove" onClick={function() { setRm(true); }} style={Object.assign({}, btnMuted, { flex: 1, justifyContent: "center", fontSize: 11 })}>🗑 Remove from the plan</Button>
        <Button variant="close" type="button" onClick={onClose} style={Object.assign({}, btnS, { fontSize: 11 })}>Close</Button>
      </div>
      : <div style={{ marginTop: 8 }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: "#334155", marginBottom: 4 }}>Remove {ex.name}:</div>
        <div style={{ display: "flex", gap: 6 }}>
          <Button variant="primary" type="button" data-testid="plan-rm-week" onClick={function() { onRemove(false); }} style={choice}>Just this week</Button>
          <Button variant="primary" type="button" data-testid="plan-rm-after" onClick={function() { onRemove(true); }} style={choice}>This week and after</Button>
          <Button variant="cancel" type="button" onClick={function() { setRm(false); }} style={Object.assign({}, btnS, { fontSize: 11 })}>Cancel</Button>
        </div>
      </div>}
  </div>);
}

export function PlanAdd({ wk, names, onAdd }) {
  var [open, setOpen] = useState(false), [name, setName] = useState("");
  if (!open) return <Button variant="add" type="button" data-testid="plan-add" onClick={function() { setOpen(true); setName(""); }} style={Object.assign({}, btnAdd, { width: "100%", justifyContent: "center", padding: "6px 0" })}>+ Add to week {wk}'s plan</Button>;
  return (<div data-testid="plan-add-panel" data-layer="form" style={panel}>
    <SheetSelect label="Exercise" title="Choose an exercise" testId="plan-add-choice" value={name} options={names.map(function(n) { return { value: n, label: n }; })} onChange={setName} />
    <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
      <Button variant="primary" type="button" data-testid="plan-add-week" disabled={!name} onClick={function() { onAdd(name, false); setOpen(false); }} style={choice}>Just this week</Button>
      <Button variant="primary" type="button" data-testid="plan-add-after" disabled={!name} onClick={function() { onAdd(name, true); setOpen(false); }} style={choice}>This week and after</Button>
      <Button variant="cancel" type="button" onClick={function() { setOpen(false); }} style={Object.assign({}, btnS, { fontSize: 11 })}>Cancel</Button>
    </div>
  </div>);
}
