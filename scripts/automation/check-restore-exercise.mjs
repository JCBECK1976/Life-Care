// A2-R check — LOCAL EMULATOR ONLY, SYNTHETIC data (scripts/make-fixture.mjs), never live:
//   FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node scripts/automation/check-restore-exercise.mjs
// Seeds a copy, deletes "Bicep Curl" (and one of its comments) → dry-run → apply → compare with the backup (and every other
// record unchanged) → apply again is REFUSED → allow_merge adds only the missing session logs and keeps a newer one.
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawnSync } from "node:child_process";
import { makeFixture } from "../make-fixture.mjs";
import { adminDb, canonical } from "./common.mjs";
import { DASH_KEY, findExercise } from "./restore-exercise.mjs";

if (!process.env.FIREBASE_DATABASE_EMULATOR_HOST) { console.log("Emulator only: set FIREBASE_DATABASE_EMULATOR_HOST."); process.exit(1); }
const ROOT = "a2r_check", NAME = "Bicep Curl", P = "jc";
const db = await adminDb(), ref = (k) => db.ref(ROOT + (k ? "/" + k : ""));
const fx = makeFixture(); fx["comment:jc:Bicep Curl:5"] = "synthetic comment";   // so the comment restore is tested too
const backup = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "a2r-")), "src.json");
fs.writeFileSync(backup, JSON.stringify({ data: fx }));
const dashOf = async () => JSON.parse((await ref(DASH_KEY).once("value")).val());
const run = (mode, extra) => spawnSync(process.execPath, ["scripts/automation/restore-exercise.mjs"], { encoding: "utf8",
  env: Object.assign({}, process.env, { SRC_FILE: backup, ROOT, PERSON: P, EXERCISE: "  bicep  curl ", MODE: mode }, extra || {}) });
let fails = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };

const orig = JSON.parse(fx[DASH_KEY]), want = findExercise(orig, P, NAME)[0];
const commentKeys = Object.keys(fx).filter((k) => k.startsWith("comment:" + P + ":" + NAME + ":"));
// the "deletion": the exercise gone from its day, one of its comments gone
const live = JSON.parse(JSON.stringify(orig)); live[P].exercises[want.day].splice(want.idx, 1);
const seeded = Object.assign({}, fx, { [DASH_KEY]: JSON.stringify(live) }); if (commentKeys[0]) delete seeded[commentKeys[0]];
await ref().set(seeded);

let r = run("dry-run");
ok(r.status === 0 && /16 session logs/.test(r.stdout) && /live data now: no/.test(r.stdout), "dry-run: counts, not in live, exit 0");
ok(canonical(await dashOf()) === canonical(live), "dry-run writes nothing");

r = run("apply");
const after = await dashOf();
console.log("  (" + r.stdout.trim().split("\n").pop() + ")"); ok(r.status === 0 && /Done \(restored\): 16 session logs added · 1 comments added/.test(r.stdout), "apply: restored, counts printed");
ok(canonical(after) === canonical(orig), "apply: the data is exactly the backup's again (same day, same place, every other record unchanged)");
ok(commentKeys.length === 1 && (await ref(commentKeys[0]).once("value")).val() === fx[commentKeys[0]], "apply: the missing comment is back");
ok(!/"w":|"note":/.test(r.stdout + r.stderr), "no values printed");

r = run("apply");
ok(r.status === 1 && /already exists/.test(r.stdout), "restore twice is REFUSED");
ok(canonical(await dashOf()) === canonical(orig), "refused: nothing changed");

// merge: one older log missing, one NEW log since the deletion → allow_merge adds only the missing one, keeps the new
const m = JSON.parse(JSON.stringify(orig)), mex = findExercise(m, P, NAME)[0].ex;
const lost = mex.prog.shift(); mex.prog.push({ wk: "99", w: "1", r: "1" }); await ref(DASH_KEY).set(JSON.stringify(m));
r = run("apply", { ALLOW_MERGE: "true" });
const mx = findExercise(await dashOf(), P, NAME)[0].ex;
ok(r.status === 0 && /Done \(merged\): 1 session logs added/.test(r.stdout), "allow_merge: only the missing log added");
ok(canonical(mx.prog[0]) === canonical(lost) && mx.prog[mx.prog.length - 1].wk === "99" && mx.prog.length === want.ex.prog.length + 1, "allow_merge: older log back first, the newer one kept");

await ref().remove(); fs.rmSync(path.dirname(backup), { recursive: true, force: true });
console.log(fails ? fails + " FAILED" : "All A2-R checks passed"); process.exit(fails ? 1 : 0);
