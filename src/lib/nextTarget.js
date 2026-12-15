// v2.41.0 (Architect night batch 23 Nov, PART 4): ONE next target per exercise —
//   ex.next = { m1, m2, source: "set by you" | "Companion" | "rules", setAt }
// m1 = the first measure (weight in kg, plate number, level…), m2 = the second (reps per set, seconds, minutes). The card
// headline, the Log pre-fill, the pill check and the AI context all read nextTarget(ex). Older exercises are read from
// what they stored (a value the person set, or a Companion target with an explicit number); targets the app worked out
// by itself ("next increment", the next step on a stack) are IGNORED — the card says "Set my next session" instead.
// Nothing stored is deleted or rewritten.
import { measureOf, parseReps, wkNum, skippedWeek, logSetsFrom, latestEntry } from "./exercise.js";

var num = function(v) { var m = /-?\d+(?:[.,]\d+)?/.exec(String(v == null ? "" : v)); var n = m ? parseFloat(m[0].replace(",", ".")) : NaN; return isFinite(n) ? n : 0; };
var firstRep = function(r) { var a = parseReps(r); return a.length ? a[0] : 0; };

/** Legacy entries saved with no weight and no reps at all (e.g. 0 kg 0×3) count as skipped (display only). */
export function isZeroEntry(e) { return !!e && !e.skipped && skippedWeek(e); }
export function isSkippedEntry(e) { return skippedWeek(e); }

/** An explicit weight in a Companion target text ("45–47kg" → 45, "49kg x 10x3" → 49); never from "up from 42kg"/"next increment". */
export function explicitWeight(text) {
  var t = String(text || "").replace(/(?:up\s+)?from\s+\d+(?:\.\d+)?\s*kg/ig, "");
  var range = /(\d+(?:\.\d+)?)\s*(?:–|-|to)\s*(\d+(?:\.\d+)?)\s*kg/i.exec(t); if (range) return num(range[1]);
  var m = /(\d+(?:\.\d+)?)\s*kg/i.exec(t); return m ? num(m[1]) : null;
}
var repsIn = function(text) { var m = /(?:kg|plate\s*\d+)?\s*x\s*(\d+)\s*(?:x|×)\s*\d+/i.exec(String(text || "")) || /(\d+)\s*reps?/i.exec(String(text || "")); return m ? num(m[1]) : 0; };

/* v2.105.0 (E1, Architect 7 Dec 14:50): a target the PERSON set wins over the Companion's — on the card AND the Log
   pre-fill — until a later session is logged. Root cause: accepting a Companion recommendation overwrote ex.next even
   when the person had already used "Set my next session" that week, so only their note ("Wk21: next session 77kg · 10×3
   (set by you)") was left. Their note is read back as the target (a migration at read time; the next accept stores it). */
