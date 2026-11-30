import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { expect, it } from "@effect/vitest";
import type { ProjectId } from "@butlr/contracts";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";

import { makeButlrBoards } from "./ButlrBoards.ts";

const PROJECT = "project-1" as ProjectId;

it.layer(Layer.mergeAll(NodeServices.layer, NodeCrypto.layer))("ButlrBoards", (it) => {
  it.effect("keeps a project's cards across restarts", () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const directory = yield* fs.makeTempDirectoryScoped();
      const boards = yield* makeButlrBoards({ directory });
      const added = yield* boards.update(PROJECT, { type: "add", title: "Ship the board" });
      expect(added.cards.map((card) => card.title)).toEqual(["Ship the board"]);

      const reopened = yield* makeButlrBoards({ directory });
      const board = yield* reopened.get(PROJECT);
      expect(board.cards.map((card) => card.title)).toEqual(["Ship the board"]);
    }).pipe(Effect.scoped),
  );

  it.effect("refuses a project id that is not a plain id", () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const boards = yield* makeButlrBoards({ directory: yield* fs.makeTempDirectoryScoped() });
      const error = yield* boards.get("../escape" as ProjectId).pipe(Effect.flip);
      expect(error.message).toBe("Unknown project.");
    }).pipe(Effect.scoped),
  );
});
