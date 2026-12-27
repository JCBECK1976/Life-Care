import { GRAD_PRIMARY } from "../constants/tokens.js";
import Button from "./Button.jsx";
import React from "react";
import { handleApiError } from "../lib/api.js";
import { searchOffRaw } from "../lib/off.js";
import { searchTerm } from "../lib/additives.js";
import { BATCH, applyProposal, classifyPrompt, needsRefresh, parseClasses, proposalFor } from "../lib/refreshAdditives.js";
import { CHECKING } from "../lib/checking.js";

// v2.82.0 (F7, Architect 1 Dec 23:45): Update Lists → "🧪 Refresh additives" (a one-off). Proposals first; the person ticks
// what to save; a weak match is never offered. props.cats = [{ label, customs, setCustoms, storageKey }], props.save(key, list).
var btn = { width: "100%", padding: "8px 10px", border: "1px solid #cbd5e1", borderRadius: 8, background: "#f1f5f9", color: "#334155", fontSize: 12, fontWeight: 700, cursor: "pointer", minHeight: 44 };
var small = { padding: "6px 10px", border: "1px solid #cbd5e1", borderRadius: 6, background: "#f1f5f9", color: "#334155", fontSize: 11, fontWeight: 600, cursor: "pointer", minHeight: 32 };   // as "📷 Photo or bulk paste"
var primary = Object.assign({}, btn, { background: GRAD_PRIMARY, color: "#fff", border: "none", flex: 1 });

/** v2.85.0 (G1): in batches of BATCH (one request for 100+ items was cut off → every item "not sure"). */
async function classify(names) {
  var out = [];
  for (var i = 0; i < names.length; i += BATCH) out = out.concat(await classifyBatch(names.slice(i, i + BATCH)));
  return out;
}
async function classifyBatch(names) {
  var resp = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-lc-feature": "foodRatings", "Content-Type": "application/json", "x-api-key": await window.ensureApiKey(), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
    body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 3000, temperature: 0, messages: [{ role: "user", content: classifyPrompt(names) }] }) });
  var result = await resp.json(); var err = handleApiError(result); if (err) throw new Error(err);
  var txt = ""; (result.content || []).forEach(function(c) { if (c.text) txt += c.text; });
  return parseClasses(txt, names.length);
}

/** v2.82.0 (23:40): Re-rate all lists / Re-check nutrition refresh additives too — the same rules, applied without asking
 *  only where they are certain (home-made / whole → "–", a CONFIDENT Open Food Facts match); everything else stays "?". */
