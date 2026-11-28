// `bb claude-auth-mode` arguments parsed into a typed command, and the status output.
import type { Choice, State } from "./state";

export type CliTarget = { kind: "subscription" } | { kind: "inherit" } | { kind: "key"; name: string };
type CliLevel = { kind: "thread"; id?: string } | { kind: "project"; id: string } | { kind: "global" };
type CliCommand = { command: "status"; json: boolean } | { command: "use"; target: CliTarget; level: CliLevel };

export const USAGE =
  "Usage: bb claude-auth-mode status [--json] | use <subscription|inherit|key-name> (--thread [id] | --project <id> | --global)";

function parseUse(args: string[]): CliCommand | string {
  const positional: string[] = [];
  const levels: CliLevel[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i] as string;
    const next = args[i + 1];
    const value = next !== undefined && !next.startsWith("--") ? next : undefined;
    if (arg === "--global") levels.push({ kind: "global" });
    else if (arg === "--thread") {
      levels.push({ kind: "thread", id: value });
      if (value !== undefined) i++;
    } else if (arg === "--project") {
      if (value === undefined) return USAGE;
      levels.push({ kind: "project", id: value });
      i++;
    } else if (arg.startsWith("--")) return USAGE;
    else positional.push(arg);
  }
  const [name] = positional;
  const [level] = levels;
  if (name === undefined || positional.length !== 1 || level === undefined || levels.length !== 1) return USAGE;
  const target: CliTarget = name === "subscription" || name === "inherit" ? { kind: name } : { kind: "key", name };
  return { command: "use", target, level };
}

export function parseCli(argv: string[]): CliCommand | string {
  const [command, ...args] = argv;
  if (command === "status" && args.every((arg) => arg === "--json") && args.length <= 1) {
    return { command: "status", json: args.length === 1 };
  }
  if (command === "use") return parseUse(args);
  return USAGE;
}

/** Status as text or JSON. `failures` maps key id to its last failure. */
export function formatStatus(
  state: State,
  failures: Record<string, string>,
  apiKeyHelper: boolean,
  json: boolean,
): string {
  if (json) {
    const keys = state.keys.map((k) => ({ name: k.name, source: k.source.kind }));
    return JSON.stringify({
      global: state.global,
      keys,
      projects: state.projects,
      threads: state.threads,
      keyFailures: failures,
      apiKeyHelper,
    });
  }
  const keyName = (id: string) => state.keys.find((k) => k.id === id)?.name ?? id;
  const named = (c: Choice) => (c.kind === "key" ? keyName(c.keyId) : c.kind);
  return [
    `Global: ${named(state.global)}`,
    ...Object.entries(state.projects).map(([id, c]) => `Project ${id}: ${named(c)}`),
    ...Object.entries(state.threads).map(([id, c]) => `Thread ${id}: ${named(c)}`),
    `Keys: ${state.keys.map((k) => `${k.name} (${k.source.kind})`).join(", ") || "none"}`,
    ...Object.entries(failures).map(([id, f]) => `Key ${keyName(id)}: ${f}`),
    ...(apiKeyHelper
      ? ["Warning: Claude Code settings define apiKeyHelper, so Subscription can never win while it is set."]
      : []),
  ].join("\n");
}
