# Disabled upstream workflows

These workflows came from upstream. They need infrastructure Butlr does not have yet:
Blacksmith runners, signing certificates, Expo/EAS, Cloudflare, the task cache, and release secrets.
GitHub only runs workflows in `.github/workflows/`, so none of these run.

To enable one, set up the secrets and runners it uses, then move it back to `.github/workflows/`.
