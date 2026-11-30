// Claude Auth Mode: chooses subscription or a named API key for Claude Code threads.
// Wiring only: decisions live in the pure modules.
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { type BbPluginApi, experimental_PluginRpcRefusal as Refusal } from "@get-bb/plugin-sdk";
import { type CliTarget, formatStatus, parseCli, USAGE } from "./cli-args";
import { rpcContract } from "./contract";
import { draftToAdopt, liveDraft } from "./draft";
import { envEntries } from "./env";
import { proxyToken } from "./proxy-token";
import { createKeyReader } from "./server-keys";
import { registerProxy } from "./server-proxy";
import { createStore } from "./server-store";
import { addKey, type Choice, deleteKey, findKeyByName, type Level, renameKey, setChoice, type State } from "./state";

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
    (await store.load()).keys.length > 0
      ? {
          label: "Claude Auth Mode",
          statusMessage: "Threads set to a named key authenticate through Claude Auth Mode.",
        }
      : null,
  );

  registerProxy(bb, { secret: store.proxySecret, loadState: store.load, readKey: keys.readKey, fetch });

  const threadProject = async (threadId: string | undefined) => {
    if (threadId === undefined) return null;
    try {
      return (await bb.sdk.threads.get({ threadId })).projectId ?? null;
    } catch {
      return null;
    }
  };

  // Billing choices picked in new-thread drafts, by project. In memory only: a restart drops them.
  const pendingDrafts = new Map<string, Choice>();

  // Adopt a draft choice as the thread's choice when its first message starts. Never blocks or fails a send.
  bb.experimental_hooks.on("message.dispatch", async ({ thread, attempt, senderThreadId }) => {
    try {
      if (pendingDrafts.size === 0) return { action: "proceed" };
      const choice = draftToAdopt(await store.load(), pendingDrafts, {
        providerId: thread.providerId,
        attempt,
        senderThreadId,
        threadStatus: thread.status,
        threadId: thread.id,
        projectId: thread.projectId,
      });
      if (choice) {
        const result = await store.update((s) =>
          s.threads[thread.id] ? { ok: true, state: s } : setChoice(s, { kind: "thread", id: thread.id }, choice),
        );
        if (result.ok) pendingDrafts.delete(thread.projectId);
      }
    } catch (error) {
      bb.log.warn(
        `Could not apply the draft billing choice: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    return { action: "proceed" };
  });

  bb.rpc.register(rpcContract, {
    getState: async ({ threadId, projectId }) => {
      const state = await store.load();
      return {
        state,
        draftChoice: projectId === undefined ? null : liveDraft(state, pendingDrafts.get(projectId)),
        threadProjectId: await threadProject(threadId),
        warnings: { apiKeyHelper: await hasApiKeyHelper(), keyFailures: keys.failures() },
      };
    },
    setDraftChoice: ({ projectId, choice }) => {
      if (choice) pendingDrafts.set(projectId, choice);
      else pendingDrafts.delete(projectId);
      return null;
    },
    addKey: async ({ name, source }) => {
      const id = `k_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
      if (source.kind === "stored") await store.writeKey(id, source.value);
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
      for (const [projectId, choice] of pendingDrafts) {
        if (choice.kind === "key" && choice.keyId === id) pendingDrafts.delete(projectId);
      }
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
    name: "claude-auth-mode",
    summary: "Show or change whether Claude Code bills the subscription or a named API key",
    commands: [
      { name: "status", summary: "Show keys and choices", usage: "bb claude-auth-mode status [--json]" },
      {
        name: "use",
        summary: "Choose subscription, inherit, or a named key for a thread, project, or globally",
        usage: "bb claude-auth-mode use <subscription|inherit|key-name> (--thread [id] | --project <id> | --global)",
      },
    ],
    async run(argv, ctx) {
      const parsed = parseCli(argv);
      if (typeof parsed === "string") return { exitCode: 1, stderr: parsed };
      const state = await store.load();
      if (parsed.command === "status") {
        const text = formatStatus(state, keys.failures(), await hasApiKeyHelper(), parsed.json);
        return { exitCode: 0, stdout: text };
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
