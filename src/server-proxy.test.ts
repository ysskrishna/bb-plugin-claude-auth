import { describe, expect, it } from "vitest";
import { proxyToken } from "./proxy-token";
import { type ProxyDeps, registerProxy } from "./server-proxy";
import type { State } from "./state";

const secret = Buffer.from("demo-secret-000-demo-secret-0000");
const state: State = {
  keys: [
    { id: "k1", name: "work", source: { kind: "stored" } },
    { id: "k2", name: "personal", source: { kind: "stored" } },
  ],
  global: { kind: "subscription" },
  projects: {},
  threads: {},
};

function setup(overrides: Partial<ProxyDeps> = {}) {
  const routes = new Map<string, { handler: (c: never) => Promise<Response>; auth?: string }>();
  const upstream: { url: string; init: RequestInit }[] = [];
  registerProxy(
    {
      http: {
        route: (_m, path, handler, opts) => void routes.set(path, { handler: handler as never, auth: opts?.auth }),
        experimental_websocket: () => {},
      },
      log: { debug() {}, info() {}, warn() {}, error() {} },
    },
    {
      secret: async () => secret,
      loadState: async () => state,
      readKey: async (key) =>
        key.id === "k1" ? { ok: true, value: "sk-ant-demo-000" } : { ok: false, failure: "command failed" },
      fetch: (async (url: string, init: RequestInit) => {
        upstream.push({ url, init });
        return new Response("data: demo\n\n", {
          status: 200,
          headers: { "content-type": "text/event-stream", connection: "close" },
        });
      }) as never,
      ...overrides,
    },
  );
  const call = (path: string, token: string | null, query = "") =>
    routes.get(path)?.handler({
      req: {
        raw: new Request(`http://bb.local/api/v1/plugins/claude-auth-mode/http${path}${query}`, {
          method: "POST",
          headers: { ...(token ? { "x-api-key": token } : {}), "content-type": "application/json" },
          body: '{"model":"demo"}',
          duplex: "half",
        } as RequestInit),
      },
    } as never) as Promise<Response>;
  return { routes, upstream, call };
}

describe("registerProxy", () => {
  it("mounts exactly the two POST routes without BB auth", () => {
    const { routes } = setup();
    expect([...routes.keys()]).toEqual(["/v1/messages", "/v1/messages/count_tokens"]);
    for (const route of routes.values()) expect(route.auth).toBe("none");
  });

  it("answers 401 for a missing, malformed, or unknown-key token", async () => {
    const { call, upstream } = setup();
    for (const token of [null, "sk-ant-demo-000", proxyToken(Buffer.from("other"), "k1"), proxyToken(secret, "gone")]) {
      const res = await call("/v1/messages", token);
      expect(res.status).toBe(401);
      expect((await res.json()).error.type).toBe("authentication_error");
    }
    expect(upstream).toEqual([]);
  });

  it("answers 502 naming the key and failure when the key cannot be read", async () => {
    const { call, upstream } = setup();
    const res = await call("/v1/messages", proxyToken(secret, "k2"));
    expect(res.status).toBe(502);
    expect((await res.json()).error.message).toBe('Claude Auth Mode could not read key "personal": command failed.');
    expect(upstream).toEqual([]);
  });

  it("answers 502 when Anthropic cannot be reached", async () => {
    const { call } = setup({ fetch: (async () => Promise.reject(new Error("sk-ant-demo-000"))) as never });
    const res = await call("/v1/messages", proxyToken(secret, "k1"));
    expect(res.status).toBe(502);
    expect(JSON.stringify(await res.json())).not.toContain("sk-ant");
  });

  it("forwards with the real key and streams the response back", async () => {
    const { call, upstream } = setup();
    const res = await call("/v1/messages/count_tokens", proxyToken(secret, "k1"), "?beta=true");
    expect(upstream).toHaveLength(1);
    expect(upstream[0]?.url).toBe("https://api.anthropic.com/v1/messages/count_tokens?beta=true");
    const headers = upstream[0]?.init.headers as Headers;
    expect(headers.get("x-api-key")).toBe("sk-ant-demo-000");
    expect(headers.get("content-type")).toBe("application/json");
    expect(await new Response(upstream[0]?.init.body as ReadableStream).text()).toBe('{"model":"demo"}');
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/event-stream");
    expect(res.headers.get("connection")).toBeNull();
    expect(await res.text()).toBe("data: demo\n\n");
  });
});
