/**
 * What Butlr says out loud: one short line, only when the person is needed or work is done.
 * Never code, paths or tool chatter. Pure, so it can be tested without a speech engine.
 */
/** `say` is the line the agent wrote to be spoken; it wins over anything derived from `message`. */
export type SpokenMoment =
  | {
      readonly kind: "done";
      readonly title: string;
      readonly message: string | null;
      readonly say?: string | null;
    }
  | {
      readonly kind: "question";
      readonly title: string;
      readonly message: string | null;
      readonly say?: string | null;
    }
  | { readonly kind: "approval"; readonly title: string }
  | { readonly kind: "failed"; readonly title: string }
  | { readonly kind: "limited" };

type Phrasings<Args extends ReadonlyArray<unknown>> = ReadonlyArray<(...args: Args) => string>;

/** Several phrasings per moment, so Butlr does not sound the same every time. */
export interface SpokenTemplates {
  readonly done: Phrasings<[summary: string, name: string | null]>;
  readonly doneAsk: Phrasings<[summary: string, question: string, name: string | null]>;
  readonly doneTitle: Phrasings<[title: string, name: string | null]>;
  readonly question: Phrasings<[question: string, name: string | null]>;
  readonly questionTitle: Phrasings<[title: string, name: string | null]>;
  readonly approval: Phrasings<[title: string, name: string | null]>;
  readonly failed: Phrasings<[title: string, name: string | null]>;
  readonly limited: Phrasings<[]>;
}

/** Picks one of `count` phrasings. */
export type PickPhrasing = (count: number) => number;
const randomPhrasing: PickPhrasing = (count) => Math.floor(Math.random() * count);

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

/** The agent's own spoken line, made safe to say: plain prose, one short breath. */
function agentLine(say: string | null | undefined, name: string | null): string | null {
  // Agents write {name} for the person; they rarely know it themselves.
  const named = say ? say.replace(/\s*\{name\}/gu, name ? ` ${name}` : "").trim() : "";
  const text = speakableText(named);
  if (!/\p{L}{2}/u.test(text)) return null;
  return sentences(text).slice(0, 3).map(short).join(" ");
}

export function spokenLine(
  moment: SpokenMoment,
  name: string | null,
  templates: SpokenTemplates,
  pick: PickPhrasing = randomPhrasing,
): string {
  const say = <Args extends ReadonlyArray<unknown>>(phrasings: Phrasings<Args>, ...args: Args) => {
    const index = Math.min(Math.max(pick(phrasings.length), 0), phrasings.length - 1);
    return phrasings[index]!(...args);
  };
  switch (moment.kind) {
    case "done": {
      const own = agentLine(moment.say, name);
      if (own) return own;
      const summary = summarySentence(moment.message);
      const question = lastQuestion(moment.message);
      if (summary && question && question !== summary) {
        return say(templates.doneAsk, summary, question, name);
      }
      return summary
        ? say(templates.done, summary, name)
        : say(templates.doneTitle, shortTitle(moment.title), name);
    }
    case "question": {
      const own = agentLine(moment.say, name);
      if (own) return own;
      const question = lastQuestion(moment.message);
      return question
        ? say(templates.question, question, name)
        : say(templates.questionTitle, shortTitle(moment.title), name);
    }
    case "approval":
      return say(templates.approval, shortTitle(moment.title), name);
    case "failed":
      return say(templates.failed, shortTitle(moment.title), name);
    case "limited":
      return say(templates.limited);
  }
}
