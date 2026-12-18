// v2.143.0 — X1–X5 (Architect 17 Dec 09:25, JC design): "My Companion Generate Exercises" (v2.144.0 Y7: Gold and up).
// The pure part: what is sent to the Companion, how its answer is read, and the code checks that back up the prompt
// (never an exercise the person already does or one already shown; only equipment they have; at most 3 a batch).
// Only THIS person's own data is used; medication is never sent or discussed.
import { sameExercise, getExerciseTypeConfig } from "./exercise.js";
import { aiExerciseContext } from "./nextTarget.js";
import { EXERCISE_TYPES } from "../constants/exercise.js";

export var GEN_DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
export var DAY_LABEL = { sunday: "Sun", monday: "Mon", tuesday: "Tue", wednesday: "Wed", thursday: "Thu", friday: "Fri", saturday: "Sat" };
var TYPES = Object.keys(EXERCISE_TYPES);

/** Every exercise name the person has, on any day (stopped ones too). */
export function existingNames(p) {
  var out = [];
  Object.keys((p && p.exercises) || {}).forEach(function(d) { ((p.exercises[d]) || []).forEach(function(ex) { if (ex && ex.name) out.push(ex.name); }); });
  return out;
}
var has = function(list, name) { return (list || []).some(function(n) { return sameExercise(n, name); }); };

/** The person's equipment, in their own words (profile + set-up answers). */
export function equipmentText(p) {
  return [(p && p.profile && p.profile.equipment) || "", (p && p.onboarding && p.onboarding.equipment) || ""].filter(Boolean).join("; ");
}
/** v2.145.0 (Y1): the ONE equipment value the generator shows and edits — My Profile → Lifestyle → "Equipment available"
 *  (onboarding.equipment); an older profile.equipment is only a fallback for the pre-fill. */
export function profileEquipment(p) {
  return String((p && p.onboarding && p.onboarding.equipment) || (p && p.profile && p.profile.equipment) || "").trim();
}
/** v2.145.0 (Y2): Focus → the exercise types it allows (Both = any). */
export var FOCUS_TYPES = { Cardio: ["cardio", "walking", "sports"], Resistance: ["weights", "bodyweight", "timed_hold"] };
export function focusOk(type, focus) { return !FOCUS_TYPES[focus] || FOCUS_TYPES[focus].indexOf(type) >= 0; }
var focusLine = function(f) {
  return FOCUS_TYPES[f] ? f + " — suggest ONLY these exercise types: " + FOCUS_TYPES[f].join(", ") + "." : "Both — cardio or resistance, whatever suits them best.";
};
var equipLine = function(e) { return !e ? "none listed — bodyweight only" : /^none$/i.test(e) ? "None (bodyweight only)" : e; };
var GENERIC = { a: 1, an: 1, the: 1, of: 1, set: 1, pair: 1, adjustable: 1, light: 1, heavy: 1, and: 1, or: 1, with: 1 };
var words = function(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean).map(function(w) { return w.length > 3 && /s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w; }); };
var NONE = /^(none|no equipment|bodyweight|body weight|floor|mat|exercise mat|chair|wall|step|stairs)$/i;
/** Code check: can the person do it with what they have? (every equipment item's words are in their equipment text;
 *  "none", bodyweight, a mat, chair, wall or step always pass; a listed gym passes everything) */
export function equipmentOk(needs, eqText) {
  if (/\bgym\b/i.test(eqText || "")) return true;   // a gym (membership or home gym): the prompt alone decides
  var have = words(eqText);
  return (needs || []).every(function(item) {
    var t = String(item || "").trim(); if (!t || NONE.test(t)) return true;
    var w = words(t).filter(function(x) { return !GENERIC[x]; });
    return w.length > 0 && w.every(function(x) { return have.indexOf(x) >= 0; });
  });
}

/** This person's exercises, per day, with recent logs, notes and the next target (for the prompt). */
export function exercisesText(p) {
  var lines = [];
  Object.keys((p && p.exercises) || {}).forEach(function(d) {
    (p.exercises[d] || []).forEach(function(ex) {
      if (!ex || !ex.name) return;
      lines.push("- " + d + ": " + ex.name + " (" + (ex.exType || "weights") + ")" + (ex.stopped ? " [stopped]" : "") + " — " + aiExerciseContext(ex, 4) + (ex.notes ? " | their notes: " + String(ex.notes).slice(0, 160) : ""));
    });
  });
  return lines.join("\n") || "(no exercises yet)";
}

