// The "Look around" demo snapshot — ONE person ("Alex"), read-only, bundled into the app.
//   node scripts/make-lookaround.mjs
//       → src/data/lookAround.json from SYNTHETIC data (scripts/make-fixture.mjs). This is the ONLY snapshot committed.
//   LA_REAL=1 LA_SRC=<decrypted backup> LA_OUT=<file outside the repo> node scripts/make-lookaround.mjs
//       → the snapshot from the real data. Run ONLY by .github/workflows/demo-snapshot.yml (Architect 1 Dec 09:05 D1):
//         it writes to the private vault, never this repo; the log shows counts only.
// v2.74.1 (Architect 1 Dec 09:05 D2/D3): a WHITELIST — anything not listed below is dropped, so new fields stay out by default.
//   Kept: exercise (sets, weights, reps, status, targets), eating (selections + numbers), body / weight / measurements,
//         steps, goal and the Companion's numeric targets and pills.
//   Dropped: ALL of My Health (medicines, bloods, vitals, HRT, symptoms, health notes, attachments, onboarding answers),
//         Becks and every household / account / key record, and ALL free text. Free text the screens expect (exercise
//         comments, session notes, pill reasons) is replaced with the hand-written demo lines below; user-typed food names
//         become a generic name of the same category; exercise names not in the app's own list become "Exercise N".
import fs from "node:fs";
import path from "node:path";
import { makeFixture } from "./make-fixture.mjs";
import { EXERCISE_DATABASE } from "../src/constants/exercise.js";

const PERSON = "jc";
export const DEMO_LINES = ["Felt strong today", "Swapped to cable row", "Good form throughout", "Last set was hard",
  "Shorter rest between sets", "Easy today, could go heavier", "Kept the same weight", "Slight ache, took it steady",
  "Busy gym, did it at home", "Best session this month"];
const KNOWN_EX = new Set(EXERCISE_DATABASE.map((e) => e.name));
const CATS = { custom_breakfasts: "Breakfast", custom_lunches: "Lunch", custom_meals: "Dinner", custom_snacks: "Snack", custom_drinks: "Drink", custom_desserts: "Dessert" };
// Short fixed-vocabulary strings that are safe to keep (no free text): status words, slots, units, ratings, ids.
const ENUM = /^(status|newStatus|icon|sex|slot|weekday|day|rating|ragFreq|band|parentBand|source|tracked|unit|type|itemType|freq|phase|primaryGoal|id|parentId|goal|bodyType|fibreType|activityLevel|colour)$/;
const SAFE = /^([\d/x×.,: +-]{1,40}|\d{4}-\d\d-\d\d([T ][\d:.]+Z?)?|-?[\d.]+\s?(kg|g|mg|cm|mm|%|kcal|ml|l|lb|km|min|sec|s|bpm)?|BW|[a-z]{1,3}_[\w-]{1,40}|[A-Z]{2,8})$/;

