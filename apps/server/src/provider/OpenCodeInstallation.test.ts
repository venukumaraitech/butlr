import * as NodeServices from "@effect/platform-node/NodeServices";
import * as PlatformNodeCrypto from "@effect/platform-node/NodeCrypto";
import { expect, it } from "@effect/vitest";
import * as HostProcess from "@butlr/shared/HostProcess";
import * as Digest from "effect/crypto/Digest";
import * as Effect from "effect/Effect";
import * as Hex from "effect/encoding/Hex";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";
import { HttpClient, HttpClientResponse } from "effect/http";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

import * as OpenCodeInstallation from "./OpenCodeInstallation.ts";

const makeArchive = Effect.fn("test.makeOpenCodeArchive")(function* (baseDir: string) {
  const fs = yield* FileSystem.FileSystem;
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  yield* fs.makeDirectory(`${baseDir}/pkg/package/bin`, { recursive: true });
  yield* fs.writeFileString(`${baseDir}/pkg/package/bin/opencode`, "#!/bin/sh\necho 2.4.2\n");
  yield* fs.writeFileString(`${baseDir}/pkg/package/package.json`, "{}");
  yield* spawner.string(
    ChildProcess.make("tar", [
      "-czf",
      `${baseDir}/opencode.tgz`,
      "-C",
      `${baseDir}/pkg`,
      "package",
    ]),
  );
  return yield* fs.readFile(`${baseDir}/opencode.tgz`);
});

const makeHarness = Effect.fn("test.makeOpenCodeInstallation")(function* (input: {
  readonly corrupt?: boolean;
}) {
  const fs = yield* FileSystem.FileSystem;
  const baseDir = yield* fs.makeTempDirectoryScoped({ prefix: "butlr-opencode-install-test-" });
  const archive = yield* makeArchive(baseDir);
  const digest = yield* Digest.Digest;
  const sha512 = Hex.encode(yield* digest.digest(Digest.sha512, archive).pipe(Effect.orDie));
  const served = input.corrupt
    ? archive.map((byte, index) => (index === 10 ? byte ^ 1 : byte))
    : archive;
  const installation = yield* OpenCodeInstallation.makeOpenCodeInstallation({
    baseDir,
    releaseAsset: {
      version: "2.4.2",
      url: "https://registry.npmjs.org/@opencode/cli-test/-/cli-test-2.4.2.tgz",
      sha512,
      archiveBytes: archive.length,
      member: "package/bin/opencode",
    },
    validate: () => Effect.void,
  }).pipe(
    Effect.provideService(HostProcess.Platform, "linux"),
    Effect.provideService(HostProcess.Architecture, "x64"),
    Effect.provideService(HostProcess.Environment, {}),
    Effect.provideService(
      HttpClient.HttpClient,
      HttpClient.make((request) =>
        Effect.succeed(
          Object.defineProperty(HttpClientResponse.fromWeb(request, new Response(null)), "stream", {
            value: Stream.succeed(served),
          }),
        ),
      ),
    ),
  );
  return { installation, baseDir, fs };
});

const settled = (installation: OpenCodeInstallation.OpenCodeInstallation["Service"]) =>
  installation.changes.pipe(
    Stream.filter((state) => ["succeeded", "failed", "cancelled"].includes(state.phase)),
    Stream.runHead,
    Effect.flatMap(Effect.fromOption),
  );

const layer = Layer.mergeAll(NodeServices.layer, PlatformNodeCrypto.layer);

it.layer(layer)("OpenCodeInstallation", (it) => {
  it.effect("installs the verified executable and removes it again", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const { installation, baseDir, fs } = yield* makeHarness({});
        yield* installation.start;
        const done = yield* settled(installation);
        const executable = `${baseDir}/tools/opencode/2.4.2/opencode`;
        expect(done.phase).toBe("succeeded");
        expect(done.installedVersion).toBe("2.4.2");
        expect(done.executablePath).toBe(executable);
        expect(yield* fs.readFileString(executable)).toContain("echo 2.4.2");

        yield* installation.remove();
        expect(yield* fs.exists(executable)).toBe(false);
        expect((yield* installation.state).installedVersion).toBeNull();
      }),
    ),
  );

  it.effect("rejects a download that fails its checksum without publishing anything", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const { installation, baseDir, fs } = yield* makeHarness({ corrupt: true });
        yield* installation.start;
        const done = yield* settled(installation);
        expect(done.phase).toBe("failed");
        expect(done.message).toContain("checksum");
        expect(yield* fs.exists(`${baseDir}/tools/opencode/2.4.2/opencode`)).toBe(false);
      }),
    ),
  );
});
