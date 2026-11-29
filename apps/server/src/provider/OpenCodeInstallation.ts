// @effect-diagnostics nodeBuiltinImport:off - Effect has no incremental digest.
/**
 * A Butlr-managed OpenCode runtime, so "Free AI with NVIDIA" works without installing anything.
 *
 * Butlr-owned. Downloads OpenCode's npm platform package from the npm registry, checks it against
 * the pinned sha512 (npm's published integrity), extracts the single executable with the system
 * tar, and checks that it runs before publishing it under `<butlr home>/tools/opencode/<version>`.
 */
import { cliArchiveTarCommand } from "@butlr/shared/cliRelease";
import * as HostProcess from "@butlr/shared/HostProcess";
import { ProviderDriverKind, type ProviderInstallState } from "@butlr/contracts";
import * as Cause from "effect/Cause";
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as SubscriptionRef from "effect/SubscriptionRef";
import { HttpClient, HttpClientError, HttpClientRequest, HttpClientResponse } from "effect/http";
import * as ChildProcess from "effect/process/ChildProcess";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";
import * as NodeCrypto from "node:crypto";

import * as ServerConfig from "../config.ts";

const DRIVER = ProviderDriverKind.make("opencode");
const DOWNLOAD_TIMEOUT = "45 minutes";
const VALIDATION_TIMEOUT = "60 seconds";
const MAX_EXECUTABLE_BYTES = 512 * 1024 * 1024;

export interface OpenCodeReleaseAsset {
  readonly version: string;
  readonly url: string;
  /** Hex of npm's published `sha512-` integrity for the tarball. */
  readonly sha512: string;
  readonly archiveBytes: number;
  /** The executable's path inside the npm tarball. */
  readonly member: string;
}

const VERSION = "2.4.2";
const npmAsset = (
  target: string,
  sha512: string,
  archiveBytes: number,
  windows = false,
): OpenCodeReleaseAsset => ({
  version: VERSION,
  url: `https://registry.npmjs.org/@opencode/cli-${target}/-/cli-${target}-${VERSION}.tgz`,
  sha512,
  archiveBytes,
  member: windows ? "package/bin/opencode.exe" : "package/bin/opencode",
});

const RELEASES: Readonly<Record<string, OpenCodeReleaseAsset>> = {
  "darwin-arm64": npmAsset(
    "darwin-arm64",
    "bd0af41849a8593aad775bb425399a901f46cb81358171acb043d335ce2b240717a5685c8e75da0ea27c5600fc72e0bfa8bcfd0530bc6a21a11002cc277d8670",
    115_204_920,
  ),
  "darwin-x64": npmAsset(
    "darwin-x64",
    "61a925c941b9e17fd8f64a2e12f9670b3724e712926fae0b58a50c303b74499617182f92b7c7078ae050195e68beb826183990934028fe08d111a4f9c31ce1b0",
    115_375_247,
  ),
  "linux-arm64": npmAsset(
    "linux-arm64",
    "3822b417079d254432636a1a7e99d26aee8599df4a90bbe4aba7f68762e1e8316245287a148bad6db0627106e02559738162711bd077dec8e61384c1bb0ff161",
    128_249_899,
  ),
  "linux-x64": npmAsset(
    "linux-x64",
    "8b1176874ea9f7d2c402b78fd03453a97d888012e428d6e744d36b064d1ae34938f12571de5d18c5c24e1dda2e8e25d69bdecae0b8d65d0edf092d271f0da55c",
    130_092_087,
  ),
  "win32-arm64": npmAsset(
    "windows-arm64",
    "7f0bbbb3f5461d66ca3f6d562759a8dfac5c76f01318833e529cc71ea41e698b71317c658c8dea3850da55971ed8f85b9abc82ff8935d89e9b1e5e4f3c5e56bb",
    125_453_873,
    true,
  ),
  "win32-x64": npmAsset(
    "windows-x64",
    "e02c7e0db7a8627a39d3af81a0173085bda378f3a1199e46e4f77cc3295d023337ceca5e6940558052d7de5956a6864d56a830eeff7d7271cea02aef15275426",
    132_638_753,
    true,
  ),
};

