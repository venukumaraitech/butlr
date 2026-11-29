import { useAtomValue } from "@effect/atom-react";
import {
  AuthProvidersManageScope,
  type EnvironmentId,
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
import { useState, type FormEvent } from "react";

import { usePersistEnvironmentProviderInstanceMutation } from "~/hooks/useSettings";
import { appAtomRegistry } from "~/rpc/atomRegistry";
import { useEnvironmentQuery } from "~/state/query";
import { serverEnvironment } from "~/state/server";
import { useEnvironmentScope } from "~/state/session";
import { useAtomCommand } from "~/state/use-atom-command";
import { waitForQuerySettled } from "~/state/waitForQuerySettled";
import { settleProviderInstall } from "~/components/settings/CodexSetupSection.logic";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";

const RUNNING_PHASES = new Set<ProviderInstallState["phase"]>([
  "downloading",
  "extracting",
  "verifying",
]);

const megabytes = (bytes: number) => (bytes / 1_000_000).toFixed(0);

/**
 * "Free AI with NVIDIA": the person pastes their own free NVIDIA key, Butlr installs its managed
 * OpenCode and saves an OpenCode instance limited to NVIDIA's models. Shown on the Welcome page
 * and in Settings → Providers.
 */
export function NvidiaSetup({ environmentId }: { readonly environmentId: EnvironmentId }) {
  const gt = useGT();
  const canManage = useEnvironmentScope(environmentId, AuthProvidersManageScope);
  const serverConfig = useAtomValue(serverEnvironment.configValueAtom(environmentId));
  const providers = useAtomValue(serverEnvironment.providersValueAtom(environmentId));
  const instance = serverConfig?.settings.providerInstances[NVIDIA_INSTANCE_ID];
  const provider = providers?.find((entry) => entry.instanceId === NVIDIA_INSTANCE_ID);
  const target = { environmentId, input: { instanceId: NVIDIA_INSTANCE_ID } };
  const installQuery = useEnvironmentQuery(
    instance ? serverEnvironment.providerInstallState(target) : null,
    useMessages(),
  );
  const installation = installQuery.data;
  const persist = usePersistEnvironmentProviderInstanceMutation(environmentId);
  const options = { reportFailure: false, reportDefect: false };
  const startInstall = useAtomCommand(serverEnvironment.startProviderInstall, options);
  const refreshProviders = useAtomCommand(serverEnvironment.refreshProviders, options);
  const [apiKey, setApiKey] = useState("");
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const configuredPath =
    instance?.config !== null &&
    typeof instance?.config === "object" &&
    "binaryPath" in instance.config &&
    typeof instance.config.binaryPath === "string"
      ? instance.config.binaryPath
      : null;
  const installing = installation !== null && RUNNING_PHASES.has(installation.phase);
  const ready = instance !== undefined && provider?.installed === true && configuredPath !== null;

  // Points the instance at the managed runtime; the saved key stays on the server untouched.
  const pointAtManagedRuntime = async (executablePath: string) => {
    const current = serverConfig?.settings.providerInstances[NVIDIA_INSTANCE_ID];
    if (current === undefined) return;
    await persist({
      operation: "upsert",
      instanceId: NVIDIA_INSTANCE_ID,
      instance: { ...current, config: { binaryPath: executablePath } },
    });
    await refreshProviders({ environmentId, input: { instanceId: NVIDIA_INSTANCE_ID } });
  };

  const install = async () => {
    const started = await startInstall(target);
    if (started._tag === "Failure") {
      if (!isAtomCommandInterrupted(started)) {
        setError(gt("Could not start the download. Try again."));
      }
      return;
    }
    const controller = new AbortController();
    const ok = await waitForQuerySettled({
      registry: appAtomRegistry,
      atom: serverEnvironment.providerInstallState(target),
      settle: (current) => settleProviderInstall(started.value, current),
      signal: controller.signal,
    });
    const settled = appAtomRegistry.get(serverEnvironment.providerInstallState(target));
    const path =
      settled._tag === "Success" ? settled.value.executablePath : started.value.executablePath;
    if (ok && path) await pointAtManagedRuntime(path);
    else setError(gt("The download did not finish. Try again."));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    if (!isLikelyNvidiaApiKey(apiKey)) {
      setError(gt("That does not look like an NVIDIA key. Keys start with nvapi-."));
      return;
    }
    setPending(true);
    setError(null);
    const saved = await persist({
      operation: "upsert",
      instanceId: NVIDIA_INSTANCE_ID,
      instance: nvidiaProviderInstance({ apiKey, binaryPath: configuredPath }),
    });
    if (saved._tag === "Failure") {
      setError(gt("Could not save the key. Try again."));
      setPending(false);
      return;
    }
    setApiKey("");
    setEditing(false);
    if (configuredPath === null) await install();
    else await refreshProviders({ environmentId, input: { instanceId: NVIDIA_INSTANCE_ID } });
    setPending(false);
  };

  const remove = async () => {
    setPending(true);
    await persist({ operation: "remove", instanceId: NVIDIA_INSTANCE_ID });
    setPending(false);
  };

  const status = installing ? (
    <p className="text-xs text-muted-foreground" role="status">
      {installation.phase === "downloading" && installation.totalBytes !== null
        ? gt("Getting the AI engine ready: {downloaded} of {total} MB. This happens once.", {
            downloaded: megabytes(installation.downloadedBytes),
            total: megabytes(installation.totalBytes),
          })
        : gt("Getting the AI engine ready…")}
    </p>
  ) : ready ? (
    <p className="inline-flex items-center gap-1.5 text-xs text-foreground" role="status">
      <CheckIcon className="size-3.5" aria-hidden />
      <T>Ready. Pick an NVIDIA model in the composer's model picker.</T>
    </p>
  ) : instance !== undefined && !pending ? (
    <div className="flex flex-wrap items-center gap-2">
      <p className="text-xs text-muted-foreground">
        <T>Your key is saved. Finish getting the AI engine ready.</T>
      </p>
      <Button size="xs" variant="outline" disabled={!canManage} onClick={() => void install()}>
        <T>Finish setup</T>
      </Button>
    </div>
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