var RULES = "RULES (all must hold):\n" +
  "- Only exercises the person can do with THEIR equipment (listed above; if none is listed, bodyweight only). List the equipment each one needs in \"equipment\", using the person's own words for it (empty list for none).\n" +
  "- Never an exercise they already do (any day, listed above) and never one in ALREADY SHOWN.\n" +
  "- Respect injuries, limitations, health conditions and every pain note in their logs and notes (for example wrist pain → neutral grip or cable; back pain → supported positions). Choose the gentler option when unsure.\n" +
  "- Conservative starting values for this person.\n" +
  "- No medical advice. Never mention medication, supplements or doses.\n" +
  "- UK English, warm and brief.";
var FORMAT = "{\"name\":\"exercise name\",\"works\":\"muscles / what it works (short)\",\"why\":\"why it suits them (one short sentence)\",\"exerciseType\":\"one of " + TYPES.join(", ") + "\",\"sets\":3,\"metric1\":0,\"metric2\":10,\"repRange\":\"e.g. 8–12 reps\",\"progression\":\"progression rule (one sentence)\",\"notes\":\"form / set-up notes\",\"equipment\":[\"…\"]}";
var METRICS = "metric1 and metric2 are PLAIN NUMBERS: metric1 = kg for weights, seconds for holds/stretches, minutes for cardio/walking/sports, 0 if none; metric2 = reps per set for weights/bodyweight, seconds for holds/stretches, km for cardio/walking, 0 if none.";

/** The batch prompt (EXGEN_BATCH). ctx = { profile, onboarding, goals, cross, exercises, equipment, existing, shown, day } */
export function batchPrompt(ctx) {
  return "EXGEN_BATCH\nYou are the person's Companion. Suggest up to 3 NEW exercises for them to add (they pressed the button on " + (ctx.day || "a day") + "'s session).\n\n" +
    "THEIR PROFILE: " + (ctx.profile || "") + (ctx.onboarding || "") + (ctx.goals ? "\n" + ctx.goals : "") +
    "\n\nTHEIR EQUIPMENT: " + equipLine(ctx.equipment) +
    "\n\nFOCUS: " + focusLine(ctx.focus) +
    "\n\nWHAT THEY DO NOW (every day):\n" + (ctx.exercises || "") +
    "\n\nALREADY SHOWN in this session (never repeat): " + ((ctx.shown || []).join(", ") || "none") +
    (ctx.cross || "") +
    "\n\n" + RULES + "\n- Each batch is less suitable than the last. If you can't find 3 good fits, return fewer (even none) and say why in \"note\" — never pad with poor fits.\n\n" +
    METRICS + "\nReturn ONLY JSON: {\"recommendations\":[" + FORMAT + "],\"note\":\"\"}";
}

/** The chat prompt (EXGEN_CHAT, system part): same data; a settled exercise comes back as "proposal". */
export function chatSystem(ctx) {
  return "EXGEN_CHAT\nYou are the person's Companion, helping them choose a new exercise to add and its starting values, in a short chat.\n\n" +
    "THEIR PROFILE: " + (ctx.profile || "") + (ctx.onboarding || "") + (ctx.goals ? "\n" + ctx.goals : "") +
    "\n\nTHEIR EQUIPMENT: " + equipLine(ctx.equipment) +
    "\n\nFOCUS: " + focusLine(ctx.focus) +
    "\n\nWHAT THEY DO NOW (every day):\n" + (ctx.exercises || "") + (ctx.cross || "") +
    "\n\n" + RULES + "\n\nWhen you and the person have settled on ONE exercise (and its starting values and days), include it as \"proposal\"; otherwise \"proposal\": null. Days are lower-case weekday names.\n" +
    METRICS + "\nReturn ONLY JSON: {\"reply\":\"your message to them\",\"proposal\":null or " + FORMAT.replace(/\}$/, ",\"days\":[\"monday\"]}") + "}";
}

