import React, { useState, useEffect } from "react";
import { latestEntry, measureOf, getExerciseType, getExerciseTypeConfig, resolveTargetWeight, sameExercise } from "../lib/exercise.js";
import { nextTarget, prefillFrom, userTargetPending } from "../lib/nextTarget.js";
import { setAdvice, styleForEx } from "../lib/trainingStyle.js";
import { suggestBoxes } from "../lib/fbTarget.js";

// v2.43.0 (night batch P5e): "Set my next session" under each recommendation in the session feedback, above its note box.
// Two boxes for the exercise's measures + Set. On Set: instant rules-based advice (a jump outside 2.5–10%, reps outside the
// range, lower than last time without a reason); the person can keep their choice. It becomes the ONE next target
// (source "set by you") → the card headline → the Log pre-fill, and sets the pill (heavier = Move Up, lighter = Reduce).
var box = { width: "100%", padding: 6, border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 12, boxSizing: "border-box" };

// v2.120.0 (E5, Architect 11 Dec 21:55): one button, not two. The "Set" button is gone: Accept (in the recommendation) saves
// exactly what is in these boxes, and its label shows it live ("Accept 27.5 kg × 8"). The rules' advice (a jump outside
// 2.5–10%, reps outside the range…) stays, as a hint under the boxes while they differ from the pre-fill; no extra step.
/** What Accept will save, for its label: "27.5 kg × 8", "Plate 8 × 10", "14 reps", "45 sec", "25 min · 10 km"; "" when empty. */
export function acceptText(ex, v) {
  var u = measureOf(ex).unit, has = {}; measureBoxes(ex).forEach(function(b) { has[b.key] = true; });
  var a = has.m1 ? String((v && v.m1) || "").trim() : "", b = has.m2 ? String((v && v.m2) || "").trim() : "";
  var p1 = a ? (u === "plate" ? "Plate " + a : u === "kg" ? a + " kg" : u === "minutes" ? a + " min" : a) : "";
  var p2 = b ? (u === "kg" || u === "plate" ? "× " + b : u === "reps" ? b + " reps" : u === "seconds" ? b + " sec" : u === "minutes" ? b + " km" : b) : "";
  return [p1, p2].filter(Boolean).join(u === "minutes" ? " · " : " ");
}
/** The Accept button's label for recommendation k ("idx-day"), kept live from its boxes. */
export function AcceptLabel(props) {
  var k = props.k, read = function() { var m = window._lcSetNext || {}; return m[k] == null ? null : m[k]; };
  var [t, setT] = useState(read);
  useEffect(function() {
    setT(read());
    var on = function(e) { if (e.detail && e.detail.k === k) setT(e.detail.text); };
    window.addEventListener("lc-set-next", on); return function() { window.removeEventListener("lc-set-next", on); };
  }, [k]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <>{t == null ? "Accept" : t ? "Accept " + t : "Accept (no target)"}</>;
}

/** Which boxes an exercise gets: [{ key: "m1"|"m2", label }]. */
export function measureBoxes(ex) {
  var u = measureOf(ex).unit, cfg = getExerciseTypeConfig((ex && ex.exType) || getExerciseType(ex && ex.name));
  if (u === "kg") return [{ key: "m1", label: "Weight (kg)" }, { key: "m2", label: "Reps" }];
  if (u === "plate") return [{ key: "m1", label: "Plate" }, { key: "m2", label: "Reps" }];
  var out = [];
  if (cfg.metric1 && cfg.metric1 !== "none" && cfg.metric1Label) out.push({ key: "m1", label: cfg.metric1Label });
  if (cfg.metric2 && cfg.metric2 !== "none" && cfg.metric2Label) out.push({ key: "m2", label: cfg.metric2Label });
  return out;
}

export default function SetNextSession(props) {
  var data = props.data, who = props.activeTab, day = props.day;
  var list = (data && data[who] && data[who].exercises && data[who].exercises[day]) || [];
  var ex = list.find(function(e) { return sameExercise(e.name, props.name); });
  var init0 = (function() { if (!ex) return { m1: "", m2: "" }; var last = latestEntry(ex.prog), pf = prefillFrom(ex, last); if (pf) return { m1: pf.w, m2: pf.r }; return { m1: last ? String(last.w || "").replace(/kg$/i, "").replace(/^Plate\s*/i, "") : "", m2: last ? String(parseInt(last.r, 10) || "") : "" }; })();
  // v2.108.0 (X1, Architect 7 Dec 21:35): in a recommendation the box starts on the Companion's numbers, so Accept with the box
  // untouched saves them. The person's own pending target still wins (E1): then the box starts on theirs.
  var init = (function() {
    if (!ex || !props.rec && props.recWeight == null && props.recReps == null) return init0;
    var t = nextTarget(ex); if (t && userTargetPending(ex, t)) return init0;
    var last = latestEntry(ex.prog), o = Object.assign({}, init0);
    // v2.121.0 (E6): the Companion's numbers, checked against its advice (else worked out from it)
    var sg = props.rec ? suggestBoxes(ex, props.rec, "main") : null;
    if (sg) { if (sg.m1) o.m1 = sg.m1; if (sg.m2) o.m2 = sg.m2; return o; }
    var rw = measureOf(ex).unit === "kg" ? resolveTargetWeight(props.recWeight, last ? last.w : ex.current, ex) : null, rr = parseInt(props.recReps, 10);
    if (rw) o.m1 = String(rw); if (rr) o.m2 = String(rr);
    return o;
  })();
  var [v, setV] = useState(init);
  var altBox = ex && props.rec && props.rec.alternative !== undefined ? suggestBoxes(ex, props.rec, "alt") : null;   // E6
  var [advice, setAdviceList] = useState(null);
  var key = props.idx + "-" + day, live = ex && !ex.stopped && measureBoxes(ex).length ? acceptText(ex, v) : null;
  useEffect(function() {   // E5: the Accept label follows the boxes
    window._lcSetNext = window._lcSetNext || {}; window._lcSetNext[key] = live;
    window.dispatchEvent(new CustomEvent("lc-set-next", { detail: { k: key, text: live } }));
  }, [key, live]);
  if (!ex || ex.stopped) return null;
  var boxes = measureBoxes(ex);
  if (!boxes.length) return null;
  var style = styleForEx(data[who], ex);   // v2.47.0: the cardio style for cardio exercises
  var reason = function() { var n = props.noteId && document.getElementById(props.noteId); return n ? n.value : ""; };

  function hint(nv) {   // E5: the rules' advice as a hint while the boxes differ from the pre-fill
    if (String(nv.m1) === String(init.m1) && String(nv.m2) === String(init.m2)) return null;
    if (!String(nv.m1 || "").trim() && !String(nv.m2 || "").trim()) return null;
    var a = setAdvice(ex, nv.m1, nv.m2, style, reason()); return a.length ? a : null;
  }

  return (
    <div data-testid="set-next" style={{ marginTop: 6, padding: 8, background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: "#1e3a5f", marginBottom: 4 }}>Set my next session</div>
      <div style={{ display: "flex", gap: 6, alignItems: "flex-end" }}>
        {boxes.map(function(b) { var id = "set-next-" + b.key + "-" + props.idx + "-" + day; return (
          <div key={b.key} style={{ flex: 1, minWidth: 0 }}>
            <label htmlFor={id} style={{ display: "block", fontSize: 10, color: "#475569", marginBottom: 2 }}>{b.label}</label>
            <input id={id} inputMode="decimal" value={v[b.key]} onChange={function(e) { var o = Object.assign({}, v); o[b.key] = e.target.value; setV(o); setAdviceList(hint(o)); }} style={box} />
          </div>); })}
      </div>
      {altBox && <button type="button" data-testid="fb-use-alt" onClick={function() { var o = Object.assign({}, v); if (altBox.m1) o.m1 = altBox.m1; if (altBox.m2) o.m2 = altBox.m2; setV(o); setAdviceList(hint(o)); }}
        style={{ marginTop: 6, padding: "4px 0", minHeight: 24, background: "none", border: "none", color: "#1e40af", fontSize: 11, fontWeight: 600, textDecoration: "underline", cursor: "pointer" }}>Use alternative</button>}
      {advice && <div data-testid="set-next-advice" role="status" style={{ marginTop: 6, padding: 8, background: "#fff7ed", border: "1px solid #fdba74", borderRadius: 8, fontSize: 11, color: "#7c2d12" }}>
        {advice.map(function(a, k) { return <div key={k} style={{ marginBottom: k < advice.length - 1 ? 4 : 0 }}>{a}</div>; })}
      </div>}
    </div>
  );
}
