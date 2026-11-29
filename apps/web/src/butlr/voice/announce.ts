import type { EnvironmentId, OrchestrationV2ThreadShell } from "@butlr/contracts";
import type { AtomRegistry } from "effect/reactivity";

import { getClientSettings } from "~/hooks/useSettings";
import { serverEnvironment } from "~/state/server";
import { greetingName } from "../greetingName";
import { shouldSpeak, speakLine, SPOKEN_TEMPLATES } from "./speak";
import { spokenLine, type SpokenMoment } from "./spokenLine";

/** Speaks a thread's moment (done, a question, an approval, a failure) if the person wants that. */
export function announceThreadMoment(input: {
  readonly registry: AtomRegistry.AtomRegistry;
  readonly environmentId: EnvironmentId;
  readonly kind: "input" | "completion";
  readonly status: string;
  readonly thread: OrchestrationV2ThreadShell;
}): void {
  if (!shouldSpeak(getClientSettings().butlrVoice)) return;
  const { thread } = input;
  const message =
    thread.latestVisibleMessage?.role === "assistant" ? thread.latestVisibleMessage.text : null;
  const moment: SpokenMoment =
    input.kind === "completion"
      ? { kind: "done", title: thread.title, message }
      : input.status === "approval"
        ? { kind: "approval", title: thread.title }
        : input.status === "failed"
          ? { kind: "failed", title: thread.title }
          : input.status === "limited"
            ? { kind: "limited" }
            : { kind: "question", title: thread.title, message };
  const config = input.registry.get(serverEnvironment.configValueAtom(input.environmentId));
  const name = config?.settings.ownerName?.trim() || greetingName(config?.accountName);
  void speakLine(spokenLine(moment, name, SPOKEN_TEMPLATES));
}
