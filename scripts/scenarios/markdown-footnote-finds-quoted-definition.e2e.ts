import { expect } from "e2e";

import { test, WEB } from "./butlr.ts";

test(
  "A Markdown footnote can use a definition in a later blockquote",
  WEB,
  async ({ butlr, app, browser, screen }) => {
    const markdown = [
      "See the source[^source].",
      "",
      "Background paragraph. ".repeat(220),
      "",
      "## Sources",
      "",
      "> [^source]: Quoted source note.",
      "",
    ].join("\n");
    const project = await butlr.project("documentation", { "sources.md": markdown });
    const thread = await butlr.thread({
      project,
      title: "Source notes",
      messages: ['See :codex-file-citation{path="sources.md"}'],
    });
    await butlr.open(thread);

    await screen.getByRole("button", /^Agent See/).tap();
    await screen.getByRole("link", /^sources\.md/).tap();
    await screen.getByRole("button", "Show rendered markdown").tap();
    await screen.getByText("See the source", { exact: false }).waitFor();
    await app.screenshot("quoted-footnote-definition");
    await expect(browser.locator("a[data-footnote-ref]")).toHaveCount(1);
    await expect(browser.locator("section[data-footnotes]")).toContainText("Quoted source note.");
  },
);
