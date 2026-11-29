# Install Butlr

Butlr runs coding agents on your computer (or server) and lets you control them from the desktop app, web app, or mobile app. Install Butlr on the machine where your agents will run first.

## Requirements

You need at least one installed, authenticated coding agent (provider) before starting a thread. You can launch Butlr first and set up providers from the [Welcome page](./welcome-page.md) or **Settings → Providers**.

## Command line

Install the `butlr` command to `~/.local/bin`:

```bash
# macOS / Linux
curl -fsSL https://butlr.example.com/install.sh | sh
```

```powershell
# Windows (PowerShell)
irm https://butlr.example.com/install.ps1 | iex
```

Set `BUTLR_CHANNEL=nightly` for nightly builds or `BUTLR_VERSION=<ver>` to pin a version. To try once without installing, run `npx butlr@latest` (requires Node.js; always runs the latest stable release).

| Task                          | Command                                                                    |
| ----------------------------- | -------------------------------------------------------------------------- |
| Start server and open web app | `butlr` (or `butlr ./my-project`)                                          |
| Start server without browser  | `butlr serve`                                                              |
| Set up remote access          | `butlr up` ([Remote access](./remote-access.md))                           |
| Run in the background         | `butlr service install` ([Background service](./background-service.md))    |
| Update                        | `butlr update`                                                             |
| Reclaim database space        | `butlr doctor` ([Details](./background-service.md#reclaim-database-space)) |
| Uninstall                     | `butlr uninstall`                                                          |

If `butlr` reports a server is already running, connect with `butlr pair` or pass a separate `--base-dir`. Run `butlr --help` for all commands.

### Intel Macs

There is no standalone `butlr` binary for Intel Macs—use the desktop app, or build a server from source with `vp` ([development runbook](../operations/00_development.md#first-checkout)):

```bash
git clone https://github.com/venukumaraitech/butlr
cd butlr && vp i && vp run build:desktop
node apps/server/dist/bin.mjs
```

## Desktop app

Download from [GitHub Releases](https://github.com/venukumaraitech/butlr/releases) or install via a package manager:

| Platform                | Command                                                      |
| ----------------------- | ------------------------------------------------------------ |
| macOS                   | `brew install --cask butlr`                                  |
| Windows                 | `winget install Butlr.Butlr` or `scoop install extras/butlr` |
| Debian / Ubuntu         | `sudo apt install ./Butlr-*.deb`                             |
| Arch Linux              | `yay -S butlr-bin` (or `yay -S butlr-nightly-bin`)           |
| Nix (flakes, Nix 2.30+) | `nix profile add github:NixOS/nixpkgs/nixos-unstable#butlr`  |

- **Linux AppImage**: `chmod +x ./Butlr-*.AppImage && ./Butlr-*.AppImage` (x86_64 and ARM64). `.deb` self-updates with a password prompt; update AUR packages via your AUR helper (`yay -Syu`).
- **NixOS / Home Manager**: Add `pkgs.butlr` to `environment.systemPackages` or `home.packages` (`butlr-desktop` launches the app; `butlr` is included). Update via Nix rather than the in-app updater.

### The `butlr` command

The desktop app bundles `butlr` and sets it up on first launch (manage anytime under **Settings → About → butlr command**). Use **Add to PATH** if needed, then open a new terminal.

- **Open a folder in the running desktop app**: Run `butlr app` (or `butlr app ../my-project`) from a terminal, or drag folders from your file manager onto the desktop sidebar.

### Windows Subsystem for Linux

Select a WSL distro in **Settings → Sharing & access** to run agents and projects inside WSL (install provider CLIs inside that distro). Butlr manages its own server runtime inside WSL automatically.

## Mobile app

Install from the [App Store](https://butlr.example.com/download/ios) or [Google Play](https://butlr.example.com/download/android) (QR codes are also in **Settings → About → Mobile app**). The mobile app connects to a server on another machine via [remote access](./remote-access.md).

- Store builds work with both Stable and Nightly servers. Optional Android beta APKs are under [Android beta releases](https://github.com/venukumaraitech/butlr/releases?q=android-beta-).
- If the mobile app crashes on launch, open **Settings → Diagnostics** on the next launch to copy recent startup crash reports.

## Providers

Open **Settings → Providers** (web or desktop), select the environment, and enable the providers you use. Installation and sign-in always happen on the **environment's machine**.

| Provider          | Install and authenticate                                                                                                                          | Guide                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| **NVIDIA (free)** | Paste your free key from [build.nvidia.com](https://build.nvidia.com/settings/api-keys) in **Free AI with NVIDIA**. Butlr installs what it needs. | [NVIDIA](./providers-nvidia.md)           |
| **Codex**         | Connect with ChatGPT in Settings, or install [Codex CLI](https://developers.openai.com/codex/cli) and run `codex login`.                          | [Codex](./providers-codex.md)             |
| **Claude**        | Install [Claude Code](https://claude.com/product/claude-code) and run `claude auth login`.                                                        | [Claude](./providers-claude.md)           |
| **Cursor**        | Sign in in Settings or install [Cursor CLI](https://cursor.com/cli) and run `agent login`.                                                        | [Cursor](./cursor.md)                     |
| **Grok Build**    | Install [Grok Build CLI](https://x.ai/cli) and run `grok login`.                                                                                  | [Grok](./providers-grok.md)               |
| **Antigravity**   | Install managed runtime and sign in with Google in Settings.                                                                                      | [Antigravity](./providers-antigravity.md) |
| **OpenCode**      | Install [OpenCode](https://opencode.ai) and run `opencode auth login`.                                                                            | [OpenCode](./providers-opencode.md)       |
| **Kiro**          | Install [Kiro CLI](https://kiro.dev/docs/cli/) and run `kiro-cli login`.                                                                          | [Kiro](./providers-kiro.md)               |
| **Pi**            | Install [Pi](./providers-pi.md) (Node.js 22.19+) and run `pi` → `/login`.                                                                         | [Pi](./providers-pi.md)                   |
| **Muse Code**     | Install [Muse Code](https://dev.meta.ai/docs/muse-code) and run `muse login`.                                                                     | [Muse Code](./providers-muse.md)          |
| **fx**            | Install [fx](https://fx.sh) and run `fx login`.                                                                                                   | [fx](./providers-fx.md)                   |
| **ACP Registry**  | Add GitHub Copilot and other agents in **Settings → Providers → Add provider → Show more**.                                                       | [ACP](./providers-acp.md)                 |

- **Binary path**: If a CLI isn't on the server's `PATH` (common with version managers), set **Binary path** in the provider's settings.
- **Updates**: Click **Update now** on outdated provider cards (supports Homebrew, mise `latest`, npm/pnpm/Yarn/Bun/Volta/Vite+, or the CLI's own updater; update Nix, Chocolatey, or pinned mise installs manually).
- **Multiple instances**: Add extra provider instances for separate accounts, API keys, or custom endpoints (mark secret env vars as sensitive).

### Provider check timeouts

If a working CLI times out during Butlr's readiness check, increase its probe deadline (in milliseconds) in the server's environment (or systemd override / `service.env`) and restart:

```bash
BUTLR_CODEX_PROBE_TIMEOUT_MS=60000 BUTLR_CLAUDE_PROBE_TIMEOUT_MS=60000 butlr serve
```

| Provider     | Environment variable                  |
| ------------ | ------------------------------------- |
| Codex        | `BUTLR_CODEX_PROBE_TIMEOUT_MS`        |
| Claude       | `BUTLR_CLAUDE_PROBE_TIMEOUT_MS`       |
| Cursor       | `BUTLR_CURSOR_PROBE_TIMEOUT_MS`       |
| Antigravity  | `BUTLR_ANTIGRAVITY_PROBE_TIMEOUT_MS`  |
| Grok         | `BUTLR_GROK_PROBE_TIMEOUT_MS`         |
| Kiro         | `BUTLR_KIRO_PROBE_TIMEOUT_MS`         |
| fx           | `BUTLR_FX_PROBE_TIMEOUT_MS`           |
| Pi           | `BUTLR_PI_PROBE_TIMEOUT_MS`           |
| Muse Code    | `BUTLR_MUSE_PROBE_TIMEOUT_MS`         |
| OpenCode     | `BUTLR_OPENCODE_PROBE_TIMEOUT_MS`     |
| ACP Registry | `BUTLR_ACP_REGISTRY_PROBE_TIMEOUT_MS` |

## Next steps

- [User guide index](./README.md): overview of how Butlr works.
- [Working with threads](./thread-sidebar.md): start tasks and organize parallel work.
- [Permission modes](./permission-modes.md): control when agents ask before acting.
- [Remote access](./remote-access.md): connect from another device.
- [Updating Butlr](./updating.md): keep apps, servers, and providers up to date.
