#!/usr/bin/env python3
"""Carry translations across catalog keys after English source text changes.

GT keys catalogs by a hash of the English text. When a sync or rebrand rewrites English
(for example "T3 Code" -> "Butlr"), `vp run i18n:generate` drops the old keys and adds new
ones with English values, losing every translation. Run this right after generating:

    python3 scripts/upstream/migrate-i18n-keys.py --before <git-ref> apps/web apps/mobile apps/desktop

For each app it pairs a removed key with an added key whose English text is identical, copies
each locale's translation across, and restores the catalog key order from <git-ref> so the diff
only shows real changes. Keys with new English are listed for hand translation.
"""
import argparse
import json
import os
import subprocess
import sys


def load_at(ref: str, path: str) -> dict:
    out = subprocess.run(["git", "show", f"{ref}:{path}"], capture_output=True, text=True)
    return json.loads(out.stdout) if out.returncode == 0 else {}


def canon(value) -> str:
    return json.dumps(value, sort_keys=True, ensure_ascii=False)


def migrate(app: str, ref: str) -> list[str]:
    base = os.path.join(app, "src/i18n/translations")
    old_en = load_at(ref, f"{base}/en.json")
    new_en = json.load(open(os.path.join(base, "en.json"), encoding="utf-8"))
    removed = [k for k in old_en if k not in new_en]
    added = [k for k in new_en if k not in old_en]
    by_text: dict[str, str] = {}
    for key in removed:
        by_text.setdefault(canon(old_en[key]), key)
    # Several keys can share English (different $context), so map each new key to an old one.
    new_to_old = {k: by_text[canon(new_en[k])] for k in added if canon(new_en[k]) in by_text}
    old_to_news: dict[str, list[str]] = {}
    for new_key, old_key in new_to_old.items():
        old_to_news.setdefault(old_key, []).append(new_key)

    locales = {}
    for name in sorted(os.listdir(base)):
        path = os.path.join(base, name)
        old = load_at(ref, path)
        cur = json.load(open(path, encoding="utf-8"))
        if name != "en.json":
            for new_key, old_key in new_to_old.items():
                if old_key in old:
                    cur[new_key] = old[old_key]
            locales[name] = cur
        order = []
        for key in old:
            if key in cur:
                order.append(key)
            for new_key in old_to_news.get(key, []):
                if new_key in cur:
                    order.append(new_key)
        seen = set(order)
        order += [key for key in cur if key not in seen]
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(json.dumps({key: cur[key] for key in order}, ensure_ascii=False, indent=2) + "\n")

    untranslated = [
        canon(new_en[k])
        for k in added
        if k not in new_to_old and any(canon(cat.get(k)) == canon(new_en[k]) for cat in locales.values())
    ]
    print(f"{app}: carried {len(new_to_old)} keys across; {len(untranslated)} still need translation")
    return untranslated


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--before", required=True, help="git ref holding the catalogs before regeneration")
    parser.add_argument("apps", nargs="+")
    args = parser.parse_args()
    for app in args.apps:
        for text in migrate(app, args.before):
            print(f"  translate: {text[:140]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
