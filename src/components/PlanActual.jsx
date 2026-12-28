import React from "react";
import Button from "./Button.jsx";
import { dayTable, weekToDate, aimText, goalSuggestion, ACTIVITY } from "../lib/goals.js";
import { weekDates, isoDay, decideSuggestion, pendingSuggestion, recordAdj } from "../lib/calories.js";
import { layer } from "../constants/layers.js";   // Z9: the shared container layers

// v2.18.0 the Planned | Actual table (docs/design/CALORIES.md §7): Home "Today", each My Eating day, and the week view.
export var FOOTNOTE = "Actual includes eating selections stored in the day which need to be kept up to date, plus any exercises logged when completed";
var n = function(x) { return Math.round(x).toLocaleString("en-GB"); };
var signed = function(x) { return (x > 0 ? "+" : x < 0 ? "−" : "±") + n(Math.abs(x)); };
var btn = { padding: "4px 10px", borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: "pointer", border: "1px solid #cbd5e1", background: "#fff", color: "#334155" };
var td = { padding: "4px 6px", borderTop: "1px solid #f1f5f9", textAlign: "right", whiteSpace: "nowrap" };
var th = Object.assign({}, td, { textAlign: "left", whiteSpace: "normal", color: "#334155" });
var COL = { green: "#15803d", red: "#b91c1c", none: "#475569" };
var DAYNAME = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function OnTrack(props) { var o = props.t.onTrack; return <b data-testid="pa-ontrack-value" style={{ color: COL[o.colour] }}>{signed(o.kcal)} kcal ({signed(o.pct)}%)</b>; }
/** v2.20.0: one On track cell (Planned or Actual): the kcal difference, RAG-coloured, with the % underneath. */
function OnTrackCell(props) { var o = props.o; return (<span data-testid={props.testid} style={{ display: "inline-block", textAlign: "right", color: COL[o.colour], fontWeight: 700 }}>{signed(o.kcal)}<span style={{ display: "block", fontSize: 10, fontWeight: 600 }}>{signed(o.pct)}%</span></span>); }
/** v2.20.0 (JC): the aim row is labelled "Your goal deficit" (or "surplus" when the goal adds calories); the goal name and timescale go in the footnote. */
export function aimLabel(a) { return a && a.kcal > 0 ? "Your goal surplus" : "Your goal deficit"; }

/** The table body for one day (also used for each earlier day). */
/** v2.157.0 (Z5, Architect 24 Dec 14:55): a day with nothing eaten logged is neutral (no RAG, no %): "Nothing logged yet"
 *  today or later, "Not logged" for a past day. */
export function emptyDayText(date, now) { return date && date < isoDay(now || new Date()) ? "Not logged" : "Nothing logged yet"; }
export function DayRows(props) {
  var t = props.t, a = t.aim;
  var empty = t.hasActual ? null : emptyDayText(t.date, props.now); if (empty === "Nothing logged yet") empty = "To log";   // Z9.2-1 (JC 28 Dec): the Today table says "To log" / "To plan"
  var noPlan = t.hasPlanned === false ? "To plan" : null;   // Z6 (26 Dec 14:55): an empty plan is neutral, like Actual
  var muted = { color: "#475569", fontWeight: 400, fontStyle: "italic", whiteSpace: "nowrap" };
  return (<div style={{ overflowX: "auto", maxWidth: "100%" }}><table data-testid={props.testid || "pa-table"} style={{ width: "100%", fontSize: 12, borderCollapse: "collapse", color: "#0f172a" }}>
    <thead><tr><td style={Object.assign({}, th, { borderTop: "none" })}></td><th style={Object.assign({}, td, { borderTop: "none", color: "#475569", fontSize: 11 })}>Planned</th><th style={Object.assign({}, td, { borderTop: "none", color: "#475569", fontSize: 11 })}>Actual</th></tr></thead>
    <tbody>
      <tr data-testid="pa-burn"><th scope="row" style={Object.assign({}, th, { fontWeight: 800 })}>Body burn <span style={{ color: "#475569", fontSize: 10, fontWeight: 400 }}>(BMR + daily living)</span></th><td style={Object.assign({}, td, { fontWeight: 800 })}>{n(t.burn)}</td><td style={Object.assign({}, td, { fontWeight: 800 })}>{n(t.burn)}</td></tr>
      <tr data-testid="pa-aim"><th scope="row" style={Object.assign({}, th, { whiteSpace: "nowrap" })}>{aimLabel(a)}</th><td style={td}>{signed(a.kcal)}</td><td style={td}>{signed(a.kcal)}</td></tr>
      <tr data-testid="pa-exercise"><th scope="row" style={th}>Exercise</th><td style={td}>+{n(t.exercise.planned)}</td><td style={td}>+{n(t.exercise.actual)}</td></tr>
      <tr data-testid="pa-goal" style={{ background: "#f8fafc" }}><th scope="row" style={Object.assign({}, th, { fontWeight: 800 })}>Goal</th><td style={Object.assign({}, td, { fontWeight: 800 })}>{n(t.goal.planned)}</td><td style={Object.assign({}, td, { fontWeight: 800 })}>{n(t.goal.actual)}</td></tr>
      <tr data-testid="pa-eating"><th scope="row" style={th}>Eating</th><td style={td}>{noPlan ? <span data-testid="pa-eating-planned-empty" style={Object.assign({}, muted, { whiteSpace: "normal" })}>{noPlan}</span> : n(t.eating.planned)}</td><td style={td}>{empty ? <span data-testid="pa-eating-empty" style={muted}>{empty}</span> : n(t.eating.actual)}</td></tr>
      <tr data-testid="pa-ontrack"><th scope="row" style={th}>On track</th><td style={td}>{noPlan ? <span data-testid="pa-ontrack-planned" data-empty="true" style={muted}>—</span> : <OnTrackCell o={t.onTrackPlanned} testid="pa-ontrack-planned" />}</td><td style={td}>{empty ? <span data-testid="pa-ontrack-actual" style={muted}>—</span> : <OnTrackCell o={t.onTrack} testid="pa-ontrack-actual" />}</td></tr>
    </tbody>
  </table></div>);
}

