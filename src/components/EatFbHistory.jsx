import React from "react";
import Button from "./Button.jsx";
import { layer } from "../constants/layers.js";   // Z9: the shared container layers
// Z6 A7 (Architect 26 Dec 11:30): My Eating's Feedback History, the same pattern as Home's — an outline
// "Show Feedback History (n)" button, then each earlier feedback in a white card headed "Generated <when>".
// `items` = this person's eat_feedback_history entries for this card (a day's key, or "week"), newest first.
export default function EatFbHistory(props) {
  var items = props.items || [];
  var [open, setOpen] = React.useState(false);
  if (items.length === 0) return null;
  var line = function(t, i, mark) { return <div key={i} style={{ fontSize: 11, color: "#334155", marginTop: 2 }}>{mark} {t}</div>; };
  return (<div data-testid={props.testid || "eat-fb-history"} style={{ marginTop: 10, textAlign: "center" }}>
    <Button variant="link" type="button" aria-expanded={open} onClick={function() { setOpen(!open); }} style={{ fontSize: 11, borderRadius: 6, padding: "6px 12px", marginBottom: 8 }}>{open ? "▾ Hide" : "▸ Show"} Feedback History ({items.length})</Button>
    {open && items.map(function(hb, hi) { return (
      <div key={hi} data-testid="eat-fb-history-item" data-layer="L3" style={layer("L3", { background: "#fff", borderRadius: 10, border: "1px solid #e2e8f0", marginBottom: 8, overflow: "hidden", textAlign: "left", boxShadow: "0 1px 2px rgba(15,23,42,.06), 0 2px 8px rgba(15,23,42,.06)" })}>
        <div style={{ padding: "6px 12px", background: "#f8fafc", fontSize: 10, color: "#475569", borderBottom: "1px solid #e2e8f0" }}>Generated {hb._when}</div>
        <div style={{ padding: "8px 12px" }}>
          {hb.chat ? hb.chat.split("\n\n").map(function(p, pi) { return <p key={pi} style={{ margin: pi ? "6px 0 0" : 0, fontSize: 11, color: "#334155", lineHeight: 1.5 }}>{p}</p>; })
            : <>{(hb.wins || []).map(function(w, i) { return line(w, i, "✓"); })}{(hb.tweaks || []).map(function(t, i) { return line(t, "t" + i, "→"); })}{hb.outlook ? line(hb.outlook, "o", "★") : null}</>}
          {hb.myComment ? <div style={{ fontSize: 10, color: "#475569", marginTop: 6, fontStyle: "italic" }}>My comment: {hb.myComment}</div> : null}
        </div>
      </div>); })}
  </div>);
}