const resolveOpenCodeReleaseAsset = (platform: NodeJS.Platform, arch: string) =>
  RELEASES[`${platform}-${arch}`] ?? null;

export class OpenCodeInstallationError extends Schema.TaggedError<OpenCodeInstallationError>()(
  "OpenCodeInstallationError",
  {
    operation: Schema.String,
    detail: Schema.String,
    cause: Schema.optional(Schema.Defect()),
  },
) {
  override get message() {
    return this.detail;
  }
}
const isInstallationError = Schema.is(OpenCodeInstallationError);
const installationError = (operation: string, detail: string, cause?: unknown) =>
  new OpenCodeInstallationError({ operation, detail, ...(cause === undefined ? {} : { cause }) });

interface OpenCodeInstallationService {
  readonly start: Effect.Effect<ProviderInstallState, OpenCodeInstallationError>;
  readonly cancel: (
    operationId: string,
  ) => Effect.Effect<ProviderInstallState, OpenCodeInstallationError>;
  readonly state: Effect.Effect<ProviderInstallState>;
  readonly changes: Stream.Stream<ProviderInstallState>;
  readonly checkForUpdate: Effect.Effect<void>;
  readonly remove: (
    protectedBinaryPaths?: ReadonlyArray<string>,
  ) => Effect.Effect<void, OpenCodeInstallationError>;
}

export class OpenCodeInstallation extends Context.Service<
  OpenCodeInstallation,
  OpenCodeInstallationService
>()("butlr/provider/OpenCodeInstallation") {
  static readonly layer = Layer.effect(
    OpenCodeInstallation,
    Effect.gen(function* () {
      const config = yield* ServerConfig.ServerConfig;
      return yield* makeOpenCodeInstallation({ baseDir: config.baseDir });
    }),
  );
}

export interface OpenCodeInstallationOptions {
  readonly baseDir: string;
  readonly releaseAsset?: OpenCodeReleaseAsset | null;
  /** Checks a downloaded executable; defaults to running `--version`. */
  readonly validate?: (
    executablePath: string,
    expectedVersion: string,
  ) => Effect.Effect<void, OpenCodeInstallationError>;
}

const isRunning = (state: ProviderInstallState) =>
  ["downloading", "extracting", "verifying"].includes(state.phase);

