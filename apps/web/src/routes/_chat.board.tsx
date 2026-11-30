import { createFileRoute } from "@tanstack/react-router";

import { BoardPage, type BoardSearch } from "../butlr/board/BoardPage";

const param = (value: unknown) =>
  typeof value === "string" && value.length > 0 && value.length <= 200 ? value : undefined;

export const Route = createFileRoute("/_chat/board")({
  validateSearch: (raw: Record<string, unknown>): BoardSearch => {
    const env = param(raw.env);
    const project = param(raw.project);
    return { ...(env ? { env } : {}), ...(project ? { project } : {}) };
  },
  component: BoardPage,
});
