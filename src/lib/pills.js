// v2.42.0 (Architect night batch 23 Nov, PART 3 — JC decision): only three pills — MOVE UP · CONSOLIDATE · REDUCE — plus a
// greyed "Skipped" marker for a skipped week. Worked out on every Log save, for the following week, from the Progression
// choice, Session Quality and whether the logged sets met the ONE next target (nextTarget, PART 4). Accepted Companion
// feedback or "Set my next session" can refine it; the next Log save works it out from the rules again. Older stored
// statuses are only DISPLAYED as one of the three (no data rewrite).
import { measureOf, parseReps, entrySets, skippedWeek } from "./exercise.js";
import { nextTarget } from "./nextTarget.js";
import { repRange, usesRepRange } from "./exerciseWhy.js";
import { isCardioEx } from "./cardio.js";

export var PILLS = {
  "move up": { label: "Ready to Progress", color: "var(--lc-link, #1d4ed8)", bg: "#dbeafe" },
  "consolidate": { label: "Consolidate", color: "#6d28d9", bg: "#ede9fe" },
  "reduce": { label: "Reduce", color: "#b91c1c", bg: "#fee2e2" },
};
export var SKIPPED_PILL = { label: "Skipped", color: "#64748b", bg: "#f1f5f9" };
/** The Progression dropdown, exactly as JC asked. */
export var PROGRESSION = [["standard", "Standard Progression"], ["maintain", "Maintain"], ["reduce", "Reduce"]];

/** Any stored status → one of the three (legacy mapping; display only). */
export function pillOf(status) {
  var s = String(status || "").toLowerCase().trim();
  if (s === "move up" || s === "ready to move" || s === "ready to progress") return "move up";   // v2.49.0: the AI now says "ready to progress"
  if (s === "reduce") return "reduce";
  return "consolidate";
}

var num = function(v) { var m = /-?\d+(?:[.,]\d+)?/.exec(String(v == null ? "" : v)); return m ? parseFloat(m[0].replace(",", ".")) : 0; };

/** Did the logged sets meet the target? Every set at or above the target's measures. No target: the top of the rep range
 *  on every set (JC to confirm); exercises without a rep range and no target never count as met. */
export function metTarget(sets, target, ex) {
  var s = (sets || []).filter(function(x) { return String(x.w == null ? "" : x.w).trim() !== "" || String(x.r == null ? "" : x.r).trim() !== ""; });
  if (!s.length) return false;
  if (target && (String(target.m1 || "") !== "" || String(target.m2 || "") !== "")) {
    return s.every(function(x) {
      return (String(target.m1 || "") === "" || num(x.w) >= num(target.m1)) && (String(target.m2 || "") === "" || num(x.r) >= num(target.m2));
    });
  }
  if (!usesRepRange(ex)) return false;
  var hi = repRange(ex).hi;
  return s.every(function(x) { return num(x.r) >= hi; });
}

/** The pill after a Log save. choice: "standard" | "maintain" | "reduce"; quality: { range, form } ("good" | "working"). */
export function pillAfterLog(choice, sets, quality, target, ex) {
  if (choice === "reduce") return "reduce";
  if (choice === "maintain" || choice === "hold") return "consolidate";
  if (isCardioEx(ex)) {   // v2.47.0 (brief 24 Nov P2): effort Easy or About right AND the target met (or the plan completed)
    var eff = quality && quality.effort;
    if (eff !== "easy" && eff !== "right") return "consolidate";
    return metCardio(sets, target, quality && quality.plan) ? "move up" : "consolidate";
  }
  if (!quality || quality.range !== "good" || quality.form !== "good") return "consolidate";
  return metTarget(sets, target, ex) ? "move up" : "consolidate";
}
/** Cardio: every logged set reached the target's measures; with no target, the planned time/distance (the card's values
 *  before this log). Nothing planned → not met. */
