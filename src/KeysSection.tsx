// Settings: the named keys. Values are write-only; the page never shows or refetches them.
import { useState } from "react";
import { deleteImpact } from "./choices";
import type { NamedKey, State } from "./state";
import { buttonClass, ErrorText, inputClass, SettingRow, SettingsSection, SettingsSelect } from "./settings-ui";

type Source = "stored" | "command";

export interface KeysActions {
  add: (
    name: string,
    source: { kind: "command"; command: string } | { kind: "stored"; value: string },
  ) => Promise<boolean>;
  rename: (id: string, name: string) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
}

function KeyRow({
  keyEntry,
  failure,
  impact,
  actions,
}: {
  keyEntry: NamedKey;
  failure: string | undefined;
  impact: string;
  actions: KeysActions;
}) {
  const [name, setName] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const detail = keyEntry.source.kind === "command" ? `Command: ${keyEntry.source.command}` : "Stored key";
  return (
    <SettingRow
      title={
        name === null ? (
          keyEntry.name
        ) : (
          <input
            aria-label={`New name for ${keyEntry.name}`}
            className={inputClass}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        )
      }
      description={
        <>
          {detail}
          {failure ? <span className="block text-destructive">Last failure: {failure}</span> : null}
          {confirming ? <span className="block">{impact}</span> : null}
        </>
      }
      control={
        confirming ? (
          <>
            <button
              type="button"
              className={buttonClass}
              onClick={async () => {
                if (await actions.remove(keyEntry.id)) setConfirming(false);
              }}
            >
              Confirm delete
            </button>
            <button type="button" className={buttonClass} onClick={() => setConfirming(false)}>
              Cancel
            </button>
          </>
        ) : name === null ? (
          <>
            <button type="button" className={buttonClass} onClick={() => setName(keyEntry.name)}>
              Rename
            </button>
            <button type="button" className={buttonClass} onClick={() => setConfirming(true)}>
              Delete
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className={buttonClass}
              onClick={async () => {
                if (await actions.rename(keyEntry.id, name)) setName(null);
              }}
            >
              Save
            </button>
            <button type="button" className={buttonClass} onClick={() => setName(null)}>
              Cancel
            </button>
          </>
        )
      }
    />
  );
}

function AddKeyForm({ actions }: { actions: KeysActions }) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<Source>("stored");
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    const ok = await actions.add(name, kind === "stored" ? { kind, value: secret } : { kind, command: secret });
    setBusy(false);
    if (ok) {
      setName("");
      setSecret("");
    }
  };
  return (
    <form
      className="flex flex-wrap items-center gap-2 px-4 py-2.5"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <input
        aria-label="Key name"
        placeholder="Name"
        className={`${inputClass} w-32`}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <SettingsSelect
        aria-label="Key source"
        className="w-36"
        value={kind}
        onChange={(event) => {
          setKind(event.target.value as Source);
          setSecret("");
        }}
      >
        <option value="stored">Paste key</option>
        <option value="command">Command</option>
      </SettingsSelect>
      <input
        aria-label={kind === "stored" ? "API key" : "Command"}
        type={kind === "stored" ? "password" : "text"}
        autoComplete="off"
        placeholder={kind === "stored" ? "Paste the key" : "Command that prints the key"}
        className={`${inputClass} min-w-48 flex-1`}
        value={secret}
        onChange={(event) => setSecret(event.target.value)}
      />
      <button type="submit" className={buttonClass} disabled={busy || name === "" || secret.trim() === ""}>
        Add key
      </button>
    </form>
  );
}

export function KeysSection({
  state,
  failures,
  projectNames,
  actions,
  error,
}: {
  state: State;
  failures: Record<string, string>;
  projectNames: Record<string, string>;
  actions: KeysActions;
  error: string | null;
}) {
  return (
    <SettingsSection title="Keys">
      {state.keys.length === 0 ? <p className="px-4 py-2.5 text-xs text-muted-foreground">No keys yet.</p> : null}
      {state.keys.map((key) => (
        <KeyRow
          key={key.id}
          keyEntry={key}
          failure={failures[key.id]}
          impact={deleteImpact(state, key.id, projectNames)}
          actions={actions}
        />
      ))}
      <AddKeyForm actions={actions} />
      <ErrorText message={error} />
    </SettingsSection>
  );
}
