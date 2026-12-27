import { GRAD_PRIMARY } from "../constants/tokens.js";
import { formCard } from "./FormCard.jsx";
import Button from "./Button.jsx";
import React from "react";
import { usePlan, planAllows, tapGate } from "../lib/myPlan.js";
import { EXERCISE_TYPES } from "../constants/exercise.js";
import { getExerciseTypeConfig } from "../lib/exercise.js";
import { makeTarget } from "../lib/nextTarget.js";
import { buildExProfileInfo } from "../lib/aiContext.js";
import { companionProfileCtx } from "../lib/profileCtx.js";
import { SheetSelect } from "./BottomSheet.jsx";
import LoadingDots from "./LoadingDots.jsx";
import { GEN_DAYS, DAY_LABEL, batchPrompt, chatSystem, parseBatch, parseChat, checkRecs, existingNames, profileEquipment, exercisesText, addFormFor, addToDays } from "../lib/exGenerator.js";
import { layer } from "../constants/layers.js";   // Z9: the shared container layers

// v2.143.0 — X1–X5 (Architect 17 Dec 09:25, JC design): "My Companion Generate Exercises", under "+ Add Exercise".
// v2.144.0 (Y7/Y8, Architect 18 Dec 19:58): Gold and up — planAllows("aiPlans"), and every request is sent as aiPlans so
// the server gates it too. On other plans the button stays visible and a tap shows the standard gate prompt.
// v2.145.0 (Y1–Y3, Architect 18 Dec 19:45): "Your equipment" at the top (My Profile → Lifestyle → "Equipment available",
// one source: an edit saves that field and the next batch uses it; empty → it asks first, None = bodyweight only); Focus
// Cardio / Resistance / Both (code-checked; a change starts a fresh batch, nothing shown repeats); Exit at the top and
// under a card once it's added.
// Batches of 3 from the person's own data; More Options for the next 3; Add opens a pre-filled form with days of the week
// (the day the button was pressed ticked); a chat whose settled proposal becomes a card (saved to their Companion chat);
// on Exit, if anything was added, the parent refreshes the warm-up / cool-down once per affected day.
var BLUE = GRAD_PRIMARY;
var genBtn = { width: "100%", minHeight: 44, padding: "10px 12px", border: "none", borderRadius: 10, background: BLUE, color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", display: "flex", justifyContent: "center", alignItems: "center", gap: 6 };
var outBtn = { minHeight: 40, padding: "8px 12px", background: "#fff", color: "var(--lc-heading, #1e3a5f)", border: "1px solid var(--lc-outline, #1e3a5f)", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer" };
var input = { width: "100%", padding: "8px 10px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 13, boxSizing: "border-box", minHeight: 40 };
var lab = { display: "block", fontSize: 11, fontWeight: 600, color: "#475569", marginBottom: 3 };
var card = layer("L3", { background: "#fff", border: "1px solid var(--lc-banner-border, #bfdbfe)", borderRadius: 10, padding: 10, marginBottom: 8, boxShadow: "0 1px 2px rgba(15,23,42,.06), 0 2px 8px rgba(15,23,42,.06)" });

async function askCompanion(feature, system, messages, maxTokens) {
  var resp = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-lc-feature": feature, "Content-Type": "application/json", "x-api-key": await window.ensureApiKey(), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
    body: JSON.stringify(Object.assign({ model: "claude-sonnet-4-6", max_tokens: maxTokens || 1200, messages: messages }, system ? { system: system } : {})) });
  var result = await resp.json();
  if (result && result.error) throw new Error(result.error.message || "error");
  var txt = ""; (result.content || []).forEach(function(c) { if (c.text) txt += c.text; });
  return txt;
}
var errText = function(e) { return window.isEnergyEmpty && window.isEnergyEmpty(e) ? window.energyEmptyMsg : "Your Companion couldn't answer just now. Try again in a moment."; };
var startValues = function(r) {
  var tc = getExerciseTypeConfig(r.type), u = function(l) { var m = /\(([^)]+)\)/.exec(l || ""); return m ? " " + m[1] : ""; };
  var a = tc.metric1 !== "none" && r.m1 !== "" ? r.m1 + u(tc.metric1Label) : "", b = tc.metric2 !== "none" && r.m2 !== "" ? r.m2 + (tc.metric2 === "reps" ? " reps" : u(tc.metric2Label)) : "";
  return [a, b].filter(Boolean).join(" × ") + (tc.hasSets && r.sets ? " × " + r.sets + " sets" : "");
};

