import { GRAD_PRIMARY } from "../constants/tokens.js";
import Button from "./Button.jsx";
import React from "react";
import { runFoodCheck } from "../lib/foodCheck.js";
import { decideAdditives } from "../lib/additives.js";   // v2.81.0 (F6)
import { basisLine } from "../lib/snap.js";   // v2.80.6 (F5)
import { runHelpEat } from "../lib/helpEat.js";
import { barcodeSupported, readBarcode, lookupBarcode } from "../lib/barcode.js";
import { extractHealth, noAdvice } from "../lib/healthExtract.js";
import { extractBody, saveBodyStats, BODY_FIELDS } from "../lib/bodyExtract.js";
import { setHighlight } from "../lib/highlight.js";
import { isoDay } from "../lib/calories.js";
import { BLOOD_TESTS } from "../constants/health.js";
import NutriNum from "./NutriNum.jsx";
import Additives from "./Additives.jsx";
import NutriKey from "./NutriKey.jsx";
import { layer } from "../constants/layers.js";   // Z9: the shared container layers

// v2.70.0 (30 Nov B2/B3): forms that open INSIDE the "What is this?" box, below the option chosen.
//  · FoodCheckForm — the Food Checker's own check (lib/foodCheck.js) → Add to a list / Shopping list / Cancel.
//  · HealthForm — Health → the My Health tabs that read a photo (Medications, Bloods) → extract → the person reviews and
//    edits → Confirm saves. Nothing is saved before Confirm; the photo is never stored.
var box = layer("form", { border: "1px solid", borderRadius: 10, padding: 10, margin: "0 0 8px" });   // Z9: a form
var b = { minHeight: 40, padding: "8px 12px", borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: "pointer" };
var primary = Object.assign({}, b, { flex: 1, background: GRAD_PRIMARY, color: "#fff", border: "none" });
var muted = Object.assign({}, b, { flex: 1, background: "#f1f5f9", color: "#334155", border: "1px solid #cbd5e1" });
var input = { width: "100%", boxSizing: "border-box", padding: "6px 8px", border: "1px solid #cbd5e1", borderRadius: 6, fontSize: 13 };
var Busy = function(p) { return <div role="status" style={{ fontSize: 12, fontWeight: 600, color: "var(--lc-heading, #1e3a5f)", marginBottom: 6 }}>⏳ {p.t}</div>; };
var Err = function(p) { return p.t ? <div role="alert" style={{ fontSize: 12, color: "#991b1b", marginBottom: 6 }}>{p.t}</div> : null; };
var today = function() { return isoDay(new Date()); };
var errMsg = function(e) { return window.aiErrorMsg ? window.aiErrorMsg(e) : String((e && e.message) || e).slice(0, 80); };

