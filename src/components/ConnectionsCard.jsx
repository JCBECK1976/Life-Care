import { GRAD_PRIMARY } from "../constants/tokens.js";
import Button from "./Button.jsx";
import React, { useEffect, useRef, useState } from "react";
import { APP_VERSION } from "../constants/version.js";
import { usePlan, planAllows } from "../lib/myPlan.js";
import { GatePrompt } from "./PlanGate.jsx";
import { openSupportChat } from "../lib/supportChat.js";
import { HC_PLAY_URL, SOURCES, availability, withTimeout, deviceSettings, getHealth, nativeSource, originName, peopleOf, removeDays, saveDeviceSettings, syncSteps } from "../lib/steps.js";
import { WEIGH_TYPES, removeWeighIns, syncWeighIns } from "../lib/weighIns.js";
import { isoDay } from "../lib/calories.js";
import LegalViewer from "./LegalViewer.jsx";
import { layer } from "../constants/layers.js";   // Z9: the shared container layers

// v2.95.0 (K4): ONE "Connections" section in Settings (phone app); the web shows one line.
// v2.113.0 (Architect 9 Dec 13:05, JC): wording only — numbered headers ("Step 1 – …"); Step 1 says the other apps must WRITE into
//   Health Connect (grey note; Lifecare can't check that); Step 2 says Lifecare only READS (Allow, a manual fallback, how to stop);
//   Step 3 says exactly what is read and kept, with the Privacy Notice; Step 4 says what Apply does. The logic is unchanged.
// v2.112.0 (Architect 8 Dec 21:50, JC's design — replaces the v2.111.0 card, the nested step-by-step card and its link):
//   "Whose data is on this phone", then four steps, each marked done / not done, all visible at 360×780, no hidden panels:
//   1. Set up Health Connect — Open Health Connect; your step counter and scales app must be allowed to WRITE to it. ✓ when
//      Health Connect is on the phone.
//   2. Allow Lifecare to read — the permission screen for the chosen items; ✓ "Lifecare is allowed" when they already are.
//   3. Choose what to sync — Steps · Body weight measurements (weight + body fat). Saved on this phone; pre-ticked if allowed.
//   4. Apply — saves the choice, reads once now, and shows per item "✓ Connected · last reading …" or a reason and a fix.
//   Nothing waits without an outcome: every Health Connect call has a time limit (lib/steps.js plainHealth), and the
//   permission screen 20 s; then a red reason with Details. Coming back to the app checks again.
//   The root cause of "allowed, but the app doesn't see it" was in getHealth() (see lib/steps.js).
var card = layer("L1", { background: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 14, marginTop: 14, marginBottom: 14, boxShadow: "0 1px 2px rgba(15,23,42,.06), 0 2px 8px rgba(15,23,42,.06)" });
var btn = { padding: "8px 12px", minHeight: 44, borderRadius: 8, border: "1px solid var(--lc-outline, #1e3a5f)", background: "#fff", color: "var(--lc-heading, #1e3a5f)", fontWeight: 700, fontSize: 13, cursor: "pointer", textDecoration: "none", display: "inline-flex", alignItems: "center" };
var btnP = Object.assign({}, btn, { background: GRAD_PRIMARY, color: "#fff", border: "none" });
var small = { fontSize: 12, color: "#475569", lineHeight: 1.45 };
var title = { fontSize: 13, fontWeight: 700, color: "#0f172a", marginBottom: 4 };
var stepBox = { borderTop: "1px solid #f1f5f9", padding: "8px 0" };
var greyNote = layer("info", { fontSize: 12, color: "#475569", background: "#f1f5f9", padding: "8px 10px", borderRadius: 6, marginTop: 4, lineHeight: 1.45 });   // v2.113.0: the grey note style of the exercise Log form

