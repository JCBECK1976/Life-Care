import React, { useEffect, useState } from "react";
import { usePlan, planAllows } from "../lib/myPlan.js";
import { GatePrompt } from "./PlanGate.jsx";
import { HC_PLAY_URL, SOURCES, availability, deviceSettings, getHealth, nativeSource, peopleOf, removeDays, saveDeviceSettings, syncSteps } from "../lib/steps.js";
import { WEIGH_TYPES, removeWeighIns, syncWeighIns, weighInsOn } from "../lib/weighIns.js";
import { isoDay } from "../lib/calories.js";
import HealthSetup from "./HealthSetup.jsx";

// v2.95.0 (K4, Architect 3 Dec 10:45): ONE "Connections" section in Settings. It replaces the steps card (its Connect
// button and calories tick), the weigh-ins tick, the step-by-step button and the web Google Health card (Google Fit:
// blocked by Advanced Protection for JC and being retired by Google). Phone app: tick what to connect → one Apply asks
// the health store for exactly those → a result per item. Web: one line saying it's done in the phone app.
// The iPhone (Apple Health / HealthKit) bridge is kept (JC 3 Dec): on an iPhone the same section speaks Apple Health.
var card = { background: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 14, marginTop: 14, marginBottom: 14 };
var btn = { padding: "10px 14px", minHeight: 44, borderRadius: 8, border: "1px solid #1e3a5f", background: "#fff", color: "#1e3a5f", fontWeight: 700, fontSize: 13, cursor: "pointer" };
var btnP = Object.assign({}, btn, { background: "linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)", color: "#fff", border: "none" });
var small = { fontSize: 12, color: "#475569", lineHeight: 1.5 };
var title = { fontSize: 13, fontWeight: 700, color: "#0f172a", marginBottom: 4 };

/** What can be connected, the health-store types each needs, and the words for "allow …". */
export var ITEMS = [
  { k: "steps", label: "Steps", hint: "daily step total", types: ["steps"], allow: "Steps" },
  { k: "calories", label: "Active calories", hint: "daily active calories (watch users)", types: ["calories"], allow: "Active calories burned" },
  { k: "weighins", label: "Weigh-ins", hint: "weight and body fat", types: WEIGH_TYPES, allow: "Weight and Body fat" },
];
/** Pure: which items are on now, from this phone's settings. */
export function ticksFrom(st) { return { steps: st.source !== "none" && st.source !== "manual", calories: !!st.activeCalories, weighins: !!st.weighIns }; }
/** Pure: one permission request for everything ticked. */
export function typesOf(ticks) { var out = []; ITEMS.forEach(function(it) { if (ticks[it.k]) it.types.forEach(function(t) { if (out.indexOf(t) < 0) out.push(t); }); }); return out; }
/** Pure: per item "ok" | "denied", from what the health store granted (weigh-ins need weight; body fat is optional). */
export function resultsOf(ticks, granted) {
  var r = {}; ITEMS.forEach(function(it) { if (ticks[it.k]) r[it.k] = granted.indexOf(it.types[0]) >= 0 ? "ok" : "denied"; }); return r;
}

