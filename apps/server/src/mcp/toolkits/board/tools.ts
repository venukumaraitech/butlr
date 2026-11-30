import {
  ButlrBoard,
  ButlrBoardMutation,
  OrchestratorMcpFailure,
  ProjectId,
} from "@butlr/contracts";
import * as Schema from "effect/Schema";
import { Tool, Toolkit } from "effect/ai";

import * as ButlrBoards from "../../../butlr/ButlrBoards.ts";
import * as Orchestrator from "../../../orchestration-v2/Orchestrator.ts";
import * as ThreadManagementService from "../../../orchestration-v2/ThreadManagementService.ts";
import * as McpInvocationContext from "../../McpInvocationContext.ts";

const shared = {
  success: ButlrBoard,
  failure: OrchestratorMcpFailure,
  failureMode: "return" as const,
  dependencies: [
    McpInvocationContext.McpInvocationContext,
    Orchestrator.OrchestratorV2,
    ThreadManagementService.ThreadManagementService,
    ButlrBoards.ButlrBoards,
  ],
};

const projectId = Schema.optional(
  ProjectId.annotate({ description: "Defaults to your thread's project." }),
);

export const BoardToolkit = Toolkit.make(
  Tool.make("butlr_board_read", {
    ...shared,
    description:
      "Read the project's Kanban board the user sees in Butlr: their tasks and to-dos as cards in ideas, todo, doing, review and done, each with its linked thread.",
    parameters: Schema.Struct({ projectId }),
  }).annotate(Tool.Readonly, true),
  Tool.make("butlr_board_update", {
    ...shared,
    description:
      "Change the project's board the user watches: add a card for follow-up work you found, move a card as its work progresses, link it to a thread, edit or remove it.",
    parameters: Schema.Struct({ projectId, mutation: ButlrBoardMutation }),
  }).annotate(Tool.Destructive, false),
);
