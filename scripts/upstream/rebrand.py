#!/usr/bin/env python3
"""Rebrand a T3 Code source tree into Butlr.

    python3 scripts/upstream/rebrand.py <tree>

<tree> is a git worktree of an upstream (pingdotgg/t3code) commit. The script rewrites file
contents and paths in place, deterministically, so the same upstream commit always produces the
same Butlr tree. scripts/upstream/sync.sh runs it on every upstream snapshot.

Never rewritten: vendored references (.repos), third-party licenses, dependency patches,
vendored native code (*/Vendor/*), binaries, and the upstream LICENSE (its copyright line must
stay). Third-party names that only share the "T3" prefix (T3 Chat, t3.gg), AWS instance types
(db.t3.micro), version tags (1.2.0-t3.19) and names baked into compiled binaries stay as they are.
"""
import os
import re
import subprocess
import sys

OWNER_REPO = "venukumaraitech/butlr"
DOMAIN = "butlr.example.com"

EXCLUDE_PREFIXES = ("third-party-licenses/", ".repos/")
EXCLUDE_FILES = {"LICENSE", "pnpm-lock.yaml"}
DELETE_FILES = {"TRADEMARK.md"}  # replaced by Butlr's NOTICE.md

NOT_AWS = r"(?!\.(?:nano|micro|small|medium|large|xlarge|2xlarge|\d))"
NO_X = r"(?![xX])"  # "codex" stays: T3_CODEX -> BUTLR_CODEX via the bare-word rules
END = r"(?![A-Za-z0-9])" + NOT_AWS

# Kept verbatim: third-party products and names compiled into shipped binaries.
PROTECT = re.compile(
    r"[Tt]3[ ._-]?[Cc]hat|T3[ _-]?CHAT|t3\.gg|t3_write_pty|font-t3-"
    # Version tags and scripts of T3's published dependency forks (5.0.0-t3.19, pack-t3.mjs).
    r"|(?<=\d)-t3\.[0-9A-Za-z]+|pack-t3\.mjs"
)


def case_like(template: str, word: str) -> str:
    if template.isupper():
        return word.upper()
    if template[:1].isupper():
        return word[:1].upper() + word[1:]
    return word