export default function ConnectionsCard(props) {
  usePlan();
  var data = props.data;
  var native = nativeSource();
  var ios = native === "healthKit";
  var store = ios ? "Apple Health" : "Health Connect";
  var [st, setSt] = useState(deviceSettings());
  var [ticks, setTicks] = useState(ticksFrom(deviceSettings()));
  var [res, setRes] = useState({});
  var [busy, setBusy] = useState(false);
  var [del, setDel] = useState(false);
  var [msg, setMsg] = useState("");
  var [setup, setSetup] = useState(false);   // the guided check (onboarding's step by step), for "data not arriving"
  var people = peopleOf(data);
  var items = ITEMS.filter(function(it) { return it.k !== "weighins" || weighInsOn(); });
  var update = function(patch) { var s = saveDeviceSettings(patch); setSt(s); return s; };
  useEffect(function() { var on = function() { setSt(deviceSettings()); }; window.addEventListener("lc-steps-sync", on); window.addEventListener("lc-health-settings", on); return function() { window.removeEventListener("lc-steps-sync", on); window.removeEventListener("lc-health-settings", on); }; }, []);

  if (native === "none") return (<div data-testid="connections" style={card}>
    <div style={title}>🔗 Connections</div>
    <div data-testid="connections-web" style={{ fontSize: 13, color: "#0f172a", padding: 10, borderRadius: 8, background: "#f8fafc", border: "1px solid #e2e8f0" }}>📱 Connections are made in the Lifecare phone app (Android).</div>
  </div>);
  if (!planAllows("healthSync")) return (<div data-testid="connections" style={card}><div style={title}>🔗 Connections</div><GatePrompt feature="healthSync" /></div>);

  var whoNeeded = people.length > 1 && !st.person;
  var openSettings = async function() { try { var h = await getHealth(); if (h && h.openHealthConnectSettings) await h.openHealthConnectSettings(); } catch (e) { setMsg("Couldn't open " + store + "."); } };

  var apply = async function() {
    if (busy) return; setBusy(true); setMsg(""); setRes({});
    try {
      if (!st.person && people.length === 1) update({ person: people[0].key });
      var was = ticksFrom(deviceSettings());
      var want = Object.assign({}, ticks); if (!want.steps) want.calories = false;   // active calories come with steps
      var nd = null, said = [];
      /* switched off: stop reading; with "also delete", remove only what was imported */
      var p = deviceSettings().person;
      if (was.steps && !want.steps) { if (del && p && data && data[p]) { nd = nd || JSON.parse(JSON.stringify(window._lcData || data)); var nS = removeDays(nd[p], SOURCES[deviceSettings().source].label); said.push(nS + " stored daily total" + (nS === 1 ? "" : "s") + " deleted"); } update({ source: "none", connectedAt: null, lastSync: null, activeCalories: false }); }
      if (was.weighins && !want.weighins) { if (del && p && data && data[p]) { nd = nd || JSON.parse(JSON.stringify(window._lcData || data)); var nW = removeWeighIns(nd[p]); said.push(nW + " imported reading" + (nW === 1 ? "" : "s") + " deleted; your typed weigh-ins are kept"); } update({ weighIns: false, weighLastSync: null }); }
      if (!want.calories && was.calories) update({ activeCalories: false });
      if (nd) await (window._lcSaveData || props.saveData)(nd);
      var types = typesOf(want);
      if (!types.length) { setMsg(["Nothing is connected now."].concat(said).join(" ")); return; }
      var health = await getHealth();
      var a = await availability(health);
      if (!a.ok) { var r0 = {}; ITEMS.forEach(function(it) { if (want[it.k]) r0[it.k] = a.reason === "update" ? "update" : ios ? "unsupported" : "missing"; }); setRes(r0); return; }
      var g = await health.requestAuthorization({ read: types, write: [] });
      var granted = (g && g.readAuthorized) || [];
      var r = resultsOf(want, granted);
      update({
        source: r.steps === "ok" ? native : (want.steps ? "none" : deviceSettings().source), connectedAt: r.steps === "ok" ? Date.now() : deviceSettings().connectedAt,
        activeCalories: r.calories === "ok", weighIns: r.weighins === "ok",
      });
      setRes(r);
      setTicks(ticksFrom(deviceSettings()));
      if (r.steps === "ok") { var s1 = await syncSteps(window._lcData || data, window._lcSaveData || props.saveData, { health: health }); if (s1.ok) said.push("Steps for the last " + s1.days + " days are in."); }
      if (r.weighins === "ok") { var w1 = await syncWeighIns(window._lcData || data, window._lcSaveData || props.saveData, { health: health }); said.push(w1.ok && w1.latest ? "Weigh-ins on: found " + w1.readings + " from " + w1.latest.source + "." : "Weigh-ins on. None yet: turn on " + store + " sync in your scales app."); }
      setMsg(said.join(" "));
      setSt(deviceSettings());
    } catch (e) { setMsg(String((e && e.message) || e)); } finally { setBusy(false); setDel(false); }
  };
  var syncNow = async function() { setBusy(true); setMsg(""); try { await syncSteps(window._lcData || data, window._lcSaveData || props.saveData); await syncWeighIns(window._lcData || data, window._lcSaveData || props.saveData); setSt(deviceSettings()); setMsg("✓ Up to date."); } catch (e) { setMsg(String((e && e.message) || e)); } setBusy(false); };

  var last = Math.max(st.lastSync || 0, st.weighLastSync || 0);
  var anyOn = ticksFrom(st).steps || ticksFrom(st).weighins;
  var today = st.person && data && data[st.person] && data[st.person].dailyActivity && data[st.person].dailyActivity[isoDay(new Date())];
  var result = function(it) {
    var v = res[it.k]; if (!v) return null;
    var line = { marginTop: 4, fontSize: 12, color: "#0f172a", lineHeight: 1.5 };
    if (v === "ok") return <div data-testid={"conn-result-" + it.k} style={Object.assign({}, line, { color: "#15803d", fontWeight: 700 })}>✓ Connected</div>;
    if (v === "denied") return (<div data-testid={"conn-result-" + it.k} style={line}><b style={{ color: "#b91c1c" }}>✗ Not allowed.</b> {ios ? "Open the Health app → tap your picture → Apps → Lifecare Companion → turn on " + it.allow + "." : "Open Health Connect → Lifecare Companion → allow " + it.allow + "."}
      {!ios && it.k !== "weighins" && <div data-testid="conn-samsung" style={{ fontSize: 11, color: "#475569" }}>Samsung phone or watch? Samsung Health → Settings → Health Connect → allow {it.allow}.</div>}
      {!ios && <div><button type="button" onClick={openSettings} style={Object.assign({}, btn, { marginTop: 4, minHeight: 36, padding: "6px 10px" })}>Open Health Connect</button></div>}</div>);
    if (v === "missing" || v === "update") return (<div data-testid={"conn-result-" + it.k} style={line}><b>{v === "update" ? "Health Connect needs an update." : "Health Connect not installed."}</b>
      <div><a href={HC_PLAY_URL} target="_blank" rel="noopener noreferrer" style={Object.assign({}, btn, { display: "inline-flex", alignItems: "center", textDecoration: "none", marginTop: 4, minHeight: 36, padding: "6px 10px" })}>Get it on the Play Store</a></div></div>);
    return <div data-testid={"conn-result-" + it.k} style={line}><b>Apple Health isn't available on this device</b> (iPads don't have it).</div>;
  };

  return (<div data-testid="connections" style={card}>
    <div style={title}>🔗 Connections</div>
    <div style={small}>Tick what to read from {store} on this phone, then Apply. Only daily totals (and one weigh-in a day) are kept; nothing else leaves your phone.</div>

    {people.length > 1 && <fieldset data-testid="connections-whose" style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: "8px 10px", marginTop: 10 }}>
      <legend style={{ fontSize: 12, fontWeight: 700, color: "#0f172a", padding: "0 4px" }}>Whose data is on this phone?</legend>
      {people.map(function(x) { return <label key={x.key} style={{ display: "inline-flex", alignItems: "center", gap: 6, marginRight: 16, minHeight: 44, fontSize: 13 }}>
        <input type="radio" name="connections-whose" checked={st.person === x.key} onChange={function() { update({ person: x.key }); }} /> {x.name}</label>; })}
    </fieldset>}

    <div style={{ marginTop: 8 }}>
      {items.map(function(it) {
        var off = it.k === "calories" && !ticks.steps;
        return (<div key={it.k} style={{ padding: "4px 0", borderBottom: "1px solid #f1f5f9" }}>
          <label style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 44, fontSize: 13, opacity: off ? 0.5 : 1 }}>
            <input type="checkbox" data-testid={"conn-tick-" + it.k} disabled={off} checked={!!ticks[it.k] && !off} onChange={function(e) { var n = Object.assign({}, ticks); n[it.k] = e.target.checked; if (it.k === "steps" && !e.target.checked) n.calories = false; setTicks(n); }} style={{ width: 20, height: 20 }} />
            <span><b>{it.label}</b> <span style={{ color: "#475569", fontSize: 12 }}>· {it.hint}</span></span>
          </label>
          {result(it)}
        </div>);
      })}
    </div>

    {anyOn && <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6, fontSize: 12 }}><input type="checkbox" data-testid="conn-delete" checked={del} onChange={function(e) { setDel(e.target.checked); }} /> When unticking, also delete what was imported (typed entries are never touched)</label>}
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
      <button type="button" data-testid="conn-apply" disabled={busy || whoNeeded} style={btnP} onClick={apply}>{busy ? "Applying…" : "Apply"}</button>
      {anyOn && <button type="button" data-testid="conn-sync" disabled={busy} style={btn} onClick={syncNow}>Sync now</button>}
    </div>
    {!setup && <button type="button" data-testid="health-setup-open" onClick={function() { setSetup(true); }} style={{ background: "none", border: "none", color: "#1d4ed8", fontSize: 12, padding: "8px 0", minHeight: 44, cursor: "pointer" }}>Data not arriving? Check it step by step</button>}
    {setup && <div style={{ marginTop: 6 }}><HealthSetup data={data} saveData={props.saveData} onDone={function() { setSetup(false); setSt(deviceSettings()); setTicks(ticksFrom(deviceSettings())); }} /></div>}
    {whoNeeded && <div style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>Choose whose data is on this phone first.</div>}
    {anyOn && <div data-testid="conn-last" style={{ fontSize: 12, color: "#475569", marginTop: 8 }}>
      {today && today.steps != null && <div>Today: <b>{today.steps.toLocaleString("en-GB")}</b> steps{today.activeKcal != null ? " · " + today.activeKcal + " active kcal" : ""}</div>}
      Last synced {last ? new Date(last).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "not yet"}</div>}
    {msg && <div role="status" aria-live="polite" data-testid="conn-msg" style={{ marginTop: 8, fontSize: 12, color: "#0f172a" }}>{msg}</div>}
  </div>);
}
