import { expect } from "e2e";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import { Exit, Path, Schema, Scope } from "effect";

import { BUTLR_HOME } from "../e2e.config.ts";
import { makeState, rpcClient, runPromise, test, WEB } from "./butlr.ts";

const encodeInput = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));
test("Showing the panel keeps its run", WEB, async ({ butlr, app, browser, screen }) => {
  await butlr.project("demo");
  const scope = await runPromise(Scope.make());
  await using _fixture = { [Symbol.asyncDispose]: () => runPromise(Scope.close(scope, Exit.void)) };
  await runPromise(
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const directory = path.join(BUTLR_HOME, "workflows");
      yield* fs.makeDirectory(directory, { recursive: true });
      yield* Effect.addFinalizer(() =>
        fs.remove(path.join(directory, "monthly-report.ts"), { force: true }).pipe(Effect.orDie),
      );
      yield* fs.writeFileString(
        path.join(directory, "monthly-report.ts"),
        `export default Butlr.workflow("monthly-report", { version: 1, payload: Schema.Struct({ title: Schema.String }) },
          Effect.fn(function* ({ title }) { yield* Butlr.title(title); }));`,
      );
      const client = yield* rpcClient(BUTLR_HOME, app.baseUrl ?? "");
      const { workflowsEnabled } = yield* client["server.getSettings"]({});
      const restore = client["server.updateSettings"]({ patch: { workflowsEnabled } });
      yield* Effect.addFinalizer(() => Effect.orDie(restore));
      yield* client["server.updateSettings"]({ patch: { workflowsEnabled: true } });
      for (const [key, title] of [
        ["june", "June report"],
        ["july", "July report"],
      ] as const) {
        yield* makeState(BUTLR_HOME).cli([
          "workflow",
          "start",
          "monthly-report",
          "--key",
          key,
          "--input",
          yield* encodeInput({ title }),
        ]);
      }
    }).pipe(Effect.provideService(Scope.Scope, scope)),
  );

  await butlr.open("/workflows");
  await screen.getByRole("heading", "July report", { exact: true }).waitFor();
  await screen
    .getByRole("navigation", "Workflow runs")
    .getByRole("button", /June report/)
    .tap();
  const selected = screen.getByRole("heading", "June report", { exact: true });
  await selected.waitFor();
  const toggle = screen.getByRole("button", "Toggle right panel");
  await toggle.tap();
  await selected.waitFor({ state: "hidden" });
  await browser.waitForURL(/\/workflows\?env=[^&]+$/);
  await toggle.tap();
  await screen.getByRole("article").waitFor();
  await app.screenshot("reopened-run");

  await expect(selected).toBeVisible();
});