let demoI = 0;
const demo = () => DEMO_LINES[demoI++ % DEMO_LINES.length];
/** Numbers, booleans, dates/amounts and fixed-vocabulary fields only. Every other string is dropped. */
export function clean(v, key) {
  if (typeof v === "number" || typeof v === "boolean" || v === null) return v;
  if (typeof v === "string") return (ENUM.test(key || "") && v.length <= 40) || SAFE.test(v.trim()) ? v : undefined;
  if (Array.isArray(v)) return v.map((x) => clean(x, key)).filter((x) => x !== undefined);
  if (v && typeof v === "object") { const o = {}; for (const k of Object.keys(v)) { const c = clean(v[k], k); if (c !== undefined) o[k] = c; } return o; }
  return undefined;
}
const parse = (v) => { if (typeof v === "string" && /^[[{]/.test(v)) { try { return JSON.parse(v); } catch (e) { /* plain */ } } return v; };

export function scrub(flat) {
  demoI = 0;
  const out = {}, dropped = new Set(), exNames = new Map(), foodNames = new Map();
  const exName = (n) => { if (KNOWN_EX.has(n)) return n; if (!exNames.has(n)) exNames.set(n, "Exercise " + (exNames.size + 1)); return exNames.get(n); };
  // Food lists: user-typed names → "<Category> N"; ingredients/descriptions (free text) dropped.
  for (const [k, cat] of Object.entries(CATS)) {
    const list = parse(flat[k]); if (!Array.isArray(list)) continue;
    out[k] = JSON.stringify(list.map((it, i) => { const c = clean(it); c.name = cat + " " + (i + 1); if (it && it.id) foodNames.set(it.id, c.name); return c; }));
  }
  // The person record: whitelisted fields only.
  const dash = parse(flat["dashboard:data"]) || {}, p = dash[PERSON] || {}, q = {};
  q.profile = { name: "Alex", ...clean({ age: (p.profile || {}).age, sex: (p.profile || {}).sex, height: (p.profile || {}).height, activityLevel: (p.profile || {}).activityLevel }) };
  for (const f of ["body", "measurements", "weighIns", "steps", "goal", "generatedTargets"]) if (p[f] !== undefined) q[f] = clean(p[f], f);
  if (p.profileAssessment && p.profileAssessment.targets) q.profileAssessment = { targets: clean(p.profileAssessment.targets) };
  if (p.exercises) {
    q.exercises = {};
    for (const [day, list] of Object.entries(p.exercises)) q.exercises[day] = (list || []).map((e) => {
      const c = clean({ current: e.current, reps: e.reps, status: e.status, target: e.target, sets: e.sets, type: e.type });
      c.name = exName(e.name);
      c.prog = (e.prog || []).map((s) => { const cs = clean(s); if (s && typeof s.note === "string" && s.note.trim()) cs.note = demo(); return cs; });
      return c;
    });
  }
  for (const f of Object.keys(p)) if (!(f in q)) dropped.add("person." + f);
  out["dashboard:data"] = JSON.stringify({ config: clean(dash.config || {}), [PERSON]: q });
  // Other keys: only these, and only Alex's.
  for (const k of Object.keys(flat)) {
    if (k === "dashboard:data" || CATS[k]) continue;
    const v = parse(flat[k]);
    let m;
    if ((m = /^comment:jc:(.+):(\d+)$/.exec(k))) out["comment:jc:" + exName(m[1]) + ":" + m[2]] = demo();
    else if (/^eat_children:jc:/.test(k) && v && typeof v === "object") {
      const ch = {};
      for (const [id, c] of Object.entries(v.children || {})) {
        const cc = clean({ parentId: c.parentId, date: c.date, weekday: c.weekday, slot: c.slot, portion: c.portion && { factor: c.portion.factor }, nutrition: c.nutrition, rating: c.rating, ragFreq: c.ragFreq, band: c.band, parentBand: c.parentBand, source: c.source });
        cc.snapshot = { ...clean(c.snapshot || {}), name: foodNames.get(c.parentId) || "Food item" };
        ch[id] = cc;
      }
      out[k] = JSON.stringify({ v: v.v || 1, children: ch, empty: clean(v.empty || [], "id") || [], notes: {} });
    }
    else if (/^mealplan:[\d-]+:jc$/.test(k) && v && typeof v === "object") out[k] = JSON.stringify(clean(v));
    else if (/^session_fb_jc_/.test(k) && v && typeof v === "object") {
      out[k] = JSON.stringify({ ...clean({ _generatedAt: v._generatedAt }), exercises: (v.exercises || []).map((e) => ({ ...clean({ icon: e.icon, newStatus: e.newStatus }), name: exName(e.name), verdict: demo() })), summary: demo(), nextSession: demo() });
    }
    else if (k === "generated_targets_jc" && v) out[k] = JSON.stringify(clean({ nutrition: v.nutrition, bodyComp: v.bodyComp }));
    else if (k === "user_colour_jc" || k === "meal_defaults") out[k] = typeof flat[k] === "string" && k === "user_colour_jc" ? flat[k] : JSON.stringify(clean(k === "meal_defaults" ? { [PERSON]: (v || {})[PERSON] || {} } : v));
    else dropped.add(k.replace(/:.*$/, ":*").replace(/_(jc|becks)(_.*)?$/, "_*"));
  }
  return { out, dropped: [...dropped].sort() };
}

export function counts(out) {
  const d = JSON.parse(out["dashboard:data"]), p = d[PERSON] || {};
  const ex = Object.values(p.exercises || {}).flat();
  const strings = []; const walk = (v) => { if (typeof v === "string") { const j = parse(v); if (j !== v) return walk(j); strings.push(v); } else if (v && typeof v === "object") Object.values(v).forEach(walk); };
  walk(out);
  const longest = strings.filter((s) => !DEMO_LINES.includes(s)).reduce((n, s) => Math.max(n, s.length), 0);
  return { keys: Object.keys(out).length, people: Object.keys(d).filter((k) => k !== "config").length, exercises: ex.length,
    sessionLogs: ex.reduce((n, e) => n + (e.prog || []).length, 0), eatWeeks: Object.keys(out).filter((k) => k.startsWith("eat_children:")).length,
    comments: Object.keys(out).filter((k) => k.startsWith("comment:")).length, bodySeries: Object.keys(p.body || {}).length,
    healthFields: ["meds", "bloods", "vitals", "hrt", "symptoms", "healthLog", "healthNotes", "attachments"].filter((f) => f in p).length,
    longestNonDemoString: longest, bytes: Buffer.byteLength(JSON.stringify(out)) };
}

if (process.argv[1] && /make-lookaround\.mjs$/.test(process.argv[1])) {
  if (process.env.LA_REAL === "1") {
    const src = process.env.LA_SRC, dest = process.env.LA_OUT;
    if (!src || !fs.existsSync(src) || !dest) { console.log("LA_SRC (the decrypted backup) and LA_OUT are needed. Nothing written."); process.exit(1); }
    if (path.resolve(dest).startsWith(path.resolve(".") + path.sep)) { console.log("Refused: the real snapshot must be written OUTSIDE this repo."); process.exit(1); }
    const raw = JSON.parse(fs.readFileSync(src, "utf8"));
    const { out, dropped } = scrub(raw.data || raw), c = counts(out);
    if (c.people !== 1 || c.healthFields !== 0) { console.log("Refused: the snapshot must hold one person and no health fields. Nothing written."); process.exit(1); }
    fs.writeFileSync(dest, JSON.stringify(out));
    console.log(JSON.stringify({ counts: c, droppedFieldNames: dropped }, null, 1));   // counts and field NAMES only, never values
  } else {
    const { out } = scrub(makeFixture());
    fs.writeFileSync("src/data/lookAround.json", JSON.stringify(out));
    console.log("Synthetic Look around snapshot: " + JSON.stringify(counts(out)));
  }
}