/** What can be synced and the health-store types each needs. */
export var ITEMS = [
  { k: "steps", label: "Steps", hint: "daily step total", types: ["steps"] },
  { k: "weighins", label: "Body weight measurements", hint: "weight and body fat, one a day", types: WEIGH_TYPES },
];
var WORDS = { steps: "Steps", weight: "Weight", bodyFat: "Body fat" };
var words = function(ts) { return ts.length > 1 ? ts.slice(0, -1).map(function(t) { return WORDS[t] || t; }).join(", ") + " and " + (WORDS[ts[ts.length - 1]] || ts[ts.length - 1]) : ts.map(function(t) { return WORDS[t] || t; }).join(""); };
var dayWords = function(d) { var t = isoDay(new Date()), y = new Date(); y.setDate(y.getDate() - 1); return d === t ? "today" : d === isoDay(y) ? "yesterday" : new Date(d + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }); };
/** Pure: which items were applied (are being read) on this phone. */
export function ticksFrom(st) { return { steps: st.source !== "none" && st.source !== "manual", weighins: !!st.weighIns }; }
/** Pure: the health-store types for the chosen items. */
export function typesOf(ticks) { var out = []; ITEMS.forEach(function(it) { if (ticks[it.k]) it.types.forEach(function(t) { if (out.indexOf(t) < 0) out.push(t); }); }); return out; }
/** Pure: is an item allowed? (weigh-ins need weight; body fat is optional) */
export function allowedItem(it, granted) { return !!granted && granted.indexOf(it.types[0]) >= 0; }
/** Pure: the saved choice, else what's applied, else what's already allowed. */
export function chosenFrom(st, granted) {
  if (st.chosen) return { steps: !!st.chosen.steps, weighins: !!st.chosen.weighins };
  var a = ticksFrom(st);
  return { steps: a.steps || allowedItem(ITEMS[0], granted), weighins: a.weighins || allowedItem(ITEMS[1], granted) };
}
var errText = function(e) { return e && e.timeout ? "no answer after " + Math.round(e.timeout / 1000) + " s" + (e.what ? " (" + e.what + ")" : "") : String((e && (e.message || e.errorMessage)) || e) + (e && e.code ? " (" + e.code + ")" : ""); };

function Mark(props) {
  var done = props.done;
  return <span data-testid={props.testid} aria-label={done ? "done" : "not done yet"} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 22, height: 22, borderRadius: 11, flex: "0 0 22px", fontSize: 12, fontWeight: 700, background: done ? "#16a34a" : "#fff", color: done ? "#fff" : "#475569", border: done ? "none" : "2px solid #94a3b8" }}>{done ? "✓" : props.n}</span>;
}

