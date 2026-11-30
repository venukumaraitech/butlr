/**
 * What Butlr's voice says about a thread: the line the agent wrote to be spoken, or the start of its
 * latest reply. Read from a small recent window of the thread, never the whole transcript, and
 * bounded, so voice announcements cost almost nothing on the wire.
 *
 * Butlr-owned.
 */
import { ButlrRequestError, type ButlrSpokenLine, type ThreadId } from "@butlr/contracts";
import * as Effect from "effect/Effect";

import * as ThreadManagementService from "../orchestration-v2/ThreadManagementService.ts";

const RECENT_ROWS = 40;
const MAX_SAY = 280;
const MAX_REPLY = 600;
const SAY_COMMENT = /<!--\s*butlr-say:\s*([\s\S]*?)\s*-->/giu;

/** The agent's spoken line (its last `butlr-say` comment) and its reply without such comments. */
export function spokenLineFromReply(text: string): ButlrSpokenLine {
  const lines = [...text.matchAll(SAY_COMMENT)].map((match) => match[1]!.trim()).filter(Boolean);
  const say = lines.at(-1)?.slice(0, MAX_SAY) ?? null;
  const reply = text.replace(SAY_COMMENT, "").trim().slice(0, MAX_REPLY);
  return { say, reply: reply || null };
}

export const getSpokenLine = Effect.fn("SpokenLine.get")(function* (threadId: ThreadId) {
  const threads = yield* ThreadManagementService.ThreadManagementService;
  const window = yield* threads
    .getThreadSnapshotWindow(threadId, { rowLimit: RECENT_ROWS })
    .pipe(
      Effect.mapError(
        (cause) => new ButlrRequestError({ message: "Could not read the thread.", cause }),
      ),
    );
  const latest = window.projection.messages
    .filter((message) => message.role === "assistant" && !message.streaming)
    .at(-1);
  return latest ? spokenLineFromReply(latest.text) : { say: null, reply: null };
});
