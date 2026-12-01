import React from "react";
import { runFoodCheck } from "../lib/foodCheck.js";
import { runHelpEat } from "../lib/helpEat.js";
import { barcodeSupported, readBarcode, lookupBarcode } from "../lib/barcode.js";
import { extractMeds, extractBloods } from "../lib/healthExtract.js";
import { BLOOD_TESTS } from "../constants/health.js";
import NutriNum from "./NutriNum.jsx";
import Additives from "./Additives.jsx";
import NutriKey from "./NutriKey.jsx";

// v2.70.0 (30 Nov B2/B3): forms that open INSIDE the "What is this?" box, below the option chosen.
//  · FoodCheckForm — the Food Checker's own check (lib/foodCheck.js) → Add to a list / Shopping list / Cancel.
//  · HealthForm — Health → the My Health tabs that read a photo (Medications, Bloods) → extract → the person reviews and
//    edits → Confirm saves. Nothing is saved before Confirm; the photo is never stored.
var box = { background: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: 10, padding: 10, margin: "0 0 8px" };
var b = { minHeight: 40, padding: "8px 12px", borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: "pointer" };
var primary = Object.assign({}, b, { flex: 1, background: "linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)", color: "#fff", border: "none" });
var muted = Object.assign({}, b, { flex: 1, background: "#f1f5f9", color: "#334155", border: "1px solid #cbd5e1" });
var input = { width: "100%", boxSizing: "border-box", padding: "6px 8px", border: "1px solid #cbd5e1", borderRadius: 6, fontSize: 13 };
var Busy = function(p) { return <div role="status" style={{ fontSize: 12, fontWeight: 600, color: "#1e3a5f", marginBottom: 6 }}>⏳ {p.t}</div>; };
var Err = function(p) { return p.t ? <div role="alert" style={{ fontSize: 12, color: "#991b1b", marginBottom: 6 }}>{p.t}</div> : null; };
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
      if (hit) setRes(hit); else setErr(code ? "Barcode " + code + " isn't in Open Food Facts — use Check this food." : "No barcode found in this photo — use Check this food."); }
    catch (e) { setErr("Product lookup isn't available right now — use Check this food."); }
    setBusy(false); };
  return (<div data-testid="wit-food-form" style={box}>
    {busy && <Busy t="Your Companion is checking this food…" />}<Err t={err} />
    {!res ? (<div>
      <input aria-label="Food description" value={desc} onChange={function(e) { setDesc(e.target.value); }} placeholder="Optional: what it is, e.g. '28g bar'" style={Object.assign({}, input, { marginBottom: 8 })} />
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}><button type="button" data-testid="wit-food-check" disabled={busy} onClick={check} style={primary}>Check this food</button>{barcodeSupported() && <button type="button" data-testid="wit-food-barcode" disabled={busy} onClick={scan} style={muted}>▦ Read barcode</button>}<button type="button" onClick={props.onCancel} style={muted}>Cancel</button></div>
    </div>) : res.noFood ? (<div>
      <div role="alert" style={{ fontSize: 12, fontWeight: 600, color: "#92400e", marginBottom: 6 }}>No food found in this photo — try another photo, or add a description and check again.</div>
      <div style={{ display: "flex", gap: 6 }}><button type="button" onClick={function() { setRes(null); }} style={primary}>Try again</button><button type="button" onClick={props.onCancel} style={muted}>Cancel</button></div>
    </div>) : (<div data-testid="wit-food-result">
      <b style={{ display: "block", fontSize: 13, color: "#0f172a", marginBottom: 4 }}>📷 {res.name}</b>
      {res.assumed && <div style={{ fontSize: 11, fontWeight: 600, marginBottom: 4 }}>{res.source === "barcode" ? "Per " + res.assumed + " · from Open Food Facts" : "Assumed: " + res.assumed}</div>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", fontSize: 12, marginBottom: 6 }}>
        <span><b>{res.kcal}</b> kcal</span><span><NutriNum k="protein" info={res}>{res.protein}g</NutriNum> prot</span><span><NutriNum k="fat" info={res}>{res.fat}g</NutriNum> fat</span>
        <span><NutriNum k="satFat" info={res}>{res.satFat}g</NutriNum> s/fat</span>
      </div>
      <div data-testid="additives-row" style={{ fontSize: 12, marginBottom: 6 }}><Additives tags={res.additives_tags} fontSize={12} /></div>{/* v2.76.0 (E1): full width */}
      {res.suitability && <div style={{ fontSize: 11, color: "#475569", fontStyle: "italic", marginBottom: 6 }}>{res.suitability}</div>}
      <div style={{ marginBottom: 8 }}><NutriKey shown={["kcal", "prot", "s/fat", "Add."]} marginTop={0} /></div>
      <label htmlFor="wit-food-cat" style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>Add to which list?</label>
      <select id="wit-food-cat" value={cat} onChange={function(e) { setCat(e.target.value); }} style={Object.assign({}, input, { marginBottom: 8, fontSize: 14 })}>
        {["breakfast", "lunch", "dinner", "snack", "drink", "dessert"].map(function(c) { return <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>; })}
      </select>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <button type="button" data-testid="wit-food-add" onClick={async function() { await props.addToList(res, cat); props.onDone("Added " + res.name + " to your " + cat + " list"); }} style={primary}>+ Add to {cat}</button>
        <button type="button" data-testid="wit-food-shop" onClick={function() { props.addToShopping(res); props.onDone("Added " + res.name + " to your shopping list"); }} style={muted}>🛒 Shopping list</button>
        <button type="button" onClick={props.onCancel} style={muted}>Cancel</button>
      </div>
    </div>)}
  </div>);
}