export function FoodCheckForm(props) {
  var _r = React.useState(null), res = _r[0], setRes = _r[1];
  var _b = React.useState(false), busy = _b[0], setBusy = _b[1];
  var _e = React.useState(""), err = _e[0], setErr = _e[1];
  var _d = React.useState(""), desc = _d[0], setDesc = _d[1];
  var _c = React.useState("breakfast"), cat = _c[0], setCat = _c[1];
  var check = async function() { setBusy(true); setErr(""); try { setRes(await runFoodCheck(props.file, desc, props.who === "jc", props.person)); } catch (e) { setErr(errMsg(e)); } setBusy(false); };
  /* v2.71.0 (B7): read the barcode in this photo → Open Food Facts (values per serving + its additives); not found → say so */
  var scan = async function() { setBusy(true); setErr("");
    try { var code = await readBarcode(props.file); var hit = code ? await lookupBarcode(code) : null;
      if (hit) setRes(decideAdditives(hit, null)); else setErr(code ? "Barcode " + code + " isn't in Open Food Facts — use Check this food." : "No barcode found in this photo — use Check this food."); }
    catch (e) { setErr("Product lookup isn't available right now — use Check this food."); }
    setBusy(false); };
  return (<div data-testid="wit-food-form" data-layer="form" style={box}>
    {busy && <Busy t="Your Companion is checking this food…" />}<Err t={err} />
    {!res ? (<div>
      <input aria-label="Food description" value={desc} onChange={function(e) { setDesc(e.target.value); }} placeholder="Optional: what it is, e.g. '28g bar'" style={Object.assign({}, input, { marginBottom: 8 })} />
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}><Button variant="tile" type="button" data-testid="wit-food-check" disabled={busy} onClick={check} style={primary}>Check this food</Button>{barcodeSupported() && <Button variant="tile" type="button" data-testid="wit-food-barcode" disabled={busy} onClick={scan} style={muted}>▦ Read barcode</Button>}<Button variant="tile" type="button" onClick={props.onCancel} style={muted}>Cancel</Button></div>
    </div>) : res.noFood ? (<div>
      <div role="alert" style={{ fontSize: 12, fontWeight: 600, color: "#92400e", marginBottom: 6 }}>No food found in this photo — try another photo, or add a description and check again.</div>
      <div style={{ display: "flex", gap: 6 }}><Button variant="secondary" type="button" onClick={function() { setRes(null); }} style={primary}>Try again</Button><Button variant="cancel" type="button" onClick={props.onCancel} style={muted}>Cancel</Button></div>
    </div>) : (<div data-testid="wit-food-result">
      <b style={{ display: "block", fontSize: 13, color: "#0f172a", marginBottom: 4 }}>📷 {res.name}</b>
      {basisLine(res) && <div data-testid="snap-basis" style={{ fontSize: 11, fontWeight: 700, color: "var(--lc-heading, #1e3a5f)", marginBottom: 4 }}>{basisLine(res)}</div>}{/* v2.80.6 (F5) */}
      {res.assumed && <div style={{ fontSize: 11, fontWeight: 600, marginBottom: 4 }}>{res.source === "barcode" ? "Per " + res.assumed + " · from Open Food Facts" : "Assumed: " + res.assumed}</div>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", fontSize: 12, marginBottom: 6 }}>
        <span><b>{res.kcal}</b> kcal</span><span><NutriNum k="protein" info={res}>{res.protein}g</NutriNum> prot</span><span><NutriNum k="fat" info={res}>{res.fat}g</NutriNum> fat</span>
        <span><NutriNum k="satFat" info={res}>{res.satFat}g</NutriNum> s/fat</span>
      </div>
      <div data-testid="additives-row" style={{ fontSize: 12, marginBottom: 6 }}><Additives info={res} fontSize={12} /></div>{/* v2.76.0 (E1): full width */}
      {res.suitability && <div style={{ fontSize: 11, color: "#475569", fontStyle: "italic", marginBottom: 6 }}>{res.suitability}</div>}
      <div style={{ marginBottom: 8 }}><NutriKey shown={["kcal", "prot", "s/fat", "Add."]} marginTop={0} /></div>
      <label htmlFor="wit-food-cat" style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>Add to which list?</label>
      <select id="wit-food-cat" value={cat} onChange={function(e) { setCat(e.target.value); }} style={Object.assign({}, input, { marginBottom: 8, fontSize: 14 })}>
        {["breakfast", "lunch", "dinner", "snack", "drink", "dessert"].map(function(c) { return <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>; })}
      </select>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <Button variant="add" type="button" data-testid="wit-food-add" onClick={async function() { await props.addToList(res, cat); props.onDone("Added " + res.name + " to your " + cat + " list"); }} style={primary}>+ Add to {cat}</Button>
        <Button variant="secondary" type="button" data-testid="wit-food-shop" onClick={function() { props.addToShopping(res); props.onDone("Added " + res.name + " to your shopping list"); }} style={muted}>🛒 Shopping list</Button>
        <Button variant="cancel" type="button" onClick={props.onCancel} style={muted}>Cancel</Button>
      </div>
    </div>)}
  </div>);
}

/* v2.78.0 (Architect 1 Dec 12:10, E3): Health — "Let my Companion decide" (which tab(s) the image belongs to) or one tab.
   The values are shown grouped by destination tab; untick or edit anything; Confirm saves, then My Health opens on the
   first tab with the new entries highlighted. No AI (plan) → the chosen tab's form, empty, to fill in by hand. */
