import { useAtomValue } from "@effect/atom-react";
import {
  AuthProvidersManageScope,
  type EnvironmentId,
  ProviderInstanceId,
  type ProviderInstallState,
} from "@butlr/contracts";
import { isAtomCommandInterrupted } from "@butlr/client-runtime/state/runtime";
import {
  NVIDIA_API_KEY_URL,
  NVIDIA_INSTANCE_ID,
  isLikelyNvidiaApiKey,
  nvidiaProviderInstance,
} from "@butlr/shared/butlrNvidia";
import { CheckIcon, ExternalLinkIcon, KeyRoundIcon } from "lucide-react";
import { T, useGT, useMessages } from "gt-react";
import { useEffect, useEffectEvent, useState, type FormEvent } from "react";

import { usePersistEnvironmentProviderInstanceMutation } from "~/hooks/useSettings";
import { useEnvironmentQuery } from "~/state/query";
import { serverEnvironment } from "~/state/server";
import { useEnvironmentScope } from "~/state/session";
import { useAtomCommand } from "~/state/use-atom-command";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";

const RUNNING_PHASES = new Set<ProviderInstallState["phase"]>([
  "downloading",
  "extracting",
  "verifying",
]);

const megabytes = (bytes: number) => (bytes / 1_000_000).toFixed(0);
const OPENCODE_INSTANCE_ID = ProviderInstanceId.make("opencode");

const configuredBinaryPath = (config: unknown) =>
  config !== null &&
  typeof config === "object" &&
  "binaryPath" in config &&
  typeof config.binaryPath === "string" &&
  config.binaryPath.trim()
    ? config.binaryPath.trim()
    : null;

/**
 * "Free AI with NVIDIA": the person pastes their own free NVIDIA key, Butlr installs its managed
 * OpenCode and saves an OpenCode instance limited to NVIDIA's models. Shown on the Welcome page
 * and in Settings → Providers.
 */
