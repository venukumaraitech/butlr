#!/usr/bin/env python3
"""Cases rebrand.py must keep getting right. Each one broke a build or test once.

    python3 scripts/upstream/rebrand_test.py
"""
import importlib.util
import os
import unittest

spec = importlib.util.spec_from_file_location("rebrand", os.path.join(os.path.dirname(__file__), "rebrand.py"))
rebrand = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rebrand)

CASES = {
    # Names
    "T3 Code": "Butlr",
    "T3 Connect": "Butlr Connect",
    "@t3tools/contracts": "@butlr/contracts",
    "T3 Tools, Inc.": "Butlr",
    "client_label=T3+Code+Mobile": "client_label=Butlr+Mobile",
    # Identifiers, env vars and joined tokens stay consistent everywhere they appear
    "process.env.T3_FOO": "process.env.BUTLR_FOO",
    "env?.T3_ACP_X": "env?.BUTLR_ACP_X",
    "...T3_PIERRE_ICONS": "...BUTLR_PIERRE_ICONS",
    "manifest.bin.t3": "manifest.bin.butlr",
    "[...t3]": "[...butlr]",
    "T3_CODEX_REPLAY": "BUTLR_CODEX_REPLAY",
    "t3-thread://v2": "butlr-thread://v2",
    "data-t3-context-fragment": "data-butlr-context-fragment",
    "x-t3-relay-delivery": "x-butlr-relay-delivery",
    "@@T3_NODE_ENV_SCRIPT@@": "@@BUTLR_NODE_ENV_SCRIPT@@",
    "mcp__t3-code__x": "mcp__butlr__x",
    "mcp__t3_code__x": "mcp__butlr__x",
    # Paths and domains
    "~/.t3/userdata": "~/.butlr/userdata",
    '"${bin_dir}/.t3.XXXXXX"': '"${bin_dir}/.butlr.XXXXXX"',
    "https://app.t3.codes/x": "https://app.butlr.example.com/x",
    r"/^https:\/\/preview\.t3\.codes\//": r"/^https:\/\/preview\.butlr\.example\.com\//",
    "urn%3At3%3Aparams": "urn%3Abutlr%3Aparams",
    "`https://environment-${id}.t3.example`": "`https://environment-${id}.butlr.example`",
    "github.com/pingdotgg/t3code/pull/1": "github.com/venukumaraitech/butlr/pull/1",
    '"PingDotGG/T3Code"': '"Venukumaraitech/Butlr"',
    r"pingdotgg\/t3code#\d+": r"venukumaraitech\/butlr#\d+",
    'owner: "pingdotgg"': 'owner: "venukumaraitech"',
    # Escapes and format strings
    r'"\nt3 install: %s"': r'"\nbutlr install: %s"',
    "printf 'Run %st3%s'": "printf 'Run %sbutlr%s'",
    r'"C:\\t3\\versions"': r'"C:\\butlr\\versions"',
    r"`D:\t3.exe`": r"`D:\butlr.exe`",
    # Regexes matching spellings of the old name collapse to the new one
    "/^t3[-_ ]?code$/i": "/^butlr$/i",
    "/^editor_t3_?code_[0-9a-f]{8}$/": "/^editor_butlr_[0-9a-f]{8}$/",
    # Must stay as they are
    r'"Apples green\t3\t"': r'"Apples green\t3\t"',  # a tab, then the digit 3
    "T3 Chat": "T3 Chat",
    "t3.chat": "t3.chat",
    "T3_CHAT_THEME": "T3_CHAT_THEME",
    "t3.gg": "t3.gg",
    "db.t3.micro": "db.t3.micro",
    "1.2.0-t3.19": "1.2.0-t3.19",
    "version `5.0.0-t3.N`": "version `5.0.0-t3.N`",
    "node scripts/pack-t3.mjs": "node scripts/pack-t3.mjs",
    "t3_write_pty": "t3_write_pty",  # imported by the compiled ghostty-write-pty.wasm
    "font-t3-medium": "font-t3-medium",
}

WORKFLOW_REFS = {
    'readFileSync(join(__dirname, "../workflows/release.yml"))': 'readFileSync(join(__dirname, "../workflows-disabled/release.yml"))',
    'new URL("../.github/workflows/release.yml", import.meta.url)': 'new URL("../.github/workflows-disabled/release.yml", import.meta.url)',
    '  "workflows/mobile-eas-preview.yml",': '  "workflows-disabled/mobile-eas-preview.yml",',
    'job.uses === "./.github/workflows/release-desktop.yml"': 'job.uses === "./.github/workflows/release-desktop.yml"',
    '[path.join(bare, "main"), ".github/workflows/ci.yml"]': '[path.join(bare, "main"), ".github/workflows/ci.yml"]',
}


class RebrandTest(unittest.TestCase):
    def test_text(self):
        for source, expected in CASES.items():
            with self.subTest(source=source):
                self.assertEqual(rebrand.rebrand(source), expected)

    def test_idempotent(self):
        for expected in CASES.values():
            with self.subTest(text=expected):
                self.assertEqual(rebrand.rebrand(expected), expected)

    def test_workflow_refs(self):
        for source, expected in WORKFLOW_REFS.items():
            with self.subTest(source=source):
                self.assertEqual(rebrand.WORKFLOW_FILE_REF.sub(rebrand.redirect_workflow_ref, source), expected)


if __name__ == "__main__":
    unittest.main()
