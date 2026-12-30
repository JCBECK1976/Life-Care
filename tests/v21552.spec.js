import { test, expect } from "@playwright/test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync, execSync } from "node:child_process";

// v2.155.2 (Architect 26 Dec 11:30): ship.sh pushes the gated commit itself (HEAD → refs/heads/<target>) and then reads the
// remote back, failing loudly unless it equals the local HEAD. Night run 4 found the old `git push origin <branch>` pushed the
// LOCAL branch of that name: from a detached HEAD or a worktree on another branch it pushed nothing, yet printed "pushed".
// Proven here in a throwaway repository with its own bare remote (LC_CHECKS stands in for the real checks).
const SHIP = path.resolve("scripts/ship.sh");
function sandbox() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "gate-head-"));
  const sh = (c, cwd = d) => execSync(c, { cwd, stdio: "pipe" }).toString().trim();
  sh("git init -q --bare remote.git");
  sh("git init -q work && cd work && git config user.email t@example.com && git config user.name T && git checkout -q -b build && echo a > f && git add f && git commit -qm init && git remote add origin ../remote.git && git push -q origin build");
  const work = path.join(d, "work"), remoteDir = path.join(d, "remote.git");
  return { d, work, sh, remote: () => sh("git rev-parse refs/heads/build", remoteDir), remoteDir, cleanup: () => fs.rmSync(d, { recursive: true, force: true }) };
}
const ship = (cwd, args = ["a change"]) => spawnSync("bash", [SHIP, ...args], { cwd, env: { ...process.env, LC_CHECKS: "true" }, encoding: "utf8" });

test("v2.155.2: from a DETACHED worktree the gated commit lands on origin/build and is verified", () => {
  const s = sandbox();
  try {
    const wt = path.join(s.d, "wt");
    s.sh("git worktree add -q --detach " + wt + " HEAD", s.work);
    fs.writeFileSync(path.join(wt, "f"), "from a detached worktree\n");
    const r = ship(wt);
    expect(r.status, r.stderr).toBe(0);
    const head = s.sh("git rev-parse HEAD", wt);
    expect(s.remote()).toBe(head);
    expect(r.stdout).toContain("origin/build verified = " + head);
  } finally { s.cleanup(); }
});

test("v2.155.2: from a worktree on ANOTHER branch, a stale local 'build' is not what gets pushed", () => {
  const s = sandbox();
  try {
    const stale = s.sh("git rev-parse build", s.work);
    const wt = path.join(s.d, "wt2");
    s.sh("git worktree add -q -b lazy-ship " + wt + " HEAD", s.work);   // tonight's case: the gate ran on a branch named lazy-ship
    fs.writeFileSync(path.join(wt, "f"), "the real change\n");
    const r = ship(wt);
    expect(r.status, r.stderr).toBe(0);
    const head = s.sh("git rev-parse HEAD", wt);
    expect(head).not.toBe(stale);
    expect(s.remote()).toBe(head);                                        // the old script left the remote at `stale`
  } finally { s.cleanup(); }
});

test("v2.155.2: if the remote doesn't end up at the gated commit, the gate says RED and exits 1 (never 'pushed')", () => {
  const s = sandbox();
  try {
    const before = s.remote();
    // a remote that accepts the push but puts the branch back (stands in for any push that silently doesn't land)
    const hook = path.join(s.remoteDir, "hooks", "post-receive");
    fs.writeFileSync(hook, "#!/bin/sh\ngit update-ref refs/heads/build " + before + "\n"); fs.chmodSync(hook, 0o755);
    fs.writeFileSync(path.join(s.work, "f"), "changed\n");
    const r = ship(s.work);
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/RED: origin\/build is [0-9a-f]{40}, not the gated commit [0-9a-f]{40}/);
    expect(r.stdout).not.toMatch(/^pushed /m);
    expect(s.remote()).toBe(before);
  } finally { s.cleanup(); }
});
