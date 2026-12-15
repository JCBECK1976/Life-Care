// v2.134.0 (L3, Architect 14 Dec 13:05): plan ahead on future weeks in My Exercise.
// Stored per person as p.weekPlans = { "<wk>": { "<day>": { t: { "<exercise>": { m1, m2 } }, add: [{ name, after }], rm: [{ name, after }] }, _applied?: true } }
//   t   = a planned target for that week (the same boxes as Set my next session)
//   add = an exercise added from that week: after=false "Just this week", after=true "This week and after"
//   rm  = an exercise removed from that week (same choice)
// When the week arrives (applyWeekPlans, once per week): targets become the exercise's next target, added exercises join the
// day (a "just this week" one stops again the week after, its log kept), removed ones stop (after) or sit that week out
// (planOutWk). Logs already stored are never changed. Pure: no React, no storage.
import { sameExercise } from "./exercise.js";
import { makeTarget, nextTarget, targetForWk } from "./nextTarget.js";

var has = function(v) { return v != null && String(v).trim() !== ""; };
var wkKeys = function(p) { return Object.keys((p && p.weekPlans) || {}).map(Number).filter(function(n) { return n > 0; }).sort(function(a, b) { return a - b; }); };
function dayPlan(p, wk, day) { var w = p && p.weekPlans && p.weekPlans[wk]; return (w && w[day]) || null; }
function ensure(p, wk, day) {
  if (!p.weekPlans) p.weekPlans = {};
  if (!p.weekPlans[wk]) p.weekPlans[wk] = {};
  if (!p.weekPlans[wk][day]) p.weekPlans[wk][day] = { t: {}, add: [], rm: [] };
  var d = p.weekPlans[wk][day]; d.t = d.t || {}; d.add = d.add || []; d.rm = d.rm || []; return d;
}
var findName = function(list, name) { return (list || []).find(function(x) { return sameExercise(x.name, name); }) || null; };
/** Does an add / remove made in week w apply to week wk? */
var reaches = function(w, wk, x) { return x.after ? w <= wk : w === wk; };

/** The planned change for one exercise in week wk on day: { added, removed, from, after } (the latest plan week that reaches wk). */
export function planState(p, wk, day, name) {
  var out = { added: false, removed: false };
  wkKeys(p).forEach(function(w) {
    if (w > wk) return; var d = dayPlan(p, w, day); if (!d) return;
    var a = findName(d.add, name), r = findName(d.rm, name);
    if (a && reaches(w, wk, a)) out = { added: true, removed: false, from: w, after: !!a.after };
    if (r && reaches(w, wk, r)) out = { added: false, removed: true, from: w, after: !!r.after };
  });
  return out;
}
/** Exercises added by the plan for week wk on day (not already in the day's list): [{ name, from, after }]. */
export function plannedAdds(p, wk, day, list, currentWeek) {
  var seen = {}, out = [];
  wkKeys(p).forEach(function(w) {
    if (w > wk || (currentWeek != null && w <= currentWeek && p.weekPlans[w]._applied)) return;
    var d = dayPlan(p, w, day); if (!d) return;
    (d.add || []).forEach(function(a) {
      if (!reaches(w, wk, a) || findName(list, a.name) || seen[a.name.toLowerCase()]) return;
      var st = planState(p, wk, day, a.name); if (!st.added) return;
      seen[a.name.toLowerCase()] = true; out.push({ name: a.name, from: w, after: !!a.after });
    });
  });
  return out;
}
/** The person's own planned target for week wk (v2.135.0, JC's rule 5: for that week only — nothing carried forward). */
export function plannedTarget(p, wk, day, name) {
  var d = dayPlan(p, wk, day), k = d && d.t && Object.keys(d.t).find(function(x) { return sameExercise(x, name); });
  return k && (has(d.t[k].m1) || has(d.t[k].m2)) ? Object.assign({ wk: Number(wk) }, d.t[k]) : null;
}
/** What a future week wk shows (rules 4 and 5): the person's plan for wk, else the accepted target if it is for wk; else null. */
export function futureTarget(p, ex, wk, day, currentWeek) {
  var pl = plannedTarget(p, wk, day, ex.name); if (pl) return pl;
  var t = nextTarget(ex); if (!t) return null;
  var cw = Number(currentWeek) || 0, done = ((ex && ex.prog) || []).some(function(e) { return parseInt(e.wk, 10) === cw; });   // this week logged or skipped
  return Math.max(targetForWk(ex, t), done ? cw + 1 : cw) === Number(wk) ? t : null;   // the next session that hasn't happened
}
export function setPlanTarget(p, wk, day, name, m1, m2) {
  var d = ensure(p, wk, day), k = Object.keys(d.t).find(function(x) { return sameExercise(x, name); }) || name;
  if (!has(m1) && !has(m2)) delete d.t[k]; else d.t[k] = { m1: has(m1) ? String(m1).trim() : "", m2: has(m2) ? String(m2).trim() : "" };
}
export function addToPlan(p, wk, day, name, after) {
  var d = ensure(p, wk, day);
  d.rm = d.rm.filter(function(x) { return !sameExercise(x.name, name); });
  d.add = d.add.filter(function(x) { return !sameExercise(x.name, name); }).concat([{ name: name, after: !!after }]);
}
export function removeFromPlan(p, wk, day, name, after) {
  var d = ensure(p, wk, day), wasAdded = findName(d.add, name);
  d.add = d.add.filter(function(x) { return !sameExercise(x.name, name); });
  if (!wasAdded) d.rm = d.rm.filter(function(x) { return !sameExercise(x.name, name); }).concat([{ name: name, after: !!after }]);
  var k = Object.keys(d.t).find(function(x) { return sameExercise(x, name); }); if (k) delete d.t[k];
}
/** Undo week wk's add / remove of one exercise. */
export function undoPlan(p, wk, day, name) {
  var d = dayPlan(p, wk, day); if (!d) return;
  d.add = (d.add || []).filter(function(x) { return !sameExercise(x.name, name); });
  d.rm = (d.rm || []).filter(function(x) { return !sameExercise(x.name, name); });
}

