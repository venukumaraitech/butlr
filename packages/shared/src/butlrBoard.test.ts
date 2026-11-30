import { describe, expect, it } from "vite-plus/test";

import { applyBoardMutation, boardColumnForThread, emptyBoard } from "./butlrBoard.ts";

const NOW = "2026-11-30T09:00:00.000Z";
let next = 0;
const context = { now: NOW, newId: () => `card-${++next}` };

describe("applyBoardMutation", () => {
  it("adds, moves, links and removes cards", () => {
    const empty = emptyBoard("project-1" as never, NOW);
    const added = applyBoardMutation(empty, { type: "add", title: "Fix login" }, context);
    if (!added.ok) throw new Error(added.message);
    const card = added.board.cards[0]!;
    expect(card).toMatchObject({ title: "Fix login", column: "todo", createdBy: "user" });

    const moved = applyBoardMutation(
      added.board,
      { type: "move", cardId: card.id, column: "doing" },
      context,
    );
    expect(moved.ok && moved.board.cards[0]!.column).toBe("doing");

    const removed = applyBoardMutation(added.board, { type: "remove", cardId: card.id }, context);
    expect(removed.ok && removed.board.cards).toEqual([]);
  });

  it("says why it cannot change a missing card", () => {
    const result = applyBoardMutation(
      emptyBoard("project-1" as never, NOW),
      { type: "remove", cardId: "gone" },
      context,
    );
    expect(result).toEqual({ ok: false, message: "That card is no longer on the board." });
  });
});

describe("boardColumnForThread", () => {
  it("follows the linked thread until the card is done", () => {
    const card = {
      id: "c",
      title: "t",
      notes: "",
      column: "todo",
      threadId: "thread-1",
      createdBy: "user",
      createdAt: NOW,
      updatedAt: NOW,
    } as Parameters<typeof boardColumnForThread>[0];
    expect(boardColumnForThread(card, "working")).toBe("doing");
    expect(boardColumnForThread(card, "needs-you")).toBe("review");
    expect(boardColumnForThread({ ...card, column: "done" }, "working")).toBe("done");
  });
});
