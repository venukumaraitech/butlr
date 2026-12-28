import { describe, expect, it } from "vite-plus/test";

import {
  BUTLR_MCP_TOOL_NAMES,
  resolveT3McpSummaryAction,
  resolveT3McpToolPresentation,
} from "./t3McpToolPresentation.ts";

describe("resolveT3McpToolPresentation", () => {
  it("recognizes every Butlr tool across provider prefixes and completion suffixes", () => {
    for (const tool of BUTLR_MCP_TOOL_NAMES) {
      const presentation = resolveT3McpToolPresentation(tool);
      for (const prefix of [
        "mcp__butlr__",
        "mcp__butlr__",
        "mcp__butlr__",
        "Butlr.",
        "butlr.",
        "butlr-direct.",
        "mcp__butlr_direct__",
        "butlr/",
        "butlr:",
        "mcp_butlr_",
        "Butlr ",
        "butlr · ",
      ]) {
        expect(resolveT3McpToolPresentation(`${prefix}${tool} completed`), tool).toEqual(
          presentation,
        );
      }
      expect(resolveT3McpToolPresentation(`mcp__another-server__${tool}`), tool).toBeNull();
    }
  });
});

describe("resolveT3McpSummaryAction", () => {
  it("summarizes an action tool by the action each call ran", () => {
    expect(resolveT3McpSummaryAction("mcp__butlr__butlr_queue", { action: "list" })).toBe(
      "queue-list",
    );
    expect(resolveT3McpSummaryAction("butlr_queue", { action: "edit" })).toBe("queue-edit");
    expect(resolveT3McpSummaryAction("butlr_thread_transfer", { action: "status" })).toBe(
      "thread-transfers",
    );
    expect(resolveT3McpSummaryAction("butlr_thread_configure", {})).toBe("thread-configuration");
    expect(
      resolveT3McpSummaryAction("butlr_thread_configure", {
        toolName: "butlr_thread_configure",
        args: { modelSelection: { provider: "codex", model: "gpt-5" } },
      }),
    ).toBe("thread-configure");
    expect(resolveT3McpSummaryAction("schedule_task", { scheduledTaskId: "task-1" })).toBe(
      "schedule-update",
    );
    expect(resolveT3McpSummaryAction("delegate_task", { task: "x" })).toBe("delegate");
  });
});
