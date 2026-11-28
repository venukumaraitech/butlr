<h1 align="center">Butlr</h1>

<p align="center">An IDE-style control plane for coding agents.</p>

> **Unofficial fork.** Butlr is an independent project based on the
> [T3 Code](https://github.com/pingdotgg/t3code) source code, used under the MIT License.
> It is not affiliated with, endorsed by, or maintained by T3 Tools, Inc.
> See [NOTICE.md](./NOTICE.md).

Butlr runs the coding agents on your machine and gives them one fast interface. It works with
Claude Code, Codex, Cursor, OpenCode, Grok Build, Antigravity, Kiro, Pi, Muse Code, fx, and any
[ACP](./docs/user/providers-acp.md) agent.

## Features

- **Every agent in one place.** Switch models mid-thread, or hand a task from one agent to another.
- **Your own subscriptions.** Butlr drives the agents you are already signed in to.
- **Desktop, web, and phone clients** sharing one server.
- **Git built in.** Each thread can work in its own worktree, with diff review, commit, push, and pull requests.

## Run from source

Requirements: Node.js 26.13.1 and pnpm 12.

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

See the [development runbook](./docs/operations/00_development.md) and the
[architecture overview](./docs/internals/01_architecture.md).

## Status of the rebrand

Hosted services that upstream ran at `t3.codes` (sign-in, the remote relay, telemetry ingest,
install scripts and the update feed) point to the placeholder domain `butlr.example.com`.
Replace it with your own domain once those services exist: search the code for `butlr.example.com`.
The app icons in `assets/` are placeholders.

## Pulling upstream updates

This repository started from upstream commit `f03c315a3e` (see [NOTICE.md](./NOTICE.md)).
To bring in later upstream changes:

```bash
git remote add upstream https://github.com/pingdotgg/t3code.git
git fetch upstream
git diff f03c315a3e upstream/main > upstream.patch   # review, rebrand, then apply
```

## License

MIT. See [LICENSE](./LICENSE). The upstream copyright notice is kept as the license requires.
