import React from "react";
import Button from "./Button.jsx";
import { buildFlag } from "../lib/platform.js";
import { nativeSource, deviceSettings, SOURCES } from "../lib/steps.js";
import { isoDay } from "../lib/calories.js";
import { stepsDay, stepsSetUp, stepsText, stepsWeek } from "../lib/stepsView.js";
import { layer } from "../constants/layers.js";   // Z9: the shared container layers

// v2.60.0 (Architect, 26 Nov "Show steps in the day"): steps on My Exercise (each day + the week) and Home → My Day.
// Read-only (what the steps sync already stored). Shown with the steps feature (useSteps: on /build/; off on beta/prod).
export function stepsShown() { return buildFlag("useSteps"); }
var DAY3 = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
var link = { background: "none", border: "none", padding: "0 0 0 6px", color: "var(--lc-link, #1d4ed8)", fontSize: 11, fontWeight: 700, cursor: "pointer", textDecoration: "underline", minHeight: 24 };

/** Settings → the steps card (where steps are connected). */
export function openStepsSettings() {
  if (window._lcGo) window._lcGo("admin");
  setTimeout(function() { var el = document.querySelector('[data-testid="connections"]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: "center" }); }, 250);
}

// v2.103.0 (L2, Architect 3 Dec 18:05): a connection hint names the REAL place. Phone app: a link "Settings → 🔗 Connections"
// that opens Settings at Connections. Web: plain text "Connect in the Lifecare phone app (Android)" — no link (nothing to
// connect in a browser).
export var CONNECTIONS_PLACE = "Settings → 🔗 Connections";
export var CONNECT_ON_PHONE = "Connect in the Lifecare phone app (Android)";
export function ConnectHint(props) {
  if (nativeSource() !== "none") return <Button variant="keep" keep="link" type="button" data-testid={props.testid} onClick={openStepsSettings} style={props.style || link}>{CONNECTIONS_PLACE}</Button>;
  return <span data-testid={props.testid} style={{ padding: "0 0 0 6px", fontSize: 11, color: "#475569" }}>{CONNECT_ON_PHONE}</span>;
}

/** "👣 Steps 6,240 steps · +180 kcal" — "—" when none that day; the connection hint when never set up. */
export function StepsDay(props) {
  if (!stepsShown()) return null;
  var d = stepsDay(props.p, props.date), setUp = stepsSetUp(props.p);
  return (<div data-testid={props.testid || "steps-day"} style={Object.assign({ fontSize: 11, color: "#334155", display: "flex", alignItems: "center", flexWrap: "wrap", gap: 2 }, props.style)}>
    <span aria-hidden="true">👣</span><b style={{ marginRight: 4 }}>Steps</b>
    <span data-testid="steps-value">{d ? stepsText(d) : "—"}</span>
    {props.who && <StepsReadAt who={props.who} date={props.date} style={{ marginLeft: 4 }} />}
    {!setUp && <ConnectHint testid="steps-connect" />}
  </div>);
}

/** My Exercise → the week: each day's steps, the week total and the daily average. */
export function StepsWeek(props) {
  if (!stepsShown()) return null;
  var w = stepsWeek(props.p, props.now), setUp = stepsSetUp(props.p);
  var k = function(x) { return x >= 10000 ? (x / 1000).toFixed(1).replace(/\.0$/, "") + "k" : Math.round(x).toLocaleString("en-GB"); };
  return (<div data-testid="steps-week" data-layer="L3" style={layer("L3", { background: "#fff", border: "1px solid #e2e8f0", borderRadius: 10, padding: "8px 10px", marginBottom: 10, boxShadow: "0 1px 2px rgba(15,23,42,.06), 0 2px 8px rgba(15,23,42,.06)" })}>
    <div style={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
      <b style={{ fontSize: 12, color: "#0f172a" }}><span aria-hidden="true">👣 </span>Steps this week</b>
      {w.count > 0 ? <span data-testid="steps-week-total" style={{ fontSize: 11, color: "#334155" }}>{w.total.toLocaleString("en-GB")} total · {w.avg.toLocaleString("en-GB")} a day on average</span>
        : <span style={{ fontSize: 11, color: "#475569" }}>—{!setUp && <ConnectHint testid="steps-connect" />}</span>}
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 2, textAlign: "center" }}>
      {w.days.map(function(d, i) { return (<div key={d.date} data-testid="steps-week-day" data-date={d.date} style={{ fontSize: 10, color: d.future ? "#64748b" : "#0f172a" }}>
        <div style={{ fontWeight: 700, color: "#475569" }}>{DAY3[i]}</div>
        <div data-testid="steps-week-value" style={{ fontWeight: 600, whiteSpace: "nowrap" }}>{d.steps != null ? k(d.steps) : "—"}</div>
      </div>); })}
    </div>
  </div>);
}

/** v2.114.0 (N3c, Architect 10 Dec): on TODAY's steps, on the phone that reads them for this person: when they were read.
 *  v2.123.0 (H1, Architect 11 Dec 23:15): only where and when, on the same line: "(Health Connect · 23:04)". The apps that
 *  wrote steps today are in Settings → Connections → Details. */
export function StepsReadAt(props) {
  var [, bump] = React.useState(0);
  React.useEffect(function() { var f = function() { bump(function(x) { return x + 1; }); }; window.addEventListener("lc-steps-read", f); return function() { window.removeEventListener("lc-steps-read", f); }; }, []);
  var st = deviceSettings();
  if (!props.who || st.person !== props.who || (st.source !== "healthConnect" && st.source !== "healthKit") || !st.stepsReadAt) return null;
  if (props.date !== isoDay(new Date())) return null;
  var t = new Date(st.stepsReadAt), hh = String(t.getHours()).padStart(2, "0") + ":" + String(t.getMinutes()).padStart(2, "0");
  return (<span data-testid="steps-read-at" style={Object.assign({ fontSize: 10, color: "#475569" }, props.style)}>({SOURCES[st.source].label} · {hh})</span>);
}
