import React from "react";
import Button from "./Button.jsx";
import { purge, daysLeft, restoreDeleted } from "../lib/recentlyDeleted.js";
import { layer } from "../constants/layers.js";   // Z9: the shared container layers

// v2.73.0 (A2-S): Settings → 🗑 Recently deleted — what was deleted in the last 30 days, with Restore. Shown only when
// there is something in it.
export default function RecentlyDeleted(props) {
  var _m = React.useState(""), msg = _m[0], setMsg = _m[1];
  var p = props.data && props.data[props.who]; var list = purge(p && p.recentlyDeleted);
  if (!list.length) return null;
  var restore = async function(id) {
    var nd = JSON.parse(JSON.stringify(props.data)), r = restoreDeleted(nd[props.who], id);
    if (r.refuse) { setMsg(r.refuse); return; }
    await props.saveData(nd); setMsg("✓ Restored");
  };
  return (<div data-testid="recently-deleted" data-layer="L3" style={layer("L3", { background: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 12, marginBottom: 12, boxShadow: "0 1px 2px rgba(15,23,42,.06), 0 2px 8px rgba(15,23,42,.06)" })}>
    <div role="heading" aria-level={2} style={{ fontSize: 13, fontWeight: 800, color: "#0f172a", marginBottom: 4 }}>🗑 Recently deleted</div>
    <div style={{ fontSize: 10, color: "#475569", marginBottom: 8 }}>Kept for 30 days with all their history, then removed for good.</div>
    {list.slice().reverse().map(function(e) { return (<div key={e.id} data-testid="rd-row" style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0", borderTop: "1px solid #f1f5f9" }}>
      <div style={{ flex: 1, minWidth: 0, fontSize: 12 }}><b>{e.item.name}</b> <span style={{ color: "#475569" }}>· {e.day.charAt(0).toUpperCase() + e.day.slice(1)} · {(e.item.prog || []).length} sessions · {daysLeft(e)} days left</span></div>
      <Button variant="secondary" type="button" data-testid="rd-restore" onClick={function() { restore(e.id); }} style={{ minHeight: 32, padding: "4px 10px", borderRadius: 6, border: "1px solid var(--lc-open-text, #2563eb)", background: "#fff", color: "var(--lc-banner-text2, #1e3a8a)", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>↩ Restore</Button>
    </div>); })}
    {msg && <div role="status" style={{ fontSize: 11, fontWeight: 600, color: msg.indexOf("✓") === 0 ? "#15803d" : "#991b1b", marginTop: 6 }}>{msg}</div>}
  </div>);
}
