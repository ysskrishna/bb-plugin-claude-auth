import { describe, expect, it } from "vitest";
import { envEntries } from "./env";
import { emptyState, type State } from "./state";

const state: State = {
  keys: [{ id: "k1", name: "work", source: { kind: "stored" } }],
  global: { kind: "subscription" },
  projects: { "demo-app": { kind: "key", keyId: "k1" } },
  threads: { t1: { kind: "subscription" } },
};
const token = (id: string) => `token-for-${id}`;

describe("envEntries", () => {
  it("contributes nothing for subscription", () => {
    expect(envEntries(emptyState(), { threadId: "t", projectId: "p" }, token)).toEqual([]);
    expect(envEntries(state, { threadId: "t1", projectId: "demo-app" }, token)).toEqual([]);
  });

  it("routes a key through the proxy with a token, never the key", () => {
    const entries = envEntries(state, { threadId: "t2", projectId: "demo-app" }, token);
    expect(Object.fromEntries(entries.map((e) => [e.name, e.value]))).toEqual({
      ANTHROPIC_BASE_URL: { serverPath: "/api/v1/plugins/claude-auth-mode/http" },
      ANTHROPIC_API_KEY: "token-for-k1",
      CLAUDE_CODE_PROVIDER_MANAGED_BY_HOST: "1",
      ENABLE_TOOL_SEARCH: "true",
      _CLAUDE_CODE_ASSUME_FIRST_PARTY_BASE_URL: "1",
    });
    for (const entry of entries) expect(entry.reason).toBe('Claude Auth Mode: key "work" (project default)');
  });

  it("names the level the choice came from", () => {
    const thread: State = { ...state, threads: { t1: { kind: "key", keyId: "k1" } } };
    expect(envEntries(thread, { threadId: "t1", projectId: null }, token)[0]?.reason).toContain("(thread choice)");
    const global: State = { ...state, global: { kind: "key", keyId: "k1" } };
    expect(envEntries(global, { threadId: null, projectId: null }, token)[0]?.reason).toContain("(global default)");
  });

  it("contributes nothing for a dangling key", () => {
    const dangling: State = { ...state, keys: [] };
    expect(envEntries(dangling, { threadId: null, projectId: "demo-app" }, token)).toEqual([]);
  });
});
