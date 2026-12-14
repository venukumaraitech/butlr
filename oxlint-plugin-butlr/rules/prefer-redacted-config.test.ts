import { assert, describe } from "@effect/vitest";

import { createOxlintRuleHarness } from "../test/utils.ts";

const rule = createOxlintRuleHarness("butlr/prefer-redacted-config");

describe("butlr/prefer-redacted-config", () => {
  rule.invalid(
    "reports a secret read as a plain string",
    `
      import * as Config from "effect/Config";

      export const token = Config.String("BUTLR_BITBUCKET_ACCESS_TOKEN");
    `,
    (output) => {
      assert.match(output, /Config\.Redacted\("BUTLR_BITBUCKET_ACCESS_TOKEN"\)/);
    },
  );

  rule.valid(
    "allows redacted secrets and plain non-secrets",
    `
      import * as Config from "effect/Config";

      export const token = Config.Redacted("BUTLR_BITBUCKET_ACCESS_TOKEN");
      export const keyId = Config.String("APPLE_API_KEY_ID");
      export const email = Config.String("BUTLR_BITBUCKET_EMAIL");
    `,
  );
});