export default function PlanActual(props) {
  var data = props.data, who = props.who, p = data && data[who];
  var [early, setEarly] = React.useState(false);
  var [how, setHow] = React.useState(false);
  var [edit, setEdit] = React.useState(false);
  var [val, setVal] = React.useState("");
  var [msg, setMsg] = React.useState("");
  if (!p) return null;
  var now = props.now || new Date();
  var t = dayTable(p, props.date, props.doc);
  var box = layer("L3", { background: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "10px 12px", marginBottom: 12, boxShadow: "0 1px 2px rgba(15,23,42,.06), 0 2px 8px rgba(15,23,42,.06)" });
  if (!t.ready) return (<div data-testid={props.testid || "plan-actual"} data-layer="L3" style={box}>
    <div style={{ fontSize: 12, fontWeight: 700, color: "#0f172a", marginBottom: 4 }}>{props.title || "Today"}</div>
    <div data-testid="pa-setup-needed" style={{ fontSize: 12, color: "#334155", marginBottom: 6 }}>Finish your goal setup and the app will work out your daily calorie goal.</div>
    {props.onSetup && <Button variant="primary" type="button" style={btn} onClick={props.onSetup}>Set up my goal</Button>}
  </div>);
  var save = async function(mutate, ok) { var nd = JSON.parse(JSON.stringify(data)); mutate(nd[who]); await props.saveData(nd); setMsg(ok); setTimeout(function() { setMsg(""); }, 3000); };
  var wtd = props.showWeek ? weekToDate(p, props.doc, now) : null;
  var today = isoDay(now);
  var earlier = props.showEarlier ? weekDates(now).filter(function(d) { return d < today; }) : [];
  var sug = props.showSuggestions ? goalSuggestion(p, now) : null;
  var pending = props.showSuggestions ? pendingSuggestion(p) : null;
  return (<div data-testid={props.testid || "plan-actual"} data-layer="L3" style={box}>
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
      <span style={{ fontSize: 13, fontWeight: 800, color: "#0f172a", flex: 1 }}>{props.title || "Today"}</span>
      {wtd && wtd.pct != null && <span data-testid="wtd-pill" style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 10, background: wtd.colour === "green" ? "#dcfce7" : "#fee2e2", color: wtd.colour === "green" ? "#166534" : "#991b1b" }}>Week to date {signed(wtd.pct)}%</span>}
    </div>
    <DayRows t={t} />
    {t.floored && <div data-testid="calorie-floor" style={{ fontSize: 10, color: "#9a3412", marginTop: 2 }}>Goal limited to your safe minimum ({n(t.minimum)} kcal).</div>}
    {t.estimate && <div style={{ fontSize: 10, color: "#9a3412", marginTop: 2 }}>BMR is an estimate — add a weigh-in with body fat % for a better figure.</div>}
    {earlier.length > 0 && <Button variant="link" type="button" aria-expanded={early} onClick={function() { setEarly(!early); }} style={Object.assign({}, btn, { marginTop: 6, border: "none", background: "none", padding: 0, color: "var(--lc-link, #1d4ed8)" })}>{early ? "▾ Hide earlier days this week" : "▸ Show earlier days this week"}</Button>}
    {early && <div data-testid="pa-earlier">{earlier.map(function(d) { var dt = dayTable(p, d, props.doc); return (<div key={d} style={{ marginTop: 8 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: "#334155" }}>{DAYNAME[new Date(d + "T12:00:00").getDay()]}{dt.hasActual ? "" : " — not logged"}</div>
      <DayRows t={dt} testid="pa-table-earlier" /></div>); })}</div>}
    <div data-testid="pa-goalname" style={{ fontSize: 10, color: "#475569", marginTop: 6 }}>Goal: {aimText(t.aim)} ({signed(t.aim.kcal)} kcal a day). On track = eating − goal; green at or under, red over.</div>
    <div data-testid="pa-footnote" style={{ fontSize: 10, color: "#475569", marginTop: 4, fontStyle: "italic" }}>{FOOTNOTE}</div>
    <Button variant="link" type="button" aria-expanded={how} onClick={function() { setHow(!how); }} style={Object.assign({}, btn, { marginTop: 4, border: "none", background: "none", padding: 0, color: "var(--lc-link, #1d4ed8)" })}>{how ? "▾" : "▸"} How this is calculated</Button>
    {how && (<div data-testid="calorie-how" style={{ fontSize: 10, color: "#334155", lineHeight: 1.6, marginTop: 4 }}>
      <div>BMR {n(t.bmr)} kcal ({t.method === "katch" ? "from your lean mass" : "estimate"}). Body burn = BMR × {t.measured ? "1.15 (step data today" + (t.exercise.source ? " from " + t.exercise.source : "") + ")" : (ACTIVITY[t.activity].factor + " (" + ACTIVITY[t.activity].label.toLowerCase() + ")")} = {n(t.burn)}.</div>
      <div>Aim {signed(t.aim.kcal)} kcal: {t.aim.approach}{t.aim.pace ? " — about " + t.aim.pace.kgPerWeek + " kg a week" : ""}{t.aim.capped ? " (limited for safety)" : ""}.</div>
      <div>Exercise: {t.exercise.mode === "total" ? "device total " + n(t.exercise.totalBurned || 0) + " − body burn" : t.exercise.mode === "active" ? "active calories " + n(t.exercise.activeKcal || 0) + " (already net of resting; nothing added on top)" : "steps above " + n(t.stepAllowance) + " (+" + n(t.exercise.steps) + ") + logged exercise (+" + n(t.exercise.logged) + "), net of resting"}{t.adjPct !== 100 ? ", at " + t.adjPct + "%" : ""}. Planned = that day's planned exercises.</div>
      <div>Safe minimum {n(t.minimum)} kcal (90% of BMR, at least 1,200 women / 1,500 men).</div>
      <div style={{ marginTop: 4 }}>Activity adjustment: <b data-testid="adj-pct">{t.adjPct}%</b>{" "}
        {!edit ? <Button variant="edit" type="button" style={btn} onClick={function() { setEdit(true); setVal(String(t.adjPct)); }}>Change adjustment</Button>
          : <span style={{ display: "inline-flex", gap: 4, alignItems: "center" }}><input aria-label="Activity adjustment %" type="number" value={val} onChange={function(e) { setVal(e.target.value); }} style={{ width: 60, padding: 4, border: "1px solid #cbd5e1", borderRadius: 8 }} />%
            <Button variant="primary" type="button" style={btn} onClick={async function() { var v = Math.round(parseFloat(val)); if (!(v >= 50 && v <= 150)) { setMsg("Choose 50–150%"); return; } setEdit(false); await save(function(pp) { recordAdj(pp, { kind: "manual", value: v }); }, "✓ Adjustment set to " + v + "%"); }}>Save</Button>
            <Button variant="cancel" type="button" style={btn} onClick={function() { setEdit(false); }}>Cancel</Button></span>}
      </div>
    </div>)}
    {sug && (<div data-testid="goal-suggestion" data-layer="info" style={layer("info", { marginTop: 8, padding: 8, borderRadius: 6, background: "var(--lc-note-bg, #c9d6f8)", border: "1px solid var(--lc-banner-border, #bfdbfe)", fontSize: 11, color: "#1e293b" })}>
      {sug.text}
      <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
        <Button variant="primary" type="button" style={Object.assign({}, btn, { background: "#166534", color: "#fff", border: "none" })} onClick={function() { save(function(pp) { pp.goal = Object.assign({}, pp.goal, sug.to, { setAt: isoDay(new Date()) }); if (sug.to.id === "maintain") { delete pp.goal.months; delete pp.goal.targetKg; } }, "✓ Goal updated"); }}>Accept</Button>
        <Button variant="cancel" type="button" style={btn} onClick={function() { save(function(pp) { pp.goal = Object.assign({}, pp.goal); pp.goal.dismissed = Object.assign({}, pp.goal.dismissed); pp.goal.dismissed[sug.key] = isoDay(new Date()); }, "Kept your goal"); }}>Not now</Button>
      </div></div>)}
    {pending && (<div data-testid="adj-suggestion" data-layer="info" style={layer("info", { marginTop: 8, padding: 8, borderRadius: 6, background: "var(--lc-note-bg, #c9d6f8)", border: "1px solid var(--lc-banner-border, #bfdbfe)", fontSize: 11, color: "#1e293b" })}>
      <b>Your Companion suggests an activity adjustment of {pending.value}%</b>{pending.reason ? " — " + pending.reason : ""}
      <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
        <Button variant="primary" type="button" style={Object.assign({}, btn, { background: "#166534", color: "#fff", border: "none" })} onClick={function() { save(function(pp) { decideSuggestion(pp, "accepted"); }, "✓ Adjustment set to " + pending.value + "%"); }}>Accept</Button>
        <Button variant="cancel" type="button" style={btn} onClick={function() { save(function(pp) { decideSuggestion(pp, "declined"); }, "Kept at " + t.adjPct + "%"); }}>Decline</Button>
      </div></div>)}
    {msg && <div role="status" style={{ marginTop: 4, fontSize: 11, fontWeight: 600, color: msg.charAt(0) === "✓" ? "#166534" : "#475569" }}>{msg}</div>}
  </div>);
}

