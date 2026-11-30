import { describe, expect, it } from "vite-plus/test";

import { lastQuestion, speakableText, spokenLine, summarySentence } from "./spokenLine";

const say = {
  done: [
    (summary: string, name: string | null) => `${name ? `Hey ${name}, ` : ""}done. ${summary}`,
    (summary: string) => `All set. ${summary}`,
  ],
  doneAsk: [(summary: string, question: string) => `${summary} ${question}`],
  doneTitle: [(title: string) => `All done with ${title}.`],
  question: [
    (question: string, name: string | null) =>
      name ? `${name}, quick question: ${question}` : `Quick question: ${question}`,
  ],
  questionTitle: [(title: string) => `${title} needs your answer.`],
  approval: [(title: string) => `I need your OK in ${title}.`],
  failed: [(title: string) => `Something went wrong in ${title}.`],
  limited: [() => "You've reached your usage limit."],
};
const first = () => 0;

describe("speakableText", () => {
  it("drops code, links, paths and markup", () => {
    expect(
      speakableText(
        "## Summary\n- Fixed `auth.ts` in src/login/auth.ts\n```ts\nconst a = 1;\n```\nSee [docs](https://x.dev).",
      ),
    ).toBe("Summary Fixed in See docs.");
  });
});

describe("lastQuestion", () => {
  it("finds the last question the agent asked", () => {
    expect(
      lastQuestion("I read the schema. Should I use Postgres? Or would SQLite be better for you?"),
    ).toBe("Or would SQLite be better for you?");
  });

  it("returns null when nothing is asked", () => {
    expect(lastQuestion("All tests pass.")).toBeNull();
    expect(lastQuestion(null)).toBeNull();
  });
});

describe("summarySentence", () => {
  it("speaks only the first sentence, trimmed to a short line", () => {
    expect(summarySentence("I fixed the login bug and added two tests. Details below.")).toBe(
      "I fixed the login bug and added two tests.",
    );
    const long = `${"word ".repeat(40)}end.`;
    expect(summarySentence(long)?.endsWith("…")).toBe(true);
  });
});

describe("spokenLine", () => {
  it("asks the agent's question by name", () => {
    expect(
      spokenLine(
        { kind: "question", title: "Database", message: "Should I use Postgres or SQLite?" },
        "Venu",
        say,
        first,
      ),
    ).toBe("Venu, quick question: Should I use Postgres or SQLite?");
  });

  it("summarizes finished work, or names the thread when there is no message", () => {
    const done = { kind: "done", title: "Login", message: "I fixed the login bug." } as const;
    expect(spokenLine(done, "Venu", say, first)).toBe("Hey Venu, done. I fixed the login bug.");
    expect(spokenLine({ kind: "done", title: "Login fix", message: null }, null, say)).toBe(
      "All done with Login fix.",
    );
  });

  it("varies its phrasing", () => {
    const done = { kind: "done", title: "Login", message: "I fixed the login bug." } as const;
    expect(spokenLine(done, null, say, () => 1)).toBe("All set. I fixed the login bug.");
  });

  it("asks the agent's follow-up after the summary", () => {
    expect(
      spokenLine(
        { kind: "done", title: "Login", message: "I fixed the login bug. Want me to open a PR?" },
        null,
        say,
        first,
      ),
    ).toBe("I fixed the login bug. Want me to open a PR?");
  });

  it("speaks the line the agent wrote for Butlr, cleaned of code", () => {
    expect(
      spokenLine(
        {
          kind: "done",
          title: "Login",
          message: "Long reply.",
          say: "Hey {name}, the login fix in `src/a.ts` is in. Want me to merge it?",
        },
        "Venu",
        say,
        first,
      ),
    ).toBe("Hey Venu, the login fix in is in. Want me to merge it?");
    expect(
      spokenLine(
        { kind: "done", title: "Login", message: null, say: "Hey {name}, done." },
        null,
        say,
      ),
    ).toBe("Hey, done.");
  });

  it("keeps approvals, failures and limits to one short line", () => {
    expect(spokenLine({ kind: "approval", title: "Deploy" }, null, say)).toBe(
      "I need your OK in Deploy.",
    );
    expect(spokenLine({ kind: "limited" }, null, say)).toBe("You've reached your usage limit.");
  });
});
