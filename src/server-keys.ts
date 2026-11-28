// Reads the real key for a named key: a stored file, or a command run on this server.
import { execFile } from "node:child_process";
import type { NamedKey } from "./state";

const COMMAND_TIMEOUT_MS = 10_000;
const CACHE_MS = 5 * 60_000;

export type KeyRead = { ok: true; value: string } | { ok: false; failure: string };

export function createKeyReader(readStored: (id: string) => Promise<string | null>, now: () => number = Date.now) {
  const cache = new Map<string, { value: string; at: number }>();
  const failures = new Map<string, string>();

  function runCommand(command: string): Promise<KeyRead> {
    return new Promise((resolve) => {
      execFile("/bin/sh", ["-c", command], { timeout: COMMAND_TIMEOUT_MS, encoding: "utf8" }, (error, stdout) => {
        if (error) resolve({ ok: false, failure: error.killed ? "command timed out" : "command failed" });
        else
          resolve(
            stdout.trim() ? { ok: true, value: stdout.trim() } : { ok: false, failure: "command printed nothing" },
          );
      });
    });
  }

  async function fetchKey(key: NamedKey): Promise<KeyRead> {
    if (key.source.kind === "stored") {
      const value = (await readStored(key.id))?.trim();
      return value ? { ok: true, value } : { ok: false, failure: "stored key is missing" };
    }
    const cached = cache.get(key.id);
    if (cached && now() - cached.at < CACHE_MS) return { ok: true, value: cached.value };
    const result = await runCommand(key.source.command);
    if (result.ok) cache.set(key.id, { value: result.value, at: now() });
    return result;
  }

  return {
    async readKey(key: NamedKey): Promise<KeyRead> {
      const result = await fetchKey(key);
      if (result.ok) failures.delete(key.id);
      else failures.set(key.id, result.failure);
      return result;
    },
    /** Last failure per key id, for status. */
    failures: (): Record<string, string> => Object.fromEntries(failures),
    forget(id: string): void {
      cache.delete(id);
      failures.delete(id);
    },
  };
}
