#!/usr/bin/env python3
"""Resolve upstream-sync conflicts in generated JSON files with a per-key three-way merge.

    python3 scripts/upstream/resolve-generated.py

Translation catalogs and agentContextBudget.json change on both sides of almost every sync, and
their conflicts are not worth resolving by hand. For each conflicted file it handles, this takes
each side's own changes per key; when both sides changed the same key, upstream wins. Key order
follows Butlr's side, with new upstream keys appended. sync.sh regenerates the catalogs afterwards.
Prints the conflicted files it did not handle.
"""
import json
import re
import subprocess
import sys

GENERATED = re.compile(
    r"^(apps/(web|mobile|desktop)/src/i18n/translations/[\w-]+\.json|apps/server/src/provider/agentContextBudget\.json)$"
)
MISSING = object()


def stage(path: str, n: int):
    out = subprocess.run(["git", "show", f":{n}:{path}"], capture_output=True, text=True)
    return json.loads(out.stdout) if out.returncode == 0 else {}


def merge(base: dict, ours: dict, theirs: dict) -> dict:
    result = {}
    for key in list(ours) + [k for k in theirs if k not in ours]:
        b, o, t = base.get(key, MISSING), ours.get(key, MISSING), theirs.get(key, MISSING)
        if o == t:
            value = o
        elif o == b:
            value = t
        elif t == b:
            value = o
        else:
            value = t  # both changed: take upstream's
        if value is not MISSING:
            result[key] = value
    return result


def main() -> int:
    conflicted = subprocess.run(
        ["git", "diff", "--name-only", "--diff-filter=U"], capture_output=True, text=True, check=True
    ).stdout.split()
    remaining = []
    for path in conflicted:
        if not GENERATED.match(path):
            remaining.append(path)
            continue
        merged = merge(stage(path, 1), stage(path, 2), stage(path, 3))
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(json.dumps(merged, ensure_ascii=False, indent=2) + "\n")
        subprocess.run(["git", "add", path], check=True)
        print(f"resolved {path}")
    for path in remaining:
        print(f"needs a human: {path}")
    return 1 if remaining else 0


if __name__ == "__main__":
    sys.exit(main())
