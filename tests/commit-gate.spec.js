import { test, expect } from "@playwright/test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import { spawn, spawnSync, execSync } from "node:child_process";

// The commit gate (Architect, 18 Nov 2026): scripts/ship.sh commits and pushes ONLY when lint, the full suite and the
// functions tests pass. Proven here in a throwaway repository with its own remote: a red check → exit 1, no commit,
// no push; green → one commit, pushed. (LC_CHECKS stands in for the real checks, so this test doesn't run itself.)
const SHIP = path.resolve("scripts/ship.sh");
function sandbox() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "gate-"));
  const sh = (c, cwd = d) => execSync(c, { cwd, stdio: "pipe" }).toString().trim();
  sh("git init -q --bare remote.git");
  sh("git init -q work && cd work && git config user.email t@example.com && git config user.name T && git checkout -q -b build && echo a > f && git add f && git commit -qm init && git remote add origin ../remote.git && git push -q -u origin build");
  const work = path.join(d, "work");
  return { work, sh, head: () => sh("git rev-parse HEAD", work), remote: () => sh("git rev-parse build", path.join(d, "remote.git")), cleanup: () => fs.rmSync(d, { recursive: true, force: true }) };
}
const ship = (cwd, checks, args = ["a change"]) => spawnSync("bash", [SHIP, ...args], { cwd, env: { ...process.env, LC_CHECKS: checks }, encoding: "utf8" });

test("red: a failing check (test or lint) stops everything — exit 1, nothing staged, committed or pushed", () => {
  const s = sandbox();
  try {
    const before = s.head(), remoteBefore = s.remote();
    fs.writeFileSync(path.join(s.work, "f"), "changed\n");
    for (const red of ["exit 1", "true && false", "node -e 'process.exit(3)'"]) {   // e.g. a failed test run, a failed lint after a green one
      const r = ship(s.work, red);
      expect(r.status).toBe(1);
      expect(r.stderr).toMatch(/RED: a check failed \(checks\) — nothing committed, nothing pushed\. Full log: /);
      expect(s.head()).toBe(before); expect(s.remote()).toBe(remoteBefore);
      expect(s.sh("git diff --cached --name-only", s.work)).toBe("");                 // not even staged
    }
  } finally { s.cleanup(); }
});

test("green: all checks pass → one commit, pushed to build; main and beta are refused", () => {
  const s = sandbox();
  try {
    fs.writeFileSync(path.join(s.work, "f"), "changed\n");
    const r = ship(s.work, "true");
    expect(r.status).toBe(0);
    expect(s.head()).toBe(s.remote());
    expect(s.sh("git log -1 --format=%B", s.work)).toContain("a change");
    for (const b of ["main", "beta"]) { const x = ship(s.work, "true", ["x", b]); expect(x.status).toBe(2); expect(x.stderr).toContain("REFUSED"); }
  } finally { s.cleanup(); }
});

test("the real checks are lint + the full Playwright suite + the functions tests", () => {
  const src = fs.readFileSync(SHIP, "utf8");
  expect(src).toContain("DEFAULT_CHECKS='npm run -s lint && npx playwright test --trace off --reporter=dot && npm --prefix functions test'");
  expect(src).toMatch(/set -uo pipefail/);
  expect(src).toContain('run "lint" "npm run -s lint"; run "playwright" "npx playwright test --trace off --reporter=dot"; run "functions" "npm --prefix functions test"');   // named, in order; each stops on red
});

// Night 3 (Architect 20 Dec): the gate makes sure the emulator is up before the checks (starting it if not) and stops at once,
// clearly, if it dies mid-run. A tiny HTTP server stands in for the emulator (LC_EMU_URL), so no real emulator is touched.
const PORT_FREE = () => { const srv = net.createServer(); return new Promise((ok) => srv.listen(0, "127.0.0.1", () => { const p = srv.address().port; srv.close(() => ok(p)); })); };
const fakeEmu = (port) => spawn("node", ["-e", "require('http').createServer((q,r)=>r.end('null')).listen(" + port + ",'127.0.0.1')"], { stdio: "ignore" });
const shipEnv = (cwd, env, args = ["a change"]) => new Promise((ok) => { const c = spawn("bash", [SHIP, ...args], { cwd, env: { ...process.env, ...env } }); let out = "", err = ""; c.stdout.on("data", (d) => out += d); c.stderr.on("data", (d) => err += d); c.on("close", (status) => ok({ status, stdout: out, stderr: err })); });

test("emulator down and can't be started → RED before any check runs; nothing committed or pushed", async () => {
  const s = sandbox();
  try {
    const port = await PORT_FREE(), before = s.head(), remoteBefore = s.remote();
    fs.writeFileSync(path.join(s.work, "f"), "changed\n");
    const r = await shipEnv(s.work, { LC_CHECKS: "touch ran-checks", LC_EMU_URL: "http://127.0.0.1:" + port + "/", LC_EMU_START: "true", LC_EMU_WAIT: "2" });
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/RED: the Firebase emulator isn't running and couldn't be started/);
    expect(fs.existsSync(path.join(s.work, "ran-checks"))).toBe(false);
    expect(s.head()).toBe(before); expect(s.remote()).toBe(remoteBefore);
  } finally { s.cleanup(); }
});

test("emulator down → the gate starts it, waits for it, then runs the checks and commits", async () => {
  const s = sandbox(); let pid = null;
  try {
    const port = await PORT_FREE(), pidFile = path.join(s.work, "..", "emu.pid");
    fs.writeFileSync(path.join(s.work, "f"), "changed\n");
    const start = "node -e \"require('fs').writeFileSync('" + pidFile + "', String(process.pid)); require('http').createServer((q,r)=>r.end('null')).listen(" + port + ",'127.0.0.1')\"";
    const r = await shipEnv(s.work, { LC_CHECKS: "true", LC_EMU_URL: "http://127.0.0.1:" + port + "/", LC_EMU_START: start, LC_EMU_WAIT: "15" });
    pid = Number(fs.readFileSync(pidFile, "utf8"));
    expect(r.stdout).toContain("== emulator not running: starting it");
    expect(r.stdout).toContain("== emulator up");
    expect(r.status).toBe(0);
    expect(s.head()).toBe(s.remote());
  } finally { if (pid) try { process.kill(pid); } catch { /* gone */ } s.cleanup(); }
});

test("emulator dies mid-run → the running check is stopped at once with a clear RED; nothing committed or pushed", async () => {
  const s = sandbox();
  const port = await PORT_FREE(), emu = fakeEmu(port);
  try {
    await expect.poll(async () => { try { return (await fetch("http://127.0.0.1:" + port + "/")).ok; } catch { return false; } }).toBe(true);
    const before = s.head(), remoteBefore = s.remote();
    fs.writeFileSync(path.join(s.work, "f"), "changed\n");
    const t0 = Date.now();
    const run = shipEnv(s.work, { LC_CHECKS: "sleep 120", LC_EMU_URL: "http://127.0.0.1:" + port + "/", LC_EMU_POLL: "1" });
    setTimeout(() => emu.kill(), 2500);
    const r = await run;
    expect(Date.now() - t0).toBeLessThan(30000);                                   // not the 120 s check
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/RED: the Firebase emulator stopped during the run \(checks\)/);
    expect(s.head()).toBe(before); expect(s.remote()).toBe(remoteBefore);
  } finally { try { emu.kill(); } catch { /* gone */ } s.cleanup(); }
});