var HTABS = [["general", "📝 General", "a letter, note or health fact"], ["vitals", "🩺 Vitals", "blood pressure, heart rate, oxygen"], ["meds", "💊 Medications", "a box, label or prescription"], ["bloods", "🩸 Bloods", "a blood test result"]];
var hHead = { fontSize: 12, fontWeight: 800, color: "#0f172a", margin: "8px 0 4px" };
var keepBox = { width: 20, height: 20, flexShrink: 0 };
export function HealthForm(props) {
  var _k = React.useState(null), kind = _k[0], setKind = _k[1];       // null | "" (decide) | a tab
  var _b = React.useState(false), busy = _b[0], setBusy = _b[1];
  var _e = React.useState(""), err = _e[0], setErr = _e[1];
  var _r = React.useState(null), res = _r[0], setRes = _r[1];         // { meds:[], bloods:{date,tests}, vitals:[], general:[] } + keep flags
  var ai = props.ai !== false;
  var tests = BLOOD_TESTS.flatMap(function(g) { return g.tests; }).concat(props.customBloodTests || []);
  var withKeep = function(r) { return { meds: r.meds.map(function(m) { return Object.assign({ keep: true }, m); }), vitals: r.vitals.map(function(v) { return Object.assign({ keep: true }, v); }), general: r.general.map(function(g) { return Object.assign({ keep: true }, g); }), bloods: { date: r.bloods.date, tests: r.bloods.tests, keep: Object.keys(r.bloods.tests).reduce(function(o, k) { o[k] = true; return o; }, {}) } }; };
  var blank = function(k) { var e = { meds: [], vitals: [], general: [], bloods: { date: "", tests: {} } }; if (k === "meds") e.meds = [{ name: "", dose: "", freq: "", time: "", notes: "" }]; if (k === "vitals") e.vitals = [{ date: today(), time: "", systolic: null, diastolic: null, hr: null, spo2: null }]; if (k === "general") e.general = [{ date: today(), note: "" }]; if (k === "bloods") e.bloods.date = today(); return withKeep(e); };
  var go = async function(k) {
    setKind(k); setErr("");
    if (!ai) { setRes(blank(k)); return; }
    setBusy(true);
    try { setRes(withKeep(await extractHealth(props.file, tests, k))); } catch (e) { setErr(errMsg(e)); }
    setBusy(false);
  };
  var started = React.useRef(false);
  React.useEffect(function() { if (props.startKind !== undefined && !started.current) { started.current = true; go(props.startKind); } });   // v2.79.0 (E4): opened from My Health
  var upd = function(group, i, f, v) { var n = Object.assign({}, res); n[group] = res[group].map(function(x, j) { return j === i ? Object.assign({}, x, { [f]: v }) : x; }); setRes(n); };
  var updBl = function(patch) { setRes(Object.assign({}, res, { bloods: Object.assign({}, res.bloods, patch) })); };
  var save = async function() {
    var nd = JSON.parse(JSON.stringify(props.data)), p = nd[props.who]; if (!p) return;
    var items = { meds: [], vitals: [], general: [], bloods: [] }, now = new Date();
    res.meds.filter(function(m) { return m.keep && m.name.trim(); }).forEach(function(m) {
      var e = { name: m.name.trim(), dose: m.dose, freq: m.freq, time: m.time, notes: noAdvice(m.notes), active: true, started: now.toLocaleDateString("en-GB") };
      (p.meds = p.meds || []).push(e); items.meds.push(e);
    });
    if (items.meds.length) (p.medsHistory = p.medsHistory || []).push({ date: now.toLocaleDateString("en-GB"), snapshot: "Uploaded " + items.meds.length + " med(s)" });
    var t = {}; Object.keys(res.bloods.tests).forEach(function(k) { var n = parseFloat(res.bloods.tests[k]); if (res.bloods.keep[k] !== false && isFinite(n)) t[k] = n; });
    if (Object.keys(t).length) {
      if (!res.bloods.date) { setErr("Add the date of the blood test."); return; }
      (p.bloods = p.bloods || []).push({ date: res.bloods.date, tests: t }); p.bloods.sort(function(a, c) { return a.date.localeCompare(c.date); }); items.bloods.push({ date: res.bloods.date });
    }
    res.vitals.filter(function(v) { return v.keep && (v.systolic || v.hr || v.spo2); }).forEach(function(v) {
      var e = { date: v.date || today(), time: v.time || now.toTimeString().slice(0, 5) };
      if (v.systolic) e.bp = v.systolic + "/" + (v.diastolic || ""); if (v.hr) e.hr = parseInt(v.hr, 10); if (v.spo2) e.spo2 = parseInt(v.spo2, 10);
      (p.vitals = p.vitals || []).push(e); items.vitals.push(e);
    });
    res.general.filter(function(g) { return g.keep && String(g.note || "").trim(); }).forEach(function(g) {
      var e = { date: g.date || today(), note: String(g.note).trim() };
      (p.healthLog = Array.isArray(p.healthLog) ? p.healthLog : []).push(e); items.general.push(e);
    });
    var first = HTABS.map(function(h) { return h[0]; }).filter(function(k) { return items[k].length; })[0];
    if (!first) { setErr("Nothing ticked to save."); return; }
    await props.saveData(nd);
    var n = items.meds.length + items.vitals.length + items.general.length + Object.keys(t).length;
    setHighlight({ area: "health", items: items });
    props.onDone("Saved " + n + " item" + (n === 1 ? "" : "s") + " to My Health", first);
  };
  var opt = { display: "block", width: "100%", textAlign: "left", padding: "10px 12px", marginBottom: 6, background: "#fff", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 13, fontWeight: 600, color: "#0f172a", cursor: "pointer" };
  var has = res && (res.meds.length || res.vitals.length || res.general.length || Object.keys(res.bloods.tests).length || kind === "bloods");
  return (<div data-testid="wit-health-form" data-layer="form" style={box}>
    {kind === null && (<div>
      <div style={{ fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>Which part of My Health?</div>
      {ai && <Button variant="ai" type="button" data-testid="wit-health-auto" onClick={function() { go(""); }} style={Object.assign({}, opt, { borderColor: "var(--lc-open-text, #2563eb)" })}>✨ Let my Companion decide<div style={{ fontSize: 10, fontWeight: 400, color: "#475569" }}>it finds which tab(s) this belongs to — you check before anything is saved</div></Button>}
      {HTABS.map(function(h) { return <Button variant="select" on={false} key={h[0]} type="button" data-testid={"wit-health-" + h[0]} onClick={function() { go(h[0]); }} style={opt}>{h[1]}<div style={{ fontSize: 10, fontWeight: 400, color: "#475569" }}>{h[2]}</div></Button>; })}
      {!ai && <div style={{ fontSize: 11, color: "#475569", marginBottom: 6 }}>Reading photos isn't in your plan, so you'll fill the values in yourself.</div>}
      <Button variant="cancel" type="button" onClick={props.onCancel} style={Object.assign({}, muted, { width: "100%" })}>Cancel</Button>
    </div>)}
    {busy && <Busy t="Reading your photo…" />}<Err t={err} />
    {res && !busy && (<div data-testid="wit-health-review">
      <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 2 }}>{has ? "Check what was read, untick anything you don't want, then Confirm:" : "Nothing readable for My Health in this photo."}</div>
      {res.general.length > 0 && <div data-group="general"><div style={hHead}>→ General (Health Log)</div>{res.general.map(function(g, i) { return (<div key={i} style={{ display: "flex", gap: 4, alignItems: "center", marginBottom: 4 }}>
        <input type="checkbox" aria-label={"Keep note " + (i + 1)} checked={g.keep} onChange={function(e) { upd("general", i, "keep", e.target.checked); }} style={keepBox} />
        <input aria-label="Note" value={g.note} onChange={function(e) { upd("general", i, "note", e.target.value); }} style={input} /></div>); })}</div>}
      {res.vitals.length > 0 && <div data-group="vitals"><div style={hHead}>→ Vitals</div>{res.vitals.map(function(v, i) { return (<div key={i} style={{ display: "grid", gridTemplateColumns: "auto 1fr 1fr 1fr 1fr", gap: 4, alignItems: "center", marginBottom: 4 }}>
        <input type="checkbox" aria-label={"Keep reading " + (i + 1)} checked={v.keep} onChange={function(e) { upd("vitals", i, "keep", e.target.checked); }} style={keepBox} />
        <input aria-label="Systolic" inputMode="numeric" value={v.systolic == null ? "" : v.systolic} onChange={function(e) { upd("vitals", i, "systolic", e.target.value); }} placeholder="Sys" style={input} />
        <input aria-label="Diastolic" inputMode="numeric" value={v.diastolic == null ? "" : v.diastolic} onChange={function(e) { upd("vitals", i, "diastolic", e.target.value); }} placeholder="Dia" style={input} />
        <input aria-label="Heart rate" inputMode="numeric" value={v.hr == null ? "" : v.hr} onChange={function(e) { upd("vitals", i, "hr", e.target.value); }} placeholder="HR" style={input} />
        <input aria-label="SpO2" inputMode="numeric" value={v.spo2 == null ? "" : v.spo2} onChange={function(e) { upd("vitals", i, "spo2", e.target.value); }} placeholder="SpO2" style={input} /></div>); })}</div>}
      {res.meds.length > 0 && <div data-group="meds"><div style={hHead}>→ Medications</div>{res.meds.map(function(m, i) { return (<div key={i} style={{ display: "grid", gridTemplateColumns: "auto 1fr 1fr", gap: 4, alignItems: "center", marginBottom: 4 }}>
        <input type="checkbox" aria-label={"Keep " + (m.name || "medication")} checked={m.keep} onChange={function(e) { upd("meds", i, "keep", e.target.checked); }} style={keepBox} />
        <input aria-label="Name" value={m.name} onChange={function(e) { upd("meds", i, "name", e.target.value); }} style={input} />
        <input aria-label="Dose" value={m.dose} onChange={function(e) { upd("meds", i, "dose", e.target.value); }} style={input} /></div>); })}
        <div style={{ fontSize: 10, color: "#475569" }}>Recorded exactly as the label says. Your Companion never advises on medicines.</div></div>}
      {(Object.keys(res.bloods.tests).length > 0 || kind === "bloods") && <div data-group="bloods"><div style={hHead}>→ Bloods</div>
        <label style={{ display: "block", fontSize: 11, fontWeight: 600, marginBottom: 2 }} htmlFor="wit-bl-date">Date</label>
        <input id="wit-bl-date" value={res.bloods.date} onChange={function(e) { updBl({ date: e.target.value }); }} placeholder="YYYY-MM-DD" style={Object.assign({}, input, { marginBottom: 6 })} />
        {(Object.keys(res.bloods.tests).length ? Object.keys(res.bloods.tests) : (ai ? [] : tests.slice(0, 6).map(function(t) { return t.key; }))).map(function(k) { var t = tests.find(function(x) { return x.key === k; }) || { name: k, unit: "" };
          return (<div key={k} style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 4 }}>
            <input type="checkbox" aria-label={"Keep " + t.name} checked={res.bloods.keep[k] !== false} onChange={function(e) { var kp = Object.assign({}, res.bloods.keep); kp[k] = e.target.checked; updBl({ keep: kp }); }} style={keepBox} />
            <label htmlFor={"wit-bl-" + k} style={{ flex: 1, fontSize: 12 }}>{t.name} <span style={{ color: "#475569" }}>{t.unit}</span></label>
            <input id={"wit-bl-" + k} value={res.bloods.tests[k] || ""} onChange={function(e) { var n = Object.assign({}, res.bloods.tests); n[k] = e.target.value; updBl({ tests: n }); }} style={Object.assign({}, input, { width: 90 })} /></div>); })}</div>}
      <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
        {has ? <Button variant="primary" type="button" data-testid="wit-health-confirm" onClick={save} style={primary}>Confirm</Button> : <Button variant="primary" type="button" onClick={function() { setRes(null); setKind(null); }} style={primary}>Choose a tab</Button>}
        <Button variant="cancel" type="button" onClick={props.onCancel} style={muted}>Cancel</Button>
      </div>
    </div>)}
    {kind !== null && !busy && !res && <Button variant="cancel" type="button" onClick={props.onCancel} style={Object.assign({}, muted, { width: "100%" })}>Cancel</Button>}
  </div>);
}