/** The last logged (not skipped) week, or 0. */
export function lastLoggedWk(ex) { var w = 0; ((ex && ex.prog) || []).forEach(function(p) { if (!skippedWeek(p)) w = Math.max(w, wkNum(p)); }); return w; }
/** Pure: "77kg · 10×3", "Plate 8 · 12×3", "10×3", "30 min · 5 km", "77 kg" → { m1, m2 } (or null). */
export function parseHeadline(head) {
  var o = { m1: "", m2: "" }, any = false;
  String(head || "").split(/\s*·\s*/).forEach(function(part) {
    var x = part.trim(), m;
    if ((m = /^(\d+(?:\.\d+)?)\s*kg$/i.exec(x)) || (m = /^Plate\s*(\d+(?:\.\d+)?)$/i.exec(x)) || (m = /^(\d+(?:\.\d+)?)\s*min$/i.exec(x))) { o.m1 = m[1]; any = true; }
    else if ((m = /^(\d+)\s*[×x]\s*\d+$/i.exec(x)) || (m = /^(\d+(?:\.\d+)?)\s*km$/i.exec(x))) { o.m2 = m[1]; any = true; }
  });
  return any ? o : null;
}
/** The person's own target from their note ("WkN: next session … (set by you)"), if it is still for a coming session. */
export function userNoteTarget(ex) {
  if (!ex || !ex.notes) return null;
  var re = /Wk(\d+):\s*next\s+(?:session|weight|plate)\s+([^;]+?)\s*\(set by you\)/ig, m, best = null;
  while ((m = re.exec(String(ex.notes)))) { var wk = parseInt(m[1], 10); if (!best || wk >= best.wk) best = { wk: wk, head: m[2] }; }
  if (!best || best.wk < lastLoggedWk(ex)) return null;
  var p = parseHeadline(best.head); if (!p) return null;
  return { m1: p.m1, m2: p.m2, source: "set by you", setAt: "Wk" + best.wk, setWk: best.wk, fromNote: true };
}
/** A person-set target that hasn't been used yet (set in or after the last logged week). */
export function userTargetPending(ex, t) {
  t = t || nextTarget(ex);
  if (!t || t.source !== "set by you") return false;
  var wk = t.setWk != null ? Number(t.setWk) : (/^Wk(\d+)/.exec(String(t.setAt || "")) || [])[1];
  if (wk != null && wk !== "") return Number(wk) >= lastLoggedWk(ex);
  return !!userNoteTarget(ex);
}

/* v2.135.0 (Architect 14 Dec 21:25 L1b / 21:35, JC's exact rule — Bronze and Silver alike): a target is for ONE session.
   It counts from Accept (Companion feedback), the person's own Set, or their Plan for a week (L3), and only until a session
   is logged in or after the week it is for. Then it is used up: no carried-forward or guessed target. `forWk` = the week
   it is for (stamped from v2.135.0); older targets: the week they were set (setWk, "WkN", or the date), +1 when that week
   was already logged (Accept follows a log) unless that log was made against this very target (its `tg`). */
var WEEK_MS = 7 * 24 * 60 * 60 * 1000;
export function weekOfDate(d) { var t = new Date(d); if (isNaN(t)) return 0; return Math.floor((t - new Date(2026, 6, 19)) / WEEK_MS) + 1; }
var sameT = function(a, b) { return !!a && !!b && String(a.m1 == null ? "" : a.m1) === String(b.m1 == null ? "" : b.m1) && String(a.m2 == null ? "" : a.m2) === String(b.m2 == null ? "" : b.m2); };
export function targetForWk(ex, t) {
  if (!t) return 0;
  if (t.forWk != null && t.forWk !== "") return Number(t.forWk) || 0;
  if (t.plan != null) return Number(t.plan) || 0;
  var s = t.setWk != null && t.setWk !== "" ? Number(t.setWk) : 0;
  if (!s) { var m = /^Wk(\d+)/.exec(String(t.setAt || "")); s = m ? Number(m[1]) : weekOfDate(t.setAt); }
  if (!s) return 0;
  var e = ((ex && ex.prog) || []).find(function(p) { return wkNum(p) === s && !skippedWeek(p); });
  return e && !(e.tg && sameT(e.tg, t)) ? s + 1 : s;
}
/** Not used up yet: no session logged in or after the week it is for. */
export function targetPending(ex, t) {
  var f = targetForWk(ex, t); if (!f) return false;
  return !((ex && ex.prog) || []).some(function(p) { return !skippedWeek(p) && wkNum(p) >= f; });
}
/** Stamp a target just accepted or set with the week it is for: the session after the last one logged. */
export function stampNext(ex) { if (ex && ex.next && (ex.next.forWk == null || ex.next.forWk === "")) ex.next.forWk = lastLoggedWk(ex) + 1; return ex; }
/** The target a given week's session is (or was) logged against: that week's stored `tg`, else the target for it. */
export function targetForWeek(ex, wk) {
  var n = Number(wk), e = ((ex && ex.prog) || []).find(function(p) { return wkNum(p) === n && !skippedWeek(p); });
  if (e && e.tg) return e.tg;
  var t = withWeight(ex, rawTarget(ex)), f = targetForWk(ex, t); if (!t || !f || f > n) return null;
  var used = ((ex && ex.prog) || []).filter(function(p) { return !skippedWeek(p) && wkNum(p) >= f; }).map(wkNum);
  return !used.length || Math.min.apply(null, used) === n ? t : null;
}

