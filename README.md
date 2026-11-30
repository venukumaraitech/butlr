<p align="center">
  <img src="./assets/prod/logo.svg" width="96" height="96" alt="Butlr bow-tie logo" />
</p>

<h1 align="center">Butlr: a free, open-source desktop app for AI coding agents</h1>

<p align="center"><strong>Every coding agent. One app that talks back.</strong><br />
Claude Code, Codex, Cursor, OpenCode and free NVIDIA models side by side, with project boards, token usage and a voice that tells you when work is done. Windows, macOS and Linux.</p>

<p align="center">
  <a href="https://github.com/venukumaraitech/butlr/releases/latest"><strong>Download Butlr</strong></a> ·
  <a href="https://venukumaraitech.github.io/butlr/">Website</a> ·
  <a href="./docs/user/README.md">Docs</a> ·
  <a href="https://github.com/venukumaraitech/butlr/discussions">Discussions</a>
</p>

<p align="center">
  <img src="./site/public/img/app-light.webp" alt="Butlr greeting its owner by name, ready for a new thread" width="900" />
</p>

Butlr is a desktop GUI for AI coding agents. It runs the agents on your own computer (Claude Code, OpenAI Codex, Cursor, OpenCode, Grok Build and more) and gives them one place to plan, chat, review diffs, manage Git worktrees and open pull requests. It is MIT licensed, collects no analytics, and updates itself for free.

## Why Butlr

