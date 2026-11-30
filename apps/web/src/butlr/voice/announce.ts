import type { EnvironmentId, OrchestrationV2ThreadShell } from "@butlr/contracts";
import { runAtomCommand } from "@butlr/client-runtime/state/runtime";
import type { AtomRegistry } from "effect/reactivity";

import { getClientSettings } from "~/hooks/useSettings";
import { serverEnvironment } from "~/state/server";
import { greetingName } from "../greetingName";
import { butlrSpokenLine } from "../state";
import { shouldSpeak, speakLine, SPOKEN_TEMPLATES } from "./speak";
import { spokenLine, type SpokenMoment } from "./spokenLine";

/** The agent's spoken line and latest reply; the thread shell never carries message bodies. */
async function latestReply(
  registry: AtomRegistry.AtomRegistry,
  environmentId: EnvironmentId,
  thread: OrchestrationV2ThreadShell,
) {
  const result = await runAtomCommand(
    registry,
    butlrSpokenLine,
    { environmentId, input: { threadId: thread.id } },
    { reportFailure: false },
  );
  return result._tag === "Success" ? result.value : { say: null, reply: null };
}

/** Speaks a thread's moment (done, a question, an approval, a failure) if the person wants that. */
export async function announceThreadMoment(input: {
  readonly registry: AtomRegistry.AtomRegistry;
  readonly environmentId: EnvironmentId;
  readonly kind: "input" | "completion";
  readonly status: string;
  readonly thread: OrchestrationV2ThreadShell;
}): Promise<void> {
  if (!shouldSpeak(getClientSettings().butlrVoice)) return;
  const { thread } = input;
  const needsReply =
    input.kind === "completion" || !["approval", "failed", "limited"].includes(input.status);
  const { say, reply } = needsReply
    ? await latestReply(input.registry, input.environmentId, thread)
    : { say: null, reply: null };
  const moment: SpokenMoment =
    input.kind === "completion"
      ? { kind: "done", title: thread.title, message: reply, say }
      : input.status === "approval"
        ? { kind: "approval", title: thread.title }
        : input.status === "failed"
          ? { kind: "failed", title: thread.title }
          : input.status === "limited"
            ? { kind: "limited" }
            : { kind: "question", title: thread.title, message: reply, say };
  const config = input.registry.get(serverEnvironment.configValueAtom(input.environmentId));
  const name = config?.settings.ownerName?.trim() || greetingName(config?.accountName);
  await speakLine(spokenLine(moment, name, SPOKEN_TEMPLATES));
}