/** The next target, or null. */
/** v2.129.3 (K2, Architect 13 Dec 22:00): a weights (kg / plate) target always has its weight — a reps-only target keeps the
 *  last logged weight (stored targets written before v2.129.3, a reps-only note). `wFilled` marks it, so the Log form still
 *  pre-fills each set's own last weight. The stored target is never changed here. */
export function lastWeight(ex) {
  var e = latestEntry(ex && ex.prog); if (!e) return "";
  var s0 = Array.isArray(e.sets) && e.sets[0] ? e.sets[0].w : e.w;
  var m = /\d+(?:[.,]\d+)?/.exec(String(s0 == null ? "" : s0)); return m && parseFloat(m[0].replace(",", ".")) > 0 ? m[0].replace(",", ".") : "";
}
export function nextTarget(ex) {
  var t = rawTarget(ex); if (!t) return t;
  if (!targetPending(ex, t)) return null;   // v2.135.0: used up by a logged session (JC's rule 3)
  return withWeight(ex, t);
}
function withWeight(ex, t) {
  if (!t) return t;
  var u = measureOf(ex).unit, blank = function(v) { return v === "" || v == null; };
  if ((u === "kg" || u === "plate") && blank(t.m1) && !blank(t.m2)) { var lw = lastWeight(ex); if (lw) return Object.assign({}, t, { m1: lw, wFilled: true }); }
  return t;
}
function rawTarget(ex) {
  if (!ex) return null;
  if (ex.next && (String(ex.next.m1 || "") !== "" || String(ex.next.m2 || "") !== "")) {
    if (ex.next.source !== "set by you") { var un = userNoteTarget(ex); if (un) return un; }   // v2.105.0 (E1): the person's wins
    return ex.next;
  }
  var un0 = userNoteTarget(ex); if (un0) return un0;
  var u = measureOf(ex).unit, weighted = u === "kg" || u === "plate";
  if (ex.progressionValue != null && ex.progressionSetWk) {   // v2.20.x "Set" on the card: set by the person
    return weighted ? { m1: String(num(ex.progressionValue)), m2: String(firstRep(ex.reps) || ""), source: "set by you", setAt: "Wk" + ex.progressionSetWk, legacy: true }
      : u === "minutes" ? { m1: String(num(ex.progressionValue)), m2: "", source: "set by you", setAt: "Wk" + ex.progressionSetWk, legacy: true }   // v2.43.0: duration is the first measure, as in the Log form
      : { m1: "", m2: String(num(ex.progressionValue)), source: "set by you", setAt: "Wk" + ex.progressionSetWk, legacy: true };
  }
  // an older stored target counts only if the person typed it (the app's own stack weights look the same once stored, e.g.
  // "32kg x 12x3", so they can't be told apart: everything not set by the person is ignored — brief P4b)
  if (ex.target && ex._userOverride) {
    var w = weighted ? explicitWeight(ex.target) : null;
    if (weighted && w) return { m1: String(w), m2: String(repsIn(ex.target) || firstRep(ex.reps) || ""), source: "set by you", setAt: "", legacy: true };
    if (u === "minutes" && /\d/.test(String(ex.target))) return { m1: String(num(ex.target)), m2: "", source: "set by you", setAt: "", legacy: true };
    if (!weighted && /\d/.test(String(ex.target))) return { m1: "", m2: String(firstRep(ex.target) || num(ex.target)), source: "set by you", setAt: "", legacy: true };
  }
  return null;
}
/** True when an older target was worked out by the app (not the person, no explicit number): ignored; "Set my next session". */
export function autoDerivedTarget(ex) {
  if (!ex || nextTarget(ex)) return false;
  return !!(ex.target && String(ex.target).trim()) || ex.status === "ready to move";
}

