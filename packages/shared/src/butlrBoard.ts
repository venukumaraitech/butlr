/**
 * Per-project Kanban boards: pure state changes shared by the server and tests.
 *
 * Butlr-owned. A linked card's column follows its thread (see boardColumnForThread), so agents and
 * people never have to tidy the board by hand.
 */
import type {
  ButlrBoard,
  ButlrBoardCard,
  ButlrBoardColumn,
  ButlrBoardMutation,
  ProjectId,
} from "@butlr/contracts";

const MAX_BOARD_CARDS = 500;

export const emptyBoard = (projectId: ProjectId, now: string): ButlrBoard => ({
  projectId,
  cards: [],
  updatedAt: now,
});

export type BoardMutationResult =
  | { readonly ok: true; readonly board: ButlrBoard }
  | { readonly ok: false; readonly message: string };

const withColumnOrder = (
  cards: ReadonlyArray<ButlrBoardCard>,
  card: ButlrBoardCard,
  index: number | undefined,
) => {
  const others = cards.filter((entry) => entry.id !== card.id);
  const column = others.filter((entry) => entry.column === card.column);
  const target = index === undefined ? column.length : Math.min(index, column.length);
  const anchor = column[target];
  if (anchor === undefined) {
    const lastInColumn = column.at(-1);
    const at = lastInColumn === undefined ? others.length : others.indexOf(lastInColumn) + 1;
    return [...others.slice(0, at), card, ...others.slice(at)];
  }
  const at = others.indexOf(anchor);
  return [...others.slice(0, at), card, ...others.slice(at)];
};

/** Applies one change to a board, or says why it cannot (a missing card or a full board). */
export function applyBoardMutation(
  board: ButlrBoard,
  mutation: ButlrBoardMutation,
  context: { readonly now: string; readonly newId: () => string },
): BoardMutationResult {
  const missing = { ok: false, message: "That card is no longer on the board." } as const;
  const find = (cardId: string) => board.cards.find((entry) => entry.id === cardId);
  let cards: ReadonlyArray<ButlrBoardCard>;
  switch (mutation.type) {
    case "add": {
      if (board.cards.length >= MAX_BOARD_CARDS) {
        return { ok: false, message: "This board is full. Remove some done cards first." };
      }
      const card: ButlrBoardCard = {
        id: context.newId(),
        title: mutation.title,
        notes: mutation.notes ?? "",
        column: mutation.column ?? "todo",
        threadId: null,
        createdBy: mutation.createdBy ?? "user",
        createdAt: context.now,
        updatedAt: context.now,
      };
      cards = withColumnOrder(board.cards, card, undefined);
      break;
    }
    case "edit": {
      const card = find(mutation.cardId);
      if (card === undefined) return missing;
      const next = {
        ...card,
        ...(mutation.title === undefined ? {} : { title: mutation.title }),
        ...(mutation.notes === undefined ? {} : { notes: mutation.notes }),
        updatedAt: context.now,
      };
      cards = board.cards.map((entry) => (entry.id === card.id ? next : entry));
      break;
    }
    case "move": {
      const card = find(mutation.cardId);
      if (card === undefined) return missing;
      cards = withColumnOrder(
        board.cards,
        { ...card, column: mutation.column, updatedAt: context.now },
        mutation.index,
      );
      break;
    }
    case "link": {
      const card = find(mutation.cardId);
      if (card === undefined) return missing;
      const next = { ...card, threadId: mutation.threadId, updatedAt: context.now };
      cards = board.cards.map((entry) => (entry.id === card.id ? next : entry));
      break;
    }
    case "remove": {
      if (find(mutation.cardId) === undefined) return missing;
      cards = board.cards.filter((entry) => entry.id !== mutation.cardId);
      break;
    }
  }
  return { ok: true, board: { ...board, cards: [...cards], updatedAt: context.now } };
}

export type BoardThreadState = "working" | "needs-you" | "idle" | "settled" | "missing";

/**
 * Where a linked card shows, from its thread: working → doing, waiting on the person or finished →
 * review, settled → done. A card the person put in done stays there.
 */
export function boardColumnForThread(
  card: ButlrBoardCard,
  thread: BoardThreadState,
): ButlrBoardColumn {
  if (card.threadId === null || card.column === "done" || thread === "missing") return card.column;
  if (thread === "working") return "doing";
  if (thread === "settled") return "done";
  return "review";
}
