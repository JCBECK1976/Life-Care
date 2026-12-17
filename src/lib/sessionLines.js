// v2.80.3 (F8, Architect 1 Dec 23:45): the exercise card AND the top of the Log form always show BOTH lines —
//   1. "Set for this session: <weight × reps × sets>" (v2.108.0: no "(set by …)"), or "Nothing set for this session"
//   2. "Last session (week N): <what was logged>", or "No previous session"
// Cardio: the same two lines in min / km. Pure (no React, no data access): the card, the Log form and the tests share it.
import { isProse, measureOf, setsDiffer } from "./exercise.js";
import { nextTarget, isSkippedEntry } from "./nextTarget.js";
import { isCardioEx } from "./cardio.js";

var first = function(v) { var m = /\d+(?:[.,]\d+)?/.exec(String(v == null ? "" : v)); return m ? m[0].replace(",", ".") : ""; };
/** Reps in any stored shape: "12x3" / "12×3" (older), "10,10,9" / "10/10/9", 12 → [12, 12, 12] / [10, 10, 9] / [12]. */
export function repsList(r) {
  var t = String(r == null ? "" : r).trim(), m = /^(\d+)\s*[x×]\s*(\d+)$/i.exec(t);
  if (m) return Array(parseInt(m[2], 10) || 1).fill(parseInt(m[1], 10) || 0);
  return t.split(/[\/,\s]+/).map(function(x) { return parseInt(x, 10) || 0; }).filter(function(x) { return x > 0; });
}
var has = function(v) { return v != null && String(v).trim() !== ""; };

/** "45kg × 12 × 3", "Plate 5 × 10 × 3", "12 × 3", "30 s × 3", "20 min · 0.8 km" from a target { m1, m2 }. */
export function targetText(ex, t) {
  var u = measureOf(ex).unit, sets = parseInt(ex && ex.sets, 10) || 3;
  if (isCardioEx(ex) || u === "minutes") return [has(t.m1) ? t.m1 + " min" : "", has(t.m2) ? t.m2 + " km" : ""].filter(Boolean).join(" · ");
  var w = has(t.m1) ? (u === "plate" ? "Plate " + t.m1 : u === "kg" ? t.m1 + "kg" : "") : "";
  var r = has(t.m2) ? (u === "seconds" ? t.m2 + " s" : t.m2) + " × " + sets : "";
  return [w, r].filter(Boolean).join(" × ");
}
/** Line 1: what is set for this session. v2.106.0 (E2) dropped "(set by …)" on the card; v2.108.0 (X2, Architect 7 Dec 21:35)
 *  everywhere — who set it is no longer shown. `name` and `card` are kept so callers don't change. */
export function setLine(ex, name, card, wkEntry) {
  /* v2.132.1 (L1, Architect 14 Dec 13:05; supersedes K1's display): once the week is LOGGED, never "Set for this session" —
     say what was logged (or Skipped); the target shows on the second line as "Next session" (nextLine). */
  if (wkEntry) {
    var wn = parseInt(wkEntry.wk, 10) || "?";
    return isSkippedEntry(wkEntry) ? "Skipped (week " + wn + ")" : "Logged (week " + wn + "): " + entryText(ex, wkEntry);
  }
  var t = nextTarget(ex), txt = t ? targetText(ex, t) : "";
  if (!txt) return "Nothing set for this session";
  return "Set for this session: " + txt;   // v2.108.0 (X2): no "(set by …)" on the Log form either (it wrapped onto 2 lines)
}
/** v2.132.1 (L1): the entry for one week (logged or skipped), or null. */
export function weekEntry(ex, wk) { var n = parseInt(wk, 10); return ((ex && ex.prog) || []).find(function(e) { return parseInt(e.wk, 10) === n; }) || null; }
/** v2.132.1 (L1): "Next session: …" — v2.135.0 (L1b, Architect 14 Dec 21:25): no longer shown on a logged week; kept for callers. */
export function nextLine(ex) { var t = nextTarget(ex), txt = t ? targetText(ex, t) : ""; return txt ? "Next session: " + txt : ""; }
/** v2.138.0 (N3, Architect 17 Dec 08:20): the yellow notes box for week wk (current week cw). Past weeks: that week's own
 *  note. This week: the last session's notes (ex.notes, carried forward). Ahead: only the week straight after the last logged
 *  session (so next week once this week is logged); further ahead, none. */
export function notesForWeek(ex, wk, cw) {
  var w = parseInt(wk, 10), c = parseInt(cw, 10);
  if (w < c) { var e = weekEntry(ex, w); return e && e.note ? String(e.note) : ""; }
  if (w === c) return (ex && ex.notes) || "";
  var last = ((ex && ex.prog) || []).reduce(function(m, e) { var n = parseInt(e.wk, 10); return isNaN(n) ? m : Math.max(m, n); }, -Infinity);
  return last !== -Infinity && w === last + 1 ? ((ex && ex.notes) || "") : "";
}
/** v2.133.0 (L2): a past week with no entry. */
export function notLoggedLine(wk) { return "Not logged (week " + (parseInt(wk, 10) || "?") + ")"; }
/** v2.133.0 (L2) / v2.135.0 (JC's rule, 14 Dec 21:35): a future week — "Planned: …" only from a target for THAT week (accepted,
 *  or the person's own Plan); otherwise "No target set". Nothing is carried forward. */
export function plannedLine(ex, t) { var txt = t ? targetText(ex, t) : ""; return txt ? "Planned: " + txt : "No target set"; }
/** What was logged in one entry, in the exercise's own units. */
export function entryText(ex, e) {
  if (isCardioEx(ex)) {
    var a = isProse(e.w) ? "—" : first(e.w) ? first(e.w) + " min" : "—", b = isProse(e.r) ? "" : first(e.r) && Number(first(e.r)) ? first(e.r) + " km" : "";
    return b ? a + " · " + b : a;
  }
  var u = measureOf(ex).unit;
  var wOf = function(w) { return isProse(w) ? "—" : u === "plate" ? "Plate " + first(w) : u === "kg" ? (first(w) || "0") + "kg" : ""; };
  if (setsDiffer(e)) return e.sets.map(function(s) { return [wOf(s.w), isProse(s.r) ? "—" : first(s.r) + (u === "seconds" ? " s" : "")].filter(Boolean).join(" × "); }).join(", ");
  var reps = isProse(e.r) ? null : repsList(e.r);
  var rTxt = reps === null ? "—" : !reps.length ? "" : reps.every(function(x) { return x === reps[0]; }) ? reps[0] + (u === "seconds" ? " s" : "") + " × " + reps.length : reps.join(", ") + (u === "seconds" ? " s" : "");
  return [wOf(e.w), rTxt].filter(Boolean).join(" × ") || "—";
}
/** Line 2: the last logged session (skipped weeks never count — the caller passes previousEntry/latestEntry). */
export function lastLine(ex, entry) {
  if (!entry) return "No previous session";
  return "Last session (week " + (parseInt(entry.wk, 10) || "?") + "): " + entryText(ex, entry);
}
