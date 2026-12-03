// A2-R (Architect 30 Nov 19:40): put ONE deleted exercise back from a decrypted backup — run only by JC through
// .github/workflows/restore-exercise.yml (workflow_dispatch). Prints COUNTS ONLY, never values.
//   SRC_FILE   the decrypted backup ({ data: {...} }, as the nightly backup writes it)
//   ROOT       the database folder ("data" = the real shared account; tests use the emulator)
//   PERSON     "jc" | "becks" …     EXERCISE  the exercise name (case and spaces ignored)
//   MODE       "dry-run" | "apply"  ALLOW_MERGE "true" → if it exists now, add only the backup's missing session logs
// The shared account keeps every person's records in ONE key ("dashboard:data", a JSON string), so "only that exercise"
// means: a transaction on that key that adds this one exercise (or its missing logs) and leaves every other byte as it was.
// Its week comments live in their own keys (comment:<person>:<exercise>:<week>); only the MISSING ones are written.
import fs from "node:fs";
import { canonical } from "./common.mjs";

export const DASH_KEY = "dashboard:data";
const norm = (s) => String(s || "").trim().replace(/\s+/g, " ").toLowerCase();
const parse = (v) => (typeof v === "string" ? JSON.parse(v) : v) || {};

/** Every { day, idx, ex } whose name matches. */
export function findExercise(dash, person, name) {
  const out = [], days = (dash[person] && dash[person].exercises) || {};
  for (const day of Object.keys(days)) (days[day] || []).forEach((ex, idx) => { if (ex && norm(ex.name) === norm(name)) out.push({ day, idx, ex }); });
  return out;
}
const wkOf = (p) => parseInt(p && p.wk, 10);
/** The exercise's own comment keys in a flat folder: { key: value }. */
export function commentKeys(flat, person, name) {
  const out = {};
  for (const k of Object.keys(flat || {})) { const m = /^comment:([^:]+):(.+):(\d+)$/.exec(k); if (m && m[1] === person && norm(m[2]) === norm(name)) out[k] = flat[k]; }
  return out;
}
export function summary(hit, comments) {
  const prog = (hit && hit.ex.prog) || [], wks = prog.map(wkOf).filter((n) => !isNaN(n)).sort((a, b) => a - b);
  return { day: hit ? hit.day : "-", fields: hit ? Object.keys(hit.ex).length : 0, sessionLogs: prog.length, comments: Object.keys(comments).length,
    firstWeek: wks.length ? wks[0] : "-", lastWeek: wks.length ? wks[wks.length - 1] : "-" };
}
/** Pure: the dashboard with the exercise put back (or, merging, its missing logs added). → { dash, added } | { refuse } */
export function restoreInto(dash, person, hit, allowMerge) {
  const d = JSON.parse(JSON.stringify(dash || {})), now = findExercise(d, person, hit.ex.name);
  if (now.length && !allowMerge) return { refuse: "\"" + hit.ex.name + "\" already exists for " + person + " (" + now.map((h) => h.day).join(", ") + "). Nothing changed. Run again with allow_merge=true to add only the missing session logs." };
  if (!d[person]) return { refuse: "No person \"" + person + "\" in the live data. Nothing changed." };
  if (!now.length) {
    d[person].exercises = d[person].exercises || {};
    const list = d[person].exercises[hit.day] = d[person].exercises[hit.day] || [];
    list.splice(Math.min(hit.idx, list.length), 0, JSON.parse(JSON.stringify(hit.ex)));
    return { dash: d, added: (hit.ex.prog || []).length, mode: "restored" };
  }
  const cur = now[0].ex; cur.prog = cur.prog || [];
  const have = new Set(cur.prog.map((p) => canonical(p))), haveWk = new Set(cur.prog.map(wkOf));
  let added = 0;
  for (const p of hit.ex.prog || []) if (!have.has(canonical(p)) && !haveWk.has(wkOf(p))) { cur.prog.push(JSON.parse(JSON.stringify(p))); added++; }
  cur.prog.sort((a, b) => (wkOf(a) || 0) - (wkOf(b) || 0));   // the backup's older weeks first, then what was logged since
  return { dash: d, added, mode: "merged" };
}

async function main() {
  const { adminDb } = await import("./common.mjs");
  const ROOT = process.env.ROOT || "data", PERSON = process.env.PERSON, NAME = process.env.EXERCISE, MODE = process.env.MODE || "dry-run";
  const allowMerge = process.env.ALLOW_MERGE === "true";
  if (!PERSON || !NAME || !process.env.SRC_FILE) { console.log("person, exercise_name and backup_date are all needed. Nothing done."); process.exit(1); }
  const src = JSON.parse(fs.readFileSync(process.env.SRC_FILE, "utf8"));
  const flat = src.data || src, hits = findExercise(parse(flat[DASH_KEY]), PERSON, NAME);
  if (hits.length !== 1) { console.log(hits.length ? "Found " + hits.length + " copies in the backup (" + hits.map((h) => h.day).join(", ") + "): stopped, nothing changed." : "\"" + NAME + "\" is not in that backup for " + PERSON + ": stopped, nothing changed."); process.exit(1); }
  const comments = commentKeys(flat, PERSON, NAME);
  const db = await adminDb(), ref = db.ref(ROOT + "/" + DASH_KEY);
  const liveFlat = async () => (await db.ref(ROOT).orderByKey().startAt("comment:" + PERSON + ":").endAt("comment:" + PERSON + ":").once("value")).val() || {};
  const s = summary(hits[0], comments);
  console.log(`In the backup: day ${s.day} · ${s.fields} fields · ${s.sessionLogs} session logs · ${s.comments} comments · weeks ${s.firstWeek}–${s.lastWeek}`);
  const liveNow = findExercise(parse((await ref.once("value")).val()), PERSON, NAME);
  console.log("In the live data now: " + (liveNow.length ? "YES (" + liveNow.map((h) => h.day + ", " + ((h.ex.prog || []).length) + " session logs").join("; ") + ")" : "no"));
  if (MODE !== "apply") { console.log("Dry run: nothing written."); process.exit(0); }

  let result = null;
  await ref.transaction((cur) => {
    if (cur === null) return null;   // first local pass (no cached value): the server's real value makes it run again
    const r = restoreInto(parse(cur), PERSON, hits[0], allowMerge); result = r;
    if (r.refuse) return;       // abort: nothing written
    return typeof cur === "string" ? JSON.stringify(r.dash) : r.dash;
  });
  if (!result || result.refuse) { console.log(result ? result.refuse : "The live data couldn't be read. Nothing changed."); process.exit(1); }
  const live = await liveFlat(); let cAdded = 0;
  for (const k of Object.keys(comments)) if (live[k] === undefined) { await db.ref(ROOT + "/" + k).set(comments[k]); cAdded++; }
  const after = findExercise(parse((await ref.once("value")).val()), PERSON, NAME);
  console.log(`Done (${result.mode}): ${result.added} session logs added · ${cAdded} comments added. Now: ${after.map((h) => h.day + ", " + ((h.ex.prog || []).length) + " session logs").join("; ")}.`);
  process.exit(0);
}
if (process.argv[1] && /(^|[\\/])restore-exercise\.mjs$/.test(process.argv[1])) main().catch((e) => { console.log("Stopped: " + String(e.message || e).slice(0, 120) + ". Nothing more written."); process.exit(1); });
