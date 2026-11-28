// Plugin storage: the `state` KV row, stored-key files, and the proxy secret.
import { randomBytes } from "node:crypto";
import { chmod, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { emptyState, parseState, type State, serializeState } from "./state";

const STATE_KEY = "state";
const CORRUPT_KEY = "state.corrupt";

type Result = { ok: true; state: State } | { ok: false; error: string };

export function createStore(bb: Pick<BbPluginApi, "storage" | "log" | "server" | "pluginId">) {
  const kv = bb.storage.kv;
  // The plugin's own directory under the server data directory, as for data.db.
  const dir = join(bb.server.experimental_dataDir, "plugins", bb.pluginId);
  const keyFile = (id: string) => join(dir, "keys", id);
  const secretFile = join(dir, "proxy-secret");
  let secret: Buffer | undefined;
  let queue: Promise<unknown> = Promise.resolve();

  async function load(): Promise<State> {
    const raw = await kv.get<unknown>(STATE_KEY);
    if (raw === undefined) return emptyState();
    const state = parseState(raw);
    if (state) return state;
    bb.log.warn("Stored state is invalid; starting empty and keeping a copy of the row.");
    if ((await kv.get(CORRUPT_KEY)) === undefined) await kv.set(CORRUPT_KEY, raw);
    return emptyState();
  }

  return {
    load,

    /** Read-modify-write one at a time; saves only when the operation succeeds. */
    update(op: (state: State) => Result): Promise<Result> {
      const run = async () => {
        const result = op(await load());
        if (result.ok) await kv.set(STATE_KEY, serializeState(result.state));
        return result;
      };
      const next = queue.then(run, run);
      queue = next.catch(() => undefined);
      return next;
    },

    async writeKey(id: string, value: string): Promise<void> {
      await mkdir(join(dir, "keys"), { recursive: true, mode: 0o700 });
      await chmod(join(dir, "keys"), 0o700);
      await writeFile(keyFile(id), value, { mode: 0o600 });
      await chmod(keyFile(id), 0o600);
    },

    async readKey(id: string): Promise<string | null> {
      return readFile(keyFile(id), "utf8").catch(() => null);
    },

    async deleteKey(id: string): Promise<void> {
      await rm(keyFile(id), { force: true });
    },

    /** 32 random bytes, created on first use. */
    async proxySecret(): Promise<Buffer> {
      if (secret) return secret;
      await mkdir(dir, { recursive: true, mode: 0o700 });
      await writeFile(secretFile, randomBytes(32), { mode: 0o600, flag: "wx" }).catch(
        (error: NodeJS.ErrnoException) => {
          if (error.code !== "EEXIST") throw error;
        },
      );
      secret = await readFile(secretFile);
      return secret;
    },
  };
}
