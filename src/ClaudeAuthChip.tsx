// The composer pill: which billing choice this thread uses, and where it comes from. The menu is a
// native select laid over the label, so keyboard, screen reader and clipping behave. Claude Code only.
import { experimental_useSidebarThreads, useComposer } from "@get-bb/plugin-sdk/app";
import { useState } from "react";
import { choiceLabel, choiceOptions, choiceValue, INHERIT, sourceLabel, valueChoice } from "./choices";
import { resolveChoice } from "./resolve";
import { errorDetail, useAuthState } from "./useAuthState";
import "./pill.css";

const PROVIDER_ID = "claude-code";

export function ClaudeAuthChip() {
  const composer = useComposer();
  const { threads } = experimental_useSidebarThreads();
  const { rpc, data, refetch } = useAuthState();
  const [error, setError] = useState<string | null>(null);
  const { scope } = composer;
  const providerId = composer.selection?.providerId;
  if (data === null || scope.kind === "queued-message" || (providerId !== undefined && providerId !== PROVIDER_ID)) {
    return null;
  }

  const { state } = data;
  const threadId = scope.kind === "thread" ? scope.threadId : null;
  const projectId =
    scope.kind === "thread" ? (threads.find((thread) => thread.id === threadId)?.projectId ?? null) : scope.projectId;
  const { choice, from } = resolveChoice(state, threadId, projectId);
  const label = choiceLabel(state, choice);
  const detail = `Claude Code bills ${label} (${sourceLabel(from)})`;

  if (threadId === null) {
    // A draft has no thread yet, so there is nothing to set: show the project default.
    return (
      <span role="status" className="claude-auth-pill" title={`${detail}. Choose per thread once it exists.`}>
        {label}
      </span>
    );
  }

  const inherited = resolveChoice(state, null, projectId);
  const select = async (value: string) => {
    try {
      await rpc.call("setChoice", { level: { kind: "thread", id: threadId }, choice: valueChoice(value) });
      setError(null);
    } catch (caught) {
      setError(errorDetail(caught));
    }
    await refetch();
  };
  return (
    <span className="claude-auth-pill claude-auth-pill-menu" title={error ?? detail}>
      {label}
      <select
        aria-label="Claude Code billing"
        value={choiceValue(state.threads[threadId])}
        onMouseDown={() => void refetch()}
        onChange={(event) => void select(event.target.value)}
      >
        <option value={INHERIT}>Inherit ({choiceLabel(state, inherited.choice)})</option>
        {choiceOptions(state).map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </span>
  );
}
