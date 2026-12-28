# CLI reference (`butlr`)

The `butlr` command runs and manages Butlr servers, background services, remote access, threads, workflows, and diagnostics. Run `butlr --help` or `butlr <command> --help` for full flags.

See [Install Butlr](./install.md#command-line) for installation (`curl -fsSL https://butlr.example.com/install.sh | sh`, `irm https://butlr.example.com/install.ps1 | iex`, or `npx butlr@latest`).

## Running and connecting

| Command                        | Description                                                                                                                         |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `butlr [path]` / `butlr start` | Start a foreground server and open the web app (optionally in a project directory).                                                 |
| `butlr serve`                  | Start the server without opening a browser (`--lan`, `--tailscale-serve`, `--host`, `--port`, `--base-dir`).                        |
| `butlr app [path]`             | Open a directory as a project/thread in the running desktop app.                                                                    |
| `butlr up`                     | Interactive setup for remote access (Butlr Connect and/or LAN) plus background service (`--connect`, `--lan`, `--no-lan`, `--yes`). |
| `butlr connect`                | Manage Butlr Connect (`butlr connect`, `--for <email>`, `request`, `status`, `login`, `logout`, `link`, `unlink`).                  |
| `butlr status`                 | Show how other devices can reach this host (`--json`).                                                                              |
| `butlr pair`                   | Generate a one-time pairing URL / QR code (`--tailscale`, `--scope <scope>`).                                                       |

## Background service and updates

| Command                  | Description                                                                                                                                         |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `butlr service`          | Manage the background service (`install`, `status`, `restart`, `uninstall`, `protect [--undo]`). See [Background service](./background-service.md). |
| `butlr update [version]` | Update `butlr` and the service (`--channel nightly`, `--allow-downgrade`, `--yes`).                                                                 |
| `butlr install`          | Install this version as the `butlr` command. To install the background service, run `butlr service install`.                                        |
| `butlr uninstall`        | Remove the launcher, background service, and downloaded versions (keeps `~/.butlr/userdata` and `service.env`).                                     |

## Threads, projects, and workflows

| Command          | Description                                                                                                                                                                                                                                                    |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `butlr thread`   | Script threads on the host (`start`, `send`, `show`, `configure`, `settle`, `unsettle`, `list`; supports `--wait`, `--json`, `--worktree`, `--local`, `--provider`, `--model`, `--option`). See [Host scripts](./outside-agents.md#host-scripts-butlr-thread). |
| `butlr project`  | Manage projects on the host (e.g. `butlr project add <path> --track <folder>`).                                                                                                                                                                                |
| `butlr workflow` | Start and steer durable workflows (`start`, `list`, `show`, `resume`, `cancel`, `questions`, `signal`, `withdraw`, `hooks`, `store`). See [Workflows](./workflows.md).                                                                                         |

## Environments, auth, themes, and policy

| Command             | Description                                                                                                                                                                              |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `butlr environment` | Name this environment on every device (`butlr environment name "Big Box"`, `--reset`), or link peer environments (`link <addr> --pairing-code <code> --access <mode>`, `--from <file>`). |
| `butlr auth`        | Manage pairing codes, sessions, and Butlr Connect device approvals (`pairing create`, `session list/revoke/issue`, `connect-device list/approve/revoke`).                                |
| `butlr theme`       | Manage server-published themes (`set <id>`, `clear`, `show`). See [Appearance](./appearance.md#environment-themes).                                                                      |
| `butlr policy`      | Validate, inspect, sign, and generate MDM/GPO templates for [managed policies](./managed-policy.md) (`check`, `show`, `settings`, `templates`, `sign`).                                  |

## Diagnostics and maintenance

| Command               | Description                                                                                                |
| --------------------- | ---------------------------------------------------------------------------------------------------------- |
| `butlr doctor`        | Inspect database size and reclaim disk space (`--dry-run`, `--fix`); names a settings file it cannot read. |
| `butlr browser setup` | One-time Linux host setup (AppArmor sandbox profile, libraries, fonts) for the headless preview browser.   |
| `butlr browser open`  | Open a URL in the thread's built-in browser or the default browser; Linux terminals use it as `BROWSER`.   |
| `butlr trace summary` | Summarize local server trace latency and errors (`--since 30m`, `--limit 50`).                             |
| `butlr triage`        | Launch Claude Code, Codex, or Antigravity in your terminal with the Butlr triage playbook.                 |
| `butlr feedback`      | Send or inspect agent feedback reports (`list [--json]`, `--kind`, `--subject`, `--expected`, `--actual`). |
