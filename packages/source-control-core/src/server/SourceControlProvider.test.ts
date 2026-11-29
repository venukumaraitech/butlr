import { assert, it } from "@effect/vitest";

import {
  repositoryPathFromRemoteUrl,
  transportSafeSourceControlErrorValue,
} from "./SourceControlProvider.ts";

it("removes URL credentials, query parameters, and fragments from error transport values", () => {
  assert.strictEqual(
    transportSafeSourceControlErrorValue(
      "https://user:secret@example.test/org/repo/pull/42?token=secret#discussion",
    ),
    "https://example.test/org/repo/pull/42",
  );
});

it.each([
  ["git@github.com:Butlr/butlr.git", "Butlr/butlr"],
  ["git@github.com:/Butlr/butlr.git", "Butlr/butlr"],
  ["github.com:Butlr/butlr.git", "Butlr/butlr"],
  ["github.com:/Butlr/butlr.git", "Butlr/butlr"],
  ["gitlab.com:Butlr/platform/butlr", "Butlr/platform/butlr"],
  ["hg::user@host:Owner/Repo.git", null],
  ["https://github.com/Butlr/butlr.git", "Butlr/butlr"],
  ["https://github.com/Butlr/butlr.git?view=compact", "Butlr/butlr"],
  ["https://github.com/Butlr/butlr.git#section", "Butlr/butlr"],
  ["C:/repos/butlr", null],
  ["file:///tmp/Butlr/butlr.git", null],
])("reads the repository path of %s", (remoteUrl, expected) => {
  assert.strictEqual(repositoryPathFromRemoteUrl(remoteUrl), expected);
});
