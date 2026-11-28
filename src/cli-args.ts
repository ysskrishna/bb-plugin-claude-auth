// Parse `bb claude-auth` arguments into a typed command, or an error string.
export type CliTarget = { kind: "subscription" } | { kind: "inherit" } | { kind: "key"; name: string };
type CliLevel = { kind: "thread"; id?: string } | { kind: "project"; id: string } | { kind: "global" };
type CliCommand = { command: "status"; json: boolean } | { command: "use"; target: CliTarget; level: CliLevel };

export const USAGE =
  "Usage: bb claude-auth status [--json] | use <subscription|inherit|key-name> (--thread [id] | --project <id> | --global)";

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
