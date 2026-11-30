// The composer pill: which billing choice this thread uses, and where it comes from. The menu is a
// native select laid over the label, so keyboard, screen reader and clipping behave. Claude Code only.
// In a new-thread draft the menu sets a pending choice for the project, which the first message adopts.
import { useComposer } from "@get-bb/plugin-sdk/app";
import { useEffect, useState } from "react";
import { choiceLabel, choiceOptions, choiceValue, INHERIT, sourceLabel, valueChoice } from "./choices";
import { resolveChoice } from "./resolve";
import type { State } from "./state";
import { errorDetail, useAuthState } from "./useAuthState";
import "./pill.css";

const PROVIDER_ID = "claude-code";

function PillMenu(props: {
  label: string;
  title: string;
  value: string;
  inheritLabel: string;
  state: State;
  onOpen: () => void;
  onSelect: (value: string) => void;
}) {
  const { label, title, value, inheritLabel, state, onOpen, onSelect } = props;
  return (
    <span className="claude-auth-mode-pill claude-auth-mode-pill-menu" title={title}>
      {label}
      <select
        aria-label="Claude Code billing"
        value={value}
        onMouseDown={onOpen}
        onChange={(event) => onSelect(event.target.value)}
      >
        <option value={INHERIT}>Inherit ({inheritLabel})</option>
        {choiceOptions(state).map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </span>
  );
}

export function ClaudeAuthModeChip() {
  const composer = useComposer();
  const [error, setError] = useState<string | null>(null);
  const { scope } = composer;
  const threadId = scope.kind === "thread" ? scope.threadId : null;
  const draftProjectId = scope.kind === "new-thread" ? scope.projectId : null;
  const { rpc, data, refetch } = useAuthState(threadId ?? undefined, draftProjectId ?? undefined);
  const providerId = composer.selection?.providerId;
  // A sent draft clears its pending choice on the server; reload so the pill drops it.
  useEffect(() => composer.onSubmitted(() => void refetch()), [composer, refetch]);
  if (data === null || scope.kind === "queued-message" || (providerId !== undefined && providerId !== PROVIDER_ID)) {
    return null;
  }

  const { state } = data;
  const projectId = scope.kind === "thread" ? data.threadProjectId : scope.projectId;
  const inherited = resolveChoice(state, null, projectId);
  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
      setError(null);
    } catch (caught) {
      setError(errorDetail(caught));
    }
    await refetch();
  };

  if (threadId === null) {
    const { draftChoice } = data;
    const label = choiceLabel(state, draftChoice ?? inherited.choice);
    const detail = draftChoice
      ? `Claude Code bills ${label} (this new thread)`
      : `Claude Code bills ${label} (${sourceLabel(inherited.from)})`;
    if (draftProjectId === null) {
      return (
        <span role="status" className="claude-auth-mode-pill" title={detail}>
          {label}
        </span>
      );
    }
    return (
      <PillMenu
        label={label}
        title={error ?? detail}
        value={choiceValue(draftChoice)}
        inheritLabel={choiceLabel(state, inherited.choice)}
        state={state}
        onOpen={() => void refetch()}
        onSelect={(value) =>
          void run(() => rpc.call("setDraftChoice", { projectId: draftProjectId, choice: valueChoice(value) }))
        }
      />
    );
  }

  const { choice, from } = resolveChoice(state, threadId, projectId);
  const label = choiceLabel(state, choice);
  return (
    <PillMenu
      label={label}
      title={error ?? `Claude Code bills ${label} (${sourceLabel(from)})`}
      value={choiceValue(state.threads[threadId])}
      inheritLabel={choiceLabel(state, inherited.choice)}
      state={state}
      onOpen={() => void refetch()}
      onSelect={(value) =>
        void run(() => rpc.call("setChoice", { level: { kind: "thread", id: threadId }, choice: valueChoice(value) }))
      }
    />
  );
}
