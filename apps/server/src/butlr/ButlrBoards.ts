/**
 * Per-project Kanban boards, one JSON file each under `<state>/boards/`.
 *
 * Butlr-owned and deliberately outside the event-sourced database, so upstream migrations never
 * collide with it. Every change is written atomically and pushed to every subscribed client.
 */
import {
  ButlrBoard,
  ButlrRequestError,
  type ButlrBoardMutation,
  type ProjectId,
} from "@butlr/contracts";
import { applyBoardMutation, emptyBoard } from "@butlr/shared/butlrBoard";
import * as Context from "effect/Context";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as Semaphore from "effect/Semaphore";
import * as Stream from "effect/Stream";
import * as SubscriptionRef from "effect/SubscriptionRef";

import * as ServerConfig from "../config.ts";

const decodeBoard = Schema.decodeUnknownEffect(Schema.fromJsonString(ButlrBoard));
const encodeBoard = Schema.encodeEffect(Schema.fromJsonString(ButlrBoard));
const SAFE_FILE_NAME = /^[A-Za-z0-9_-]+$/u;

interface ButlrBoardsShape {
  readonly get: (projectId: ProjectId) => Effect.Effect<ButlrBoard, ButlrRequestError>;
  readonly subscribe: (projectId: ProjectId) => Stream.Stream<ButlrBoard, ButlrRequestError>;
  readonly update: (
    projectId: ProjectId,
    mutation: ButlrBoardMutation,
  ) => Effect.Effect<ButlrBoard, ButlrRequestError>;
}

export class ButlrBoards extends Context.Service<ButlrBoards, ButlrBoardsShape>()(
  "butlr/butlr/ButlrBoards",
) {
  static readonly layer = Layer.effect(
    ButlrBoards,
    Effect.gen(function* () {
      const config = yield* ServerConfig.ServerConfig;
      return yield* makeButlrBoards({ directory: `${config.stateDir}/boards` });
    }),
  );
}

export const makeButlrBoards = Effect.fn("makeButlrBoards")(function* (options: {
  readonly directory: string;
}) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const random = yield* SecureRandom.SecureRandom;
  const boards = new Map<ProjectId, SubscriptionRef.SubscriptionRef<ButlrBoard>>();
  const gate = yield* Semaphore.make(1);
  const failure = (message: string) => (cause: unknown) =>
    new ButlrRequestError({ message, cause });

  const fileFor = (projectId: ProjectId) => {
    // Project ids are generated ids; anything else could escape the boards folder.
    if (!SAFE_FILE_NAME.test(projectId)) throw new Error("Invalid project id");
    return path.join(options.directory, `${projectId}.json`);
  };

  const load = Effect.fn("ButlrBoards.load")(function* (projectId: ProjectId) {
    const existing = boards.get(projectId);
    if (existing) return existing;
    const file = yield* Effect.try({
      try: () => fileFor(projectId),
      catch: failure("Unknown project."),
    });
    const now = DateTime.formatIso(yield* DateTime.now);
    const stored = yield* fs.readFileString(file).pipe(
      Effect.flatMap((text) => decodeBoard(text)),
      Effect.map((board) => (board.projectId === projectId ? board : emptyBoard(projectId, now))),
      Effect.orElseSucceed(() => emptyBoard(projectId, now)),
    );
    const ref = yield* SubscriptionRef.make(stored);
    boards.set(projectId, ref);
    return ref;
  });

  const persist = Effect.fn("ButlrBoards.persist")(function* (board: ButlrBoard) {
    const file = fileFor(board.projectId);
    yield* fs.makeDirectory(options.directory, { recursive: true });
    const temporary = `${file}.${yield* random.uuidV4()}.tmp`;
    yield* fs.writeFileString(temporary, yield* encodeBoard(board), { mode: 0o600 });
    yield* fs.rename(temporary, file);
  });

  const get: ButlrBoardsShape["get"] = (projectId) =>
    gate.withPermit(load(projectId).pipe(Effect.flatMap(SubscriptionRef.get)));

  const subscribe: ButlrBoardsShape["subscribe"] = (projectId) =>
    Stream.unwrap(gate.withPermit(load(projectId)).pipe(Effect.map(SubscriptionRef.changes)));

  const update: ButlrBoardsShape["update"] = (projectId, mutation) =>
    gate.withPermit(
      Effect.gen(function* () {
        const ref = yield* load(projectId);
        const current = yield* SubscriptionRef.get(ref);
        const now = DateTime.formatIso(yield* DateTime.now);
        const id = (yield* random.uuidV4()).slice(0, 12);
        const result = applyBoardMutation(current, mutation, { now, newId: () => id });
        if (!result.ok) return yield* new ButlrRequestError({ message: result.message });
        const next = result.board;
        yield* persist(next).pipe(Effect.mapError(failure("Could not save the board.")));
        yield* SubscriptionRef.set(ref, next);
        return next;
      }),
    );

  return ButlrBoards.of({ get, subscribe, update });
});
