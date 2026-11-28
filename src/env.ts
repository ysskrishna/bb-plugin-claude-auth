// Env contribution for Claude Code: route a key choice through the local proxy.
import type { ExperimentalPluginProviderEnvEntry as EnvEntry } from "@get-bb/plugin-sdk";
import { resolveChoice } from "./resolve";
import type { State } from "./state";

const PROXY_PATH = "/api/v1/plugins/claude-auth-mode/http";
const LEVELS = { thread: "thread choice", project: "project default", global: "global default" } as const;

export function envEntries(
  state: State,
  ctx: { threadId: string | null; projectId: string | null },
  token: (keyId: string) => string,
): EnvEntry[] {
  const { choice, from } = resolveChoice(state, ctx.threadId, ctx.projectId);
  if (choice.kind !== "key") return [];
  const { keyId } = choice;
  const key = state.keys.find((k) => k.id === keyId);
  if (!key) return [];
  const reason = `Claude Auth Mode: key "${key.name}" (${LEVELS[from]})`;
  return [
    { name: "ANTHROPIC_BASE_URL", value: { serverPath: PROXY_PATH }, reason },
    { name: "ANTHROPIC_API_KEY", value: token(key.id), reason },
    { name: "CLAUDE_CODE_PROVIDER_MANAGED_BY_HOST", value: "1", reason },
    { name: "ENABLE_TOOL_SEARCH", value: "true", reason },
    { name: "_CLAUDE_CODE_ASSUME_FIRST_PARTY_BASE_URL", value: "1", reason },
  ];
}
