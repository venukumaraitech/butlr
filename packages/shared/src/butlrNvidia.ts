/**
 * "Free AI with NVIDIA": an OpenCode provider instance that uses the person's own free NVIDIA key.
 *
 * Butlr-owned. OpenCode already ships an `nvidia` provider that reads `NVIDIA_API_KEY`, so the
 * instance only carries the key (as a sensitive variable) and limits OpenCode to that provider.
 */
import {
  ProviderDriverKind,
  ProviderInstanceId,
  type ProviderInstanceConfig,
} from "@butlr/contracts";

export const NVIDIA_INSTANCE_ID = ProviderInstanceId.make("nvidia");
export const NVIDIA_API_KEY_URL = "https://build.nvidia.com/settings/api-keys";
const NVIDIA_API_KEY_VARIABLE = "NVIDIA_API_KEY";
const OPENCODE_DRIVER = ProviderDriverKind.make("opencode");

// NVIDIA keys start with this prefix; anything else is almost certainly a paste mistake.
const NVIDIA_API_KEY_PATTERN = /^nvapi-[A-Za-z0-9_-]{20,}$/u;
export const isLikelyNvidiaApiKey = (value: string) => NVIDIA_API_KEY_PATTERN.test(value.trim());

export function nvidiaProviderInstance(input: {
  readonly apiKey: string;
  /** The managed OpenCode executable; omitted until Butlr has installed it. */
  readonly binaryPath?: string | null;
}): ProviderInstanceConfig {
  return {
    driver: OPENCODE_DRIVER,
    displayName: "NVIDIA (free)",
    enabled: true,
    environment: [
      { name: NVIDIA_API_KEY_VARIABLE, value: input.apiKey.trim(), sensitive: true },
      {
        name: "OPENCODE_CONFIG_CONTENT",
        value: JSON.stringify({ enabled_providers: ["nvidia"] }),
        sensitive: false,
      },
    ],
    config: input.binaryPath ? { binaryPath: input.binaryPath } : {},
  };
}