/** v2.18.0 My Eating week view: the same Planned | Actual figures, one row per day, with Week to date and the footnote. */
export function WeekPlanActual(props) {
  var p = props.data && props.data[props.who]; if (!p) return null;
  var now = props.now || new Date(); var today = isoDay(now);
  var rows = props.dates.map(function(d) { return { d: d, t: dayTable(p, d, props.doc) }; });
  if (!rows[0].t.ready) return (<div data-testid="week-plan-actual" style={{ fontSize: 12, color: "#334155", marginBottom: 10 }}>Finish your goal setup and the app will work out your daily calorie goal.</div>);
  var wtd = weekToDate(p, props.doc, now);
  var showWtd = props.dates.indexOf(today) >= 0 && wtd.pct != null;
  return (<div data-testid="week-plan-actual" data-layer="L3" style={layer("L3", { background: "#fff", borderRadius: 10, border: "1px solid #e2e8f0", padding: "8px 10px", marginBottom: 10, boxShadow: "0 1px 2px rgba(15,23,42,.06), 0 2px 8px rgba(15,23,42,.06)" })}>
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
      <span style={{ fontSize: 12, fontWeight: 800, color: "#0f172a", flex: 1 }}>Planned vs Actual</span>
      {showWtd && <span data-testid="wtd-pill" style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 10, background: wtd.colour === "green" ? "#dcfce7" : "#fee2e2", color: wtd.colour === "green" ? "#166534" : "#991b1b" }}>Week to date {signed(wtd.pct)}%</span>}
    </div>
    <div style={{ overflowX: "auto" }}><table style={{ width: "100%", fontSize: 11, borderCollapse: "collapse", color: "#0f172a" }}>
      <thead><tr><th scope="col" style={Object.assign({}, th, { borderTop: "none" })}>Day</th><th scope="col" style={Object.assign({}, td, { borderTop: "none" })}>Goal P / A</th><th scope="col" style={Object.assign({}, td, { borderTop: "none" })}>Eating P / A</th><th scope="col" style={Object.assign({}, td, { borderTop: "none" })}>On track</th></tr></thead>
      <tbody>{rows.map(function(r) { var t = r.t; var future = r.d > today; return (<tr key={r.d} data-testid="wpa-row">
        <th scope="row" style={th}>{DAYNAME[new Date(r.d + "T12:00:00").getDay()].slice(0, 3)}</th>
        <td style={td}>{n(t.goal.planned)} / {future ? "—" : n(t.goal.actual)}</td>
        <td style={td}>{n(t.eating.planned)} / {future ? "—" : n(t.eating.actual)}</td>
        <td style={td}>{future || !t.hasActual ? "—" : <OnTrack t={t} />}</td></tr>); })}</tbody>
    </table></div>
    <div data-testid="pa-footnote" style={{ fontSize: 10, color: "#475569", marginTop: 6, fontStyle: "italic" }}>{FOOTNOTE}</div>
  </div>);
}