export function NvidiaSetup({
  environmentId,
  prefetch = false,
}: {
  readonly environmentId: EnvironmentId;
  /** Start the one-time engine download right away, before a key is pasted (onboarding). */
  readonly prefetch?: boolean;
}) {
  const gt = useGT();
  const canManage = useEnvironmentScope(environmentId, AuthProvidersManageScope);
  const serverConfig = useAtomValue(serverEnvironment.configValueAtom(environmentId));
  const providers = useAtomValue(serverEnvironment.providersValueAtom(environmentId));
  const instance = serverConfig?.settings.providerInstances[NVIDIA_INSTANCE_ID];
  const provider = providers?.find((entry) => entry.instanceId === NVIDIA_INSTANCE_ID);
  // Every OpenCode instance shares Butlr's one managed engine, so before the NVIDIA instance
  // exists the default OpenCode instance reports (and starts) the same download.
  const installTarget = {
    environmentId,
    input: { instanceId: instance ? NVIDIA_INSTANCE_ID : OPENCODE_INSTANCE_ID },
  };
  const installation =
    useEnvironmentQuery(serverEnvironment.providerInstallState(installTarget), useMessages())
      .data ?? null;
  const persist = usePersistEnvironmentProviderInstanceMutation(environmentId);
  const options = { reportFailure: false, reportDefect: false };
  const startInstall = useAtomCommand(serverEnvironment.startProviderInstall, options);
  const [apiKey, setApiKey] = useState("");
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const installing = installation !== null && RUNNING_PHASES.has(installation.phase);
  const engineReady = installation?.installedVersion != null;
  const ready = instance !== undefined && provider?.installed === true;
  const failed = installation?.phase === "failed";

  const shouldPrefetch =
    prefetch && canManage && installation !== null && !engineReady && !installing && !failed;
  const startPrefetch = useEffectEvent(() => void startInstall(installTarget));
  // oxlint-disable-next-line butlr/no-unreasoned-state-sync -- starts the server-side engine download once the install state is known, so it is ready before a key is pasted
  useEffect(() => {
    if (shouldPrefetch) startPrefetch();
  }, [shouldPrefetch]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    if (!isLikelyNvidiaApiKey(apiKey)) {
      setError(gt("That does not look like an NVIDIA key. Keys start with nvapi-."));
      return;
    }
    setPending(true);
    setError(null);
    // The server installs the engine if needed and points this instance at it.
    const saved = await persist({
      operation: "upsert",
      instanceId: NVIDIA_INSTANCE_ID,
      instance: nvidiaProviderInstance({
        apiKey,
        binaryPath: configuredBinaryPath(instance?.config) ?? installation?.executablePath ?? null,
      }),
    });
    if (saved._tag === "Failure") setError(gt("Could not save the key. Try again."));
    else {
      setApiKey("");
      setEditing(false);
    }
    setPending(false);
  };

  const remove = async () => {
    setPending(true);
    await persist({ operation: "remove", instanceId: NVIDIA_INSTANCE_ID });
    setPending(false);
  };

  const retry = async () => {
    const started = await startInstall(installTarget);
    if (started._tag === "Failure" && !isAtomCommandInterrupted(started)) {
      setError(gt("Could not start the download. Try again."));
    }
  };

  const status = installing ? (
    <p className="text-xs text-muted-foreground" role="status">
      {installation.phase === "downloading" && installation.totalBytes !== null
        ? gt(
            "Getting your free AI engine ready in the background: {downloaded} of {total} MB. This happens once.",
            {
              downloaded: megabytes(installation.downloadedBytes),
              total: megabytes(installation.totalBytes),
            },
          )
        : gt("Getting your free AI engine ready…")}
    </p>
  ) : ready ? (
    <p className="inline-flex items-center gap-1.5 text-xs text-foreground" role="status">
      <CheckIcon className="size-3.5" aria-hidden />
      <T>Ready. Pick an NVIDIA model in the composer's model picker.</T>
    </p>
  ) : failed ? (
    <div className="flex flex-wrap items-center gap-2">
      <p className="text-xs text-muted-foreground">{installation.message}</p>
      <Button size="xs" variant="outline" disabled={!canManage} onClick={() => void retry()}>
        <T>Try again</T>
      </Button>
    </div>
  ) : instance !== undefined ? (
    <p className="text-xs text-muted-foreground" role="status">
      <T>Setting up your free AI…</T>
    </p>
  ) : engineReady ? (
    <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
      <CheckIcon className="size-3.5" aria-hidden />
      <T>The free AI engine is ready. Paste your key to start.</T>
    </p>
  ) : null;

  const showForm = instance === undefined || editing;

  return (
    <section
      data-butlr-nvidia-setup=""
      className="rounded-xl border border-border bg-card p-4 text-card-foreground"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-foreground text-background">
          <KeyRoundIcon className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">
            <T>Free AI with NVIDIA</T>
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            <T>
              No subscription needed. Use NVIDIA's free models (Nemotron, Kimi, GLM and more) with
              your own free key. Free keys have rate limits.
            </T>
          </p>
          {showForm ? (
            <form className="mt-3 flex flex-col gap-2" onSubmit={(event) => void submit(event)}>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  aria-label={gt("NVIDIA API key")}
                  placeholder="nvapi-…"
                  className="min-w-48 flex-1"
                  value={apiKey}
                  disabled={!canManage || pending}
                  onChange={(event) => setApiKey(event.currentTarget.value)}
                />
                <Button type="submit" size="sm" disabled={!canManage || pending || !apiKey.trim()}>
                  {instance === undefined ? <T>Activate</T> : <T>Save key</T>}
                </Button>
                {editing ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost-muted"
                    onClick={() => setEditing(false)}
                  >
                    <T>Cancel</T>
                  </Button>
                ) : null}
              </div>
              <a
                href={NVIDIA_API_KEY_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-fit items-center gap-1 text-xs text-foreground underline underline-offset-4"
              >
                <T>Get a free key from NVIDIA</T>
                <ExternalLinkIcon className="size-3" aria-hidden />
              </a>
            </form>
          ) : null}
          <div className="mt-2 flex flex-col gap-2">
            {status}
            {error ? (
              <p className="text-xs text-destructive-foreground" role="alert">
                {error}
              </p>
            ) : null}
            {instance !== undefined && !showForm && !installing ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  size="xs"
                  variant="ghost-muted"
                  disabled={!canManage || pending}
                  onClick={() => setEditing(true)}
                >
                  <T>Change key</T>
                </Button>
                <Button
                  size="xs"
                  variant="ghost-muted"
                  disabled={!canManage || pending}
                  onClick={() => void remove()}
                >
                  <T>Remove</T>
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
