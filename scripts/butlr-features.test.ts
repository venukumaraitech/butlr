import * as NodeServices from "@effect/platform-node/NodeServices";
import { BUTLR_FEATURES } from "@butlr/shared/butlrFeatures";
import { assert, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Path from "effect/Path";

// Butlr Connect turns on only when these are built into the app (apps/web/src/cloud/publicConfig.ts).
const CONNECT_BUILD_KEYS = /VITE_CLERK_|VITE_BUTLR_RELAY_URL/u;

it.effect("keeps Butlr Connect out of Butlr's builds while it is switched off", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const workflows = path.join(import.meta.dirname, "..", ".github", "workflows");
    const offenders: Array<string> = [];
    for (const name of yield* fs.readDirectory(workflows)) {
      if (!/\.ya?ml$/u.test(name)) continue;
      if (CONNECT_BUILD_KEYS.test(yield* fs.readFileString(path.join(workflows, name)))) {
        offenders.push(name);
      }
    }
    if (!BUTLR_FEATURES.butlrConnect) assert.deepEqual(offenders, []);
  }).pipe(Effect.provide(NodeServices.layer)),
);
