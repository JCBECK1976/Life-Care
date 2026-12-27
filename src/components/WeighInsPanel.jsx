import { GRAD_PRIMARY } from "../constants/tokens.js";
import Button from "./Button.jsx";
import React, { useState } from "react";
import { planAllows } from "../lib/myPlan.js";
import { deviceSettings, saveDeviceSettings, getHealth, nativeSource } from "../lib/steps.js";
import { connectWeighIns, manualCount, syncWeighIns, weighInsOn } from "../lib/weighIns.js";
import { SCALES_APPS } from "./HealthSetup.jsx";
import { CONNECTIONS_PLACE, CONNECT_ON_PHONE, openStepsSettings } from "./StepsLine.jsx";
import { btnCloseX } from "../constants/styles.js";   // Z9-22: one size for icon-only close buttons
import { layer } from "../constants/layers.js";   // Z9: the shared container layers

// v2.32.0 (flag useWeighIns): My Body → Weigh In. (1) "Do you use smart scales or a weight app?" on the phone app;
// (2) after 3 typed weigh-ins with no import, ONE gentle tip — never again once dismissed. v2.136.0 (M1): the list of
// imported readings ("also recorded") is gone; each week's source and time are at the bottom of Progress → Open.
var card = { borderRadius: 10, padding: 12, marginBottom: 12, fontSize: 13, color: "#0f172a", lineHeight: 1.5 };
var btn = { padding: "8px 14px", minHeight: 44, borderRadius: 8, border: "1px solid var(--lc-outline, #1e3a5f)", background: "#fff", color: "var(--lc-heading, #1e3a5f)", fontWeight: 700, fontSize: 13, cursor: "pointer" };
var btnP = Object.assign({}, btn, { background: GRAD_PRIMARY, color: "#fff", border: "none" });

export default function WeighInsPanel({ p, data, activeTab, saveData }) {
  var [st, setSt] = useState(deviceSettings());
  var [busy, setBusy] = useState(false);
  var [msg, setMsg] = useState("");
  if (!weighInsOn() || !p) return null;
  var phone = nativeSource() !== "none";
  var mine = st.weighIns && st.person === activeTab;
  var tips = p.tips || {};
  var days = Object.keys(p.weighIns || {}).sort().reverse().slice(0, 7);
  var setTip = async function(k) { var nd = JSON.parse(JSON.stringify(window._lcData || data)); nd[activeTab].tips = Object.assign({}, nd[activeTab].tips || {}, { [k]: true }); await (window._lcSaveData || saveData)(nd); };
  var yes = async function() {
    if (busy) return; setBusy(true); setMsg("");
    try {
      if (!planAllows("healthSync")) { setMsg("Importing weigh-ins is part of Silver, Gold and Platinum (Settings → My Plan)."); return; }
      var health = await getHealth(); if (!health) { setMsg("Open Lifecare Companion on your phone to connect your scales."); return; }
      var r = await connectWeighIns(health);
      if (!r.ok) { setMsg("Weight wasn't allowed. You can allow it in " + (nativeSource() === "healthKit" ? "the Health app → Apps → Lifecare Companion." : "Health Connect → App permissions → Lifecare Companion.")); return; }
      setSt(saveDeviceSettings({ weighIns: true, person: st.person || activeTab }));
      var s = await syncWeighIns(window._lcData || data, window._lcSaveData || saveData, { health: health });
      setMsg(s.ok && s.latest ? "✓ Found weigh-ins from " + s.latest.source + "." : "No weigh-ins yet: turn on " + (nativeSource() === "healthKit" ? "Apple Health" : "Health Connect") + " sync in your scales app, then open Lifecare Companion again.");
    } catch (e) { setMsg(String((e && e.message) || e)); } finally { setBusy(false); }
  };
  var ask = !mine && phone && !tips.scalesAsk;
  var tip = !mine && !ask && !tips.scalesTip && manualCount(p) >= 3 && days.length === 0;
  return (<div data-testid="weighins-panel">
    {ask && <div data-testid="scales-ask" data-layer="info" style={layer("info", Object.assign({}, card, { border: "1px solid var(--lc-banner-border, #bfdbfe)" }))}>
      <b>Do you use smart scales or a weight app?</b> <span style={{ color: "#475569" }}>(for example {SCALES_APPS})</span>
      <div style={{ fontSize: 12, color: "#475569" }}>If they share with {nativeSource() === "healthKit" ? "Apple Health" : "Health Connect"}, your weigh-ins can arrive here automatically. We'll ask your permission first.</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
        <Button variant="primary" type="button" data-testid="scales-yes" disabled={busy} style={btnP} onClick={yes}>{busy ? "Checking…" : "Yes, connect them"}</Button>
        <Button variant="cancel" type="button" data-testid="scales-no" style={btn} onClick={function() { setTip("scalesAsk"); }}>Not now</Button>
      </div></div>}
    {tip && <div data-testid="scales-tip" role="note" data-layer="info" style={layer("info", Object.assign({}, card, { border: "1px solid var(--lc-banner-border, #bfdbfe)", display: "flex", gap: 8, alignItems: "flex-start" }))}>
      <div style={{ flex: 1 }}>💡 <b>Use smart scales?</b> Connect them and your weigh-ins arrive automatically.
        {phone ? <div><Button variant="keep" keep="link" type="button" data-testid="scales-tip-connect" style={Object.assign({}, btn, { marginTop: 6 })} onClick={openStepsSettings}>{CONNECTIONS_PLACE}</Button></div>
          : <div style={{ fontSize: 12, color: "#475569" }}>{CONNECT_ON_PHONE}.</div>}</div>{/* v2.103.0 (L2): the real place; no link on the web */}
      <Button variant="close" type="button" data-testid="scales-tip-dismiss" aria-label="Dismiss this tip" onClick={function() { setTip("scalesTip"); }} style={btnCloseX}>×</Button>
    </div>}
    {msg && <div role="status" data-testid="scales-msg" style={{ fontSize: 12, marginBottom: 8 }}>{msg}</div>}
  </div>);
}
