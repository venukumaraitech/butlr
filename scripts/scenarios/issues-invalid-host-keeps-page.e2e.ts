import { expect } from "e2e";

import { test, WEB } from "./butlr.ts";

test("An invalid host filter keeps the Issues page open", WEB, async ({ butlr, app, browser }) => {
  await butlr.project("demo");
  await butlr.open("/issues?host=true");

  await app.screenshot("issues-invalid-host");
  await expect(browser.locator("h1")).toHaveText("Issues");
});
