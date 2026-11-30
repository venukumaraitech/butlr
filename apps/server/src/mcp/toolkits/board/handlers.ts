import { OrchestratorMcpFailure, type ProjectId } from "@butlr/contracts";
import * as Effect from "effect/Effect";

import * as ButlrBoards from "../../../butlr/ButlrBoards.ts";
import * as Orchestrator from "../../../orchestration-v2/Orchestrator.ts";
import * as McpInvocationContext from "../../McpInvocationContext.ts";
import * as McpToolAccess from "../../McpToolAccess.ts";
import { BoardToolkit } from "./tools.ts";

const projectFor = Effect.fn("BoardToolkit.project")(function* (requested: ProjectId | undefined) {
  if (requested !== undefined) return requested;
  const scope = yield* McpInvocationContext.McpInvocationContext;
  const engine = yield* Orchestrator.OrchestratorV2;
  const shell =
    scope.thread === undefined
      ? null
      : yield* engine.getThreadShell(scope.thread.threadId).pipe(Effect.orElseSucceed(() => null));
  if (shell == null) {
    return yield* new OrchestratorMcpFailure({
      code: "invalid_request",
      message: "Name the projectId; this call is not from a thread.",
    });
  }
  return shell.projectId;
});

const failure = (error: { readonly message: string }) =>
  new OrchestratorMcpFailure({ code: "invalid_request", message: error.message });

export const layer = McpToolAccess.toLayer(BoardToolkit, {
  butlr_board_read: McpToolAccess.reads((input) =>
    Effect.gen(function* () {
      const boards = yield* ButlrBoards.ButlrBoards;
      return yield* boards.get(yield* projectFor(input.projectId)).pipe(Effect.mapError(failure));
    }),
  ),
  butlr_board_update: McpToolAccess.writes((input) =>
    Effect.gen(function* () {
      const boards = yield* ButlrBoards.ButlrBoards;
      const mutation =
        input.mutation.type === "add"
          ? { ...input.mutation, createdBy: "agent" as const }
          : input.mutation;
      return yield* boards
        .update(yield* projectFor(input.projectId), mutation)
        .pipe(Effect.mapError(failure));
    }),
  ),
});
