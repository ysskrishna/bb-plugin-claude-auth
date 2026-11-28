import { describe, expect, it } from "vitest";
import { createKeyReader } from "./server-keys";
import type { NamedKey } from "./state";

const command = (id: string, cmd: string): NamedKey => ({
  id,
  name: "work",
  source: { kind: "command", command: cmd },
});
const stored: NamedKey = { id: "k2", name: "personal", source: { kind: "stored" } };

describe("createKeyReader", () => {
  it("reads a stored key from its file", async () => {
    const reader = createKeyReader(async () => "sk-ant-demo-000\n");
    expect(await reader.readKey(stored)).toEqual({ ok: true, value: "sk-ant-demo-000" });
    const missing = createKeyReader(async () => null);
    expect(await missing.readKey(stored)).toEqual({ ok: false, failure: "stored key is missing" });
  });

  it("runs a command, trims stdout, and caches for five minutes", async () => {
    let time = 0;
    const reader = createKeyReader(
      async () => null,
      () => time,
    );
    const key = command("k1", 'echo "sk-ant-demo-000 $RANDOM"');
    const first = await reader.readKey(key);
    expect(first).toMatchObject({ ok: true });
    time = 4 * 60_000;
    expect(await reader.readKey(key)).toEqual(first);
    time = 6 * 60_000;
    expect(await reader.readKey(key)).not.toEqual(first);
  });

  it("reports empty output and non-zero exit without the output, and clears on success", async () => {
    const reader = createKeyReader(async () => null);
    expect(await reader.readKey(command("k1", "true"))).toEqual({ ok: false, failure: "command printed nothing" });
    expect(await reader.readKey(command("k3", "echo sk-ant-demo-000; exit 3"))).toEqual({
      ok: false,
      failure: "command failed",
    });
    expect(reader.failures()).toEqual({ k1: "command printed nothing", k3: "command failed" });
    expect(await reader.readKey(command("k1", "echo sk-ant-demo-000"))).toMatchObject({ ok: true });
    expect(reader.failures()).toEqual({ k3: "command failed" });
    reader.forget("k3");
    expect(reader.failures()).toEqual({});
  });
});