/** The card headline from the target (else null → the card shows the last logged values as before). */
export function targetHeadline(ex) {
  var t = nextTarget(ex); if (!t) return null;
  var u = measureOf(ex).unit, sets = parseInt(ex.sets, 10) || 3;
  var a = t.m1 !== "" && t.m1 != null ? (u === "plate" ? "Plate " + t.m1 : u === "kg" ? t.m1 + "kg" : u === "minutes" ? t.m1 + " min" : t.m1) : "";
  var b = t.m2 !== "" && t.m2 != null ? (u === "minutes" ? t.m2 + " km" : t.m2 + "×" + sets) : "";
  return [a, b].filter(Boolean).join(" · ");
}
/** What the Log form pre-fills from the target: { w, r, source } — a blank measure falls back to the last entry. */
export function prefillFrom(ex, last) {
  var t = nextTarget(ex); if (!t) return null;
  var lw = last ? String(last.w || "").replace(/kg$/i, "").replace(/^Plate\s*/i, "") : "", lr = last ? String(firstRep(last.r) || "") : "";
  return { w: t.m1 !== "" && t.m1 != null && !t.wFilled ? String(t.m1) : lw, r: t.m2 !== "" && t.m2 != null ? String(t.m2) : lr, source: t.source };
}
/** v2.105.0 (E1): the Log form's sets from the target — each set gets the target's measure where it has one, else LAST
 *  SESSION'S value for that set (a reps-only Companion target keeps each set's last weight). Null without a target. */
export function prefillSets(ex, last, n) {
  var t = nextTarget(ex); if (!t) return null;
  var per = last ? logSetsFrom(last, n || 3) : [];
  var lw = last ? String(last.w || "").replace(/kg$/i, "").replace(/^Plate\s*/i, "") : "", lr = last ? String(firstRep(last.r) || "") : "";
  var has = function(v) { return v !== "" && v != null; };
  var out = [];
  for (var i = 0; i < Math.max(n || 3, 3); i++) { var p = per[i] || {}; out.push({ w: has(t.m1) && !t.wFilled ? String(t.m1) : String(p.w || lw || ""), r: has(t.m2) ? String(t.m2) : String(p.r || lr || "") }); }
  return out;
}
/** A new target written by the app (Companion accept, Set my next session). */
export function makeTarget(m1, m2, source, when) { return { m1: m1 == null ? "" : String(m1), m2: m2 == null ? "" : String(m2), source: source, setAt: when || new Date().toISOString() }; }

/** For the AI: what was LOGGED (last weeks, never targets) and the NEXT TARGET (not done yet), per session day. */
export function aiExerciseContext(ex, weeks) {
  var logged = (ex.prog || []).slice().sort(function(a, b) { return wkNum(a) - wkNum(b); }).slice(-(weeks || 8)).map(function(p) {
    if (isSkippedEntry(p)) return "Wk" + p.wk + ": SKIPPED" + (p.note ? " (why: " + p.note + ")" : "");
    var q = p.fullRange || p.goodForm ? " [range " + (p.fullRange === "good" ? "Good" : "Working towards") + ", form " + (p.goodForm === "good" ? "Good" : "Working towards") + "]" : "";
    if (p.effort) q = " [felt " + ({ easy: "Easy", right: "About right", hard: "Very hard" }[p.effort] || p.effort) + (p.goodForm ? ", form " + (p.goodForm === "good" ? "Good" : "Working towards") : "") + "]";   // v2.47.0: cardio
    return "Wk" + p.wk + ": " + (p.w || "") + " " + (p.r || "") + q + (p.note ? " (" + p.note + ")" : "");
  });
  var t = nextTarget(ex);
  return "LOGGED (done): " + (logged.join("; ") || "nothing yet") + " | NEXT TARGET (not done yet): " + (t ? (targetHeadline(ex) + " (" + t.source + ")") : "none set");
}