/* v2.78.0 (Architect 1 Dec 12:10, E3): Body stats (weight) — a scale photo or a screenshot from a scales / measurement app.
   Reads only what it shows (never guesses), pre-fills a confirm form INSIDE the box; unreadable → says so and offers manual
   entry. Confirm → saved to My Body → Weigh In (waist → Measurements), then My Body opens with the new entry highlighted. */
export function BodyStatsForm(props) {
  var _v = React.useState(null), vals = _v[0], setVals = _v[1];
  var _d = React.useState(""), date = _d[0], setDate = _d[1];
  var _b = React.useState(props.ai !== false), busy = _b[0], setBusy = _b[1];
  var _e = React.useState(""), err = _e[0], setErr = _e[1];
  var _u = React.useState(""), note = _u[0], setNote = _u[1];
  React.useEffect(function() {
    var live = true;
    if (props.ai === false) { setVals({}); setDate(today()); setNote("Reading photos isn't in your plan — enter the values yourself."); return; }
    extractBody(props.file).then(function(r) { if (!live) return; setVals(Object.keys(r.values).reduce(function(o, k) { o[k] = String(r.values[k]); return o; }, {})); setDate(r.date || today()); if (!r.readable) setNote("Couldn't read any values from this image — enter them yourself, or Cancel."); })
      .catch(function(e) { if (!live) return; setErr(errMsg(e)); setVals({}); setDate(today()); }).then(function() { if (live) setBusy(false); });
    return function() { live = false; };
  }, [props.file, props.ai, setBusy, setDate, setErr, setNote, setVals]);
  var save = async function() {
    var v = {}; Object.keys(vals || {}).forEach(function(k) { var n = parseFloat(vals[k]); if (isFinite(n)) v[k] = n; });
    if (!Object.keys(v).length) { setErr("Enter at least one value."); return; }
    var nd = JSON.parse(JSON.stringify(props.data)), p = nd[props.who]; if (!p) return;
    var r = saveBodyStats(p, date, v);
    await props.saveData(nd);
    var metrics = r.saved.map(function(k) { return k === "weightKg" ? "weight" : k; });
    setHighlight({ area: "body", wk: r.wk, metrics: metrics });
    props.onDone("Saved " + r.saved.length + " body stat" + (r.saved.length === 1 ? "" : "s") + " (week " + r.wk + ")", metrics[0]);
  };
  return (<div data-testid="wit-body-form" data-layer="form" style={box}>
    {busy && <Busy t="Reading your photo…" />}<Err t={err} />
    {vals && !busy && (<div data-testid="wit-body-review">
      {note ? <div role="status" data-testid="wit-body-note" style={{ fontSize: 12, fontWeight: 600, color: "#92400e", marginBottom: 6 }}>{note}</div> : <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Check what was read, then Confirm:</div>}
      <label htmlFor="wit-body-date" style={{ display: "block", fontSize: 11, fontWeight: 600, marginBottom: 2 }}>Date</label>
      <input id="wit-body-date" type="date" value={date} onChange={function(e) { setDate(e.target.value); }} style={Object.assign({}, input, { marginBottom: 6 })} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
        {BODY_FIELDS.map(function(f) { return (<div key={f[0]}><label htmlFor={"wit-body-" + f[0]} style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#334155" }}>{f[1]}{f[2] ? " (" + f[2] + ")" : ""}</label>
          <input id={"wit-body-" + f[0]} inputMode="decimal" value={vals[f[0]] || ""} onChange={function(e) { var n = Object.assign({}, vals); n[f[0]] = e.target.value; setVals(n); }} style={input} /></div>); })}
      </div>
      <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
        <Button variant="primary" type="button" data-testid="wit-body-confirm" onClick={save} style={primary}>Confirm</Button>
        <Button variant="cancel" type="button" onClick={props.onCancel} style={muted}>Cancel</Button>
      </div>
    </div>)}
  </div>);
}

