// v2.121.0 (E6, Architect 11 Dec 21:55): the "Set my next session" boxes must match the Companion's advice.
// Root cause (JC, v2.119.1): the feedback prompt told the Companion to give load changes as ranges only ("+2.5–5%", "NEVER an
// exact equipment weight"), and a range can't be turned into a weight, so the box fell back to LAST week's weight
// (Tricep Pushdown "increase load" → 25 kg, the weight just lifted). Now the Companion also returns numbers (next / altNext)
// and which way the load goes (loadChange), and the app checks them: increase → more than last, decrease → less, same → the
// same. Missing or inconsistent → last × 1.05 (or × 0.95), rounded to the exercise's step (the smallest step in its history,
// else 2.5 kg), never equal to last. Reps = the bottom of the suggested range.
import { latestEntry, measureOf, skippedWeek } from "./exercise.js";
import { explicitWeight } from "./nextTarget.js";

var num = function(v) { var m = /-?\d+(?:[.,]\d+)?/.exec(String(v == null ? "" : v)); var n = m ? parseFloat(m[0].replace(",", ".")) : NaN; return isFinite(n) ? n : 0; };
var r2 = function(n) { return Math.round(n * 100) / 100; };
export function fmtNum(n) { return String(r2(n)); }

/** The exercise's weight step: the smallest gap between the weights in its history (entries and sets); else 2.5 kg. */
export function weightStep(ex) {
  var ws = [];
  ((ex && ex.prog) || []).forEach(function(p) {
    if (skippedWeek(p)) return;
    [p.w].concat((p.sets || []).map(function(s) { return s && s.w; })).forEach(function(w) { var n = num(w); if (n > 0 && ws.indexOf(n) < 0) ws.push(n); });
  });
  ws.sort(function(a, b) { return a - b; });
  var step = 0;
  for (var i = 1; i < ws.length; i++) { var d = r2(ws[i] - ws[i - 1]); if (d >= 0.25 && (!step || d < step)) step = d; }
  return step || 2.5;
}

/** Which way the advice moves the load: "increase" | "decrease" | "same" | null (not said). */
export function loadDirection(text) {
  var t = String(text || "").toLowerCase();
  if (!t.trim()) return null;
  if (/\bsame (?:load|weight)\b|\b(?:stay|hold|keep)\b[^.,;]*?\b(?:at|on)\s+\d|\b(?:stay|hold|keep)\b[^.,;]*?\b(?:load|weight)\b/.test(t)) return "same";
  if (/\b(?:increase|add|raise|up|heavier|move up)\b[^.,;]*?(?:\bload\b|\bweight\b|%|\bkg\b|\bstep\b)|\+\s*\d/.test(t)) return "increase";
  if (/\b(?:reduce|decrease|lower|lighten|drop|deload)\b[^.,;]*?(?:\bload\b|\bweight\b|%|\bkg\b|\bstep\b)|(?:^|\s)[-−]\s*\d+(?:\.\d+)?\s*%/.test(t)) return "decrease";
  return null;
}
var DIRS = { increase: 1, decrease: 1, same: 1 };

/** The weight the advice points to from the last weight: ×1.05 (or ×0.95) rounded to the step, never equal to last. */
export function stepWeight(last, dir, step) {
  if (dir === "same") return last;
  var k = Math.max(1, Math.ceil(r2(last * 0.05 / step) - 1e-9));
  if (dir === "increase") return r2(last + k * step);
  var w = r2(last - k * step); return w > 0 ? w : r2(Math.max(step, last - step));
}

/** The bottom of a reps suggestion: "8–9x3" → 8, "15×3" → 15, "10–12" → 10, "12 reps" → 12; 0 if none. */
export function repsLow(text) {
  var t = String(text || ""), m;
  if ((m = /(?:^|[^\d.])(\d+)\s*(?:–|-|to)\s*\d+(?![\d.]|\s*(?:%|kg|min|sec|s\b|km))/i.exec(t))) return parseInt(m[1], 10);
  if ((m = /(?:^|[^\d.])(\d+)\s*(?:x|×)\s*\d/i.exec(t))) return parseInt(m[1], 10);
  if ((m = /(\d+)\s*reps?\b/i.exec(t))) return parseInt(m[1], 10);
  if ((m = /^\s*(\d+)\s*$/.exec(t))) return parseInt(m[1], 10);
  return 0;
}

/** A value given with a unit in the advice ("25 min", "5.5 km"), or 0. */
function unitIn(text, unit) { var m = new RegExp("(\\d+(?:\\.\\d+)?)\\s*" + unit + "\\b", "i").exec(String(text || "")); return m ? parseFloat(m[1]) : 0; }
/** Seconds in the advice ("45s", "45 sec", "45 seconds"), or 0. */
function secondsIn(text) { return unitIn(text, "(?:s|secs?|seconds?)"); }

/** The boxes for a recommendation ("main") or its alternative ("alt"): { m1, m2 } (a "" measure = leave it), or null. */
export function suggestBoxes(ex, fb, which) {
  if (!ex || !fb) return null;
  var alt = which === "alt", u = measureOf(ex).unit, last = latestEntry(ex.prog);
  var n = (alt ? fb.altNext : fb.next) || {}; if (typeof n !== "object") n = {};
  var text = alt ? String(fb.alternative || "") : [fb.targetWeight, fb.recommendation].filter(Boolean).join(" · ");
  if (alt && !text.trim() && !Object.keys(n).length) return null;
  var out = { m1: "", m2: "" };
  if (u === "kg" || u === "plate") {
    var lw = last ? num(last.w) : 0;
    var dir = (!alt && DIRS[fb.loadChange]) ? fb.loadChange : (alt && DIRS[n.loadChange]) ? n.loadChange : loadDirection(text);
    var w = num(u === "plate" ? (n.plate != null ? n.plate : n.weight) : n.weight);
    if (!w && u === "kg") w = explicitWeight(alt ? fb.alternative : fb.targetWeight) || 0;
    var ok = w > 0 && (!lw || !dir || (dir === "increase" ? w > lw : dir === "decrease" ? w < lw : w === lw));
    if (!ok && lw && dir) w = stepWeight(lw, dir, u === "plate" ? 1 : weightStep(ex));
    else if (!ok) w = 0;
    if (w) out.m1 = fmtNum(w);
    var r = num(n.reps) || repsLow(alt ? fb.alternative : fb.targetReps);
    if (r) out.m2 = String(Math.round(r));
  } else {
    // v2.122.0 (E7, Architect 11 Dec 21:55): every other type gets its Log form's own fields — reps (bodyweight), seconds
    // (holds, stretches), minutes + km (cardio, walking; sports: minutes). Before, the reps suggestion went into the second
    // box whatever it was, so a cardio "25 min" landed in Distance.
    var src = alt ? String(fb.alternative || "") : [fb.targetReps, fb.targetWeight, fb.recommendation].filter(Boolean).join(" · ");
    if (u === "reps") { var rp = num(n.reps) || repsLow(alt ? fb.alternative : fb.targetReps); if (rp) out.m2 = String(Math.round(rp)); }
    else if (u === "seconds") { var sc = num(n.seconds) || secondsIn(src) || repsLow(alt ? "" : fb.targetReps); if (sc) out.m2 = String(Math.round(sc)); }
    else if (u === "minutes") { var mn = num(n.minutes) || unitIn(src, "min(?:utes?|s)?"), km = num(n.km) || unitIn(src, "km"); if (mn) out.m1 = fmtNum(mn); if (km) out.m2 = fmtNum(km); }
  }
  if (alt && !out.m1 && !out.m2) return null;
  return out;
}
