import { describe, expect, it } from "vitest";
import { USAGE, parseCli } from "./cli-args";

describe("parseCli", () => {
  it("parses status", () => {
    expect(parseCli(["status"])).toEqual({ command: "status", json: false });
    expect(parseCli(["status", "--json"])).toEqual({ command: "status", json: true });
  });

  it("parses use with each level", () => {
    expect(parseCli(["use", "work", "--global"])).toEqual({
      command: "use",
      target: { kind: "key", name: "work" },
      level: { kind: "global" },
    });
    expect(parseCli(["use", "--project", "demo-app", "subscription"])).toEqual({
      command: "use",
      target: { kind: "subscription" },
      level: { kind: "project", id: "demo-app" },
    });
    expect(parseCli(["use", "inherit", "--thread", "t1"])).toEqual({
      command: "use",
      target: { kind: "inherit" },
      level: { kind: "thread", id: "t1" },
    });
    expect(parseCli(["use", "work", "--thread"])).toEqual({
      command: "use",
      target: { kind: "key", name: "work" },
      level: { kind: "thread", id: undefined },
    });
  });

  it("requires exactly one target and one level flag", () => {
    for (const argv of [
      [],
      ["nope"],
      ["status", "--bogus"],
      ["status", "--json", "--json"],
      ["use"],
      ["use", "work"],
      ["use", "--global"],
      ["use", "work", "personal", "--global"],
      ["use", "work", "--global", "--thread"],
      ["use", "work", "--project"],
      ["use", "work", "--global", "--json"],
    ]) {
      expect(parseCli(argv)).toBe(USAGE);
    }
  });
});
