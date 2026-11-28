// Shared choice labels, select options and delete wording for the settings page and composer pill.
import type { resolveChoice } from "./resolve";
import type { Choice, State } from "./state";

export const INHERIT = "inherit";
const SUBSCRIPTION = "subscription";

interface ChoiceOption {
  value: string;
  label: string;
}

const SOURCE_LABELS = { thread: "thread", project: "project default", global: "global default" } as const;

export function sourceLabel(from: ReturnType<typeof resolveChoice>["from"]): string {
  return SOURCE_LABELS[from];
}

/** "Subscription" or the key's name. */
export function choiceLabel(state: State, choice: Choice): string {
  if (choice.kind === "subscription") return "Subscription";
  return state.keys.find((key) => key.id === choice.keyId)?.name ?? "Unknown key";
}

/** Subscription, then every key, as select options. */
export function choiceOptions(state: State): ChoiceOption[] {
  return [
    { value: SUBSCRIPTION, label: "Subscription" },
    ...state.keys.map((key) => ({ value: key.id, label: key.name })),
  ];
}

/** The select value for a choice; `null` (no entry) is Inherit. */
export function choiceValue(choice: Choice | null | undefined): string {
  if (!choice) return INHERIT;
  return choice.kind === "subscription" ? SUBSCRIPTION : choice.keyId;
}

/** The choice for a select value; Inherit is `null`, as `setChoice` expects. */
export function valueChoice(value: string): Choice | null {
  if (value === INHERIT) return null;
  return value === SUBSCRIPTION ? { kind: "subscription" } : { kind: "key", keyId: value };
}

/** What deleting a key resets, for the confirmation. `projectNames` maps project ids to names. */
export function deleteImpact(state: State, keyId: string, projectNames: Record<string, string>): string {
  const uses = (choice: Choice) => choice.kind === "key" && choice.keyId === keyId;
  const parts: string[] = [];
  if (uses(state.global)) parts.push("the global default falls back to Subscription");
  const projects = Object.entries(state.projects)
    .filter(([, choice]) => uses(choice))
    .map(([id]) => projectNames[id] ?? id);
  if (projects.length > 0) parts.push(`project defaults for ${projects.join(", ")} inherit the global default`);
  const threads = Object.values(state.threads).filter(uses).length;
  if (threads > 0)
    parts.push(`${threads} thread ${threads === 1 ? "choice falls" : "choices fall"} back to its project default`);
  return parts.length > 0 ? `If you delete it: ${parts.join("; ")}.` : "No project or thread uses it.";
}
