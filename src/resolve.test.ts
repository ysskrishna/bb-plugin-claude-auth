import { describe, expect, it } from "vitest";
import { resolveChoice } from "./resolve";
import type { State } from "./state";

const state: State = {
  keys: [{ id: "k1", name: "work", source: { kind: "stored" } }],
  global: { kind: "subscription" },
  projects: { "demo-app": { kind: "key", keyId: "k1" } },
  threads: { t1: { kind: "subscription" } },
};

describe("resolveChoice", () => {
  it("prefers the thread entry", () => {
    expect(resolveChoice(state, "t1", "demo-app")).toEqual({ choice: { kind: "subscription" }, from: "thread" });
  });

  it("falls back to the project entry", () => {
    expect(resolveChoice(state, "t2", "demo-app")).toEqual({ choice: { kind: "key", keyId: "k1" }, from: "project" });
  });

  it("falls back to global", () => {
    expect(resolveChoice(state, "t2", "other")).toEqual({ choice: { kind: "subscription" }, from: "global" });
  });

  it("skips levels whose id is null", () => {
    expect(resolveChoice(state, null, "demo-app").from).toBe("project");
    expect(resolveChoice(state, "t1", null).from).toBe("thread");
    expect(resolveChoice(state, null, null).from).toBe("global");
  });
});
