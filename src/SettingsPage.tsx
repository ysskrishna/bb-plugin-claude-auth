// The plugin's settings page: keys, the global default, and per-project defaults.
import { experimental_useSidebarThreads } from "@get-bb/plugin-sdk/app";
import { useState } from "react";
import { choiceOptions, choiceValue, INHERIT, valueChoice } from "./choices";
import { type KeysActions, KeysSection } from "./KeysSection";
import { ErrorText, SettingRow, SettingsSection, SettingsSelect } from "./settings-ui";
import type { Level } from "./state";
import { errorDetail, useAuthState } from "./useAuthState";

type Area = "keys" | "global" | "projects";

export function SettingsPage() {
  const { rpc, data, loadError, refetch } = useAuthState();
  const { projects } = experimental_useSidebarThreads();
  const [error, setError] = useState<{ area: Area; message: string } | null>(null);

  if (data === null) {
    return (
      <div className="max-w-3xl rounded-lg border border-border px-4 py-8 text-center text-sm text-muted-foreground">
        {loadError === null ? "Loading settings..." : `Could not load settings: ${loadError}`}
      </div>
    );
  }
  const { state, warnings } = data;
  const options = choiceOptions(state);
  const projectNames = Object.fromEntries(projects.map((project) => [project.id, project.name]));

  /** Runs a mutation, shows a server refusal inline, and refetches either way. */
  const run = async (area: Area, call: () => Promise<unknown>): Promise<boolean> => {
    try {
      await call();
      setError(null);
      return true;
    } catch (caught) {
      setError({ area, message: errorDetail(caught) });
      return false;
    } finally {
      await refetch();
    }
  };
  const actions: KeysActions = {
    add: (name, source) => run("keys", () => rpc.call("addKey", { name, source })),
    rename: (id, name) => run("keys", () => rpc.call("renameKey", { id, name })),
    remove: (id) => run("keys", () => rpc.call("deleteKey", { id })),
  };
  const choose = (area: Area, level: Level, value: string) =>
    run(area, () => rpc.call("setChoice", { level, choice: valueChoice(value) }));
  const errorFor = (area: Area) => (error?.area === area ? error.message : null);

  return (
    <div className="max-w-3xl space-y-6 pb-4">
      {warnings.apiKeyHelper ? (
        <p
          role="alert"
          className="rounded-lg border border-[color:color-mix(in_oklab,var(--warning)_40%,transparent)] bg-[color:color-mix(in_oklab,var(--warning)_8%,transparent)] px-3 py-2.5 text-xs text-[color:var(--warning-text)]"
        >
          Claude Code settings define apiKeyHelper, so Subscription cannot take effect. Remove it from
          ~/.claude/settings.json.
        </p>
      ) : null}

      <KeysSection
        state={state}
        failures={warnings.keyFailures}
        projectNames={projectNames}
        actions={actions}
        error={errorFor("keys")}
      />

      <SettingsSection title="Global default">
        <SettingRow
          title="Used when a project or thread does not choose"
          control={
            <SettingsSelect
              aria-label="Global default"
              value={choiceValue(state.global)}
              onChange={(event) => void choose("global", { kind: "global" }, event.target.value)}
            >
              {options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </SettingsSelect>
          }
        />
        <ErrorText message={errorFor("global")} />
      </SettingsSection>

      <SettingsSection title="Project defaults">
        {projects.map((project) => (
          <SettingRow
            key={project.id}
            title={project.name}
            control={
              <SettingsSelect
                aria-label={`Default for ${project.name}`}
                value={choiceValue(state.projects[project.id])}
                onChange={(event) => void choose("projects", { kind: "project", id: project.id }, event.target.value)}
              >
                <option value={INHERIT}>Inherit global</option>
                {options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </SettingsSelect>
            }
          />
        ))}
        <ErrorText message={errorFor("projects")} />
      </SettingsSection>
    </div>
  );
}
