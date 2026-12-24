#!/usr/bin/env bash
# SEC-REPO P4: make the clean snapshot branches for the fresh repo, keeping a SHARED ancestry so build → beta → main
# merges keep working (independent orphan branches would fail with "unrelated histories"):
#   main  = one root commit with main's tree      ("Fresh start from Life-Care @ <short sha>")
#   beta  = main  + one commit with beta's tree   (empty if equal)
#   build = beta  + one commit with build's tree  (empty if equal)
# Before each commit the personal-data scan runs on that tree in strict mode (known items count too) and the script
# stops on any hit. Nothing is pushed unless --push TARGET is given. Run it from a clone of the OLD repo.
#
#   bash scripts/automation/repo-snapshot.sh [--source-remote origin] [--push TARGET_URL_OR_PATH] [--dry-run]
#   --dry-run: report scan hits instead of stopping, and never push (for the local rehearsal only).
set -euo pipefail
SRC=origin; TARGET=""; DRY=0
while [ $# -gt 0 ]; do case "$1" in
  --source-remote) SRC="$2"; shift 2;; --push) TARGET="$2"; shift 2;; --dry-run) DRY=1; shift;;
  *) echo "unknown option $1" >&2; exit 2;; esac; done
[ "$DRY" = 1 ] && [ -n "$TARGET" ] && case "$TARGET" in /*|./*|file://*) ;; *) echo "--dry-run only pushes to a local path" >&2; exit 2;; esac

git fetch -q "$SRC" main beta build
declare -A TREE
for b in main beta build; do TREE[$b]=$(git rev-parse "$SRC/$b^{tree}"); done
SHORT=$(git rev-parse --short "$SRC/main")

scan() {   # $1 = ref; strict personal-data scan of that tree
  echo "== personal-data scan (strict): $1"
  if node scripts/pii-scan.mjs --ref "$1" --strict; then return 0; fi
  if [ "$DRY" = 1 ]; then echo "   (dry run: continuing despite hits; a real run stops here)"; return 0; fi
  echo "RED: personal data in $1 — no snapshot made." >&2; exit 1
}
for b in main beta build; do scan "$SRC/$b"; done

export GIT_AUTHOR_NAME="${GIT_AUTHOR_NAME:-Lifecare Companion Coder}" GIT_AUTHOR_EMAIL="${GIT_AUTHOR_EMAIL:-noreply@anthropic.com}"
export GIT_COMMITTER_NAME="$GIT_AUTHOR_NAME" GIT_COMMITTER_EMAIL="$GIT_AUTHOR_EMAIL"
M=$(git commit-tree "${TREE[main]}" -m "Fresh start from Life-Care @ $SHORT")
B=$(git commit-tree "${TREE[beta]}" -p "$M" -m "beta @ $(git rev-parse --short "$SRC/beta") (on top of the fresh main)")
D=$(git commit-tree "${TREE[build]}" -p "$B" -m "build @ $(git rev-parse --short "$SRC/build") (on top of the fresh beta)")
for x in main:$M beta:$B build:$D; do b=${x%%:*}; c=${x#*:}; git update-ref "refs/snapshot/$b" "$c"; echo "snapshot $b = $(git rev-parse --short "$c")  tree $(git rev-parse --short "$c^{tree}")"; done

# Proofs: trees identical to the old branches; shared ancestry; no old commit reachable.
for b in main beta build; do [ "$(git rev-parse "refs/snapshot/$b^{tree}")" = "${TREE[$b]}" ] || { echo "RED: $b tree differs" >&2; exit 1; }; done
git merge-base --is-ancestor refs/snapshot/main refs/snapshot/beta && git merge-base --is-ancestor refs/snapshot/beta refs/snapshot/build || { echo "RED: no shared ancestry" >&2; exit 1; }
[ "$(git rev-list --count refs/snapshot/build)" = 3 ] || { echo "RED: build should have exactly 3 commits" >&2; exit 1; }
echo "ok: trees equal to $SRC/{main,beta,build}; main ⊂ beta ⊂ build; 3 commits, no old history."

if [ -n "$TARGET" ]; then
  git push -q "$TARGET" refs/snapshot/main:refs/heads/main refs/snapshot/beta:refs/heads/beta refs/snapshot/build:refs/heads/build
  echo "pushed main, beta, build to $TARGET"
fi
