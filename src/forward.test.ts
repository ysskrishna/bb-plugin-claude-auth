import { describe, expect, it } from "vitest";
import { anthropicError, forwardRequestHeaders, forwardResponseHeaders, upstreamUrl } from "./forward";

function plain(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  headers.forEach((value, name) => {
    out[name] = value;
  });
  return out;
}

describe("forward", () => {
  it("builds the upstream url", () => {
    expect(upstreamUrl("/v1/messages", "")).toBe("https://api.anthropic.com/v1/messages");
    expect(upstreamUrl("/v1/messages", "?beta=true")).toBe("https://api.anthropic.com/v1/messages?beta=true");
  });

  it("swaps the api key and drops host, auth, length and hop-by-hop request headers", () => {
    const out = forwardRequestHeaders(
      new Headers({
        host: "localhost",
        "x-api-key": "cam1.token",
        authorization: "Bearer x",
        "content-length": "5",
        connection: "keep-alive",
        "transfer-encoding": "chunked",
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      }),
      "sk-ant-demo-000",
    );
    expect(plain(out)).toEqual({
      "x-api-key": "sk-ant-demo-000",
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    });
  });

  it("drops hop-by-hop and decoded-body response headers", () => {
    const out = forwardResponseHeaders(
      new Headers({
        "content-type": "text/event-stream",
        "request-id": "req_demo",
        connection: "close",
        "keep-alive": "timeout=5",
        "content-encoding": "gzip",
        "content-length": "9",
      }),
    );
    expect(plain(out)).toEqual({ "content-type": "text/event-stream", "request-id": "req_demo" });
  });

  it("builds an Anthropic-style error", async () => {
    const res = anthropicError(401, "authentication_error", "nope");
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ type: "error", error: { type: "authentication_error", message: "nope" } });
  });
});
