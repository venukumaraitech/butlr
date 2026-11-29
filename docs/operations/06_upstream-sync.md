# Upstream sync

Butlr is a fork of [T3 Code](https://github.com/pingdotgg/t3code). Upstream fixes and features come in through a vendor branch, so a sync never overwrites Butlr's own work.

## How it fits together

- **`upstream-rebranded`** holds only upstream snapshots, each run through [`scripts/upstream/rebrand.py`](../../scripts/upstream/rebrand.py) and the formatter. Each commit records its source in an `Upstream-Commit:` trailer.
- **`main`** descends from those snapshots by merges, so git knows the last synced snapshot and applies only what upstream changed since then.
- **Butlr-owned files** carry the brand: [`packages/shared/src/butlrBrand.ts`](../../packages/shared/src/butlrBrand.ts) (bow tie, Tuxedo palette), [`apps/web/src/butlr/`](../../apps/web/src/butlr) (theme CSS, fonts, greeting), `NOTICE.md`, `README.md` and the icons. Upstream files only gain one-line hooks into them, which keeps conflicts rare.
- [`.gitattributes`](../../.gitattributes) keeps Butlr's side of `README.md`, the lockfile and the icon files when both sides change them.

## Running a sync

The **Upstream sync** workflow runs every Monday and on demand (Actions → Upstream sync → Run workflow). It opens a pull request from `sync/upstream-<sha>`: a normal one when the merge is clean, a draft with conflict markers when it is not. Allow it under Settings → Actions → General → "Allow GitHub Actions to create and approve pull requests".

To sync by hand:

```bash
scripts/upstream/sync.sh            # upstream main; or pass a branch or commit
```

Conflicts in generated files (translation catalogs, `agentContextBudget.json`) resolve themselves: [`resolve-generated.py`](../../scripts/upstream/resolve-generated.py) merges them key by key, and the finish step regenerates the catalogs. On any other conflict the script stops with it in place. Resolve, `git commit`, then:

```bash
scripts/upstream/sync.sh --finish   # lockfile, translation catalogs, formatting
```

## Reviewing a sync

1. Conflicts usually sit where Butlr changed upstream code on purpose. Keep Butlr's intent and take upstream's other changes. `git log main --not upstream-rebranded` lists Butlr's own commits.
2. Run `python3 scripts/upstream/rebrand_test.py`, `vp run check:changed` and the tests of the packages the sync touched.
3. `--finish` prints any translation keys whose English is new. Translate them in every locale catalog.
4. New upstream workflows land in `.github/workflows-disabled/` and never run. Move one to `.github/workflows/` only after setting up the runners and secrets it needs.
5. Search for any new T3 branding the rules missed: `git grep -n -i -E "t3 ?code|t3tools|t3\.codes"`. Fix it with a rule in `rebrand.py` plus a case in `rebrand_test.py`, not by hand, so the next sync gets it right too.

## Changing the rebrand rules

`rebrand.py` must stay deterministic and idempotent: the same upstream commit always yields the same tree, and running it on Butlr text changes nothing. `rebrand_test.py` checks both, and CI runs it. To check a rule change against real code, rebrand the last synced upstream commit in a worktree next to this checkout and diff it against `upstream-rebranded`; only the intended lines should change.