var json = function(text) { var t = String(text || "").replace(/```json|```/g, "").trim(); var a = t.indexOf("{"), b = t.lastIndexOf("}"); return JSON.parse(a >= 0 ? t.slice(a, b + 1) : t); };
var num = function(v) { var m = /-?\d+(?:\.\d+)?/.exec(String(v == null ? "" : v)); return m ? m[0] : ""; };
/** One recommendation, tidied: a known type, numbers only in the measures. */
export function tidyRec(r) {
  if (!r || !r.name) return null;
  var type = TYPES.indexOf(r.exerciseType) >= 0 ? r.exerciseType : "weights", tc = getExerciseTypeConfig(type);
  var sets = parseInt(r.sets, 10); if (!(sets > 0 && sets <= 10)) sets = tc.defaultSets;
  return { name: String(r.name).trim(), works: String(r.works || ""), why: String(r.why || ""), type: type, sets: sets,
    m1: tc.metric1 === "none" ? "" : num(r.metric1), m2: tc.metric2 === "none" ? "" : num(r.metric2),
    repRange: String(r.repRange || ""), progression: String(r.progression || ""), notes: String(r.notes || ""),
    equipment: Array.isArray(r.equipment) ? r.equipment.map(String) : [],
    days: Array.isArray(r.days) ? r.days.map(function(d) { return String(d).toLowerCase(); }).filter(function(d) { return GEN_DAYS.indexOf(d) >= 0; }) : null };
}
/** Read a batch answer → { recs, note } (never throws; a bad answer = no recs). */
export function parseBatch(text) {
  try { var o = json(text); return { recs: (o.recommendations || []).map(tidyRec).filter(Boolean), note: String(o.note || "") }; }
  catch (e) { return { recs: [], note: "", bad: true }; }
}
/** Read a chat answer → { reply, proposal } (a plain-text answer is the reply). */
export function parseChat(text) {
  try { var o = json(text); return { reply: String(o.reply || ""), proposal: o.proposal ? tidyRec(o.proposal) : null }; }
  catch (e) { return { reply: String(text || ""), proposal: null }; }
}
/** The code check behind the prompt: drop what they already do, what was shown, what needs equipment they don't have;
 *  at most `max` (3 for a batch). Returns { keep, dropped: [{ name, why }] }. */
export function checkRecs(recs, opts) {
  var keep = [], dropped = [], seen = [].concat(opts.shown || []);
  (recs || []).forEach(function(r) {
    var why = has(opts.existing, r.name) ? "already in your plan" : has(seen, r.name) ? "already shown" : !equipmentOk(r.equipment, opts.equipment) ? "needs equipment you haven't listed" : !focusOk(r.type, opts.focus) ? "not your focus (" + opts.focus + ")" : keep.length >= (opts.max || 3) ? "more than " + (opts.max || 3) : "";
    if (why) dropped.push({ name: r.name, why: why }); else { keep.push(r); seen.push(r.name); }
  });
  return { keep: keep, dropped: dropped };
}

/** The Add form for a recommendation: its values, the day the button was pressed ticked (or the proposal's days). */
export function addFormFor(rec, day) {
  return { name: rec.name, type: rec.type, sets: rec.sets, m1: rec.m1, m2: rec.m2,
    progression: [rec.repRange, rec.progression].filter(Boolean).join(". "), notes: rec.notes || "",
    days: rec.days && rec.days.length ? rec.days.slice() : [day] };
}
/** Pure: add the exercise to each ticked day (skipping a day that already has it). The first target = the starting values,
 *  for this week, so the card shows "Set for this session". Returns the days it was added to. */
export function addToDays(p, form, wk, makeTarget) {
  var tc = getExerciseTypeConfig(form.type), added = [];
  var m1Val = tc.metric1 === "none" ? (form.type === "bodyweight" || form.type === "timed_hold" || form.type === "stretching" ? "BW" : "") : String(form.m1 || "");
  var sets = parseInt(form.sets, 10) || tc.defaultSets;
  var reps = sets > 1 ? String(form.m2 || "") + "x" + sets : String(form.m2 || "");
  p.exercises = p.exercises || {};
  (form.days || []).forEach(function(d) {
    var list = p.exercises[d] = p.exercises[d] || [];
    if (list.some(function(ex) { return sameExercise(ex.name, form.name); })) return;
    var ex = { name: form.name, exType: form.type, current: m1Val, reps: reps, status: "building", prog: [], progressionNotes: form.progression || "", notes: form.notes || "", sets: sets, exerciseGuide: "", prePostGuide: "", addedBy: "generator" };
    if (String(form.m1 || "") !== "" || String(form.m2 || "") !== "") ex.next = Object.assign(makeTarget(form.m1, form.m2, "Companion"), { forWk: wk });
    list.push(ex); added.push(d);
  });
  return added;
}