export const makeOpenCodeInstallation = Effect.fn("makeOpenCodeInstallation")(function* (
  options: OpenCodeInstallationOptions,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const random = yield* SecureRandom.SecureRandom;
  const http = yield* HttpClient.HttpClient;
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const serviceScope = yield* Effect.scope;
  const platform = yield* HostProcess.Platform;
  const environment = yield* HostProcess.Environment;
  const arch = yield* HostProcess.Architecture;
  const asset =
    options.releaseAsset === undefined
      ? resolveOpenCodeReleaseAsset(platform, arch)
      : options.releaseAsset;
  const managedDirectory = path.join(options.baseDir, "tools", "opencode");
  const executableName = platform === "win32" ? "opencode.exe" : "opencode";
  const versionDirectory = (version: string) => path.join(managedDirectory, version);
  const executableFor = (version: string) => path.join(versionDirectory(version), executableName);

  const validate =
    options.validate ??
    ((executablePath: string, expectedVersion: string) =>
      spawner.string(ChildProcess.make(executablePath, ["--version"])).pipe(
        Effect.timeout(VALIDATION_TIMEOUT),
        Effect.mapError((cause) =>
          installationError("verify", "The downloaded OpenCode did not start.", cause),
        ),
        Effect.flatMap((output) =>
          output.includes(expectedVersion)
            ? Effect.void
            : installationError(
                "verify",
                `The downloaded OpenCode reported an unexpected version (${output.trim().slice(0, 80)}).`,
              ),
        ),
      ));

  const installedVersion = Effect.fn("OpenCodeInstallation.installedVersion")(function* () {
    if (asset === null) return null;
    const info = yield* fs.stat(executableFor(asset.version)).pipe(Effect.option);
    return info._tag === "Some" && info.value.type === "File" ? asset.version : null;
  });

  const idleState = (installed: string | null): ProviderInstallState => ({
    driver: DRIVER,
    operationId: null,
    phase: "idle",
    downloadedBytes: 0,
    totalBytes: asset?.archiveBytes ?? null,
    version: asset?.version ?? null,
    installedVersion: installed,
    executablePath: installed === null ? null : executableFor(installed),
    source: installed === null ? null : "managed",
    canRemove: installed !== null,
    message:
      asset === null
        ? "Butlr cannot install OpenCode on this platform. Install it yourself."
        : null,
  });

  const state = yield* SubscriptionRef.make(idleState(yield* installedVersion()));
  let running: { readonly operationId: string; readonly fiber: Fiber.Fiber<void> } | undefined;

  const report = (phase: ProviderInstallState["phase"], message: string | null) =>
    SubscriptionRef.update(state, (current): ProviderInstallState => ({
      ...current,
      phase,
      message,
    }));

  const install = Effect.fn("OpenCodeInstallation.install")(function* (
    release: OpenCodeReleaseAsset,
  ) {
    yield* fs.makeDirectory(managedDirectory, { recursive: true });
    const staging = yield* fs.makeTempDirectoryScoped({
      directory: managedDirectory,
      prefix: ".install-",
    });
    const archivePath = path.join(staging, "download.tgz");
    const executablePath = path.join(staging, executableName);
    const hash = NodeCrypto.createHash("sha512");
    let downloadedBytes = 0;
    let lastProgressAt = yield* Clock.currentTimeMillis;

    yield* report("downloading", "Downloading OpenCode.");
    yield* Effect.gen(function* () {
      const response = yield* http
        .execute(HttpClientRequest.get(release.url))
        .pipe(Effect.flatMap(HttpClientResponse.filterStatusOk));
      yield* response.stream.pipe(
        Stream.tap((chunk) =>
          Effect.gen(function* () {
            downloadedBytes += chunk.byteLength;
            if (downloadedBytes > release.archiveBytes) {
              return yield* installationError(
                "download",
                "The OpenCode download was larger than expected. Nothing was installed.",
              );
            }
            hash.update(chunk);
            const now = yield* Clock.currentTimeMillis;
            if (now - lastProgressAt >= 250) {
              lastProgressAt = now;
              yield* SubscriptionRef.update(state, (current) => ({ ...current, downloadedBytes }));
            }
          }),
        ),
        Stream.run(fs.sink(archivePath, { flag: "wx", mode: 0o600 })),
      );
    }).pipe(
      Effect.timeout(DOWNLOAD_TIMEOUT),
      Effect.mapError((cause) =>
        HttpClientError.isHttpClientError(cause) || Cause.isTimeoutError(cause)
          ? installationError(
              "download",
              "Could not download OpenCode from the npm registry. Check the network connection and any proxy settings, then try again.",
              cause,
            )
          : cause,
      ),
    );
    yield* SubscriptionRef.update(state, (current) => ({ ...current, downloadedBytes }));
    if (downloadedBytes !== release.archiveBytes || hash.digest("hex") !== release.sha512) {
      return yield* installationError(
        "download",
        "The OpenCode download failed its size or checksum check. Nothing was installed.",
      );
    }

    yield* report("extracting", "Extracting OpenCode.");
    yield* Effect.gen(function* () {
      const tar = cliArchiveTarCommand(platform, environment);
      const child = yield* spawner.spawn(
        ChildProcess.make(tar, ["-xOzf", archivePath, release.member], {
          stdout: "pipe",
          stderr: "pipe",
        }),
      );
      let extractedBytes = 0;
      yield* child.stdout.pipe(
        Stream.tap((chunk) =>
          Effect.gen(function* () {
            extractedBytes += chunk.byteLength;
            if (extractedBytes > MAX_EXECUTABLE_BYTES) {
              return yield* installationError(
                "extract",
                "The OpenCode executable exceeded its size limit.",
              );
            }
          }),
        ),
        Stream.run(fs.sink(executablePath, { flag: "wx", mode: 0o700 })),
      );
      if ((yield* child.exitCode) !== 0 || extractedBytes === 0) {
        return yield* installationError("extract", "Could not extract the OpenCode executable.");
      }
    }).pipe(Effect.scoped);
    yield* fs.remove(archivePath);
    if (platform !== "win32") yield* fs.chmod(executablePath, 0o755);

    yield* report("verifying", "Checking OpenCode.");
    yield* validate(executablePath, release.version);

    const destination = versionDirectory(release.version);
    yield* fs.remove(destination, { recursive: true }).pipe(Effect.ignore);
    yield* fs.makeDirectory(destination, { recursive: true });
    yield* fs.rename(executablePath, executableFor(release.version));
  }, Effect.scoped);

  const start = Effect.fn("OpenCodeInstallation.start")(function* () {
    const current = yield* SubscriptionRef.get(state);
    if (running !== undefined && isRunning(current)) return current;
    if (asset === null) {
      return yield* installationError(
        "install",
        "Butlr cannot install OpenCode on this platform. Install it yourself and set its path.",
      );
    }
    const operationId = yield* random.uuidV4();
    yield* SubscriptionRef.set(state, {
      ...idleState(current.installedVersion),
      operationId,
      phase: "downloading",
      message: "Downloading OpenCode.",
    });
    const work = install(asset).pipe(
      Effect.matchEffect({
        onSuccess: () =>
          SubscriptionRef.set(state, {
            ...idleState(asset.version),
            operationId,
            phase: "succeeded",
            downloadedBytes: asset.archiveBytes,
            message: "OpenCode is installed.",
          } satisfies ProviderInstallState),
        onFailure: (cause) =>
          SubscriptionRef.update(state, (latest): ProviderInstallState => ({
            ...latest,
            phase: "failed",
            message: isInstallationError(cause)
              ? cause.detail
              : "Could not install OpenCode. Check free disk space and try again.",
          })),
      }),
      Effect.onInterrupt(() =>
        SubscriptionRef.update(state, (latest): ProviderInstallState => ({
          ...latest,
          phase: "cancelled",
          message: "Installation cancelled.",
        })),
      ),
      Effect.ensuring(
        Effect.sync(() => {
          if (running?.operationId === operationId) running = undefined;
        }),
      ),
    );
    const fiber = yield* Effect.forkIn(Effect.interruptible(work), serviceScope);
    running = { operationId, fiber };
    return yield* SubscriptionRef.get(state);
  });

  const cancel = Effect.fn("OpenCodeInstallation.cancel")(function* (operationId: string) {
    if (running?.operationId === operationId) yield* Fiber.interrupt(running.fiber);
    return yield* SubscriptionRef.get(state);
  });

  // Only Butlr uses this runtime, so no other instance's binary path protects it.
  const remove = Effect.fn("OpenCodeInstallation.remove")(function* (
    _protectedBinaryPaths?: ReadonlyArray<string>,
  ) {
    if (running !== undefined) {
      return yield* installationError("remove", "Wait for the installation to finish first.");
    }
    yield* fs
      .remove(managedDirectory, { recursive: true })
      .pipe(
        Effect.mapError((cause) =>
          installationError(
            "remove",
            "Could not remove OpenCode. Close anything using it and try again.",
            cause,
          ),
        ),
      );
    yield* SubscriptionRef.set(state, idleState(null));
  });

  return OpenCodeInstallation.of({
    start: start(),
    cancel,
    state: SubscriptionRef.get(state),
    changes: SubscriptionRef.changes(state),
    checkForUpdate: Effect.void,
    remove,
  });
});
