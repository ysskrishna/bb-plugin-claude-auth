import { describe, expect, it } from "vitest";
import type { State } from "./state";
import { formatStatus, parseCli, USAGE } from "./cli-args";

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

describe("formatStatus", () => {
  const state: State = {
    keys: [
      { id: "k1", name: "work", source: { kind: "stored" } },
      { id: "k2", name: "personal", source: { kind: "command", command: "echo demo" } },
    ],
    global: { kind: "key", keyId: "k1" },
    projects: { "demo-app": { kind: "subscription" } },
    threads: { t1: { kind: "key", keyId: "k2" } },
  };

  it("prints text with names, failures and the apiKeyHelper warning", () => {
    const text = formatStatus(state, { k2: "command failed" }, true, false);
    expect(text.split("\n")).toEqual([
      "Global: work",
      "Project demo-app: subscription",
      "Thread t1: personal",
      "Keys: work (stored), personal (command)",
      "Key personal: command failed",
      "Warning: Claude Code settings define apiKeyHelper, so Subscription can never win while it is set.",
    ]);
    expect(formatStatus(state, {}, false, false)).not.toContain("Warning");
  });

  it("prints JSON without commands", () => {
    const json = JSON.parse(formatStatus(state, { k2: "command failed" }, true, true));
    expect(json.apiKeyHelper).toBe(true);
    expect(json.keys).toEqual([
      { name: "work", source: "stored" },
      { name: "personal", source: "command" },
    ]);
    expect(JSON.stringify(json)).not.toContain("echo demo");
  });
});
