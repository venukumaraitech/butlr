import type { ButlrBoard, ProjectId, ThreadId } from "@butlr/contracts";
import { describe, expect, it } from "vite-plus/test";

import { boardColumns, boardThreadState, dropIndex } from "./board.logic";

const NOW = "2026-11-30T09:00:00.000Z";
const card = (id: string, column: "todo" | "doing" | "done", threadId: string | null = null) => ({
  id,
  title: id,
  notes: "",
  column,
  threadId: threadId as ThreadId | null,
  createdBy: "user" as const,
  createdAt: NOW,
  updatedAt: NOW,
});
const board: ButlrBoard = {
  projectId: "p" as ProjectId,
  cards: [card("a", "todo"), card("b", "todo", "t1"), card("c", "todo")],
  updatedAt: NOW,
};
const idle = {
  hasPendingApprovals: false,
  hasPendingUserInput: false,
  runtime: null,
  archivedAt: null,
  settledOverride: null,
  settledAt: null,
};

describe("boardThreadState", () => {
  it("reads working, waiting on you and settled threads", () => {
    expect(boardThreadState({ ...idle, runtime: { status: "running" } })).toBe("working");
    expect(boardThreadState({ ...idle, hasPendingUserInput: true })).toBe("needs-you");
    expect(boardThreadState({ ...idle, settledAt: NOW })).toBe("settled");
    expect(boardThreadState(idle)).toBe("idle");
    expect(boardThreadState(undefined)).toBe("missing");
  });
});

describe("boardColumns", () => {
  it("moves a card with its thread", () => {
    const columns = boardColumns(board, () => ({ ...idle, runtime: { status: "running" } }));
    expect(columns.todo.map((view) => view.card.id)).toEqual(["a", "c"]);
    expect(columns.doing.map((view) => view.card.id)).toEqual(["b"]);
  });
});

describe("dropIndex", () => {
  it("places a card before the card it was dropped on", () => {
    expect(dropIndex(board, "todo", "a", "c")).toBe(1);
    expect(dropIndex(board, "todo", "c", "a")).toBe(0);
    expect(dropIndex(board, "todo", "a", null)).toBeUndefined();
  });
});
