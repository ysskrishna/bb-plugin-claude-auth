// Pending billing choices for new-thread drafts, and the decision to adopt one on the first message.
import type { Choice, State } from "./state";

export interface DispatchFacts {
  providerId: string;
  attempt: string;
  senderThreadId: string | null;
  threadStatus: string;
  threadId: string;
  projectId: string;
}

/** A pending choice is usable only while a key it names still exists. */
export function liveDraft(state: State, choice: Choice | undefined): Choice | null {
  if (!choice) return null;
  if (choice.kind === "key" && !state.keys.some((key) => key.id === choice.keyId)) return null;
  return choice;
}

/** The pending choice to write as this thread's choice, or null when the dispatch should not adopt one. */
export function draftToAdopt(state: State, pending: ReadonlyMap<string, Choice>, facts: DispatchFacts): Choice | null {
  if (facts.providerId !== "claude-code" || facts.attempt !== "start-turn") return null;
  if (facts.senderThreadId !== null || facts.threadStatus !== "pending") return null;
  if (state.threads[facts.threadId]) return null;
  return liveDraft(state, pending.get(facts.projectId));
}
