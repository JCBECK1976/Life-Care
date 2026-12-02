// The "Look around" demo snapshot — ONE person ("Alex"), read-only, bundled into the app.
//   node scripts/make-lookaround.mjs
//       → src/data/lookAround.json from SYNTHETIC data (scripts/make-fixture.mjs). This is the ONLY snapshot committed.
//   LA_REAL=1 LA_SRC=<decrypted backup> LA_OUT=<file outside the repo> [LA_REPLACE=<replacements.json>] [LA_FLAGS=<flags.json>]
//       → the snapshot from the real data. Run ONLY by .github/workflows/demo-snapshot.yml: it writes to the private vault,
//         never this repo; the log shows counts only (never values, never the flagged words).
// v2.83.0 (F9, JC 1 Dec, Architect 23:45): KEEP EVERYTHING REAL EXCEPT PERSONAL IDENTIFIERS.
//   Kept (JC's person "jc" only): exercise, eating, body, measurements, steps, goals, targets, and ALL of My Health
//     (readings, bloods, medicines, HRT as recorded), plus free text (notes, comments, Companion feedback) with targeted
//     replacements: JC → Alex, Becks / Rebecca → partner, the surname removed, and the private list (LA_REPLACE: the
//     children's names → "my son", employer, town and places → generic). That list lives in the VAULT, never in this
//     public repo. Any capitalised word left mid-sentence is written to LA_FLAGS (the vault) for the Architect's review.
//   Still dropped: Becks's own data (her person record and every key of hers), account / email / uid / API keys and every
//     household or security record, date of birth, photos and attachments.
//   Refused (nothing written): more than one person, an email address or an API key left, "Becks"/"Rebecca" left.
import fs from "node:fs";
import path from "node:path";
import { makeFixture } from "./make-fixture.mjs";
import { EXERCISE_DATABASE } from "../src/constants/exercise.js";
import { pickDemoWeek } from "../src/lib/demoWeek.js";

