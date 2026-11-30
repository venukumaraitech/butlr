# Free AI with NVIDIA

Use NVIDIA's free models (Nemotron, Kimi, GLM and more) in Butlr without a paid subscription. You bring your own free NVIDIA key; Butlr handles the rest.

## Set it up

1. Get a free key at [build.nvidia.com](https://build.nvidia.com/settings/api-keys) (keys start with `nvapi-`).
2. In Butlr, find **Free AI with NVIDIA** on the Welcome page or at the top of **Settings → Providers**.
3. Paste your key and click **Activate**.

Butlr fetches the AI engine it runs these models with (about 130 MB, once) in the background, usually while you are still on the Welcome page. If it ever goes missing, Butlr fetches it again by itself. When the card says **Ready**, pick an NVIDIA model in the composer's model picker.

## Good to know

- **Your key, your limits.** Free NVIDIA keys are rate limited per account. If you see rate-limit errors, wait a minute or pick a smaller model.
- **Where the key lives.** It is stored as a secret on the machine running Butlr and never shown again in Settings. Use **Change key** to replace it or **Remove** to delete the setup.
- **The engine.** Butlr runs NVIDIA's models through [OpenCode](./providers-opencode.md), an open-source coding agent, using a copy Butlr manages for you. It does not change an OpenCode you installed yourself.
- **Other computers** that open Butlr in a browser use the NVIDIA models of the computer running Butlr; set the key up there.
- Models and availability are NVIDIA's and can change.
