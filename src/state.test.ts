import { describe, expect, it } from "vitest";
import {
  addKey,
  deleteKey,
  emptyState,
  findKeyByName,
  type KeySource,
  type Level,
  type NamedKey,
  parseState,
  renameKey,
  STATE_VERSION,
  type State,
  serializeState,
  setChoice,
} from "./state";

const stored: KeySource = { kind: "stored" };
const work: NamedKey = { id: "k1", name: "work", source: { kind: "command", command: "echo demo" } };
const personal: NamedKey = { id: "k2", name: "personal", source: stored };

function ok(result: { ok: boolean; state?: State; error?: string }): State {
  if (!result.ok || !result.state) throw new Error(result.error);
  return result.state;
}

function withKeys(): State {
  return ok(addKey(ok(addKey(emptyState(), work)), personal));
}

function fullState(): State {
  return {
    keys: [work, personal],
    global: { kind: "key", keyId: "k1" },
    projects: { "demo-app": { kind: "key", keyId: "k1" }, other: { kind: "key", keyId: "k2" } },
    threads: { t1: { kind: "key", keyId: "k1" }, t2: { kind: "subscription" } },
  };
}

describe("emptyState", () => {
  it("has no keys, subscription global, and empty maps", () => {
    expect(emptyState()).toEqual({ keys: [], global: { kind: "subscription" }, projects: {}, threads: {} });
  });
});

describe("parseState and serializeState", () => {
  it("round-trips a valid state", () => {
    const state = fullState();
    expect(serializeState(state)).toEqual({ version: STATE_VERSION, state });
    expect(parseState(serializeState(state))).toEqual(state);
  });

  it("returns null for invalid input", () => {
    for (const raw of [null, undefined, "x", 3, {}, { version: 1 }, { version: 1, state: { keys: "no" } }]) {
      expect(parseState(raw)).toBeNull();
    }
  });

  it("returns null for an unknown version", () => {
    expect(parseState({ version: 2, state: fullState() })).toBeNull();
  });

  it("rejects stored keys with an invalid name", () => {
    const state = { ...emptyState(), keys: [{ ...work, name: "bad name" }] };
    expect(parseState({ version: 1, state })).toBeNull();
  });

  it("drops dangling project and thread references and resets global", () => {
    const state: State = {
      ...fullState(),
      keys: [personal],
    };
    expect(parseState({ version: 1, state })).toEqual({
      keys: [personal],
      global: { kind: "subscription" },
      projects: { other: { kind: "key", keyId: "k2" } },
      threads: { t2: { kind: "subscription" } },
    });
  });
});

describe("reserved key names", () => {
  it("rejects subscription and inherit in any case", () => {
    for (const name of ["subscription", "Inherit", "SUBSCRIPTION"]) {
      expect(addKey(emptyState(), { ...work, name }).ok).toBe(false);
      expect(renameKey(ok(addKey(emptyState(), work)), "k1", name).ok).toBe(false);
    }
  });
});

describe("addKey", () => {
  it("appends a key without mutating the input", () => {
    const before = emptyState();
    expect(ok(addKey(before, work)).keys).toEqual([work]);
    expect(before.keys).toEqual([]);
  });

  it("rejects invalid names", () => {
    for (const name of ["", "a".repeat(41), "has space", "dot.name"]) {
      expect(addKey(emptyState(), { ...work, name }).ok).toBe(false);
    }
    expect(addKey(emptyState(), { ...work, name: "a".repeat(40) }).ok).toBe(true);
    expect(addKey(emptyState(), { ...work, name: "demo_App-1" }).ok).toBe(true);
  });

  it("rejects case-insensitive duplicate names", () => {
    expect(addKey(withKeys(), { id: "k3", name: "WORK", source: stored }).ok).toBe(false);
  });

  it("rejects duplicate ids", () => {
    expect(addKey(withKeys(), { id: "k1", name: "demo-app", source: stored }).ok).toBe(false);
  });
});

describe("renameKey", () => {
  it("renames a key", () => {
    expect(ok(renameKey(withKeys(), "k1", "demo-app")).keys[0]?.name).toBe("demo-app");
  });

  it("allows changing only the case of its own name", () => {
    expect(ok(renameKey(withKeys(), "k1", "Work")).keys[0]?.name).toBe("Work");
  });

  it("rejects an unknown id, invalid name, and a name used by another key", () => {
    expect(renameKey(withKeys(), "nope", "demo-app").ok).toBe(false);
    expect(renameKey(withKeys(), "k1", "bad name").ok).toBe(false);
    expect(renameKey(withKeys(), "k1", "PERSONAL").ok).toBe(false);
  });
});

describe("deleteKey", () => {
  it("removes the key and every reference, and resets global", () => {
    const next = ok(deleteKey(fullState(), "k1"));
    expect(next).toEqual({
      keys: [personal],
      global: { kind: "subscription" },
      projects: { other: { kind: "key", keyId: "k2" } },
      threads: { t2: { kind: "subscription" } },
    });
  });

  it("keeps a global that points at another key", () => {
    const state: State = { ...fullState(), global: { kind: "key", keyId: "k2" } };
    expect(ok(deleteKey(state, "k1")).global).toEqual({ kind: "key", keyId: "k2" });
  });

  it("rejects an unknown id", () => {
    expect(deleteKey(fullState(), "nope").ok).toBe(false);
  });
});

describe("setChoice", () => {
  const project: Level = { kind: "project", id: "demo-app" };
  const thread: Level = { kind: "thread", id: "t1" };

  it("sets global, project, and thread choices", () => {
    const base = withKeys();
    const key = { kind: "key", keyId: "k2" } as const;
    expect(ok(setChoice(base, { kind: "global" }, key)).global).toEqual(key);
    expect(ok(setChoice(base, project, key)).projects).toEqual({ "demo-app": key });
    expect(ok(setChoice(base, thread, { kind: "subscription" })).threads).toEqual({ t1: { kind: "subscription" } });
  });

  it("null deletes a project or thread entry", () => {
    const state = fullState();
    expect(ok(setChoice(state, project, null)).projects).toEqual({ other: { kind: "key", keyId: "k2" } });
    expect(ok(setChoice(state, thread, null)).threads).toEqual({ t2: { kind: "subscription" } });
  });

  it("rejects inherit for global", () => {
    expect(setChoice(withKeys(), { kind: "global" }, null).ok).toBe(false);
  });

  it("rejects a key choice with an unknown keyId at every level", () => {
    const bad = { kind: "key", keyId: "nope" } as const;
    for (const level of [{ kind: "global" } as const, project, thread]) {
      expect(setChoice(withKeys(), level, bad).ok).toBe(false);
    }
  });
});

describe("findKeyByName", () => {
  it("matches case-insensitively", () => {
    expect(findKeyByName(withKeys(), "PERSONAL")).toEqual(personal);
    expect(findKeyByName(withKeys(), "demo-app")).toBeUndefined();
  });
});
