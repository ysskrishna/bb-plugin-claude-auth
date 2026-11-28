// Thread entry, else project entry, else global.
import type { Choice, State } from "./state";

export function resolveChoice(
  state: State,
  threadId: string | null,
  projectId: string | null,
): { choice: Choice; from: "thread" | "project" | "global" } {
  const thread = threadId === null ? undefined : state.threads[threadId];
  if (thread) return { choice: thread, from: "thread" };
  const project = projectId === null ? undefined : state.projects[projectId];
  if (project) return { choice: project, from: "project" };
  return { choice: state.global, from: "global" };
}
