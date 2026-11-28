// Claude Auth: chooses subscription or a named API key for Claude Code threads.
// Wiring only: decisions live in the pure modules.
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { type BbPluginApi, experimental_PluginRpcRefusal as Refusal } from "@get-bb/plugin-sdk";
import { type CliTarget, parseCli, USAGE } from "./cli-args";
import { rpcContract } from "./contract";
import { envEntries } from "./env";
import { proxyToken } from "./proxy-token";
import { createKeyReader } from "./server-keys";
import { registerProxy } from "./server-proxy";
import { createStore } from "./server-store";
import { addKey, deleteKey, findKeyByName, type Level, renameKey, setChoice, type State } from "./state";

async function hasApiKeyHelper(): Promise<boolean> {
  try {
    const settings = JSON.parse(await readFile(join(homedir(), ".claude", "settings.json"), "utf8"));
    return Boolean(settings?.apiKeyHelper);
  } catch {
    return false;
  }
}

export default async function plugin(bb: BbPluginApi) {
  const store = createStore(bb);
  const keys = createKeyReader(store.readKey);

  async function commit(op: Parameters<typeof store.update>[0]): Promise<State> {
    const result = await store.update(op);
    if (!result.ok) throw new Refusal({ code: "invalid", message: result.error });
    return result.state;
  }

  bb.providers.experimental_contributeEnv("claude-code", async (ctx) => {
    const secret = await store.proxySecret();
    return envEntries(await store.load(), ctx, (keyId) => proxyToken(secret, keyId));
  });

  bb.providers.experimental_contributeEnvHealth("claude-code", async () =>
    (await hasApiKeyHelper())
      ? {
          label: "Claude Auth",
          statusMessage: "Claude Code settings define apiKeyHelper, so Subscription can never win while it is set.",
        }
      : null,
  );

  registerProxy(bb, { secret: store.proxySecret, loadState: store.load, readKey: keys.readKey, fetch });

  bb.rpc.register(rpcContract, {
    getState: async () => ({
      state: await store.load(),
      warnings: { apiKeyHelper: await hasApiKeyHelper(), keyFailures: keys.failures() },
    }),
    addKey: async ({ name, source }) => {
      const id = `k_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
      if (source.kind === "stored") await store.writeKey(id, source.value.trim());
      const stored = source.kind === "stored" ? ({ kind: "stored" } as const) : source;
      try {
        return await commit((s) => addKey(s, { id, name, source: stored }));
      } catch (error) {
        await store.deleteKey(id);
        throw error;
      }
    },
    renameKey: ({ id, name }) => commit((s) => renameKey(s, id, name)),
    deleteKey: async ({ id }) => {
      const state = await commit((s) => deleteKey(s, id));
      keys.forget(id);
      await store.deleteKey(id);
      return state;
    },
    setChoice: ({ level, choice }) => commit((s) => setChoice(s, level, choice)),
  });

  const targetChoice = (state: State, target: CliTarget) => {
    if (target.kind === "subscription") return { kind: "subscription" } as const;
    if (target.kind === "inherit") return null;
    const key = findKeyByName(state, target.name);
    return key ? ({ kind: "key", keyId: key.id } as const) : undefined;
  };

  bb.cli.register({
    name: "claude-auth",
    summary: "Show or change whether Claude Code bills the subscription or a named API key",
    commands: [
      { name: "status", summary: "Show keys and choices", usage: "bb claude-auth status [--json]" },
      {
        name: "use",
        summary: "Choose subscription, inherit, or a named key for a thread, project, or globally",
        usage: "bb claude-auth use <subscription|inherit|key-name> (--thread [id] | --project <id> | --global)",
      },
    ],
    async run(argv, ctx) {
      const parsed = parseCli(argv);
      if (typeof parsed === "string") return { exitCode: 1, stderr: parsed };
      const state = await store.load();
      if (parsed.command === "status") {
        const summary = {
          global: state.global,
          keys: state.keys.map((k) => ({ name: k.name, source: k.source.kind })),
          projects: state.projects,
          threads: state.threads,
          keyFailures: keys.failures(),
        };
        const named = (c: State["global"]) =>
          c.kind === "key" ? (state.keys.find((k) => k.id === c.keyId)?.name ?? "?") : c.kind;
        const lines = [
          `Global: ${named(state.global)}`,
          ...Object.entries(state.projects).map(([id, c]) => `Project ${id}: ${named(c)}`),
          ...Object.entries(state.threads).map(([id, c]) => `Thread ${id}: ${named(c)}`),
          `Keys: ${state.keys.map((k) => `${k.name} (${k.source.kind})`).join(", ") || "none"}`,
          ...Object.entries(keys.failures()).map(
            ([id, f]) => `Key ${state.keys.find((k) => k.id === id)?.name ?? id}: ${f}`,
          ),
        ];
        return { exitCode: 0, stdout: parsed.json ? JSON.stringify(summary) : lines.join("\n") };
      }
      const choice = targetChoice(state, parsed.target);
      if (choice === undefined) return { exitCode: 1, stderr: "No key with that name." };
      const threadId = parsed.level.kind === "thread" ? (parsed.level.id ?? ctx.threadId) : undefined;
      if (parsed.level.kind === "thread" && !threadId) return { exitCode: 1, stderr: `Pass a thread id. ${USAGE}` };
      const level: Level =
        parsed.level.kind === "global"
          ? { kind: "global" }
          : parsed.level.kind === "project"
            ? { kind: "project", id: parsed.level.id }
            : { kind: "thread", id: threadId as string };
      const result = await store.update((s) => setChoice(s, level, choice));
      return result.ok ? { exitCode: 0, stdout: "ok" } : { exitCode: 1, stderr: result.error };
    },
  });
}