/** When a planned week arrives: apply its plan once. newEx(name) makes a new exercise (as + Add Exercise does).
 *  Returns how many changes were made (0 = nothing to save). */
export function applyWeekPlans(p, currentWeek, newEx) {
  var n = 0; if (!p || !p.exercises) return 0;
  Object.keys(p.exercises).forEach(function(day) {   // a "just this week" exercise stops once its week has passed (its log is kept)
    (p.exercises[day] || []).forEach(function(ex) {
      if (ex.planOnlyWk != null && Number(ex.planOnlyWk) < currentWeek) { if (!ex.stopped) { ex.stopped = true; ex.stoppedAt = new Date().toISOString(); } delete ex.planOnlyWk; n++; }
      if (ex.planOutWk != null && Number(ex.planOutWk) < currentWeek) { delete ex.planOutWk; n++; }
    });
  });
  wkKeys(p).forEach(function(w) {
    var wp = p.weekPlans[w]; if (w > currentWeek || wp._applied) return;
    Object.keys(wp).forEach(function(day) {
      if (day.charAt(0) === "_") return; var d = wp[day]; if (!p.exercises[day]) p.exercises[day] = [];
      var list = p.exercises[day];
      (d.add || []).forEach(function(a) {
        if (!reaches(w, currentWeek, a)) return;
        var ex = findName(list, a.name);
        if (!ex) { ex = newEx(a.name); list.push(ex); } else if (ex.stopped) { delete ex.stopped; delete ex.stoppedAt; }
        if (!a.after) ex.planOnlyWk = w; else delete ex.planOnlyWk;
        n++;
      });
      (d.rm || []).forEach(function(r) {
        if (!reaches(w, currentWeek, r)) return; var ex = findName(list, r.name); if (!ex) return;
        if (r.after) { if (!ex.stopped) { ex.stopped = true; ex.stoppedAt = new Date().toISOString(); } } else ex.planOutWk = w;
        n++;
      });
      Object.keys(d.t || {}).forEach(function(name) {
        var ex = findName(list, name), t = d.t[name]; if (!ex || (!has(t.m1) && !has(t.m2))) return;
        ex.next = makeTarget(t.m1, t.m2, "set by you"); ex.next.setWk = w - 1; ex.next.plan = w; ex.next.forWk = w; n++;   /* v2.135.0: for that week's session */
      });
    });
    wp._applied = true; n++;
  });
  return n;
}

/** For the Companion: the person's plan for the coming weeks, one line each ("" when none); `day` limits it to one session day. */
export function planText(p, currentWeek, day, fmt) {
  var lines = [];
  wkKeys(p).forEach(function(w) {
    if (w <= currentWeek) return;
    Object.keys(p.weekPlans[w]).forEach(function(dk) {
      if (dk.charAt(0) === "_" || (day && dk !== day)) return; var d = p.weekPlans[w][dk], bits = [];
      Object.keys(d.t || {}).forEach(function(name) { bits.push(name + " target " + (fmt ? fmt(name, d.t[name]) : [d.t[name].m1, d.t[name].m2].filter(Boolean).join(" × "))); });
      (d.add || []).forEach(function(a) { bits.push("add " + a.name + (a.after ? " (from this week on)" : " (just this week)")); });
      (d.rm || []).forEach(function(r) { bits.push("remove " + r.name + (r.after ? " (from this week on)" : " (just this week)")); });
      if (bits.length) lines.push("Week " + w + " " + dk.charAt(0).toUpperCase() + dk.slice(1) + ": " + bits.join("; "));
    });
  });
  return lines.join("\n");
}
