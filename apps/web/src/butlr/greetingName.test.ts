import { describe, expect, it } from "vite-plus/test";

import { greetingName } from "./greetingName";

describe("greetingName", () => {
  it("greets the first name of the account", () => {
    expect(greetingName("venu")).toBe("Venu");
    expect(greetingName("venu.kumar")).toBe("Venu");
    expect(greetingName("Venu Kumar")).toBe("Venu");
    expect(greetingName("venuk42")).toBe("Venuk");
  });

  it("leaves out generic or empty accounts", () => {
    expect(greetingName("Administrator")).toBeNull();
    expect(greetingName("root")).toBeNull();
    expect(greetingName("")).toBeNull();
    expect(greetingName(undefined)).toBeNull();
    expect(greetingName("42")).toBeNull();
  });
});