RULES = [
    # Upstream repository, accounts and services.
    (r"(?i)pingdotgg(\\?/)t3code", lambda m: case_like(m.group(0).split(m.group(1))[0], "venukumaraitech") + m.group(1) + case_like(m.group(0).split(m.group(1))[1], "butlr")),
    (r"(?i)pingdotgg(\\?/)butlr", lambda m: case_like(m.group(0).split(m.group(1))[0], "venukumaraitech") + m.group(1) + m.group(0).split(m.group(1))[1]),
    (r'owner: "pingdotgg"', 'owner: "venukumaraitech"'),
    (r"expo\.dev/accounts/pingdotgg", "expo.dev/accounts/venukumaraitech"),
    (r"https://apps\.apple\.com/[a-z]+/app/[a-z0-9-]+/id6787819824", f"https://{DOMAIN}/download/ios"),
    (r"https://play\.google\.com/store/apps/details\?id=com\.t3tools\.t3code", f"https://{DOMAIN}/download/android"),
    (r"https://discord\.gg/jn4EGJjrvv", f"https://github.com/{OWNER_REPO}/discussions"),
    # Product, company and package names.
    (r"T3 Tools,? Inc\.?", "Butlr"),
    (r"T3 Connect", "Butlr Connect"), (r"T3 connect", "Butlr connect"),
    (r"t3 connect", "butlr connect"), (r"T3 CONNECT", "BUTLR CONNECT"),
    (r"T3(?:%20|\+)Code", "Butlr"),
    (r"T3 [Cc]ode" + NO_X, "Butlr"), (r"t3 code" + NO_X, "butlr"), (r"T3 CODE" + NO_X, "BUTLR"),
    (r"T3 [Tt]ools", "Butlr"), (r"t3 tools", "butlr"), (r"T3 TOOLS", "BUTLR"),
    (r"@t3tools/", "@butlr/"), (r"t3tools", "butlr"), (r"T3Tools", "Butlr"),
    (r"T3Wordmark", "ButlrWordmark"),
    (r"t3code" + NO_X, "butlr"), (r"T3CODE" + NO_X, "BUTLR"), (r"T3Code" + NO_X, "Butlr"),
    (r"t3Code" + NO_X, "butlr"), (r"T3code" + NO_X, "Butlr"),
    (r"t3-code" + NO_X, "butlr"), (r"T3-[Cc]ode" + NO_X, "Butlr"),
    (r"t3_code" + NO_X, "butlr"), (r"T3_CODE" + NO_X, "BUTLR"),
    # Domains, including regex-escaped and URL-encoded forms.
    (r"t3\\\.codes", DOMAIN.replace(".", "\\.")),
    (r"t3\.codes", DOMAIN), (r"T3\.CODES", DOMAIN.upper()), (r"t3\.tools", DOMAIN),
    (r"(?<=\})\.t3\.example", ".butlr.example"),
    (r"(?<=%3A)t3(?=%3A)", "butlr"),
    # ~/.t3 data directory -> ~/.butlr
    (r"(?<![A-Za-z0-9_.-])\.t3(?![A-Za-z0-9.])", ".butlr"),
    (r"(?<=/)\.t3(?=\.X{3,})", ".butlr"),
    # The bare word T3 / t3, wherever it stands alone as an identifier part.
    (r"(?<![A-Za-z0-9_.@-])T3(?=_[A-Z0-9])", "BUTLR"),
    (r"(?<=[A-Z0-9]_)T3(?![A-Za-z0-9])", "BUTLR"),
    (r"(?<![A-Za-z0-9_.@-])(?<!(?<!\\)\\)T3" + END, "Butlr"),
    (r"(?<![A-Za-z0-9_.@-])(?<!(?<!\\)\\)t3" + END, "butlr"),
    # Joined by separators: t3-thread://, data-t3-x, x-t3-relay, _t3_unknown, @@T3_X@@.
    (r"(?<=[-_@])T3(?=_[A-Z0-9])", "BUTLR"),
    (r"(?<=[-_])T3" + END, "Butlr"),
    (r"(?<=[-_])t3" + END, "butlr"),
    # Member access, spread and optional chaining: env.T3_X, bin.t3, ...t3, env?.T3_X.
    (r"(?<=[A-Za-z0-9_)\]]\.)T3(?=_[A-Z0-9])", "BUTLR"),
    (r"(?<=[A-Za-z0-9_)\]]\.)t3" + END, "butlr"),
    (r"(?<=\.\.\.)T3(?=_[A-Z0-9])", "BUTLR"),
    (r"(?<=\.\.\.)t3(?![A-Za-z0-9])", "butlr"),
    (r"(?<=\?\.)T3(?=_[A-Z0-9])", "BUTLR"),
    (r"(?<=\?\.)t3(?![A-Za-z0-9])", "butlr"),
    # After an escape (\n t3 …) or a printf placeholder (%st3).
    (r"(?<=\\[nrt])T3(?![A-Za-z0-9])", "Butlr"),
    (r"(?<=\\[nrt])t3(?![A-Za-z0-9])", "butlr"),
    (r"(?<=%s)t3\b", "butlr"),
    # A Windows path names the CLI (D:\t3.exe); \t3 elsewhere is a tab escape and stays.
    (r"(?<=\\)t3(?=\.exe\b)", "butlr"),
    # Regexes that matched spellings of the old name ("t3[-_ ]?code") now match "butlr".
    (r"butlr(?:\[[-_ ]+\]\??|_\?)code(?![xX])", "butlr"),
]
COMPILED = [(re.compile(pattern), replacement) for pattern, replacement in RULES]


