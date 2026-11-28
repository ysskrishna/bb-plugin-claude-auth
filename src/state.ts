// Claude Auth Mode state model: schemas, versioned parse, and pure operations.
import { z } from "zod";

const KeySourceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("command"), command: z.string() }),
  z.object({ kind: z.literal("stored") }),
]);
/** The CLI reads these as targets, so a key cannot take them. */
const RESERVED_NAMES = ["subscription", "inherit"];
const KeyNameSchema = z
  .string()
  .min(1)
  .max(40)
  .regex(/^[A-Za-z0-9_-]+$/)
  .refine((name) => !RESERVED_NAMES.includes(name.toLowerCase()));
const NamedKeySchema = z.object({ id: z.string(), name: KeyNameSchema, source: KeySourceSchema });
export const ChoiceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("subscription") }),
  z.object({ kind: z.literal("key"), keyId: z.string() }),
]);
export const LevelSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("global") }),
  z.object({ kind: z.literal("project"), id: z.string() }),
  z.object({ kind: z.literal("thread"), id: z.string() }),
]);
export const StateSchema = z.object({
  keys: z.array(NamedKeySchema),
  global: ChoiceSchema,
  projects: z.record(z.string(), ChoiceSchema),
  threads: z.record(z.string(), ChoiceSchema),
});

export type KeySource = z.infer<typeof KeySourceSchema>;
export type NamedKey = z.infer<typeof NamedKeySchema>;
export type Choice = z.infer<typeof ChoiceSchema>;
export type State = z.infer<typeof StateSchema>;
export type Level = z.infer<typeof LevelSchema>;

type Result = { ok: true; state: State } | { ok: false; error: string };

export const STATE_VERSION = 1;

const StoredSchema = z.object({ version: z.literal(STATE_VERSION), state: StateSchema });

export function emptyState(): State {
  return { keys: [], global: { kind: "subscription" }, projects: {}, threads: {} };
}

function keepChoices(state: State, keep: (choice: Choice) => boolean): State {
  const filter = (map: Record<string, Choice>) => Object.fromEntries(Object.entries(map).filter(([, c]) => keep(c)));
  return {
    ...state,
    global: keep(state.global) ? state.global : { kind: "subscription" },
    projects: filter(state.projects),
    threads: filter(state.threads),
  };
}

/** The stored state, or null when the row is not a valid current-version state. */
export function parseState(raw: unknown): State | null {
  const parsed = StoredSchema.safeParse(raw);
  if (!parsed.success) return null;
  const { state } = parsed.data;
  const ids = new Set(state.keys.map((key) => key.id));
  return keepChoices(state, (choice) => choice.kind !== "key" || ids.has(choice.keyId));
}

export function serializeState(state: State): { version: number; state: State } {
  return { version: STATE_VERSION, state };
}

export function findKeyByName(state: State, name: string): NamedKey | undefined {
  const lower = name.toLowerCase();
  return state.keys.find((key) => key.name.toLowerCase() === lower);
}

function checkName(state: State, name: string, selfId?: string): string | null {
  if (!KeyNameSchema.safeParse(name).success) {
    return "Key name must be 1-40 characters: letters, digits, '-' or '_', and not subscription or inherit.";
  }
  const existing = findKeyByName(state, name);
  return existing && existing.id !== selfId ? `A key named "${name}" already exists.` : null;
}

export function addKey(state: State, key: NamedKey): Result {
  if (state.keys.some((existing) => existing.id === key.id)) return { ok: false, error: "Duplicate key id." };
  const error = checkName(state, key.name);
  if (error) return { ok: false, error };
  return { ok: true, state: { ...state, keys: [...state.keys, key] } };
}

export function renameKey(state: State, id: string, name: string): Result {
  if (!state.keys.some((key) => key.id === id)) return { ok: false, error: "Unknown key." };
  const error = checkName(state, name, id);
  if (error) return { ok: false, error };
  return { ok: true, state: { ...state, keys: state.keys.map((key) => (key.id === id ? { ...key, name } : key)) } };
}

export function deleteKey(state: State, id: string): Result {
  if (!state.keys.some((key) => key.id === id)) return { ok: false, error: "Unknown key." };
  const next = { ...state, keys: state.keys.filter((key) => key.id !== id) };
  return { ok: true, state: keepChoices(next, (choice) => choice.kind !== "key" || choice.keyId !== id) };
}

export function setChoice(state: State, level: Level, choice: Choice | null): Result {
  if (choice?.kind === "key") {
    const { keyId } = choice;
    if (!state.keys.some((key) => key.id === keyId)) return { ok: false, error: "Unknown key." };
  }
  if (level.kind === "global") {
    if (!choice) return { ok: false, error: "The global default cannot inherit." };
    return { ok: true, state: { ...state, global: choice } };
  }
  const field = level.kind === "project" ? "projects" : "threads";
  const { [level.id]: _removed, ...rest } = state[field];
  return { ok: true, state: { ...state, [field]: choice ? { ...rest, [level.id]: choice } : rest } };
}