export function HealthForm(props) {
  var _k = React.useState(""), kind = _k[0], setKind = _k[1];
  var _b = React.useState(false), busy = _b[0], setBusy = _b[1];
  var _e = React.useState(""), err = _e[0], setErr = _e[1];
  var _m = React.useState(null), meds = _m[0], setMeds = _m[1];
  var _l = React.useState(null), bl = _l[0], setBl = _l[1];
  var tests = BLOOD_TESTS.flatMap(function(g) { return g.tests; }).concat(props.customBloodTests || []);
  var go = async function(k) {
    setKind(k); setBusy(true); setErr("");
    try {
      if (k === "meds") setMeds((await extractMeds(props.file)).map(function(m) { return Object.assign({ keep: true }, m); }));
      else { var r = await extractBloods(props.file, tests); var v = {}; Object.keys(r.tests).forEach(function(t) { if (tests.some(function(x) { return x.key === t; })) v[t] = String(r.tests[t]); }); setBl({ date: r.date, tests: v }); }
    } catch (e) { setErr(errMsg(e)); }
    setBusy(false);
  };
  var save = async function() {
    var nd = JSON.parse(JSON.stringify(props.data)), p = nd[props.who]; if (!p) return;
    if (kind === "meds") {
      var keep = meds.filter(function(m) { return m.keep && m.name.trim(); }); if (!keep.length) return;
      p.meds = p.meds || [];
      keep.forEach(function(m) { p.meds.push({ name: m.name.trim(), dose: m.dose, freq: m.freq, time: m.time, notes: m.notes, active: true, started: new Date().toLocaleDateString("en-GB") }); });
      p.medsHistory = p.medsHistory || []; p.medsHistory.push({ date: new Date().toLocaleDateString("en-GB"), snapshot: "Uploaded " + keep.length + " med(s)" });
      await props.saveData(nd); props.onDone("Added " + keep.length + " medication(s) to My Health");
    } else {
      var t = {}; Object.keys(bl.tests).forEach(function(k) { var n = parseFloat(bl.tests[k]); if (isFinite(n)) t[k] = n; });
      if (!bl.date || !Object.keys(t).length) { setErr("Add the date and at least one result."); return; }
      p.bloods = p.bloods || []; p.bloods.push({ date: bl.date, tests: t }); p.bloods.sort(function(a, c) { return a.date.localeCompare(c.date); });
      await props.saveData(nd); props.onDone("Saved " + Object.keys(t).length + " blood result(s) to My Health");
    }
  };
  var opt = { display: "block", width: "100%", textAlign: "left", padding: "10px 12px", marginBottom: 6, background: "#fff", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 13, fontWeight: 600, color: "#0f172a", cursor: "pointer" };
  return (<div data-testid="wit-health-form" style={box}>
    {!kind && (<div>
      <div style={{ fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>Which part of My Health?</div>
      <button type="button" data-testid="wit-health-meds" onClick={function() { go("meds"); }} style={opt}>💊 Medications<div style={{ fontSize: 10, fontWeight: 400, color: "#475569" }}>a box, label or prescription</div></button>
      <button type="button" data-testid="wit-health-bloods" onClick={function() { go("bloods"); }} style={opt}>🩸 Bloods<div style={{ fontSize: 10, fontWeight: 400, color: "#475569" }}>a blood test result</div></button>
      <button type="button" onClick={props.onCancel} style={Object.assign({}, muted, { width: "100%" })}>Cancel</button>
    </div>)}
    {busy && <Busy t="Reading your photo…" />}<Err t={err} />
    {kind === "meds" && meds && (<div data-testid="wit-health-review">
      <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Check what was read, then Confirm:</div>
      {meds.length === 0 && <div style={{ fontSize: 12, marginBottom: 6 }}>No medications found in this photo.</div>}
      {meds.map(function(m, i) { var upd = function(f, v) { setMeds(meds.map(function(x, j) { return j === i ? Object.assign({}, x, { [f]: v }) : x; })); };
        return (<div key={i} style={{ display: "grid", gridTemplateColumns: "auto 1fr 1fr", gap: 4, alignItems: "center", marginBottom: 4 }}>
          <input type="checkbox" aria-label={"Keep " + (m.name || "medication")} checked={m.keep} onChange={function(e) { upd("keep", e.target.checked); }} style={{ width: 20, height: 20 }} />
          <input aria-label="Name" value={m.name} onChange={function(e) { upd("name", e.target.value); }} style={input} />
          <input aria-label="Dose" value={m.dose} onChange={function(e) { upd("dose", e.target.value); }} style={input} />
        </div>); })}
    </div>)}
    {kind === "bloods" && bl && (<div data-testid="wit-health-review">
      <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Check what was read, then Confirm:</div>
      <label style={{ display: "block", fontSize: 11, fontWeight: 600, marginBottom: 2 }} htmlFor="wit-bl-date">Date</label>
      <input id="wit-bl-date" value={bl.date} onChange={function(e) { setBl(Object.assign({}, bl, { date: e.target.value })); }} placeholder="YYYY-MM-DD" style={Object.assign({}, input, { marginBottom: 6 })} />
      {Object.keys(bl.tests).length === 0 && <div style={{ fontSize: 12, marginBottom: 6 }}>No results found in this photo.</div>}
      {Object.keys(bl.tests).map(function(k) { var t = tests.find(function(x) { return x.key === k; }) || { name: k, unit: "" };
        return (<div key={k} style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 4 }}><label htmlFor={"wit-bl-" + k} style={{ flex: 1, fontSize: 12 }}>{t.name} <span style={{ color: "#475569" }}>{t.unit}</span></label>
          <input id={"wit-bl-" + k} value={bl.tests[k]} onChange={function(e) { var n = Object.assign({}, bl.tests); n[k] = e.target.value; setBl(Object.assign({}, bl, { tests: n })); }} style={Object.assign({}, input, { width: 90 })} /></div>); })}
    </div>)}
    {kind && !busy && (meds || bl) && (<div style={{ display: "flex", gap: 6, marginTop: 6 }}>
      <button type="button" data-testid="wit-health-confirm" onClick={save} style={primary}>Confirm</button>
      <button type="button" onClick={props.onCancel} style={muted}>Cancel</button>
    </div>)}
    {kind && !busy && !meds && !bl && <button type="button" onClick={props.onCancel} style={Object.assign({}, muted, { width: "100%" })}>Cancel</button>}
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
  return (<div data-testid="wit-help-form" style={box}>
    {busy && <Busy t="Your Companion is looking at the options…" />}<Err t={err} />
    {!res ? (<div>
      <label htmlFor="wit-help-cat" style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>I'm looking for</label>
      <select id="wit-help-cat" value={cat} onChange={function(e) { setCat(e.target.value); }} style={Object.assign({}, input, { marginBottom: 6, fontSize: 14 })}>
        {HELP_CATS.map(function(c) { return <option key={c[0]} value={c[0]}>{c[0].charAt(0).toUpperCase() + c[0].slice(1)}</option>; })}
      </select>
      <input aria-label="Where are you" value={where} onChange={function(e) { setWhere(e.target.value); }} placeholder="Optional: where, e.g. M&S services, hotel buffet" style={Object.assign({}, input, { marginBottom: 8 })} />
      <div style={{ display: "flex", gap: 6 }}><button type="button" data-testid="wit-help-ask" disabled={busy} onClick={ask} style={primary}>Help me choose</button><button type="button" onClick={props.onCancel} style={muted}>Cancel</button></div>
    </div>) : res.noFood ? (<div>
      <div role="alert" style={{ fontSize: 12, fontWeight: 600, color: "#92400e", marginBottom: 6 }}>No food or menu found in this photo — try another photo.</div>
      <div style={{ display: "flex", gap: 6 }}><button type="button" onClick={function() { setRes(null); }} style={primary}>Try again</button><button type="button" onClick={props.onCancel} style={muted}>Cancel</button></div>
    </div>) : (<div data-testid="wit-help-result">
      <b style={{ display: "block", fontSize: 13, color: "#0f172a", marginBottom: 4 }}>🍽 {res.name}</b>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", fontSize: 12, marginBottom: 6 }}>
        <span><b>{res.kcal}</b> kcal</span><span><NutriNum k="protein" info={res}>{res.protein}g</NutriNum> prot</span>
        <span><NutriNum k="satFat" info={res} drink={cat === "drink"}>{res.satFat}g</NutriNum> s/fat</span><span><NutriNum k="addedSugar" info={res} drink={cat === "drink"}>{res.addedSugar}g</NutriNum> sugar</span>
      </div>
      <div data-testid="additives-row" style={{ fontSize: 12, marginBottom: 6 }}><Additives tags={res.additives_tags} fontSize={12} /></div>
      {res.recommendation && <div style={{ fontSize: 12, color: "#334155", lineHeight: 1.4, marginBottom: 4 }}>{res.recommendation}</div>}
      {res.alternatives && <div style={{ fontSize: 11, color: "#475569", fontStyle: "italic", marginBottom: 6 }}>Also consider: {res.alternatives}</div>}
      <div style={{ marginBottom: 8 }}><NutriKey shown={["kcal", "prot", "s/fat", "Add."]} marginTop={0} /></div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <button type="button" data-testid="wit-help-add" onClick={async function() { setBusy(true); try { var done = await props.addSnapToToday(props.who, slot, res, ""); props.onEat(done, slot); } catch (e) { setErr("Couldn't add it: " + String(e.message || e).slice(0, 80)); setBusy(false); } }} style={primary}>+ Add to today's {cat}</button>
        <button type="button" onClick={props.onCancel} style={muted}>Close</button>
      </div>
    </div>)}
  </div>);
}