WORKFLOW_FILE_REF = re.compile(r"workflows/(?=[a-z0-9-]+\.ya?ml)")


def redirect_workflow_ref(match: re.Match) -> str:
    """Tests that read upstream workflow files follow them to workflows-disabled/.

    `./.github/workflows/x.yml` is a `uses:` value inside a workflow, not a path, so it stays.
    """
    before = match.string[max(0, match.start() - 11) : match.start()]
    if before.endswith("../.github/"):
        return "workflows-disabled/"
    if before.endswith(".github/"):  # a `uses:` value or a sample repo path, not this repo's file
        return match.group(0)
    if before.endswith("../") or before[-1:] in "\"'(":
        return "workflows-disabled/"
    return match.group(0)
    if before[-1:] in "\"'(/" or before.endswith("../"):
        return "workflows-disabled/"
    return match.group(0)


def rebrand(text: str) -> str:
    saved: list[str] = []

    def mask(match: re.Match) -> str:
        saved.append(match.group(0))
        return f"⟦KEEP{len(saved) - 1}⟧"

    text = PROTECT.sub(mask, text)
    for pattern, replacement in COMPILED:
        text = pattern.sub(replacement, text)
    return re.sub("⟦KEEP(\\d+)⟧", lambda m: saved[int(m.group(1))], text)


def path_excluded(path: str) -> bool:
    return path in EXCLUDE_FILES or path.startswith(EXCLUDE_PREFIXES) or path.endswith(".tgz")


def content_excluded(path: str) -> bool:
    return path_excluded(path) or path.startswith("patches/") or "/Vendor/" in path


def git(root: str, *args: str) -> str:
    return subprocess.run(["git", *args], cwd=root, check=True, capture_output=True, text=True).stdout


def main(root: str) -> None:
    files = [f for f in git(root, "ls-files", "-z").split("\0") if f]

    changed = 0
    for path in files:
        full = os.path.join(root, path)
        if content_excluded(path) or os.path.islink(full) or not os.path.isfile(full):
            continue
        raw = open(full, "rb").read()
        if b"\0" in raw:
            continue
        try:
            text = raw.decode("utf-8")
        except UnicodeDecodeError:
            continue
        new = rebrand(text)
        if new != text:
            with open(full, "w", encoding="utf-8", newline="") as fh:
                fh.write(new)
            changed += 1

    renamed = 0
    for path in files:
        if path_excluded(path):
            continue
        target = rebrand(path)
        if target != path:
            os.makedirs(os.path.dirname(os.path.join(root, target)) or root, exist_ok=True)
            git(root, "mv", "-k", path, target)
            renamed += 1

    # Upstream's workflows need its runners and secrets; Butlr keeps them inert in workflows-disabled.
    moved = 0
    for path in [f for f in git(root, "ls-files", "-z", ".github/workflows").split("\0") if f]:
        target = path.replace(".github/workflows/", ".github/workflows-disabled/", 1)
        os.makedirs(os.path.dirname(os.path.join(root, target)), exist_ok=True)
        git(root, "mv", "-k", path, target)
        moved += 1
    for path in [f for f in git(root, "ls-files", "-z", "--", "*.test.*").split("\0") if f]:
        full = os.path.join(root, path)
        if content_excluded(path) or not os.path.isfile(full):
            continue
        text = open(full, encoding="utf-8", errors="surrogateescape").read()
        new = WORKFLOW_FILE_REF.sub(redirect_workflow_ref, text)
        if new != text:
            open(full, "w", encoding="utf-8", errors="surrogateescape").write(new)

    for path in DELETE_FILES:
        if os.path.exists(os.path.join(root, path)):
            git(root, "rm", "-qf", path)

    print(f"rebrand: {changed} files rewritten, {renamed} renamed, {moved} workflows disabled")


if __name__ == "__main__":
    main(sys.argv[1])
