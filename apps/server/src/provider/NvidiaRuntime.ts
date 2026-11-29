/**
 * Keeps "Free AI with NVIDIA" ready without a setup step.
 *
 * Butlr-owned. Whenever the NVIDIA instance exists but its OpenCode executable does not (first
 * activation, a cleared tools folder, a new pinned release), the managed runtime is installed in
 * the background and the instance is pointed at it, whether or not any client is connected.
 */
import { ProviderInstanceId } from "@butlr/contracts";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Option from "effect/Option";
import * as Semaphore from "effect/Semaphore";
import * as Stream from "effect/Stream";

import * as ServerSettings from "../serverSettings.ts";
import * as OpenCodeInstallation from "./OpenCodeInstallation.ts";

const NVIDIA_INSTANCE_ID = ProviderInstanceId.make("nvidia");

const configuredBinaryPath = (config: unknown) =>
  config !== null &&
  typeof config === "object" &&
  "binaryPath" in config &&
  typeof config.binaryPath === "string" &&
  config.binaryPath.trim()
    ? config.binaryPath.trim()
    : null;

/** Installs the managed OpenCode if needed and points the NVIDIA instance at it; a no-op when ready. */
export const ensureNvidiaRuntime = Effect.fn("NvidiaRuntime.ensure")(function* () {
  const settings = yield* ServerSettings.ServerSettingsService;
  const installation = yield* OpenCodeInstallation.OpenCodeInstallation;
  const fs = yield* FileSystem.FileSystem;
  const current = yield* settings.getSettings;
  const instance = current.providerInstances[NVIDIA_INSTANCE_ID];
  if (instance === undefined || instance.driver !== "opencode") return;
  const binaryPath = configuredBinaryPath(instance.config);
  if (binaryPath !== null && (yield* fs.exists(binaryPath))) return;

  let state = yield* installation.state;
  if (state.executablePath === null || state.executablePath === undefined) {
    const started = yield* installation.start;
    const settled = yield* installation.changes.pipe(
      Stream.filter(
        (next) =>
          next.operationId === started.operationId &&
          ["succeeded", "failed", "cancelled"].includes(next.phase),
      ),
      Stream.runHead,
    );
    if (Option.isNone(settled) || settled.value.phase !== "succeeded") return;
    state = settled.value;
  }
  const executablePath = state.executablePath;
  if (!executablePath || executablePath === binaryPath) return;
  // Re-read: the person may have changed or removed the instance while the download ran.
  const latest = (yield* settings.getSettings).providerInstances[NVIDIA_INSTANCE_ID];
  if (latest === undefined) return;
  yield* settings.updateProviderInstance({
    operation: "upsert",
    instanceId: NVIDIA_INSTANCE_ID,
    instance: { ...latest, config: { ...(latest.config as object), binaryPath: executablePath } },
  });
});

export const keepNvidiaRuntime = Effect.gen(function* () {
  const settings = yield* ServerSettings.ServerSettingsService;
  const gate = yield* Semaphore.make(1);
  const run = gate.withPermit(ensureNvidiaRuntime()).pipe(Effect.ignore({ log: true }));
  // In the background: a first install downloads about 130 MB and must not hold up startup.
  yield* run.pipe(
    Effect.andThen(
      settings.streamChanges.pipe(
        Stream.changesWith(
          (a, b) =>
            a.providerInstances[NVIDIA_INSTANCE_ID] === b.providerInstances[NVIDIA_INSTANCE_ID],
        ),
        Stream.runForEach(() => run),
      ),
    ),
    Effect.forkScoped,
  );
});
