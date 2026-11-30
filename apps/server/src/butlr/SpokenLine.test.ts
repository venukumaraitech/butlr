import { describe, expect, it } from "vite-plus/test";

import { spokenLineFromReply } from "./SpokenLine.ts";

describe("spokenLineFromReply", () => {
  it("takes the agent's last spoken line and hides it from the reply", () => {
    expect(
      spokenLineFromReply(
        "Fixed it.\n<!-- butlr-say: draft -->\nDetails.\n<!-- butlr-say: Hey Venu, done. Merge it? -->",
      ),
    ).toEqual({ say: "Hey Venu, done. Merge it?", reply: "Fixed it.\n\nDetails." });
  });

  it("has no line when the agent wrote none", () => {
    expect(spokenLineFromReply("All tests pass.")).toEqual({ say: null, reply: "All tests pass." });
  });
});