- **One app for every coding agent.** Claude Code, Codex, Cursor, OpenCode, Grok Build, Antigravity, Kiro, Pi, Muse Code, fx and any [ACP](./docs/user/providers-acp.md) agent. Switch models mid-thread or hand a task to another agent.
- **Free to start.** No subscription? Use [Free AI with NVIDIA](./docs/user/providers-nvidia.md): paste your own free NVIDIA key and chat with Nemotron, Kimi, GLM and more. Butlr fetches everything it needs on its own.
- **Bring your own subscription.** Already pay for Claude or ChatGPT? Butlr drives the agents you are signed in to. It never resells tokens or sits between you and your provider.
- **Private by design.** No analytics, no account. Your code, prompts and keys stay on your computer.
- **Project boards.** Every project has its own [Kanban board](./docs/user/board.md) for your to-dos and your agents'. Drag cards between Ideas, To do, Doing, Review and Done, start a thread from a card, and watch the card move on its own as the agent works. Agents add follow-up cards too.
- **BUTLR.md house rules.** Put a `BUTLR.md` in your project and every agent reads it before it starts, whichever provider runs it. The board offers a starter template.
- **A voice that tells you what it did.** When work is done or an agent needs you, [Butlr's voice](./docs/user/butlr-voice.md) says one short, personal line: what changed and the next step, like "Hey Venu, the login fix is in. Want me to open a pull request?" Pick any voice your computer has.
- **Know where your tokens go.** The [usage dashboard](./docs/user/usage.md) shows cost, tokens and plan limits for every agent, model and project, by day, read from your own machine.
- **Git built in.** Each thread can work in its own worktree and branch. Review the diff, then commit, push and open a pull request without leaving the app. GitHub, GitLab, Bitbucket, Azure DevOps and Forgejo, plus Linear and Jira issues.
- **Feels personal.** Butlr greets you by name, in a calm pure white or deep black look, in ten languages.
- **Desktop and browser.** One local server; open it in the desktop app, or in a browser on another computer over your network or Tailscale.

<p align="center">
  <img src="./site/public/img/real-board.webp" alt="Butlr's project board with cards in Ideas, To do, Doing, Review and Done" width="900" />
</p>

### And everything else

Scheduled tasks and workflows, a built-in terminal and browser preview, iOS and Android device previews, subagents and handoffs between agents, voice dictation, a command palette with custom keybindings, 1Password secrets, MCP tools that let agents use Butlr, the `butlr` command line, and remote access from any browser over your network or Tailscale. See the [docs](./docs/user/README.md) for all of it.

## Download

Get the installer for your system from the [latest release](https://github.com/venukumaraitech/butlr/releases/latest):

| System                | File                                                   |
| --------------------- | ------------------------------------------------------ |
| Windows 10 and 11     | `Butlr-<version>-x64.exe`                              |
| macOS (Apple Silicon) | `Butlr-<version>-arm64.dmg`                            |
| Linux                 | `Butlr-x86_64.AppImage` or `Butlr-<version>-amd64.deb` |

Builds are not code-signed yet. On Windows, choose **More info → Run anyway**. On macOS, right-click the app and choose **Open** the first time.

### Free updates

Butlr updates itself from this repository's releases:

| System                     | How updates arrive                                                 |
| -------------------------- | ------------------------------------------------------------------ |
| Windows                    | Downloads and installs in the app; restart when it asks            |
| Linux (AppImage or `.deb`) | Downloads and installs in the app                                  |
| macOS                      | The app shows the new version; **Download** opens its release page |

## Get started in a minute

1. Install Butlr and open it. The Welcome page walks you through setup.
2. Pick your AI:
   - **Free:** paste a free key from [build.nvidia.com](https://build.nvidia.com/settings/api-keys) into **Free AI with NVIDIA**.
   - **Your subscription:** sign in to [Claude Code](https://claude.com/product/claude-code) or [Codex](https://developers.openai.com/codex/cli). Butlr detects them.
3. Add a project folder, put a few cards on its board, and ask for what you need.

## An open-source alternative

Looking for an open-source alternative to Claude Desktop, the Codex app, Cursor or Conductor? Butlr does not replace your agent: it is one app where you run all of them, side by side, with the same threads, diffs and Git tools. Use the subscriptions you already have, or start free with NVIDIA's models.

## FAQ

**Is Butlr really free?** Yes. The app is free and open source. Free AI with NVIDIA uses your own free NVIDIA key, which NVIDIA rate limits per account. Paid agents such as Claude Code use your existing subscription.

**Does Butlr see my code or prompts?** No. Butlr runs on your computer and talks to your agent directly. It sends no analytics.

**Which AI models can I use?** Anything your agents support: Claude models through Claude Code, GPT models through Codex, Cursor's models, NVIDIA's free models (Nemotron, Kimi, GLM and others) and many more through OpenCode.

**How does the usage dashboard know my tokens?** With your permission, Butlr reads each agent's own session history on your computer and adds up cost, tokens and limits. Nothing leaves your machine.

**Do I need to install anything else?** For the free NVIDIA option, no: Butlr downloads what it needs in the background. For Claude or Codex, install and sign in to their CLI once.

**Is there a phone app?** Not yet. Butlr is a desktop app; you can also open it in a browser on another computer over your network or Tailscale.

## Run from source

Requirements: Node.js 26.13.1, pnpm 12 and a Rust toolchain.

```bash
pnpm install
pnpm dev            # server + web app
pnpm dev:desktop    # desktop (Electron) app
```

See the [development runbook](./docs/operations/00_development.md) and the [architecture overview](./docs/internals/01_architecture.md). Releases are built by the **Desktop build** workflow (Actions → Run workflow, tick **Publish a GitHub Release**).

## Built on T3 Code

Butlr is an unofficial fork of the MIT-licensed [T3 Code](https://github.com/pingdotgg/t3code) and is not affiliated with T3 Tools, Inc. (see [NOTICE.md](./NOTICE.md)). Butlr keeps its design in Butlr-owned files, and a weekly **Upstream sync** workflow brings upstream fixes in. See [Upstream sync](./docs/operations/06_upstream-sync.md).

## License

MIT. See [LICENSE](./LICENSE); the upstream copyright notice is kept as the license requires. Butlr is made by [Venukumar Mutyala](https://github.com/venukumaraitech).