export function metCardio(sets, target, plan) {
  var s = (sets || []).filter(function(x) { return String(x.w == null ? "" : x.w).trim() !== "" || String(x.r == null ? "" : x.r).trim() !== ""; });
  if (!s.length) return false;
  var a = target && String(target.m1 || "") !== "" ? num(target.m1) : null, b = target && String(target.m2 || "") !== "" ? num(target.m2) : null;
  if (a == null && b == null) { a = plan ? num(plan.w) || null : null; b = plan ? num(plan.r) || null : null; }
  if (a == null && b == null) return false;
  return s.every(function(x) { return (a == null || num(x.w) >= a) && (b == null || num(x.r) >= b); });
}
/** Sets from a stored entry (for the checks above). */
export function setsOf(entry) { var s = entrySets(entry); return s.length ? s : parseReps(entry && entry.r).map(function(r) { return { w: entry.w, r: r }; }); }
// v2.140.0 — N5 (Architect 17 Dec 09:35, JC's rule): the card shows ONE past-tense pill worked out from the numbers, comparing
// this session with the last session (the latest earlier week that wasn't skipped): Moved up · Consolidated · Eased back, or
// Skipped. Before logging this week, "this session" is the set target (only when a target exists); after logging, what was
// logged. Past weeks: that week vs the week before. Future weeks: none. The forward pills above (PILLS) are no longer shown on
// cards; the Progression choice still sets ex.status for the Companion.
export var PAST_PILLS = {
  up: { label: "Moved up", color: "var(--lc-link, #1d4ed8)", bg: "#dbeafe", border: "color-mix(in srgb, var(--lc-link, #1d4ed8) 25%, transparent)" },   // Z9-20: its own colour, the same pill outline as the others
  same: { label: "Consolidated", color: "#6d28d9", bg: "#ede9fe", border: "#6d28d940" },
  down: { label: "Eased back", color: "#b91c1c", bg: "#fee2e2", border: "#b91c1c40" },
};
var wkOf = function(e) { return parseInt(e && e.wk, 10); };
var sign = function(a, b) { return a > b ? 1 : a < b ? -1 : 0; };
/** The latest non-skipped entry before week wk (or null). */
export function previousSession(ex, wk) {
  var best = null;
  ((ex && ex.prog) || []).forEach(function(e) { var n = wkOf(e); if (isNaN(n) || n >= wk || skippedWeek(e)) return; if (!best || n > wkOf(best)) best = e; });
  return best;
}
/** "up" | "same" | "down" for two lists of sets, by the exercise's measure. Weights/plates: the top load first, then total
 *  reps. Reps and holds: the total. Cardio: time and distance — both not lower and one higher = up; both not higher and one
 *  lower = down; mixed → by time. */
export function compareSets(ex, cur, prev) {
  var u = measureOf(ex).unit;
  var agg = function(sets) { var ws = sets.map(function(s) { return num(s.w); }), rs = sets.map(function(s) { return num(s.r); });
    return { top: ws.length ? Math.max.apply(null, ws) : 0, sumW: ws.reduce(function(a, b) { return a + b; }, 0), sumR: rs.reduce(function(a, b) { return a + b; }, 0) }; };
  var a = agg(cur), b = agg(prev), d;
  if (u === "kg" || u === "plate") { d = sign(a.top, b.top) || sign(a.sumR, b.sumR); }
  else if (u === "minutes") { var t = sign(a.sumW, b.sumW), k = sign(a.sumR, b.sumR); d = t >= 0 && k >= 0 ? (t || k) : t <= 0 && k <= 0 ? (t || k) : t; }
  else { d = sign(a.sumR, b.sumR); }
  return d > 0 ? "up" : d < 0 ? "down" : "same";
}
/** This week's target as sets: each set gets the target's measure, else the previous session's value for that set. */
function targetSets(ex, t, prev) {
  var ps = setsOf(prev), n = Math.max(parseInt(ex && ex.sets, 10) || ps.length || 3, 1);
  var has = function(v) { return v !== "" && v != null; };
  var out = [];
  for (var i = 0; i < n; i++) { var p = ps[i] || ps[ps.length - 1] || {}; out.push({ w: has(t.m1) ? t.m1 : p.w, r: has(t.m2) ? t.m2 : p.r }); }
  return out;
}
/** The card's pill for week wk (current week cw): "up" | "same" | "down" | "skipped" | null. */
export function sessionPill(ex, wk, cw) {
  var w = parseInt(wk, 10), c = parseInt(cw, 10);
  if (!ex || isNaN(w) || w > c) return null;                                   // future weeks: no pill
  var e = ((ex.prog) || []).find(function(x) { return wkOf(x) === w; }) || null;
  if (e && skippedWeek(e)) return "skipped";
  var prev = previousSession(ex, w); if (!prev) return null;
  if (e) return compareSets(ex, setsOf(e), setsOf(prev));
  if (w !== c) return null;                                                     // a past week not logged
  var t = nextTarget(ex); if (!t) return null;                                  // no target, nothing logged → no pill
  return compareSets(ex, targetSets(ex, t, prev), setsOf(prev));
}
export { nextTarget, measureOf };
