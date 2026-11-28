import { describe, expect, it } from "vitest";
import { keyIdFromToken, proxyToken } from "./proxy-token";

const secret = Buffer.from("demo-secret-000-demo-secret-0000");

describe("proxy token", () => {
  it("round-trips the key id", () => {
    const token = proxyToken(secret, "k_work");
    expect(token).toMatch(/^cam1\.k_work\.[A-Za-z0-9_-]+$/);
    expect(keyIdFromToken(secret, token)).toBe("k_work");
  });

  it("rejects another secret, another key id, and malformed tokens", () => {
    const token = proxyToken(secret, "k_work");
    expect(keyIdFromToken(Buffer.from("other"), token)).toBeNull();
    const [prefix, , mac] = token.split(".");
    expect(keyIdFromToken(secret, `${prefix}.k_personal.${mac}`)).toBeNull();
    for (const bad of [
      "",
      "sk-ant-demo-000",
      "cam1.k_work",
      "cam1..x",
      `${token}.extra`,
      `ca2.k_work.${mac}`,
      `${token}x`,
    ]) {
      expect(keyIdFromToken(secret, bad)).toBeNull();
    }
  });
});
