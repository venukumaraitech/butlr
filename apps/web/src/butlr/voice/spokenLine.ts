/**
 * What Butlr says out loud: one short line, only when the person is needed or work is done.
 * Never code, paths or tool chatter. Pure, so it can be tested without a speech engine.
 */
export type SpokenMoment =
  | { readonly kind: "done"; readonly title: string; readonly message: string | null }
  | { readonly kind: "question"; readonly title: string; readonly message: string | null }
  | { readonly kind: "approval"; readonly title: string }
  | { readonly kind: "failed"; readonly title: string }
  | { readonly kind: "limited" };

export interface SpokenTemplates {
  readonly done: (summary: string) => string;
  readonly doneTitle: (title: string) => string;
  readonly question: (question: string, name: string | null) => string;
  readonly questionTitle: (title: string, name: string | null) => string;
  readonly approval: (title: string, name: string | null) => string;
  readonly failed: (title: string) => string;
  readonly limited: () => string;
}

const MAX_WORDS = 22;

/** Plain speakable prose from an assistant message: no code, links, paths or markup. */
export function speakableText(message: string): string {
  return message
    .replace(/```[\s\S]*?(```|$)/gu, " ")
    .replace(/`([^`]*)`/gu, (_match, code: string) => (/[/\\.]/u.test(code) ? " " : code))
    .replace(/!?\[([^\]]*)\]\([^)]*\)/gu, "$1")
    .replace(/https?:\/\/\S+/gu, " ")
    .replace(/(^|\s)[~./\w-]*[/\\][\w./\\-]+/gu, " ")
    .replace(/^\s{0,3}(#{1,6}|[-*+]|\d+[.)])\s+/gmu, "")
    .replace(/[*_~>#|]/gu, "")
    .replace(/\s+/gu, " ")
    .trim();
}

const sentences = (text: string) =>
  text.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/gu)?.map((part) => part.trim()) ?? [];

const short = (sentence: string) => {
  const words = sentence.split(" ");
  return words.length <= MAX_WORDS ? sentence : `${words.slice(0, MAX_WORDS).join(" ")}…`;
};

/** The agent's last question, if its message asks one. */
export function lastQuestion(message: string | null): string | null {
  if (!message) return null;
  const question = sentences(speakableText(message))
    .filter((sentence) => sentence.endsWith("?"))
    .at(-1);
  return question ? short(question) : null;
}

/** The first sentence of the agent's closing message, which is usually its summary. */
export function summarySentence(message: string | null): string | null {
  if (!message) return null;
  const first = sentences(speakableText(message)).find((sentence) => /\p{L}{2}/u.test(sentence));
  return first ? short(first) : null;
}

const shortTitle = (title: string) => short(speakableText(title)) || "your thread";

export function spokenLine(
  moment: SpokenMoment,
  name: string | null,
  say: SpokenTemplates,
): string {
  switch (moment.kind) {
    case "done": {
      const summary = summarySentence(moment.message);
      return summary ? say.done(summary) : say.doneTitle(shortTitle(moment.title));
    }
    case "question": {
      const question = lastQuestion(moment.message);
      return question
        ? say.question(question, name)
        : say.questionTitle(shortTitle(moment.title), name);
    }
    case "approval":
      return say.approval(shortTitle(moment.title), name);
    case "failed":
      return say.failed(shortTitle(moment.title));
    case "limited":
      return say.limited();
  }
}