export default function ExerciseGenerator(props) {
  usePlan();   // re-render when the plan loads or changes
  var p = props.p, tab = props.tab;
  var [open, setOpen] = React.useState(null);           // { day } — the day tab it was pressed on
  var [recs, setRecs] = React.useState([]);              // every card shown in this session (batches + chat)
  var [busy, setBusy] = React.useState(false);
  var [note, setNote] = React.useState("");
  var [msg, setMsg] = React.useState("");
  var [form, setForm] = React.useState(null);            // the Add form
  var [added, setAdded] = React.useState({});            // name → days added
  var [chat, setChat] = React.useState([]);              // [{ who: "you"|"companion", text }]
  var [chatBusy, setChatBusy] = React.useState(false);
  var [draft, setDraft] = React.useState("");
  var lastData = React.useRef(null);
  var [equip, setEquip] = React.useState("");           // Y1: the box (saved to onboarding.equipment)
  var [asking, setAsking] = React.useState(false);       // Y1: no equipment yet → ask before suggesting
  var [focus, setFocus] = React.useState("Both");        // Y2
  var [lastAdded, setLastAdded] = React.useState("");    // Y3: the card that shows an Exit under it
  var [ready, setReady] = React.useState(true);          // Y11: something changed since the last search → "Find" is enabled
  var [found, setFound] = React.useState(false);         // Y11: a search has been asked for in this panel
  var shownRef = React.useRef([]);                        // every name shown this session (never repeated)

  var ctxFor = function(day, eq, fc) {
    var person = (window._lcData || props.data)[tab] || p;
    return { profile: buildExProfileInfo(person.profile || {}), onboarding: props.getOnboardingCtx ? props.getOnboardingCtx(tab) : "", goals: companionProfileCtx(person),
      cross: props.getCrossSectionCtx ? props.getCrossSectionCtx(tab, "exgen") : "", exercises: exercisesText(person), equipment: eq, focus: fc,
      day: day ? day.charAt(0).toUpperCase() + day.slice(1) : "", person: person };
  };
  // o = { eq, fc, fresh } — the equipment and focus to use (state may not have caught up yet); fresh = a new focus:
  // the cards not added are replaced, but everything shown stays excluded
  var batch = async function(day, o) {
    o = o || {}; var eq = o.eq != null ? o.eq : equip, fc = o.fc || focus;
    setBusy(true); setNote(""); setMsg("");
    try {
      var c = ctxFor(day, eq, fc), shown = shownRef.current.slice();
      var txt = await askCompanion("aiPlans", null, [{ role: "user", content: batchPrompt(Object.assign({}, c, { shown: shown })) }], 1500);
      var b = parseBatch(txt), ck = checkRecs(b.recs, { existing: existingNames(c.person), shown: shown, equipment: eq, focus: fc, max: 3 });
      shownRef.current = shown.concat(ck.keep.map(function(r) { return r.name; }));
      setRecs(function(list) { return (o.fresh ? list.filter(function(r) { return added[r.name]; }) : list).concat(ck.keep); });
      setNote(b.bad ? "Your Companion's answer couldn't be read. Try More Options." : ck.keep.length < 3 ? (b.note || "Your Companion didn't find more good fits for you right now.") : b.note);
    } catch (e) { setMsg(errText(e)); setReady(true); }
    setBusy(false);
  };
  var start = function() {
    if (!planAllows("aiPlans")) { tapGate("aiPlans", "Generate Exercises"); return; }
    var d = props.day, eq = profileEquipment((window._lcData || props.data)[tab] || p);
    setOpen({ day: d }); setRecs([]); setAdded({}); setChat([]); setForm(null); setNote(""); setMsg(""); setLastAdded(""); lastData.current = null; shownRef.current = [];
    setEquip(eq); setAsking(!eq); setFocus("Both"); setReady(true); setFound(false);   // Y11 (Architect 20 Dec): nothing is fetched until "Find exercises"
  };
  // Y1: the box IS My Profile → Lifestyle → "Equipment available" (onboarding.equipment)
  var saveEquip = async function(v) {
    v = String(v || "").trim();
    var nd = JSON.parse(JSON.stringify(window._lcData || props.data));
    if (!nd[tab] || (nd[tab].onboarding || {}).equipment === v) return;
    nd[tab].onboarding = Object.assign({}, nd[tab].onboarding, { equipment: v });
    await props.saveData(nd); if (lastData.current) lastData.current = nd;
  };
  // Y11: equipment and focus only set things up; "Find exercises" (then "Find new exercises") is the one thing that asks
  var noEquip = async function() { setEquip("None"); setAsking(false); setReady(true); await saveEquip("None"); };
  var changeFocus = function(f) { if (f === focus || busy) return; setFocus(f); setReady(true); };
  var find = async function() {
    var v = equip.trim(); if (!v || busy) return;
    var again = found; setAsking(false); setReady(false); setFound(true);
    await saveEquip(v); batch(open.day, { eq: v, fc: focus, fresh: again });   // a new search replaces the cards not added
  };
  var exit = function() {
    var days = []; Object.keys(added).forEach(function(n) { added[n].forEach(function(d) { if (days.indexOf(d) < 0) days.push(d); }); });
    var nd = lastData.current; setOpen(null); setForm(null);
    if (days.length && props.onExit) props.onExit(days, nd);   // X5: refresh warm-up / cool-down once per affected day
  };
  var confirmAdd = async function() {
    var f = form; if (!f.name.trim() || !f.days.length) return;
    if (!planAllows("aiPlans")) { tapGate("aiPlans", "Generate Exercises"); return; }
    var nd = JSON.parse(JSON.stringify(window._lcData || props.data));
    var did = addToDays(nd[tab], Object.assign({}, f, { name: f.name.trim() }), props.currentWeek, makeTarget);
    if (!did.length) { setForm(Object.assign({}, f, { err: "It's already on " + (f.days.length > 1 ? "those days" : "that day") + "." })); return; }
    await props.saveData(nd); lastData.current = nd;
    setAdded(function(a) { var o = Object.assign({}, a); o[f.recName] = (o[f.recName] || []).concat(did); return o; });
    setLastAdded(f.recName); setForm(null); setMsg("✓ " + f.name.trim() + " added to " + did.map(function(d) { return DAY_LABEL[d]; }).join(", "));
  };
  var send = async function() {
    var q = draft.trim(); if (!q || chatBusy) return;
    if (!planAllows("aiPlans")) { tapGate("aiPlans", "Generate Exercises"); return; }
    var hist = chat.concat([{ who: "you", text: q }]); setChat(hist); setDraft(""); setChatBusy(true);
    try {
      var c = ctxFor(open.day, equip, focus);
      var txt = await askCompanion("aiPlans", chatSystem(c), hist.map(function(m) { return { role: m.who === "you" ? "user" : "assistant", content: m.text }; }), 1000);
      var r = parseChat(txt), extra = "";
      if (r.proposal) {
        var ck = checkRecs([r.proposal], { existing: existingNames(c.person), shown: [], equipment: equip, focus: focus, max: 1 });
        if (ck.keep.length) { var pr = Object.assign({}, ck.keep[0], { fromChat: true }); if (shownRef.current.indexOf(pr.name) < 0) shownRef.current = shownRef.current.concat([pr.name]); setRecs(function(list) { return list.filter(function(x) { return x.name !== pr.name; }).concat([pr]); }); extra = "\n(Added to the list as a card — tap Add to choose the days and confirm.)"; }
        else extra = "\n(Not added as a card: " + ck.dropped[0].why + ".)";
      }
      setChat(hist.concat([{ who: "companion", text: (r.reply || "…") + extra }]));
      if (props.saveChatEntry) props.saveChatEntry(tab, "[Generate Exercises] " + q, r.reply || "");   // X4: K4 sees it
    } catch (e) { setChat(hist.concat([{ who: "companion", text: errText(e) }])); }
    setChatBusy(false);
  };

  if (!open) return (<Button variant="ai" type="button" data-testid="exgen-open" onClick={start} style={Object.assign({}, genBtn, { marginTop: 8 })}>✨ My Companion Generate Exercises</Button>);

  var types = Object.keys(EXERCISE_TYPES).map(function(t) { return { value: t, label: EXERCISE_TYPES[t].label }; });
  if (form) {
    var tc = getExerciseTypeConfig(form.type), set = function(patch) { setForm(Object.assign({}, form, patch, { err: "" })); };
    return (<div data-testid="exgen-add-form" data-formcard="true" data-layer="form" style={formCard({ marginTop: 8, padding: 10 })}>
      <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Add: {form.name}</div>
      <label style={lab} htmlFor="exgen-name">Exercise</label>
      <input id="exgen-name" value={form.name} onChange={function(e) { set({ name: e.target.value }); }} style={Object.assign({}, input, { marginBottom: 8 })} />
      <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
        <div style={{ flex: 1 }}><label style={lab}>Type</label><SheetSelect label="Exercise type" title="Choose the exercise type" testId="exgen-type" value={form.type} options={types} onChange={function(v) { var c2 = getExerciseTypeConfig(v); set({ type: v, sets: c2.defaultSets, m1: "", m2: "" }); }} style={{ width: "100%" }} /></div>
        <div style={{ width: 76 }}><label style={lab} htmlFor="exgen-sets">{tc.hasSets ? "Sets" : "Sessions"}</label><input id="exgen-sets" type="number" min="1" max="10" value={form.sets} onChange={function(e) { set({ sets: parseInt(e.target.value, 10) || 1 }); }} style={input} /></div>
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
        {tc.metric1 !== "none" && <div style={{ flex: 1 }}><label style={lab} htmlFor="exgen-m1">{tc.metric1Label}</label><input id="exgen-m1" value={form.m1} onChange={function(e) { set({ m1: e.target.value }); }} style={input} /></div>}
        {tc.metric2 !== "none" && <div style={{ flex: 1 }}><label style={lab} htmlFor="exgen-m2">{tc.metric2Label}</label><input id="exgen-m2" value={form.m2} onChange={function(e) { set({ m2: e.target.value }); }} style={input} /></div>}
      </div>
      <label style={lab} htmlFor="exgen-prog">Progression Rules</label>
      <textarea id="exgen-prog" value={form.progression} onChange={function(e) { set({ progression: e.target.value }); }} style={Object.assign({}, input, { minHeight: 56, marginBottom: 8 })} />
      <label style={lab} htmlFor="exgen-notes">My Notes (equipment / form)</label>
      <textarea id="exgen-notes" value={form.notes} onChange={function(e) { set({ notes: e.target.value }); }} style={Object.assign({}, input, { minHeight: 40, marginBottom: 8 })} />
      <div style={lab}>Days</div>
      <div role="group" aria-label="Days" data-testid="exgen-days" style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 4, marginBottom: 8 }}>
        {GEN_DAYS.map(function(d) { var on = form.days.indexOf(d) >= 0; return <Button variant="select" on={on} key={d} type="button" aria-pressed={on} aria-label={d.charAt(0).toUpperCase() + d.slice(1)} onClick={function() { set({ days: on ? form.days.filter(function(x) { return x !== d; }) : form.days.concat([d]) }); }}
          style={{ minHeight: 40, padding: "6px 0", borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: "pointer", border: "1px solid var(--lc-outline, #1e3a5f)", background: on ? "#1e3a5f" : "#fff", color: on ? "#fff" : "#1e3a5f" }}>{DAY_LABEL[d]}</Button>; })}
      </div>
      <div style={{ fontSize: 11, color: "#475569", marginBottom: 8 }}>Your first target is these starting values.</div>
      {form.err && <div role="alert" style={{ fontSize: 12, color: "#b91c1c", marginBottom: 6 }}>{form.err}</div>}
      <div style={{ display: "flex", gap: 8 }}>
        <Button variant="add" type="button" data-testid="exgen-add-confirm" disabled={!form.days.length || !form.name.trim()} onClick={confirmAdd} style={Object.assign({}, genBtn, { flex: 1, opacity: form.days.length ? 1 : 0.5 })}>{"Add to " + form.days.length + (form.days.length === 1 ? " day" : " days")}</Button>
        <Button variant="secondary" type="button" onClick={function() { setForm(null); }} style={outBtn}>Back</Button>
      </div>
    </div>);
  }

  return (<div data-testid="exgen-panel" style={{ marginTop: 8, padding: 10, background: "var(--lc-banner-bg, #eff6ff)", borderRadius: 10, border: "1px solid var(--lc-banner-border, #bfdbfe)" }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 2 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--lc-heading, #1e3a5f)" }}>✨ My Companion Generate Exercises</div>
      <Button variant="close" type="button" data-testid="exgen-exit-top" onClick={exit} style={Object.assign({}, outBtn, { flexShrink: 0, minHeight: 36, padding: "6px 12px" })}>Exit</Button>
    </div>
    <div style={{ fontSize: 11, color: "#475569", marginBottom: 8 }}>Suggestions for you, starting from {open.day.charAt(0).toUpperCase() + open.day.slice(1)}. Please check them — your Companion isn't a medical professional.</div>
    <div data-testid="exgen-setup" data-layer="L3" style={layer("L3", { background: "#fff", border: "1px solid var(--lc-banner-border, #bfdbfe)", borderRadius: 10, padding: 8, marginBottom: 8 })}>
      <label style={lab} htmlFor="exgen-equip">Your equipment</label>
      <textarea id="exgen-equip" value={equip} rows={1} placeholder="Tell me what equipment you have (e.g. home multi gym, dumbbells, bands)" onChange={function(e) { setEquip(e.target.value); setReady(true); }} onBlur={function() { if (!asking) saveEquip(equip); }} style={Object.assign({}, input, { minHeight: 40, marginBottom: 6, resize: "vertical" })} />
      {asking && <div data-testid="exgen-equip-ask" style={{ marginBottom: 6 }}>
        <div style={{ fontSize: 11, color: "var(--lc-heading, #1e3a5f)", marginBottom: 6 }}>Tell me what equipment you have first, so I only suggest exercises you can do. It's saved to My Profile.</div>
        <Button variant="select" on={false} type="button" onClick={noEquip} style={Object.assign({}, outBtn, { width: "100%" })}>None (bodyweight only)</Button>
      </div>}
      <div style={lab}>Focus</div>
      <div role="group" aria-label="Focus" data-testid="exgen-focus" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 4 }}>
        {["Cardio", "Resistance", "Both"].map(function(f) { var on = focus === f; return <Button variant="select" on={on} key={f} type="button" aria-pressed={on} disabled={busy && !on} onClick={function() { changeFocus(f); }}
          style={{ minHeight: 40, padding: "6px 0", borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: "pointer", border: "1px solid var(--lc-outline, #1e3a5f)", background: on ? "#1e3a5f" : "#fff", color: on ? "#fff" : "#1e3a5f" }}>{f}</Button>; })}
      </div>
      {(function() { var can = ready && !busy && !!equip.trim(); return <Button variant="ai" type="button" data-testid="exgen-find" disabled={!can} onClick={find} style={Object.assign({}, genBtn, { minHeight: 40, marginTop: 8, opacity: can ? 1 : 0.6 })}>{found ? "Find new exercises" : "Find exercises"}</Button>; })()}
    </div>
    {recs.map(function(r) { var a = added[r.name]; return (<div key={r.name} data-testid="exgen-card" data-name={r.name} data-layer="L3" style={card}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 700 }}>{r.name}{r.fromChat ? <span style={{ fontSize: 10, fontWeight: 600, color: "var(--lc-link, #1d4ed8)" }}> · from your chat</span> : null}</div>
          {r.works && <div style={{ fontSize: 11, color: "#334155" }}>Works: {r.works}</div>}
          {r.why && <div style={{ fontSize: 11, color: "#334155", marginTop: 2 }}>{r.why}</div>}
          <div data-testid="exgen-card-start" style={{ fontSize: 11, color: "var(--lc-heading, #1e3a5f)", marginTop: 3 }}>{EXERCISE_TYPES[r.type].label}{startValues(r) ? " · start " + startValues(r) : ""}{r.repRange ? " · " + r.repRange : ""}</div>
          {a && <div data-testid="exgen-card-added" style={{ fontSize: 11, color: "#15803d", fontWeight: 600, marginTop: 3 }}>✓ Added to {a.map(function(d) { return DAY_LABEL[d]; }).join(", ")}</div>}
        </div>
        <Button variant="add" type="button" aria-label={"Add " + r.name} onClick={function() { setMsg(""); setForm(Object.assign(addFormFor(r, open.day), { recName: r.name, err: "" })); }} style={Object.assign({}, outBtn, { flexShrink: 0 })}>Add</Button>
      </div>
      {a && lastAdded === r.name && <Button variant="close" type="button" data-testid="exgen-card-exit" onClick={exit} style={Object.assign({}, outBtn, { width: "100%", marginTop: 8 })}>Exit</Button>}
    </div>); })}
    {busy && <div role="status" data-testid="exgen-loading" style={{ fontSize: 12, fontWeight: 600, color: "var(--lc-heading, #1e3a5f)", padding: 8 }}>Your Companion is choosing exercises for you <LoadingDots /></div>}
    {!busy && note && <div data-testid="exgen-note" style={{ fontSize: 11, color: "#475569", margin: "4px 0 8px" }}>{note}</div>}
    {msg && <div role="status" data-testid="exgen-msg" style={{ fontSize: 12, color: /^✓/.test(msg) ? "#15803d" : "#92400e", margin: "4px 0 8px" }}>{msg}</div>}
    {found && <Button variant="secondary" type="button" data-testid="exgen-more" disabled={busy} onClick={function() { batch(open.day); }} style={Object.assign({}, outBtn, { width: "100%", marginBottom: 10, opacity: busy ? 0.6 : 1 })}>More Options</Button>}
    <div data-testid="exgen-chat" data-layer="L3" style={layer("L3", { background: "#fff", border: "1px solid var(--lc-banner-border, #bfdbfe)", borderRadius: 10, padding: 8, marginBottom: 10 })}>
      <div style={{ fontSize: 11, fontWeight: 700, color: "var(--lc-heading, #1e3a5f)", marginBottom: 6 }}>💬 Talk it through with your Companion</div>
      {chat.map(function(m, i) { return <div key={i} data-testid={"exgen-chat-" + m.who} style={{ fontSize: 12, lineHeight: 1.45, whiteSpace: "pre-wrap", margin: "0 0 6px", padding: 8, borderRadius: 8, background: m.who === "you" ? "#dbeafe" : "#f8fafc", marginLeft: m.who === "you" ? 24 : 0, marginRight: m.who === "you" ? 0 : 24 }}>{m.text}</div>; })}
      {chatBusy && <div role="status" style={{ fontSize: 11, color: "#475569" }}>Your Companion is replying <LoadingDots /></div>}
      <textarea aria-label="Message your Companion" value={draft} onChange={function(e) { setDraft(e.target.value); }} placeholder="e.g. Something for my shoulders that's easy on my wrists" style={Object.assign({}, input, { minHeight: 44, marginBottom: 6 })} />
      <Button variant="primary" type="button" data-testid="exgen-send" disabled={chatBusy || !draft.trim()} onClick={send} style={Object.assign({}, genBtn, { minHeight: 40, opacity: chatBusy || !draft.trim() ? 0.6 : 1 })}>Send</Button>
    </div>
    <Button variant="close" type="button" data-testid="exgen-exit" onClick={exit} style={Object.assign({}, outBtn, { width: "100%" })}>Exit</Button>
  </div>);
}