export async function autoRefreshAdditives(list) {
  var idx = []; (list || []).forEach(function(it, i) { if (needsRefresh(it)) idx.push(i); });
  if (!idx.length) return list;
  var cls; try { cls = await classify(idx.map(function(i) { return list[i].name; })); } catch (e) { return list; }
  var out = list.slice();
  for (var k = 0; k < idx.length; k++) {
    var it = list[idx[k]], products = null;
    if (cls[k] && cls[k].packaged === true) { try { products = await searchOffRaw(searchTerm({ name: it.name, brand: cls[k].brand }), { pageSize: 8 }); } catch (e) { products = null; } }
    var pr = proposalFor(it, cls[k], products); if (pr.kind !== "none") out[idx[k]] = applyProposal(it, pr);
  }
  return out;
}
export default function RefreshAdditives(props) {
  var _s = React.useState("idle"), st = _s[0], setSt = _s[1];   // idle | busy | review | done
  var _r = React.useState([]), rows = _r[0], setRows = _r[1];
  var _m = React.useState(""), msg = _m[0], setMsg = _m[1];
  var start = async function() {
    var todo = []; (props.cats || []).forEach(function(c, ci) { (c.customs || []).forEach(function(it, ii) { if (needsRefresh(it)) todo.push({ ci: ci, ii: ii, item: it, cat: c.label }); }); });
    if (!todo.length) { setMsg("Every item already has its additives (or – for home-made / whole food)."); setSt("done"); return; }
    setSt("busy"); setMsg("");
    try {
      var cls = await classify(todo.map(function(t) { return t.item.name; }));
      for (var i = 0; i < todo.length; i++) {
        var products = null;
        if (cls[i] && cls[i].packaged === true) { try { products = await searchOffRaw(searchTerm({ name: todo[i].item.name, brand: cls[i].brand }), { pageSize: 8 }); } catch (e) { products = null; } }
        todo[i].p = proposalFor(todo[i].item, cls[i], products);
      }
      setRows(todo); setSt("review");
    } catch (e) { setMsg(window.aiErrorMsg ? window.aiErrorMsg(e) : "Couldn't check just now."); setSt("idle"); }
  };
  var save = async function() {
    var n = 0;
    for (var ci = 0; ci < props.cats.length; ci++) {
      var c = props.cats[ci], changed = false;
      var list = (c.customs || []).map(function(it, ii) { var r = rows.find(function(x) { return x.ci === ci && x.ii === ii; }); if (r && r.p.tick && r.p.kind !== "none") { changed = true; n++; return applyProposal(it, r.p); } return it; });
      if (changed) await props.save(c, list);
    }
    setMsg("✓ Additives saved for " + n + " item" + (n === 1 ? "" : "s") + ". Ratings unchanged."); setRows([]); setSt("done");
  };
  var tick = function(i) { setRows(rows.map(function(r, j) { return j === i ? Object.assign({}, r, { p: Object.assign({}, r.p, { tick: !r.p.tick }) }) : r; })); };
  return (<div data-testid="refresh-additives-box" style={{ marginTop: 6 }}>
    {st !== "review" && <Button variant="recheck" type="button" data-testid="refresh-additives" disabled={st === "busy"} onClick={start} style={small}>{st === "busy" ? CHECKING : "🧪 Refresh additives"}</Button>}
    {msg && <div role="status" data-testid="refresh-additives-msg" style={{ fontSize: 11, color: "#334155", marginTop: 6 }}>{msg}</div>}
    {st === "review" && (<div data-testid="refresh-additives-review" style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 8, marginTop: 6 }}>
      <div data-testid="refresh-additives-explain" style={{ fontSize: 11, color: "#334155", marginBottom: 6 }}>For each item whose additives aren't known yet: home-made and whole foods get <b>–</b>; packaged products get their E-numbers (from Open Food Facts when it matches, otherwise your Companion's estimate). Untick anything you don't want. Ratings don't change.</div>
      {rows.map(function(r, i) { if (r.p.kind === "none") return null; return (<label key={i} data-testid="refresh-row" data-kind={r.p.kind} style={{ display: "flex", gap: 8, alignItems: "flex-start", padding: "4px 0", borderTop: "1px solid #f1f5f9", fontSize: 11, cursor: "pointer" }}>
        <input type="checkbox" aria-label={"Save for " + r.item.name} checked={!!r.p.tick} onChange={function() { tick(i); }} style={{ width: 24, height: 24, flexShrink: 0 }} />
        <div><b>{r.item.name}</b> <span style={{ color: "#475569" }}>({r.cat})</span><div style={{ color: "#334155" }}>{r.p.text}</div></div>
      </label>); })}
      {(function() { var n = rows.filter(function(r) { return r.p.kind === "none"; }).length; return n ? <div data-testid="refresh-unknown" style={{ fontSize: 11, color: "#92400e", padding: "6px 0 0", borderTop: "1px solid #f1f5f9" }}>{n} unknown — kept as ?</div> : null; })()}
      <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
        <Button variant="primary" type="button" data-testid="refresh-additives-save" onClick={save} style={primary}>Save ticked</Button>
        <Button variant="cancel" type="button" onClick={function() { setRows([]); setSt("idle"); }} style={Object.assign({}, btn, { flex: 1, width: "auto" })}>Cancel</Button>
      </div>
    </div>)}
  </div>);
}
