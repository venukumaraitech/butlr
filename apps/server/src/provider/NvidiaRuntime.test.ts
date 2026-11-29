import * as NodeServices from "@effect/platform-node/NodeServices";
import { expect, it } from "@effect/vitest";
import {
  ProviderDriverKind,
  ProviderInstanceId,
  type ProviderInstallState,
} from "@butlr/contracts";
import { nvidiaProviderInstance } from "@butlr/shared/butlrNvidia";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";

import * as ServerSettings from "../serverSettings.ts";
import { ensureNvidiaRuntime } from "./NvidiaRuntime.ts";
import * as OpenCodeInstallation from "./OpenCodeInstallation.ts";

const NVIDIA = ProviderInstanceId.make("nvidia");
const idle: ProviderInstallState = {
  driver: ProviderDriverKind.make("opencode"),
  operationId: null,
  phase: "idle",
  downloadedBytes: 0,
  totalBytes: null,
  version: "2.4.2",
  installedVersion: null,
  executablePath: null,
  canRemove: false,
  message: null,
};

const installation = (options: { readonly installed: boolean; readonly starts: string[] }) => {
  const done = {
    ...idle,
    operationId: "op-1",
    phase: "succeeded" as const,
    installedVersion: "2.4.2",
    executablePath: "/managed/opencode",
  };
  return Layer.mock(OpenCodeInstallation.OpenCodeInstallation)({
    state: Effect.succeed(options.installed ? done : idle),
    start: Effect.sync(() => {
      options.starts.push("start");
      return { ...idle, operationId: "op-1", phase: "downloading" as const };
    }),
    changes: Stream.succeed(done),
    cancel: () => Effect.die("unused"),
    checkForUpdate: Effect.void,
    remove: () => Effect.void,
  });
};

const binaryPathOf = Effect.gen(function* () {
  const settings = yield* ServerSettings.ServerSettingsService;
  const config = (yield* settings.getSettings).providerInstances[NVIDIA]?.config;
  return config !== null && typeof config === "object" && "binaryPath" in config
    ? config.binaryPath
    : undefined;
});

const withNvidia = ServerSettings.ServerSettingsService.layerTest({
  providerInstances: { [NVIDIA]: nvidiaProviderInstance({ apiKey: "nvapi-test" }) },
});

it.effect("installs the engine and points a new NVIDIA setup at it", () => {
  const starts: string[] = [];
  return Effect.gen(function* () {
    yield* ensureNvidiaRuntime();
    expect(starts).toEqual(["start"]);
    expect(yield* binaryPathOf).toBe("/managed/opencode");
  }).pipe(
    Effect.provide(
      Layer.mergeAll(withNvidia, installation({ installed: false, starts }), NodeServices.layer),
    ),
  );
});

it.effect("reuses an engine that is already installed without downloading again", () => {
  const starts: string[] = [];
  return Effect.gen(function* () {
    yield* ensureNvidiaRuntime();
    expect(starts).toEqual([]);
    expect(yield* binaryPathOf).toBe("/managed/opencode");
  }).pipe(
    Effect.provide(
      Layer.mergeAll(withNvidia, installation({ installed: true, starts }), NodeServices.layer),
    ),
  );
});

it.effect("does nothing without an NVIDIA setup", () => {
  const starts: string[] = [];
  return Effect.gen(function* () {
    yield* ensureNvidiaRuntime();
    expect(starts).toEqual([]);
    expect(yield* binaryPathOf).toBeUndefined();
  }).pipe(
    Effect.provide(
      Layer.mergeAll(
        ServerSettings.ServerSettingsService.layerTest(),
        installation({ installed: false, starts }),
        NodeServices.layer,
      ),
    ),
  );
});
