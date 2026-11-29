import { describe, expect, it } from "vite-plus/test";

import { lastQuestion, speakableText, spokenLine, summarySentence } from "./spokenLine";

const say = {
  done: (summary: string) => `Done. ${summary}`,
  doneTitle: (title: string) => `All done with ${title}.`,
  question: (question: string, name: string | null) =>
    name ? `${name}, quick question: ${question}` : `Quick question: ${question}`,
  questionTitle: (title: string) => `${title} needs your answer.`,
  approval: (title: string) => `I need your OK in ${title}.`,
  failed: (title: string) => `Something went wrong in ${title}.`,
  limited: () => "You've reached your usage limit.",
};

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
      ),
    ).toBe("Venu, quick question: Should I use Postgres or SQLite?");
  });

  it("summarizes finished work, or names the thread when there is no message", () => {
    expect(
      spokenLine({ kind: "done", title: "Login", message: "I fixed the login bug." }, null, say),
    ).toBe("Done. I fixed the login bug.");
    expect(spokenLine({ kind: "done", title: "Login fix", message: null }, null, say)).toBe(
      "All done with Login fix.",
    );
  });

  it("keeps approvals, failures and limits to one short line", () => {
    expect(spokenLine({ kind: "approval", title: "Deploy" }, null, say)).toBe(
      "I need your OK in Deploy.",
    );
    expect(spokenLine({ kind: "limited" }, null, say)).toBe("You've reached your usage limit.");
  });
});
