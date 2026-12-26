#!/usr/bin/env bash
# The commit gate (Architect, 18 Nov 2026): the ONLY way the Coder commits and pushes source.
#   scripts/ship.sh "<commit message>" [branch]        (branch defaults to build; main and beta are refused)
# 1) runs lint, the full Playwright suite and the functions tests;
# 2) if ANY of them fails (non-zero exit), it stops: nothing is staged, committed or pushed, and it exits non-zero;
# 3) only when everything is green: git add -A, commit, push HEAD to refs/heads/<branch> (with retries), then verify the
#    remote SHA equals the gated commit (v2.155.2).
# LC_CHECKS replaces the checks (used by tests/commit-gate.spec.js to prove the gate); LC_SHIP_DRY=1 stops before pushing.
# Night 3 (Architect 20 Dec): before the checks it makes sure the local Firebase emulator is up (starting it if not), and while
# they run it watches it: if it dies mid-run the gate stops at once with a clear RED instead of hundreds of failed tests.
# LC_EMU_URL / LC_EMU_START / LC_EMU_WAIT (×2 s) / LC_EMU_POLL (s) override the probe, start command, start wait and watch
# interval (tests); with LC_CHECKS the emulator is only checked when LC_EMU_URL is set.
set -uo pipefail
msg="${1:-}"; branch="${2:-build}"
if [ -z "$msg" ]; then echo "usage: scripts/ship.sh \"<commit message>\" [branch]" >&2; exit 2; fi
case "$branch" in main|beta) echo "REFUSED: source never goes straight to $branch (build → beta → main by PR)." >&2; exit 2;; esac
cd "$(git rev-parse --show-toplevel)" || exit 2

DEFAULT_CHECKS='npm run -s lint && npx playwright test --trace off --reporter=dot && npm --prefix functions test'
log="${TMPDIR:-/tmp}/lc-ship-$(date +%s).log"
EMU_URL="${LC_EMU_URL:-http://127.0.0.1:9000/.json?ns=life-care-app-64d04-default-rtdb}"
EMU_LOG="${TMPDIR:-/tmp}/lc-emulator.log"
watch_emu=1; [ -n "${LC_CHECKS:-}" ] && [ -z "${LC_EMU_URL:-}" ] && watch_emu=0
emu_up() { curl -s -o /dev/null -m 3 "$EMU_URL"; }
ensure_emu() {   # the emulator must be up before the checks start; start it (detached) if it isn't
  emu_up && return 0
  echo "== emulator not running: starting it (log: $EMU_LOG)"
  if command -v setsid >/dev/null; then (setsid nohup bash -c "${LC_EMU_START:-npm run -s emulator}" >"$EMU_LOG" 2>&1 &)
  else (nohup bash -c "${LC_EMU_START:-npm run -s emulator}" >"$EMU_LOG" 2>&1 &); fi
  for _ in $(seq 1 "${LC_EMU_WAIT:-60}"); do emu_up && { echo "== emulator up"; return 0; }; sleep 2; done
  echo "RED: the Firebase emulator isn't running and couldn't be started (see $EMU_LOG) — nothing committed, nothing pushed." >&2
  exit 1
}
run() {   # run one named check; on failure say which, keep the full log, stop (exit 1)
  echo "== check: $1"
  if command -v setsid >/dev/null; then setsid bash -c "$2" >>"$log" 2>&1 & else bash -c "$2" >>"$log" 2>&1 & fi
  local pid=$! t=0 down=0 rc
  while kill -0 "$pid" 2>/dev/null; do   # watch the emulator while the check runs
    sleep 1; t=$((t + 1))
    if [ "$watch_emu" = 1 ] && [ $((t % ${LC_EMU_POLL:-10})) -eq 0 ] && kill -0 "$pid" 2>/dev/null; then
      if emu_up; then down=0; else down=$((down + 1)); fi
      if [ "$down" -ge 2 ]; then
        kill -TERM -- "-$pid" 2>/dev/null || kill -TERM "$pid" 2>/dev/null; sleep 2; kill -KILL -- "-$pid" 2>/dev/null; wait "$pid" 2>/dev/null
        tail -20 "$log"
        echo "RED: the Firebase emulator stopped during the run ($1) — the check was stopped; nothing committed, nothing pushed. Start it again (npm run emulator) and rerun the gate. Full log: $log" >&2
        exit 1
      fi
    fi
  done
  wait "$pid"; rc=$?
  if [ "$rc" -ne 0 ]; then
    tail -40 "$log"
    echo "RED: a check failed ($1) — nothing committed, nothing pushed. Full log: $log" >&2
    exit 1
  fi
}
[ "$watch_emu" = 1 ] && ensure_emu
if [ -n "${LC_CHECKS:-}" ]; then run "checks" "$LC_CHECKS"
else run "lint" "npm run -s lint"; run "playwright" "npx playwright test --trace off --reporter=dot"; run "functions" "npm --prefix functions test"; fi
tail -5 "$log"; rm -f "$log"
echo "== green: committing"

git add -A . && git reset -q -- "*.jks" "*.keystore" 2>/dev/null || true
if git diff --cached --quiet; then echo "Nothing to commit."; exit 0; fi
git commit -q -F - <<MSG || { echo "commit failed" >&2; exit 1; }
$msg

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>${LC_TRAILER:+
$LC_TRAILER}
MSG
[ "${LC_SHIP_DRY:-}" = "1" ] && { echo "dry run: committed $(git rev-parse --short HEAD), not pushed"; exit 0; }
# v2.155.2 (Architect 26 Dec 11:30): push the gated commit itself (HEAD), never a local branch that happens to share the
# target's name — from a detached HEAD or a worktree on another branch, `git push origin <branch>` pushed nothing (or a stale
# commit) and still said "pushed". Then read the remote back and fail loudly unless it is exactly this commit.
head="$(git rev-parse HEAD)"; pushed=0
for i in 1 2 3 4; do git push -q origin "HEAD:refs/heads/$branch" && { pushed=1; break; }; sleep $((i * 2)); done
[ "$pushed" = 1 ] || { echo "RED: push failed after 4 tries — committed $(git rev-parse --short HEAD) locally, NOT on origin/$branch." >&2; exit 1; }
remote="$(git ls-remote origin "refs/heads/$branch" | cut -f1)"
if [ "$remote" != "$head" ]; then
  echo "RED: origin/$branch is ${remote:-missing}, not the gated commit $head — the push did not land. Nothing is recorded as shipped." >&2; exit 1
fi
echo "pushed $(git rev-parse --short HEAD) to $branch (origin/$branch verified = $head)"
