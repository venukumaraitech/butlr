/**
 * Butlr-owned wire contracts: the voice's spoken line and per-project Kanban boards.
 *
 * Kept out of upstream files so upstream syncs stay clean; rpc.ts registers BUTLR_RPCS once.
 */
import * as Schema from "effect/Schema";
import * as Rpc from "effect/rpc/Rpc";

import { EnvironmentAuthorizationError } from "./auth.ts";
import { IsoDateTime, ProjectId, ThreadId, TrimmedNonEmptyString } from "./baseSchemas.ts";

export const BUTLR_WS_METHODS = {
  spokenLine: "butlr.spokenLine",
  boardSubscribe: "butlr.board.subscribe",
  boardUpdate: "butlr.board.update",
  createButlrMd: "butlr.createButlrMd",
} as const;

export const ButlrSpokenLineInput = Schema.Struct({ threadId: ThreadId });
export type ButlrSpokenLineInput = typeof ButlrSpokenLineInput.Type;

/** What Butlr can say about a thread's latest reply; both are bounded and may be null. */
export const ButlrSpokenLine = Schema.Struct({
  /** The line the agent wrote to be spoken (`<!-- butlr-say: … -->`). */
  say: Schema.NullOr(Schema.String),
  /** The start of the agent's latest reply, for a summary when it wrote no line. */
  reply: Schema.NullOr(Schema.String),
});
export type ButlrSpokenLine = typeof ButlrSpokenLine.Type;

export class ButlrRequestError extends Schema.TaggedError<ButlrRequestError>()(
  "ButlrRequestError",
  { message: Schema.String, cause: Schema.optional(Schema.Defect()) },
) {}

export const BUTLR_BOARD_COLUMNS = ["ideas", "todo", "doing", "review", "done"] as const;
export const ButlrBoardColumn = Schema.Literals(BUTLR_BOARD_COLUMNS);
export type ButlrBoardColumn = typeof ButlrBoardColumn.Type;

const CardTitle = TrimmedNonEmptyString.check(Schema.isMaxLength(200));
const CardNotes = Schema.String.check(Schema.isMaxLength(4000));
const CardId = TrimmedNonEmptyString.check(Schema.isMaxLength(64));

export const ButlrBoardCard = Schema.Struct({
  id: CardId,
  title: CardTitle,
  notes: CardNotes,
  column: ButlrBoardColumn,
  /** The thread working on this card; its status moves the card on the board. */
  threadId: Schema.NullOr(ThreadId),
  createdBy: Schema.Literals(["user", "agent"]),
  createdAt: IsoDateTime,
  updatedAt: IsoDateTime,
});
export type ButlrBoardCard = typeof ButlrBoardCard.Type;

export const ButlrBoard = Schema.Struct({
  projectId: ProjectId,
  /** In display order within each column. */
  cards: Schema.Array(ButlrBoardCard),
  updatedAt: IsoDateTime,
});
export type ButlrBoard = typeof ButlrBoard.Type;

export const ButlrBoardMutation = Schema.Union([
  Schema.Struct({
    type: Schema.Literal("add"),
    title: CardTitle,
    notes: Schema.optionalKey(CardNotes),
    column: Schema.optionalKey(ButlrBoardColumn),
    createdBy: Schema.optionalKey(Schema.Literals(["user", "agent"])),
  }),
  Schema.Struct({
    type: Schema.Literal("edit"),
    cardId: CardId,
    title: Schema.optionalKey(CardTitle),
    notes: Schema.optionalKey(CardNotes),
  }),
  Schema.Struct({
    type: Schema.Literal("move"),
    cardId: CardId,
    column: ButlrBoardColumn,
    /** Position within the target column; omitted puts the card last. */
    index: Schema.optionalKey(Schema.Int.check(Schema.isGreaterThanOrEqualTo(0))),
  }),
  Schema.Struct({
    type: Schema.Literal("link"),
    cardId: CardId,
    threadId: Schema.NullOr(ThreadId),
  }),
  Schema.Struct({ type: Schema.Literal("remove"), cardId: CardId }),
]);
export type ButlrBoardMutation = typeof ButlrBoardMutation.Type;

export const ButlrBoardInput = Schema.Struct({ projectId: ProjectId });
export type ButlrBoardInput = typeof ButlrBoardInput.Type;

export const ButlrBoardUpdateInput = Schema.Struct({
  projectId: ProjectId,
  mutation: ButlrBoardMutation,
});
export type ButlrBoardUpdateInput = typeof ButlrBoardUpdateInput.Type;

const ButlrRpcError = Schema.Union([ButlrRequestError, EnvironmentAuthorizationError]);

export const WsButlrSpokenLineRpc = Rpc.make(BUTLR_WS_METHODS.spokenLine, {
  payload: ButlrSpokenLineInput,
  success: ButlrSpokenLine,
  error: ButlrRpcError,
});

export const WsButlrBoardSubscribeRpc = Rpc.make(BUTLR_WS_METHODS.boardSubscribe, {
  payload: ButlrBoardInput,
  success: ButlrBoard,
  error: ButlrRpcError,
  stream: true,
});

export const WsButlrBoardUpdateRpc = Rpc.make(BUTLR_WS_METHODS.boardUpdate, {
  payload: ButlrBoardUpdateInput,
  success: ButlrBoard,
  error: ButlrRpcError,
});

export const ButlrCreateButlrMdInput = Schema.Struct({ cwd: TrimmedNonEmptyString });
export type ButlrCreateButlrMdInput = typeof ButlrCreateButlrMdInput.Type;

/** `created` is false when the project already had a BUTLR.md, which is never overwritten. */
export const ButlrCreateButlrMdResult = Schema.Struct({ created: Schema.Boolean });
export type ButlrCreateButlrMdResult = typeof ButlrCreateButlrMdResult.Type;

export const WsButlrCreateButlrMdRpc = Rpc.make(BUTLR_WS_METHODS.createButlrMd, {
  payload: ButlrCreateButlrMdInput,
  success: ButlrCreateButlrMdResult,
  error: ButlrRpcError,
});