const PERSON = "jc";
// Identifiers that are already public in this repo (the footer, the brief). Everything else private comes from LA_REPLACE.
export const DEFAULT_REPLACE = [["Jan-Christian", "Alex"], ["JC", "Alex"], ["Rebecca", "partner"], ["Becks", "partner"], ["Beck", "partner"], ["Zaluski", ""]];
// Keys never kept (whole key), whatever they hold.
const DROP_KEY = /(api_?key|token|secret|password|security|account|auth|backup|platform|household|invite|member|pilot|tracker|admin|device|session_id|rag_health_hash)/i;
const BECKS_KEY = /(^|[:_])becks?($|[:_])/i;
// Fields never kept, at any depth: identifiers, date of birth, photos and attachments.
const DROP_FIELD = /^(email|emails|uid|userId|accountId|dob|dateOfBirth|birthDate|birthday|born|photo|photos|photoUrl|image|images|imageUrl|attachments|attachment|avatar|picture|phone|mobile|address|postcode|postCode|nhs|nhsNumber|gpName|gpPractice|surgery|fileData|dataUrl|base64)$/i;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const APIKEY = /sk-ant-[A-Za-z0-9_-]{8,}/;
// v2.88.1 (H3): run #46920287892 was refused because an email / a key sat somewhere other than a field named "email".
// Now any field NAMED like an email, key, token, secret or password is dropped, and any email or key text left anywhere
// (values and key names) is removed. The refusal stays as the last safety net.
const SECRET_FIELD = /email|(^|_)(api_?key|apikey|access_?token|refresh_?token|id_?token|auth_?token|secret|password)$|^(apiKey|token)$/i;
const EMAIL_G = new RegExp(EMAIL.source, "g"), APIKEY_G = new RegExp(APIKEY.source, "g");
export const redact = (s) => String(s).replace(APIKEY_G, "(key removed)").replace(EMAIL_G, "(email removed)");

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function replacer(extra) {
  const list = DEFAULT_REPLACE.concat((extra || []).map((r) => Array.isArray(r) ? r : [r.find, r.with == null ? "" : r.with])).filter((r) => r && r[0]);
  list.sort((a, b) => b[0].length - a[0].length);   // longest first ("Jan-Christian" before "JC")
  const res = list.map(([f, w]) => [new RegExp("(^|[^A-Za-z0-9])" + esc(f) + "(?=$|[^A-Za-z0-9])", f === f.toUpperCase() && f.length <= 3 ? "g" : "gi"), w]);
  return (s) => { let t = redact(s); for (const [re, w] of res) t = t.replace(re, (m, pre) => pre + w); return t.replace(/ {2,}/g, " ").replace(/ ([,.;:!?])/g, "$1"); };
}
const parse = (v) => { if (typeof v === "string" && /^[[{]/.test(v)) { try { return JSON.parse(v); } catch (e) { /* plain */ } } return v; };

/** Every value kept, identifier fields dropped, every string through the replacements. */
export function keep(v, rep) {
  if (typeof v === "string") { const j = parse(v); if (j !== v) return JSON.stringify(keep(j, rep)); return rep(v); }
  if (Array.isArray(v)) return v.map((x) => keep(x, rep)).filter((x) => x !== undefined);
  if (v && typeof v === "object") { const o = {}; for (const k of Object.keys(v)) { if (DROP_FIELD.test(k) || SECRET_FIELD.test(k) || EMAIL.test(k) || APIKEY.test(k) || BECKS_KEY.test(k)) continue; const c = keep(v[k], rep); if (c !== undefined) o[k] = c; } return o; }
  return v;
}

export function scrub(flat, extraReplace) {
  const rep = replacer(extraReplace), out = {}, dropped = new Set();
  for (const k of Object.keys(flat)) {
    const name = k.replace(/:.*$/, ":*").replace(/_(jc|becks?)(_.*)?$/, "_*");
    if (DROP_KEY.test(k) || BECKS_KEY.test(k) || EMAIL.test(k) || APIKEY.test(k)) { dropped.add(EMAIL.test(k) ? "<a key holding an email>" : name); continue; }
    if (k === "dashboard:data") {
      const d = parse(flat[k]) || {};
      out[k] = JSON.stringify({ config: keep(d.config || {}, rep), [PERSON]: Object.assign(keep(d[PERSON] || {}, rep), { profile: Object.assign(keep((d[PERSON] || {}).profile || {}, rep), { name: "Alex" }) }) });
      Object.keys(d).filter((p) => p !== PERSON && p !== "config").forEach(() => dropped.add("dashboard:data.<other person>"));
      continue;
    }
    const v = parse(flat[k]);
    // a household-wide record keyed by person → JC's part only
    if (v && typeof v === "object" && !Array.isArray(v) && (PERSON in v) && Object.keys(v).some((x) => BECKS_KEY.test(x))) { out[k] = JSON.stringify({ [PERSON]: keep(v[PERSON], rep) }); continue; }
    out[k] = typeof flat[k] === "string" && v === flat[k] ? rep(flat[k]) : JSON.stringify(keep(v, rep));
  }
  // v2.86.0 (G4): the most recent COMPLETE week of eating; the app shows it as "this week" (src/lib/demoWeek.js)
  const dw = pickDemoWeek(out, PERSON);
  if (dw) out._demoEatWeek = JSON.stringify({ key: dw.key, week: dw.week, kind: dw.kind, days: dw.days });
  return { out, dropped: [...dropped].sort() };
}

// Words that are fine capitalised mid-sentence (the app's own vocabulary); anything else is flagged for review.
const ALLOW = new Set(["Alex", "I", "Companion", "Lifecare", "AI", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
  "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December", "Week", "Wk",
  "Breakfast", "Lunch", "Dinner", "Snack", "Snacks", "Drink", "Drinks", "Dessert", "Desserts", "Good", "OK", "kcal", "BP", "HRT", "TSH", "HbA1c", "BMI", "GP", "NHS", "UK", "EU",
  ...EXERCISE_DATABASE.flatMap((e) => String(e.name).split(/\s+/))]);
/** Capitalised words left mid-sentence (not at a sentence start) with how often → for the Architect's manual review. */
export function flags(out) {
  const seen = {};
  const walk = (v) => {
    if (typeof v === "string") { const j = parse(v); if (j !== v) return walk(j);
      v.split(/(?<=[.!?:\n])\s+/).forEach((sent) => sent.split(/\s+/).slice(1).forEach((w) => { const m = /^[("']?([A-Z][a-zA-Z'-]{1,})/.exec(w); if (m && !ALLOW.has(m[1]) && !/^[A-Z0-9-]+$/.test(m[1])) seen[m[1]] = (seen[m[1]] || 0) + 1; })); }
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(out);
  return Object.keys(seen).sort().map((w) => ({ word: w, count: seen[w] }));
}

export function counts(out) {
  const d = JSON.parse(out["dashboard:data"]), p = d[PERSON] || {};
  const ex = Object.values(p.exercises || {}).flat(), all = JSON.stringify(out);
  return { keys: Object.keys(out).length, people: Object.keys(d).filter((k) => k !== "config").length, exercises: ex.length,
    sessionLogs: ex.reduce((n, e) => n + (e.prog || []).length, 0), eatWeeks: Object.keys(out).filter((k) => k.startsWith("eat_children:")).length,
    comments: Object.keys(out).filter((k) => k.startsWith("comment:")).length, bodySeries: Object.keys(p.body || {}).length,
    measurements: Object.keys(p.measurements || {}).length, shopDefaults: "shop_defaults" in out ? 1 : 0, mealDefaults: "meal_defaults" in out ? 1 : 0,
    demoEatWeekDays: out._demoEatWeek ? JSON.parse(out._demoEatWeek).days : 0,
    healthFields: ["meds", "medsHistory", "bloods", "vitals", "hrt", "symptoms", "healthLog", "healthNotes", "healthProfile"].filter((f) => f in p).length,
    emails: EMAIL.test(all) ? 1 : 0, apiKeys: APIKEY.test(all) ? 1 : 0, partnerNames: /\b(becks|rebecca)\b/i.test(all) ? 1 : 0,
    photos: /data:image\//.test(all) ? 1 : 0, bytes: Buffer.byteLength(all) };
}
/** v2.88.1 (H3): the key PATHS whose text matches `re` (for the log — never the values). */
export function where(out, re) {
  const hits = [];
  const walk = (v, p) => { if (typeof v === "string") { const j = parse(v); if (j !== v) return walk(j, p); if (re.test(v)) hits.push(p.join(" › ")); } else if (v && typeof v === "object") Object.keys(v).forEach((k) => walk(v[k], p.concat(re.test(k) ? "<key>" : k))); };
  Object.keys(out).forEach((k) => walk(out[k], [re.test(k) ? "<key>" : k]));
  return hits;
}
/** Why the snapshot must not be written, or "" when it is fine. */
export function refusal(c) {
  if (c.people !== 1) return "the snapshot must hold one person";
  if (c.emails || c.apiKeys) return "an email address or an API key is still in it";
  if (c.partnerNames) return "a partner name is still in it";
  if (c.photos) return "a photo is still in it";
  return "";
}

if (process.argv[1] && /make-lookaround\.mjs$/.test(process.argv[1])) {
  if (process.env.LA_REAL === "1") {
    const src = process.env.LA_SRC, dest = process.env.LA_OUT, fl = process.env.LA_FLAGS, rf = process.env.LA_REPLACE;
    if (!src || !fs.existsSync(src) || !dest) { console.log("LA_SRC (the decrypted backup) and LA_OUT are needed. Nothing written."); process.exit(1); }
    const inside = (f) => f && path.resolve(f).startsWith(path.resolve(".") + path.sep);
    if (inside(dest) || inside(fl)) { console.log("Refused: the real snapshot and its flags must be written OUTSIDE this repo."); process.exit(1); }
    const extra = rf && fs.existsSync(rf) ? JSON.parse(fs.readFileSync(rf, "utf8")) : [];
    const raw = JSON.parse(fs.readFileSync(src, "utf8"));
    const { out, dropped } = scrub(raw.data || raw, extra), c = counts(out), why = refusal(c), f = flags(out);
    if (why) { console.log("Refused: " + why + ". Nothing written."); console.log("Found at (key paths only): " + JSON.stringify(where(out, new RegExp(EMAIL.source + "|" + APIKEY.source + "|\\b(becks|rebecca)\\b", "i")).slice(0, 20))); process.exit(1); }
    fs.writeFileSync(dest, JSON.stringify(out));
    if (fl) fs.writeFileSync(fl, JSON.stringify({ note: "Capitalised words left mid-sentence — check each; add any name/place to life-care/demo/replacements.json and run again.", words: f }, null, 1));
    console.log(JSON.stringify({ counts: c, privateReplacements: extra.length, flaggedWords: f.length, droppedKeyNames: dropped }, null, 1));   // counts and key NAMES only, never values
  } else {
    const { out } = scrub(makeFixture());
    fs.writeFileSync("src/data/lookAround.json", JSON.stringify(out));
    console.log("Synthetic Look around snapshot: " + JSON.stringify(counts(out)));
  }
}
