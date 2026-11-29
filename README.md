<p align="center">
  <img src="./assets/prod/logo.svg" width="88" height="88" alt="Butlr bow-tie logo" />
</p>

<h1 align="center">Butlr</h1>

<p align="center"><strong>Your coding agents, at your service.</strong><br />
One calm, fast desktop app for Claude Code, Codex, Cursor, OpenCode and more.</p>

<p align="center">
  <a href="https://github.com/venukumaraitech/butlr/releases/latest"><strong>Download</strong></a> ·
  <a href="./docs/README.md">Docs</a> ·
  <a href="https://github.com/venukumaraitech/butlr/discussions">Discussions</a>
</p>

> **Unofficial fork.** Butlr builds on the MIT-licensed [T3 Code](https://github.com/pingdotgg/t3code) source and is not affiliated with, endorsed by, or maintained by T3 Tools, Inc. See [NOTICE.md](./NOTICE.md).

## What Butlr does

Butlr runs the coding agents already installed on your machine and gives them one interface:

- **Every agent in one place.** Claude Code, Codex, Cursor, OpenCode, Grok Build, Antigravity, Kiro, Pi, Muse Code, fx, and any [ACP](./docs/user/providers-acp.md) agent. Switch models mid-thread, or hand a task from one agent to another.
- **Your own subscriptions.** Butlr drives the agents you are signed in to; it does not resell tokens.
- **Git built in.** Each thread can work in its own worktree. Review the diff, then commit, push and open a pull request.
- **Desktop, web and phone** clients that share one local server.

## The look: Glass

Butlr's default theme is premium and calm, built for long coding sessions:

- **Black and white only.** Ink on light, white on black: the brand, focus and primary actions use no accent color. Color appears only where it carries meaning: green and red for added and deleted lines, red for errors, yellow for warnings.
- **Frosted glass** surfaces (sidebar, panels, composer, menus) over soft, static light and shade. Nothing animates, so it costs no GPU time.
- **A sharp bow-tie mark**: two wings and a diamond knot, white on black glass.
- **Geist and Geist Mono**, bundled so the app looks the same on every machine.
- **Contrast checked against WCAG** for text and controls in both light and dark. Systems without blur, and anyone who turns on "reduce transparency", get solid surfaces.

The other built-in themes stay available under Settings → Appearance.

## Install

Download the installer for your system from the [latest release](https://github.com/venukumaraitech/butlr/releases/latest):

| System                | File                                                   |
| --------------------- | ------------------------------------------------------ |
| Windows               | `Butlr-<version>-x64.exe`                              |
| macOS (Apple Silicon) | `Butlr-<version>-arm64.dmg`                            |
| Linux                 | `Butlr-x86_64.AppImage` or `Butlr-<version>-amd64.deb` |

Builds are not code-signed yet. On Windows, choose **More info → Run anyway**. On macOS, right-click the app and choose **Open** the first time.

### Updates

Once installed, Butlr keeps itself up to date from this repository's releases, at no cost:

| System                     | How updates arrive                                                 |
| -------------------------- | ------------------------------------------------------------------ |
| Windows                    | Downloads and installs in the app; restart when it asks            |
| Linux (AppImage or `.deb`) | Downloads and installs in the app                                  |
| macOS                      | The app shows the new version; **Download** opens its release page |

macOS can only install updates by itself when the app is signed with a paid Apple Developer ID. Signing the macOS build later (a certificate plus the `--signed` build flag) turns on in-app installs there too, without changing the app.

Butlr needs at least one coding agent installed and signed in, for example [Claude Code](https://claude.com/product/claude-code) (`claude auth login`) or [Codex CLI](https://developers.openai.com/codex/cli) (`codex login`). Keep them up to date (`claude update`); Butlr flags versions it was not tested with.

## Run from source

Requirements: Node.js 26.13.1, pnpm 12 and a Rust toolchain.

```bash
pnpm install
pnpm dev            # server + web app
pnpm dev:desktop    # desktop (Electron) app
```

Checks:

```bash
pnpm typecheck
pnpm test
pnpm lint
```

See the [development runbook](./docs/operations/00_development.md) and the [architecture overview](./docs/internals/01_architecture.md).

## Releasing

Actions → **Desktop build** → Run workflow. Enter a version and tick **Publish a GitHub Release** to build Windows, macOS and Linux installers and publish them as a release. Pushing a `v*` tag does the same.

## Staying current with T3 Code

Butlr keeps its design in Butlr-owned files, so upstream fixes and features keep flowing in:

| Butlr-owned                         | What it holds                                        |
| ----------------------------------- | ---------------------------------------------------- |
| `packages/shared/src/butlrBrand.ts` | Bow-tie mark geometry and the Glass palette          |
| `apps/web/src/butlr/`               | Theme stylesheet, fonts and the time-of-day greeting |
| `scripts/upstream/`                 | Rebrand rules, their tests, sync and i18n migration  |
| `README.md`, `NOTICE.md`, `assets/` | Docs, attribution and app icons                      |

The **Upstream sync** workflow runs weekly, rebrands the latest T3 Code snapshot and opens a pull request that merges only what changed upstream. See [Upstream sync](./docs/operations/06_upstream-sync.md).

## Before a public launch

- Hosted services (sign-in, the remote relay, update feed, install scripts) point to the placeholder `butlr.example.com`. Search the code for it once you have your own domain.
- Telemetry is off unless you set `BUTLR_TELEMETRY_KEY` and `BUTLR_TELEMETRY_HOST` for your own analytics project.
- The marketing site in `apps/marketing` still carries upstream's legal pages; replace them with your own.

## License

MIT. See [LICENSE](./LICENSE); the upstream copyright notice is kept as the license requires.
