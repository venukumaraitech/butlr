import type { ButlrBoard, ButlrBoardCard, ButlrBoardColumn, ThreadId } from "@butlr/contracts";
import { BUTLR_BOARD_COLUMNS } from "@butlr/contracts";
import { boardColumnForThread, type BoardThreadState } from "@butlr/shared/butlrBoard";

/** What the board needs of a linked thread's shell. */
export interface BoardThreadInput {
  readonly hasPendingApprovals: boolean;
  readonly hasPendingUserInput: boolean;
  readonly runtime: { readonly status: string } | null;
  readonly archivedAt: string | null;
  readonly settledOverride: "settled" | "active" | null;
  readonly settledAt: string | null;
}

export function boardThreadState(thread: BoardThreadInput | undefined): BoardThreadState {
  if (thread === undefined) return "missing";
  if (thread.hasPendingApprovals || thread.hasPendingUserInput) return "needs-you";
  const status = thread.runtime?.status;
  if (status !== undefined && ["queued", "starting", "running", "preparing"].includes(status)) {
    return "working";
  }
  const settled =
    thread.archivedAt !== null ||
    thread.settledOverride === "settled" ||
    (thread.settledAt !== null && thread.settledOverride !== "active");
  return settled ? "settled" : "idle";
}

export interface BoardCardView {
  readonly card: ButlrBoardCard;
  readonly thread: BoardThreadState;
}

/** Cards grouped by the column they show in: a linked thread's state moves its card. */
export function boardColumns(
  board: ButlrBoard | null,
  threadFor: (threadId: ThreadId) => BoardThreadInput | undefined,
): Record<ButlrBoardColumn, ReadonlyArray<BoardCardView>> {
  const columns = Object.fromEntries(
    BUTLR_BOARD_COLUMNS.map((column) => [column, [] as Array<BoardCardView>]),
  ) as Record<ButlrBoardColumn, Array<BoardCardView>>;
  for (const card of board?.cards ?? []) {
    const thread = card.threadId === null ? "missing" : boardThreadState(threadFor(card.threadId));
    columns[boardColumnForThread(card, thread)].push({ card, thread });
  }
  return columns;
}

/** Where a dropped card lands among a column's stored cards, given the card it was dropped on. */
export function dropIndex(
  board: ButlrBoard,
  column: ButlrBoardColumn,
  draggedId: string,
  beforeId: string | null,
): number | undefined {
  if (beforeId === null) return undefined;
  const others = board.cards.filter((card) => card.column === column && card.id !== draggedId);
  const index = others.findIndex((card) => card.id === beforeId);
  return index === -1 ? undefined : index;
}
