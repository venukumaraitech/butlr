#!/usr/bin/env bash
# Bring T3 Code (upstream) changes into Butlr.
#
#   scripts/upstream/sync.sh [upstream-ref]        # default: main
#
# 1. Fetches the upstream ref and rebrands a snapshot of it (scripts/upstream/rebrand.py + the
#    formatter) in a temporary worktree next to this checkout.
# 2. Commits that snapshot onto the `upstream-rebranded` branch, on top of the previous snapshot.
# 3. Merges `upstream-rebranded` into a new `sync/upstream-<sha>` branch from `main`. Git applies
#    only what upstream changed since the last snapshot, so Butlr's own changes stay intact.
# 4. Regenerates the lockfile and translation catalogs and carries translations across keys.
#
# On a merge conflict the script stops with the conflict in place: resolve it, `git commit`,
# then run `scripts/upstream/sync.sh --finish` to do step 4.
# See docs/operations/04_upstream-sync.md.
set -euo pipefail

UPSTREAM_URL="${BUTLR_UPSTREAM_URL:-https://github.com/pingdotgg/t3code.git}"
VENDOR_BRANCH="upstream-rebranded"
BASE_BRANCH="${BUTLR_SYNC_BASE:-main}"
ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"

finish() {
  echo "==> Regenerating the lockfile"
  pnpm install --no-frozen-lockfile
  echo "==> Regenerating translation catalogs"
  for app in apps/web apps/mobile apps/desktop; do
    (cd "$app" && pnpm run i18n:generate)
  done
  python3 scripts/upstream/migrate-i18n-keys.py --before "$BASE_BRANCH" apps/web apps/mobile apps/desktop
  (cd apps/mobile && pnpm run generate)
  "$ROOT/node_modules/.bin/vp" fmt >/dev/null
  git add -A
  if git diff --cached --quiet; then
    echo "==> Lockfile and catalogs already up to date"
  else
    git commit -q -m "Regenerate lockfile and translation catalogs after upstream sync"
  fi
  echo "==> Checking the agent context budget"
  if ! (cd apps/server && pnpm exec vp test run src/provider/AgentContextBudget.test.ts >/dev/null 2>&1); then
    echo "    agentContextBudget.json no longer matches the measured agent context."
    echo "    Run its test (apps/server/src/provider/AgentContextBudget.test.ts) and review the change."
  fi
  echo "==> Done. Translate any keys listed above, run the checks, then open a pull request."
}

if [[ "${1:-}" == "--finish" ]]; then
  finish
  exit 0
fi

REF="${1:-main}"
git config merge.ours.driver true

if ! git show-ref --verify --quiet "refs/heads/$VENDOR_BRANCH"; then
  git fetch --no-tags origin "$VENDOR_BRANCH:$VENDOR_BRANCH"
fi
LAST="$(git log -1 --format='%(trailers:key=Upstream-Commit,valueonly)' "$VENDOR_BRANCH" | tr -d '[:space:]')"

echo "==> Fetching $UPSTREAM_URL $REF"
git fetch --no-tags --depth=1 "$UPSTREAM_URL" "$REF"
NEW="$(git rev-parse FETCH_HEAD)"
if [[ "$NEW" == "$LAST" ]]; then
  echo "==> Already synced with upstream ${NEW:0:10}"
  exit 0
fi
echo "==> Upstream moved ${LAST:0:10} -> ${NEW:0:10}"

SNAPSHOT="$(dirname "$ROOT")/$(basename "$ROOT")-upstream-snapshot"
git worktree remove --force "$SNAPSHOT" 2>/dev/null || true
git worktree add --detach "$SNAPSHOT" "$NEW"
trap 'git worktree remove --force "$SNAPSHOT" 2>/dev/null || true' EXIT

echo "==> Rebranding the snapshot"
python3 scripts/upstream/rebrand.py "$SNAPSHOT"
ln -sfn "$ROOT/node_modules" "$SNAPSHOT/node_modules"
# The binary directly: `pnpm exec` would try to reinstall into the linked node_modules.
(cd "$SNAPSHOT" && "$ROOT/node_modules/.bin/vp" fmt >/dev/null)
rm "$SNAPSHOT/node_modules"
git -C "$SNAPSHOT" add -A
TREE="$(git -C "$SNAPSHOT" write-tree)"
COMMIT="$(git commit-tree "$TREE" -p "$VENDOR_BRANCH" -m "Upstream ${NEW:0:10} (rebranded)

T3 Code at $NEW, run through scripts/upstream/rebrand.py and the formatter.

Upstream-Commit: $NEW")"
git update-ref "refs/heads/$VENDOR_BRANCH" "$COMMIT"
echo "==> $VENDOR_BRANCH -> ${COMMIT:0:10}"

SYNC_BRANCH="sync/upstream-${NEW:0:10}"
git switch -c "$SYNC_BRANCH" "$BASE_BRANCH"
if ! git merge --no-edit -m "Sync upstream T3 Code ${NEW:0:10}" "$VENDOR_BRANCH"; then
  echo "==> Resolving conflicts in generated files"
  if python3 scripts/upstream/resolve-generated.py; then
    git commit -q --no-edit
  else
    echo
    echo "==> Merge conflicts on $SYNC_BRANCH. Resolve them, commit, then run:"
    echo "    scripts/upstream/sync.sh --finish"
    exit 2
  fi
fi
finish
