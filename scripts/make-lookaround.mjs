// v2.73.x (Architect 30 Nov DECISIONS D + JC 30 Nov overnight): the "Look around" snapshot — ONE person, read-only, bundled.
//   node scripts/make-lookaround.mjs
//       → src/data/lookAround.json from SYNTHETIC data (scripts/make-fixture.mjs). This is the ONLY snapshot committed.
//   LA_REAL=1 LA_SRC=/home/user/firebase-backup/<backup>.json node scripts/make-lookaround.mjs
//       → the snapshot from JC's real data, written OUTSIDE the repo (LA_OUT, default /home/user/firebase-backup/lookaround-real.json)
//         plus counts and a scrubbed sample on the console, for the Architect to review. Never committed (/build/ is public).
// Scrubbing (both modes): JC only (Becks and every household/shared key removed); the display name becomes "Alex"; date of
// birth, email, photo/avatar removed; every free-text field (notes, comments, journal, chat, feedback text) has names of
// people replaced and is listed for review; API keys and account records removed.
import fs from "node:fs";
import path from "node:path";
import { makeFixture } from "./make-fixture.mjs";

const PERSON = "jc", DROP_PEOPLE = ["becks"];
const NAMES = /\b(JC|Becks?|Rebecca|Jon|John|Jonathan)\b/g;   // people we know of; the review lists any other capitalised words
const DROP_KEYS = /^(anthropic_api_key|user|users|account|accounts|audit|invite|household|consent|privacy|companion_memory|rag|qa_)/i;
const TEXT = /^(note|notes|comment|comments|journal|text|summary|verdict|recommendation|nextSession|reply|message|content|feedback|why|decisionNote|healthNotes|equipmentDesc)$/;

const isOther = (k) => DROP_PEOPLE.some((p) => new RegExp("(^|[:_])" + p + "($|[:_])").test(k));
export function scrub(flat) {
  const out = {}, texts = [];
  const walk = (v, key) => {
    if (typeof v === "string") { if (TEXT.test(key) && v.trim()) { const t = v.replace(NAMES, "Alex"); texts.push(t); return t; } return v; }
    if (Array.isArray(v)) return v.map((x) => walk(x, key));
    if (v && typeof v === "object") { const o = {}; for (const k of Object.keys(v)) { if (/^(dob|dateOfBirth|email|photo|avatar|photoURL)$/i.test(k)) continue; o[k] = walk(v[k], k); } return o; }
    return v;
  };
  for (const k of Object.keys(flat)) {
    if (DROP_KEYS.test(k) || isOther(k)) continue;
    let v = flat[k], json = false;
    if (typeof v === "string" && /^[[{]/.test(v)) { try { v = JSON.parse(v); json = true; } catch (e) { /* plain */ } }
    if (k === "dashboard:data" && v) { v = { config: v.config, [PERSON]: v[PERSON] }; if (v[PERSON] && v[PERSON].profile) v[PERSON].profile.name = "Alex"; }
    if (k === "session_feedback_all" && v) v = Object.fromEntries(Object.entries(v).filter(([kk]) => !isOther(kk)));
    v = walk(v, k.split(":")[0]);
    out[k] = json ? JSON.stringify(v) : v;
  }
  return { out, texts };
}
export function counts(out) {
  const d = typeof out["dashboard:data"] === "string" ? JSON.parse(out["dashboard:data"]) : out["dashboard:data"] || {}, p = d[PERSON] || {};
  const ex = Object.values(p.exercises || {}).flat();
  return { keys: Object.keys(out).length, people: Object.keys(d).filter((k) => k !== "config").length, exercises: ex.length,
    sessionLogs: ex.reduce((n, e) => n + ((e && e.prog) || []).length, 0), eatWeeks: Object.keys(out).filter((k) => k.startsWith("eat_children:")).length,
    comments: Object.keys(out).filter((k) => k.startsWith("comment:")).length, bytes: Buffer.byteLength(JSON.stringify(out)) };
}

if (process.argv[1] && /make-lookaround\.mjs$/.test(process.argv[1])) {
  if (process.env.LA_REAL === "1") {
    const src = process.env.LA_SRC; if (!src || !fs.existsSync(src)) { console.log("LA_SRC (the real backup file) is needed."); process.exit(1); }
    const raw = JSON.parse(fs.readFileSync(src, "utf8")); const { out, texts } = scrub(raw.data || raw);
    const dest = process.env.LA_OUT || "/home/user/firebase-backup/lookaround-real.json";
    if (path.resolve(dest).startsWith(path.resolve("."))) { console.log("Refused: the real snapshot must be written OUTSIDE the repo."); process.exit(1); }
    fs.writeFileSync(dest, JSON.stringify(out));
    const caps = {}; texts.join(" ").replace(/\b[A-Z][a-z]{2,}\b/g, (w) => { caps[w] = (caps[w] || 0) + 1; });
    console.log(JSON.stringify({ counts: counts(out), freeTextFields: texts.length, capitalisedWordsInFreeText: Object.keys(caps).length }, null, 1));
    console.log("Written outside the repo: " + dest);
  } else {
    const { out } = scrub(makeFixture());
    fs.writeFileSync("src/data/lookAround.json", JSON.stringify(out));
    console.log("Synthetic Look around snapshot: " + JSON.stringify(counts(out)));
  }
}
