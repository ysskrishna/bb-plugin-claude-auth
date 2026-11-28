// Local proxy: Claude Code talks to these routes with a proxy token; the real key stays here.
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { anthropicError, forwardRequestHeaders, forwardResponseHeaders, upstreamUrl } from "./forward";
import { keyIdFromToken } from "./proxy-token";
import type { KeyRead } from "./server-keys";
import type { State } from "./state";

const PATHS = ["/v1/messages", "/v1/messages/count_tokens"];

export interface ProxyDeps {
  secret: () => Promise<Buffer>;
  loadState: () => Promise<State>;
  readKey: (key: State["keys"][number]) => Promise<KeyRead>;
  fetch: typeof fetch;
}

export function registerProxy(bb: Pick<BbPluginApi, "http" | "log">, deps: ProxyDeps): void {
  for (const path of PATHS) {
    bb.http.route(
      "POST",
      path,
      async (c) => {
        const req = c.req.raw;
        const token = req.headers.get("x-api-key");
        const keyId = token ? keyIdFromToken(await deps.secret(), token) : null;
        const key = keyId ? (await deps.loadState()).keys.find((k) => k.id === keyId) : undefined;
        if (!key) return anthropicError(401, "authentication_error", "Invalid Claude Auth Mode proxy token.");
        const read = await deps.readKey(key);
        if (!read.ok) {
          return anthropicError(
            502,
            "api_error",
            `Claude Auth Mode could not read key "${key.name}": ${read.failure}.`,
          );
        }
        try {
          const upstream = await deps.fetch(upstreamUrl(path, new URL(req.url).search), {
            method: "POST",
            headers: forwardRequestHeaders(req.headers, read.value),
            body: req.body,
            duplex: "half",
            signal: req.signal,
          } as RequestInit);
          return new Response(upstream.body, {
            status: upstream.status,
            statusText: upstream.statusText,
            headers: forwardResponseHeaders(upstream.headers),
          });
        } catch {
          bb.log.warn("Proxy could not reach Anthropic.");
          return anthropicError(502, "api_error", "Claude Auth Mode could not reach Anthropic.");
        }
      },
      { auth: "none" },
    );
  }
}
