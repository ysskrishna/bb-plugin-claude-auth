import { describe, expect, it } from "vitest";
import { choiceLabel, choiceOptions, choiceValue, deleteImpact, INHERIT, sourceLabel, valueChoice } from "./choices";
import type { State } from "./state";

const state: State = {
  keys: [
    { id: "k_work", name: "work", source: { kind: "stored" } },
    { id: "k_personal", name: "personal", source: { kind: "command", command: "echo demo" } },
  ],
  global: { kind: "key", keyId: "k_work" },
  projects: { p1: { kind: "key", keyId: "k_work" }, p2: { kind: "key", keyId: "k_personal" } },
  threads: { t1: { kind: "key", keyId: "k_work" }, t2: { kind: "key", keyId: "k_work" } },
};

describe("choices", () => {
  it("labels choices and sources", () => {
    expect(choiceLabel(state, { kind: "subscription" })).toBe("Subscription");
    expect(choiceLabel(state, { kind: "key", keyId: "k_work" })).toBe("work");
    expect(choiceLabel(state, { kind: "key", keyId: "gone" })).toBe("Unknown key");
    expect(sourceLabel("project")).toBe("project default");
  });

  it("lists subscription then keys", () => {
    expect(choiceOptions(state).map((option) => option.label)).toEqual(["Subscription", "work", "personal"]);
  });

  it("round-trips choices through select values", () => {
    for (const choice of [null, { kind: "subscription" }, { kind: "key", keyId: "k_work" }] as const) {
      expect(valueChoice(choiceValue(choice))).toEqual(choice);
    }
    expect(choiceValue(undefined)).toBe(INHERIT);
  });

  it("describes what deleting a key resets", () => {
    expect(deleteImpact(state, "k_work", { p1: "demo-app" })).toBe(
      "If you delete it: the global default falls back to Subscription; project defaults for demo-app inherit the global default; 2 thread choices fall back to its project default.",
    );
    expect(deleteImpact(state, "k_personal", {})).toContain("project defaults for p2");
    expect(deleteImpact({ ...state, projects: {}, threads: {} }, "k_personal", {})).toBe(
      "No project or thread uses it.",
    );
  });
});