export default function ConnectionsCard(props) {
  usePlan();
  var data = props.data;
  var native = nativeSource();
  var ios = native === "healthKit";
  var store = ios ? "Apple Health" : "Health Connect";
  var [st, setSt] = useState(deviceSettings());
  var [hc, setHc] = useState({ avail: null, granted: null, err: "", at: 0 });   // what the health store says now
  var [chosen, setChosen] = useState(chosenFrom(deviceSettings(), null));
  var [res, setRes] = useState({});      // per item, after Apply: { ok, text, fix }
  var [busy, setBusy] = useState("");    // "" | "allow" | "apply"
  var [del, setDel] = useState(false);
  var [fail, setFail] = useState(null);  // { title, details } — red, with Details
  var [msg, setMsg] = useState("");
  var [legal, setLegal] = useState(false);   // v2.113.0: the Privacy Notice, from Step 3
  var log = useRef([]);
  var known = useRef(null);              // what the permission screen last said was allowed (for a store that can't be asked)
  var people = peopleOf(data);
  var update = function(patch) { var s = saveDeviceSettings(patch); setSt(s); return s; };
  var note = function(line) { log.current = log.current.concat([new Date().toTimeString().slice(0, 8) + " " + line]).slice(-6); };

  /* what does the health store say now? (no screen) */
  var probe = async function() {
    var health = await getHealth();
    var a = await availability(health);
    var granted = null, err = "";
    if (a.ok && health.checkAuthorization) {
      try { var c = await withTimeout(health.checkAuthorization({ read: typesOf({ steps: true, weighins: true }), write: [] }), 8000, "checkAuthorization"); granted = (c && c.readAuthorized) || []; note("allowed: " + (granted.join(", ") || "nothing")); }
      catch (e) { err = errText(e); note("check failed: " + err); }
    } else if (!a.ok) note(store + ": " + (a.said || a.reason));
    else if (known.current) granted = known.current;
    else { err = "this phone can't say"; note("can't check what's allowed"); }
    var h = { avail: a, granted: granted, err: err, at: Date.now() };
    setHc(h);
    if (!deviceSettings().chosen) setChosen(chosenFrom(deviceSettings(), granted));
    return { health: health, hc: h };
  };
  var nativeOk = native !== "none" && planAllows("healthSync");
  useEffect(function() {
    if (!nativeOk) return undefined;
    probe().catch(function(e) { note("check failed: " + errText(e)); });
    var back = function() { if (document.visibilityState !== "hidden") probe().catch(function() {}); };   // back from Health Connect
    var sync = function() { setSt(deviceSettings()); };
    document.addEventListener("visibilitychange", back);
    window.addEventListener("lc-steps-sync", sync); window.addEventListener("lc-health-settings", sync); window.addEventListener("lc-steps-read", sync);
    return function() { document.removeEventListener("visibilitychange", back); window.removeEventListener("lc-steps-sync", sync); window.removeEventListener("lc-health-settings", sync); window.removeEventListener("lc-steps-read", sync); };
  }, [nativeOk]);   // eslint-disable-line react-hooks/exhaustive-deps

  if (native === "none") return (<div data-testid="connections" data-layer="L1" style={card}>
    <div style={title}>🔗 Connections</div>
    <div data-testid="connections-web" data-layer="info" style={layer("info", { fontSize: 13, color: "#0f172a", padding: 10, borderRadius: 8, background: "#f8fafc", border: "1px solid #e2e8f0" })}>📱 Connect steps and weigh-ins in the Lifecare phone app.</div>
  </div>);
  if (!planAllows("healthSync")) return (<div data-testid="connections" data-layer="L1" style={card}><div style={title}>🔗 Connections</div><GatePrompt feature="healthSync" /></div>);

  var whoNeeded = people.length > 1 && !st.person;
  var openHC = async function() { try { var h = await getHealth(); if (h && h.openHealthConnectSettings) await h.openHealthConnectSettings(); } catch (e) { setMsg("Couldn't open " + store + ": " + errText(e)); } };
  var choose = function(k, on) { var n = Object.assign({}, chosen); n[k] = on; setChosen(n); update({ chosen: n }); };
  var wantTypes = typesOf(chosen).length ? typesOf(chosen) : typesOf({ steps: true, weighins: true });
  var missing = hc.granted ? wantTypes.filter(function(t) { return hc.granted.indexOf(t) < 0; }) : wantTypes;
  var step1 = !!(hc.avail && hc.avail.ok);
  var step2 = step1 && !!hc.granted && !missing.length;
  var step3 = !!(chosen.steps || chosen.weighins);
  var applied = ticksFrom(st);
  var step4 = step3 && ITEMS.every(function(it) { return !chosen[it.k] || (applied[it.k] && allowedItem(it, hc.granted)); }) && ITEMS.some(function(it) { return chosen[it.k] && applied[it.k]; });

  /* Step 2: the permission screen, only for what isn't allowed yet; never waits for ever */
  var allow = async function() {
    if (busy) return; setBusy("allow"); setFail(null); setMsg("");
    try {
      var p = await probe(), health = p.health, g = p.hc.granted || [];
      var miss = wantTypes.filter(function(t) { return g.indexOf(t) < 0; });
      if (!p.hc.avail.ok || !miss.length) return;
      note("asked for: " + miss.join(", "));
      try { var rr = await health.requestAuthorization({ read: miss, write: [] }); if (!health.checkAuthorization) known.current = g.concat(((rr && rr.readAuthorized) || []).filter(function(t) { return g.indexOf(t) < 0; })); note("permission screen: allowed " + (((rr && rr.readAuthorized) || []).join(", ") || "nothing")); }
      catch (e) {
        note("permission screen: " + errText(e));
        var after = (await probe()).hc;
        var no = wantTypes.filter(function(t) { return !after.granted || after.granted.indexOf(t) < 0; });
        if (no.length) setFail({ title: e && e.timeout ? store + " didn't answer within " + Math.round(e.timeout / 1000) + " seconds, so " + words(no) + (no.length > 1 ? " aren't" : " isn't") + " allowed yet." : store + " couldn't show its permission screen.", allow: words(no) });
        return;
      }
      await probe();
    } catch (e) { note("allow failed: " + errText(e)); setFail({ title: "Couldn't ask " + store + ": " + errText(e), allow: words(missing) }); }
    finally { setBusy(""); }
  };

  /* Step 4: save the choice and read once now */
  var apply = async function() {
    if (busy) return; setBusy("apply"); setRes({}); setFail(null); setMsg("");
    try {
      if (!st.person && people.length === 1) update({ person: people[0].key });
      var was = ticksFrom(deviceSettings()), want = Object.assign({}, chosen), said = [], nd = null;
      var p = deviceSettings().person;
      if (was.steps && !want.steps) { if (del && p && data && data[p]) { nd = nd || JSON.parse(JSON.stringify(window._lcData || data)); var nS = removeDays(nd[p], SOURCES[deviceSettings().source].label); said.push(nS + " stored daily total" + (nS === 1 ? "" : "s") + " deleted."); } update({ source: "none", connectedAt: null, lastSync: null, activeCalories: false }); }
      if (was.weighins && !want.weighins) { if (del && p && data && data[p]) { nd = nd || JSON.parse(JSON.stringify(window._lcData || data)); var nW = removeWeighIns(nd[p]); said.push(nW + " imported reading" + (nW === 1 ? "" : "s") + " deleted; your typed weigh-ins are kept."); } update({ weighIns: false, weighLastSync: null }); }
      if (nd) await (window._lcSaveData || props.saveData)(nd);
      update({ chosen: want, activeCalories: false });
      if (want.steps) update({ source: native, connectedAt: deviceSettings().connectedAt || Date.now() });
      if (want.weighins) update({ weighIns: true });
      if (!want.steps && !want.weighins) { setMsg(["Nothing is synced now."].concat(said).join(" ")); return; }
      var pr = await probe(), health = pr.health, g = pr.hc.granted;
      if (!pr.hc.avail.ok) { setMsg(store + " isn't ready on this phone: see step 1."); return; }
      var r = {};
      for (var i = 0; i < ITEMS.length; i++) {
        var it = ITEMS[i]; if (!want[it.k]) continue;
        if (g && !allowedItem(it, g)) { r[it.k] = { ok: false, text: "Not allowed in " + store + " yet.", fix: "allow" }; continue; }
        try {
          var s = it.k === "steps" ? await syncSteps(window._lcData || data, window._lcSaveData || props.saveData, { health: health }) : await syncWeighIns(window._lcData || data, window._lcSaveData || props.saveData, { health: health });
          if (s.skipped) r[it.k] = { ok: false, text: "Not read: " + s.skipped + "." };
          else r[it.k] = { ok: true };
          note(it.k + ": read " + (it.k === "steps" ? s.days + " days" : s.readings + " readings"));
        } catch (e) { note(it.k + ": " + errText(e)); r[it.k] = { ok: false, text: "Couldn't read: " + errText(e) + ".", fix: "allow" }; }
      }
      setRes(r); setSt(deviceSettings());
      if (said.length) setMsg(said.join(" "));
    } catch (e) { note("apply failed: " + errText(e)); setFail({ title: "Apply didn't finish: " + errText(e), allow: words(missing) }); }
    finally { setBusy(""); setDel(false); }
  };

  /* the latest reading on the person's record, in words */
  // v2.127.0 (H5): steps are allowed and a read ran, but Health Connect returned no steps today and no app wrote any
  var noSteps = !ios && applied.steps && chosen.steps && allowedItem(ITEMS[0], hc.granted) && !!st.stepsReadAt && !Number(st.stepsToday) && !(st.stepsOrigins || []).length;
  var latest = function(k) {
    var rec = st.person && (window._lcData || data) && (window._lcData || data)[st.person]; if (!rec) return "";
    if (k === "steps") { var da = rec.dailyActivity || {}; var ds = Object.keys(da).filter(function(d) { return da[d] && da[d].steps > 0; }).sort(); var d = ds[ds.length - 1]; return d ? dayWords(d) + ", " + Number(da[d].steps).toLocaleString("en-GB") + " steps" : ""; }
    var wi = rec.weighIns || {}; var ws = Object.keys(wi).filter(function(x) { return wi[x] && wi[x].kg; }).sort(); var w = ws[ws.length - 1];
    return w ? dayWords(w) + ", " + wi[w].kg + " kg" + (wi[w].fatPct != null ? " · " + wi[w].fatPct + "% fat" : "") + (wi[w].source ? " (from " + wi[w].source + ")" : "") : "";
  };
  // v2.132.0 (K7a, Architect 13 Dec 22:12): weigh-ins allowed, chosen and read, but Health Connect has had no weight for 7 days
  // (a tester's Fitdays had access but never wrote until its OWN Health Connect sync was switched on — support log §5–6)
  var weighedLately = function() {
    var rec = st.person && (window._lcData || data) && (window._lcData || data)[st.person]; var wi = (rec && rec.weighIns) || {};
    var from = new Date(); from.setHours(0, 0, 0, 0); from.setDate(from.getDate() - 6); var cut = isoDay(from);
    return Object.keys(wi).some(function(d) { return d >= cut && wi[d] && wi[d].kg; });
  };
  var noWeigh = !ios && applied.weighins && chosen.weighins && allowedItem(ITEMS[1], hc.granted) && !!st.weighLastSync && !weighedLately();
  var result = function(it) {
    var r = res[it.k];
    if (!r && applied[it.k] && chosen[it.k] && hc.granted) r = allowedItem(it, hc.granted) ? { ok: true } : { ok: false, text: "Not allowed in " + store + " yet.", fix: "allow" };
    if (!r) return null;
    var line = { marginTop: 2, marginLeft: 30, fontSize: 12, lineHeight: 1.45 };
    if (r.ok) { var l = latest(it.k); return <div data-testid={"conn-result-" + it.k} style={Object.assign({}, line, { color: "#15803d" })}><b>✓ Connected</b> <span style={{ color: "#475569" }}>· {l ? "last reading " + l : it.k === "steps" ? "no steps have arrived yet: check that your step counter writes Steps to " + store + " (step 1)" : "no weigh-ins yet: check that your scales app writes Weight to " + store + " (step 1)"}</span></div>; }
    return <div data-testid={"conn-result-" + it.k} style={Object.assign({}, line, { color: "#0f172a" })}><b style={{ color: "#b91c1c" }}>✗ {r.text}</b>{r.fix === "allow" && <> Do step 2{ios ? <>, or open the Health app → tap your picture → Apps → Lifecare Companion → turn on {words(it.types)}</> : <>, or open {store} → App permissions → Lifecare Companion</>}.</>}
      {r.fix === "allow" && !ios && <div><Button variant="primary" type="button" data-testid={"conn-fix-" + it.k} onClick={openHC} style={Object.assign({}, btn, { marginTop: 4, minHeight: 36, padding: "6px 10px" })}>Open Health Connect</Button></div>}</div>;
  };

  var detailLines = [
    store + ": " + (hc.avail ? (hc.avail.said || (hc.avail.ok ? "available" : hc.avail.reason)) : "checking"),
    "Allowed now: " + (hc.granted ? (hc.granted.length ? hc.granted.join(", ") : "nothing") : hc.err ? "can't tell (" + hc.err + ")" : "checking"),
    "Chosen: " + (typesOf(chosen).join(", ") || "nothing") + " · Reading now: " + (ITEMS.filter(function(it) { return applied[it.k]; }).map(function(it) { return it.k; }).join(", ") || "nothing"),
    "Last checked: " + (hc.at ? new Date(hc.at).toTimeString().slice(0, 8) : "not yet"),
    // v2.114.0 (N3c): the last steps read: when, today's total (Health Connect's own, priority applied) and the apps with steps today
    "Steps read: " + (st.stepsReadAt ? new Date(st.stepsReadAt).toTimeString().slice(0, 5) + " · today " + (st.stepsToday != null ? Number(st.stepsToday).toLocaleString("en-GB") : "—") + " · apps with steps today: " + ((st.stepsOrigins || []).map(originName).join(", ") || "none")   /* v2.123.0 (H1): friendly names, also for names stored before */ : "not yet"),
  ].concat(log.current.map(function(l) { return "· " + l; })).concat(["App: " + APP_VERSION + " · " + (window.Capacitor && window.Capacitor.getPlatform ? window.Capacitor.getPlatform() : native)]);

  var help = function() { openSupportChat(detailLines.join("\n")); };
  return (<div data-testid="connections" data-layer="L1" style={card}>
    <div style={title}>🔗 Connections</div>
    <div style={small}>Read your steps and weigh-ins from {store} on this phone, in four steps.</div>
    {/* v2.117.0 (F5, JC / Architect 10 Dec 13:10): what Health Connect is, and what the person chooses there (Android) */}
    {!ios && <div id="conn-about-hc" data-testid="conn-about-hc" role="note" data-layer="info" style={Object.assign({}, greyNote, { marginTop: 8 })}>
      <div style={{ fontWeight: 700, color: "#0f172a", marginBottom: 4 }}>About Health Connect</div>
      <div>Health Connect is part of Android on your phone. It gathers health data in one place: the steps your phone counts itself, plus data from apps you've allowed to share with it (for example Samsung Health or Fitdays).</div>
      <div style={{ marginTop: 4 }}>Lifecare Companion only reads from Health Connect. It doesn't connect to those other apps directly.</div>
      <div style={{ fontWeight: 700, color: "#0f172a", marginTop: 6 }}>You choose, in Health Connect's settings on your phone:</div>
      <ol style={{ margin: "2px 0 0", paddingLeft: 20 }}>
        <li>Which apps can share data with Health Connect.</li>
        <li>Which app comes first when more than one counts the same thing, such as steps. Health Connect uses the app at the top, so nothing is counted twice.</li>
      </ol>
      <div style={{ marginTop: 4 }}>If Lifecare's numbers don't match what you expect, check here first: Health Connect → Data and access → Steps (or Weight) → Data sources and priority.</div>
    </div>}

    {people.length > 1 && <fieldset data-testid="connections-whose" style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: "4px 10px", marginTop: 8 }}>
      <legend style={{ fontSize: 12, fontWeight: 700, color: "#0f172a", padding: "0 4px" }}>Whose data is on this phone?</legend>
      {people.map(function(x) { return <label key={x.key} style={{ display: "inline-flex", alignItems: "center", gap: 6, marginRight: 16, minHeight: 40, fontSize: 13 }}>
        <input type="radio" name="connections-whose" checked={st.person === x.key} onChange={function() { update({ person: x.key }); }} /> {x.name}</label>; })}
    </fieldset>}

    <div data-testid="conn-step-1" style={Object.assign({}, stepBox, { marginTop: 8 })}>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}><Mark n="1" done={step1} testid="conn-done-1" /><b style={{ fontSize: 13 }}>Step 1 – Set up {store}</b></div>
      <div style={Object.assign({}, small, { marginLeft: 30 })}>
        {hc.avail && !hc.avail.ok && !ios ? <span data-testid="conn-hc-missing"><b style={{ color: "#b91c1c" }}>{hc.avail.reason === "update" ? "Health Connect needs an update." : "Health Connect isn't on this phone."}</b> </span> : null}
        <div data-testid="conn-step1-note" role="note" data-layer="info" style={greyNote}>{ios ? "Your step counter and scales app need to save their data into Apple Health. In each of those apps, turn on sharing with Apple Health (Steps / Weight / Body fat). Then come back here." : "Your step counter (e.g. Samsung Health) and scales app (e.g. Fitdays) need to save their data into Health Connect. Open Health Connect → App permissions → choose each of those apps → allow it to write Steps / Weight / Body fat. Then come back here."}</div>
        {!ios && <div data-testid="conn-step1-priority" role="note" data-layer="info" style={greyNote}>If more than one app counts your steps (the phone at the top is usually the most complete): <Button variant="keep" keep="link" type="button" data-testid="conn-about-link" onClick={function() { var el = document.getElementById("conn-about-hc"); if (el && el.scrollIntoView) el.scrollIntoView({ block: "start", behavior: "smooth" }); }} style={{ background: "none", border: "none", padding: 0, color: "var(--lc-link, #1d4ed8)", textDecoration: "underline", fontSize: 12, cursor: "pointer" }}>see About Health Connect above</Button>.</div>}{/* v2.117.0 (F5): short, the box above covers it */}
        <div style={{ fontSize: 11, marginTop: 4 }}>The ✓ means {store} is on this phone. Whether the other apps write to it, Lifecare can't check this from here.</div>
        <div style={{ marginTop: 4 }}>{hc.avail && !hc.avail.ok && !ios
          ? <a data-testid="conn-hc-get" href={HC_PLAY_URL} target="_blank" rel="noopener noreferrer" style={btn}>Get Health Connect</a>
          : !ios && <Button variant="primary" type="button" data-testid="conn-open-hc" style={btn} onClick={openHC}>Open Health Connect</Button>}</div>
      </div>
    </div>

    <div data-testid="conn-step-2" style={stepBox}>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}><Mark n="2" done={step2} testid="conn-done-2" /><b style={{ fontSize: 13 }}>Step 2 – Allow Lifecare Companion to read</b></div>
      <div style={Object.assign({}, small, { marginLeft: 30 })}>
        {step2 ? <span data-testid="conn-allowed"><b style={{ color: "#15803d" }}>✓ Allowed: Lifecare Companion can read {words(wantTypes)}.</b> Nothing is written back. You can stop this at any time in {ios ? "the Health app → your picture → Apps → Lifecare Companion" : store + " → App permissions → Lifecare Companion"}, or by unticking in Step 3 and tapping Apply.</span>
          : !step1 ? "First do Step 1."
          : <>
            <div data-testid="conn-step2-text">Tap <b>Allow</b> to let Lifecare Companion read your {words(wantTypes).toLowerCase()} from {store}.</div>
            {hc.granted ? <div data-testid="conn-not-allowed" style={{ marginTop: 2 }}>Not allowed yet: <b>{words(missing)}</b>.</div>
              : hc.err ? <div data-testid="conn-not-allowed" style={{ marginTop: 2 }}>{store} didn't say what's allowed ({hc.err}).</div> : <div style={{ marginTop: 2 }}>Checking…</div>}
          </>}
        {step1 && !step2 && <div style={{ marginTop: 4 }}><Button variant="primary" type="button" data-testid="conn-allow" disabled={!!busy} style={btnP} onClick={allow}>{busy === "allow" ? "Waiting for " + store + "…" : "Allow"}</Button></div>}
        {step1 && !step2 && <div data-testid="conn-step2-note" role="note" data-layer="info" style={greyNote}>{ios ? "Or in the Health app → tap your picture → Apps → Lifecare Companion → Turn On All." : "Or in Health Connect → App permissions → Lifecare Companion (it may be under 'See more apps' or 'Not allowed access') → Allow all."}</div>}
      </div>
    </div>

    <div data-testid="conn-step-3" style={stepBox}>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}><Mark n="3" done={step3} testid="conn-done-3" /><b style={{ fontSize: 13 }}>Step 3 – Choose what to sync</b></div>
      <div data-testid="conn-step3-text" style={Object.assign({}, small, { marginLeft: 30 })}>Only your daily step total and one weigh-in a day (weight and body fat) are read from {store} and saved to your Lifecare record. Nothing else is read; nothing is sent to {store}. <Button variant="keep" keep="link" type="button" data-testid="conn-privacy" onClick={function() { setLegal(true); }} style={{ background: "none", border: "none", padding: 0, color: "var(--lc-link, #1d4ed8)", textDecoration: "underline", fontSize: 12, cursor: "pointer" }}>Privacy Notice ({store} part)</Button></div>
      {ITEMS.map(function(it) {
        return (<div key={it.k}>
          <label style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 40, fontSize: 13, marginLeft: 30 }}>
            <input type="checkbox" data-testid={"conn-tick-" + it.k} checked={!!chosen[it.k]} onChange={function(e) { choose(it.k, e.target.checked); }} style={{ width: 20, height: 20 }} />
            <span><b>{it.label}</b> <span style={{ color: "#475569", fontSize: 12 }}>· {it.hint}</span></span>
          </label>
          {result(it)}
        </div>);
      })}
      {applied.steps || applied.weighins ? <label style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: 30, marginTop: 4, fontSize: 12 }}><input type="checkbox" data-testid="conn-delete" checked={del} onChange={function(e) { setDel(e.target.checked); }} /> When unticking, also delete what was imported (typed entries are never touched)</label> : null}
    </div>

    <div data-testid="conn-step-4" style={stepBox}>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}><Mark n="4" done={step4} testid="conn-done-4" /><b style={{ fontSize: 13 }}>Step 4 – Apply</b></div>
      <div style={Object.assign({}, small, { marginLeft: 30 })}>Tap <b>Apply</b> to save your choice and read now; Lifecare then reads each time you open it.
        <div style={{ marginTop: 4 }}><Button variant="primary" type="button" data-testid="conn-apply" disabled={!!busy || whoNeeded} style={btnP} onClick={apply}>{busy === "apply" ? "Reading…" : "Apply"}</Button></div>
        {whoNeeded && <div style={{ fontSize: 11, marginTop: 4 }}>Choose whose data is on this phone first.</div>}
      </div>
    </div>

    {/* v2.127.0 (H5, Architect 11 Dec 23:15): steps allowed and read, but Health Connect has none today (a tester's Samsung
        Health hadn't shared anything: its health-data consent was off) → say so, with the short checklist */}
    {noSteps && <div data-testid="conn-no-steps" role="status" data-layer="info" style={layer("info", { marginTop: 8, padding: 10, borderRadius: 8, background: "var(--lc-note-bg, #c9d6f8)", border: "1px solid var(--lc-banner-border, #bfdbfe)", fontSize: 12, color: "#7c2d12", lineHeight: 1.5 })}>
      <h3 style={{ margin: "0 0 4px", fontSize: 13, color: "#7c2d12" }}>Health Connect has no steps on this phone yet</h3>
      <div>Lifecare is allowed to read your steps, but no app has shared any with Health Connect today. If you use Samsung Health:</div>
      <ol style={{ margin: "4px 0 0", paddingLeft: 20 }}>
        <li>Samsung Health → Settings → Privacy: turn on <b>Consent to the processing of health and wellness data</b>.</li>
        <li>Health Connect → App permissions → Samsung Health: allow it to <b>write Steps</b>.</li>
        <li>Phone Settings → Apps → Samsung Health → Battery: <b>Unrestricted</b> (and not in Sleeping apps).</li>
        <li>Open Samsung Health once, then come back and tap <b>Apply</b> (step 4). The first share from Samsung Health can take a day or two.</li>{/* v2.132.0 (K7c) */}
      </ol>
      <Button variant="ai" type="button" data-testid="conn-no-steps-chat" onClick={help} style={Object.assign({}, btn, { marginTop: 6 })}>Having problems? Chat with your Companion</Button>
    </div>}
    {noWeigh && <div data-testid="conn-no-weighins" role="status" data-layer="info" style={layer("info", { marginTop: 8, padding: 10, borderRadius: 8, background: "var(--lc-note-bg, #c9d6f8)", border: "1px solid var(--lc-banner-border, #bfdbfe)", fontSize: 12, color: "#7c2d12", lineHeight: 1.5 })}>
      <h3 style={{ margin: "0 0 4px", fontSize: 13, color: "#7c2d12" }}>Health Connect has no weigh-ins on this phone yet</h3>
      <div>Lifecare is allowed to read your weigh-ins, but no app has shared one with Health Connect in the last 7 days. If you use smart scales (for example Fitdays):</div>
      <ol style={{ margin: "4px 0 0", paddingLeft: 20 }}>
        <li>In the scales app itself, switch on <b>its own Health Connect sync</b> and allow <b>Weight</b> (and Body fat). Access in Health Connect alone isn't enough.</li>
        <li>Weigh with <b>your own phone nearby</b> and the scales app open, then check the reading is in the scales app.</li>
        <li>Use <b>your own profile</b> in the scales app: shared scales send each reading to whichever phone is nearby.</li>
        <li>Then come back and tap <b>Apply</b> (step 4).</li>
      </ol>
      <Button variant="ai" type="button" data-testid="conn-no-weighins-chat" onClick={help} style={Object.assign({}, btn, { marginTop: 6 })}>Having problems? Chat with your Companion</Button>
    </div>}
    {fail && <div role="alert" data-testid="conn-error" style={{ marginTop: 8, padding: 10, borderRadius: 8, background: "#fef2f2", border: "1px solid #fecaca", fontSize: 12, color: "#7f1d1d", lineHeight: 1.5 }}>
      <b>{fail.title}</b> You can allow it in {store} yourself: open it → App permissions → Lifecare Companion → allow {fail.allow}. Then come back here.
      {!ios && <div><Button variant="primary" type="button" data-testid="conn-error-open-hc" onClick={openHC} style={Object.assign({}, btn, { marginTop: 6 })}>Open Health Connect settings</Button></div>}
    </div>}
    {msg && <div role="status" aria-live="polite" data-testid="conn-msg" style={{ marginTop: 8, fontSize: 12, color: "#0f172a" }}>{msg}</div>}
    <details data-testid="conn-details-box" open={!!fail} style={{ marginTop: 6, fontSize: 12, color: "#475569" }}><summary style={{ cursor: "pointer", minHeight: 32, display: "flex", alignItems: "center" }}>Details</summary>
      <pre data-testid="conn-details" style={{ whiteSpace: "pre-wrap", fontSize: 11, margin: "4px 0 0", color: "#0f172a" }}>{detailLines.join("\n")}</pre></details>
    {/* v2.128.0 (H2): help from the Companion, one step at a time, with the Details above (no other health data) */}
    {!ios && !noSteps && !noWeigh && <div><Button variant="ai" type="button" data-testid="conn-help-chat" onClick={help} style={Object.assign({}, btn, { marginTop: 6 })}>Having problems? Chat with your Companion</Button></div>}
    {legal && <LegalViewer which="privacy" find="From Health Connect" onClose={function() { setLegal(false); }} />}
  </div>);
}