/* v2.72.0 (30 Nov 19:05): "Help me with what to eat" inside the box — the SAME request as My Eating's Help Me
   (lib/helpEat.js): what are you looking for + where → the best option with values (C1 colours, Add. ?) → Add it to
   today's eating (a new row, then My Eating today with the row highlighted) or Close. */
var HELP_CATS = [["breakfast", "b"], ["lunch", "l"], ["dinner", "d"], ["snack", "o"], ["dessert", "ds"], ["drink", "dr"]];
export function HelpEatForm(props) {
  var _r = React.useState(null), res = _r[0], setRes = _r[1];
  var _b = React.useState(false), busy = _b[0], setBusy = _b[1];
  var _e = React.useState(""), err = _e[0], setErr = _e[1];
  var _w = React.useState(""), where = _w[0], setWhere = _w[1];
  var _c = React.useState(props.defaultCat || "lunch"), cat = _c[0], setCat = _c[1];
  var ask = async function() { setBusy(true); setErr(""); try { setRes(await runHelpEat(props.file, cat, where, props.who === "jc", props.person)); } catch (e) { setErr(errMsg(e)); } setBusy(false); };
  var slot = (HELP_CATS.find(function(x) { return x[0] === cat; }) || ["", "o"])[1];
  return (<div data-testid="wit-help-form" data-layer="form" style={box}>
    {busy && <Busy t="Your Companion is looking at the options…" />}<Err t={err} />
    {!res ? (<div>
      <label htmlFor="wit-help-cat" style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>I'm looking for</label>
      <select id="wit-help-cat" value={cat} onChange={function(e) { setCat(e.target.value); }} style={Object.assign({}, input, { marginBottom: 6, fontSize: 14 })}>
        {HELP_CATS.map(function(c) { return <option key={c[0]} value={c[0]}>{c[0].charAt(0).toUpperCase() + c[0].slice(1)}</option>; })}
      </select>
      <input aria-label="Where are you" value={where} onChange={function(e) { setWhere(e.target.value); }} placeholder="Optional: where, e.g. M&S services, hotel buffet" style={Object.assign({}, input, { marginBottom: 8 })} />
      <div style={{ display: "flex", gap: 6 }}><Button variant="ai" type="button" data-testid="wit-help-ask" disabled={busy} onClick={ask} style={primary}>Help me choose</Button><Button variant="cancel" type="button" onClick={props.onCancel} style={muted}>Cancel</Button></div>
    </div>) : res.noFood ? (<div>
      <div role="alert" style={{ fontSize: 12, fontWeight: 600, color: "#92400e", marginBottom: 6 }}>No food or menu found in this photo — try another photo.</div>
      <div style={{ display: "flex", gap: 6 }}><Button variant="secondary" type="button" onClick={function() { setRes(null); }} style={primary}>Try again</Button><Button variant="cancel" type="button" onClick={props.onCancel} style={muted}>Cancel</Button></div>
    </div>) : (<div data-testid="wit-help-result">
      <b style={{ display: "block", fontSize: 13, color: "#0f172a", marginBottom: 4 }}>🍽 {res.name}</b>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", fontSize: 12, marginBottom: 6 }}>
        <span><b>{res.kcal}</b> kcal</span><span><NutriNum k="protein" info={res}>{res.protein}g</NutriNum> prot</span>
        <span><NutriNum k="satFat" info={res} drink={cat === "drink"}>{res.satFat}g</NutriNum> s/fat</span><span><NutriNum k="addedSugar" info={res} drink={cat === "drink"}>{res.addedSugar}g</NutriNum> sugar</span>
      </div>
      <div data-testid="additives-row" style={{ fontSize: 12, marginBottom: 6 }}><Additives info={res} fontSize={12} /></div>
      {res.recommendation && <div style={{ fontSize: 12, color: "#334155", lineHeight: 1.4, marginBottom: 4 }}>{res.recommendation}</div>}
      {res.alternatives && <div style={{ fontSize: 11, color: "#475569", fontStyle: "italic", marginBottom: 6 }}>Also consider: {res.alternatives}</div>}
      <div style={{ marginBottom: 8 }}><NutriKey shown={["kcal", "prot", "s/fat", "Add."]} marginTop={0} /></div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <Button variant="add" type="button" data-testid="wit-help-add" onClick={async function() { setBusy(true); try { var done = await props.addSnapToToday(props.who, slot, res, ""); props.onEat(done, slot); } catch (e) { setErr("Couldn't add it: " + String(e.message || e).slice(0, 80)); setBusy(false); } }} style={primary}>+ Add to today's {cat}</Button>
        <Button variant="close" type="button" onClick={props.onCancel} style={muted}>Close</Button>
      </div>
    </div>)}
  </div>);
}
