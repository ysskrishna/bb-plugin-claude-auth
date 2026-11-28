// Pure helpers for forwarding a proxied request to Anthropic.
const UPSTREAM = "https://api.anthropic.com";
const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);
const DROP_REQUEST = new Set(["host", "x-api-key", "authorization", "content-length"]);
/** fetch has already decoded the body, so these no longer describe it. */
const DROP_RESPONSE = new Set(["content-encoding", "content-length"]);

export function upstreamUrl(path: string, search: string): string {
  return `${UPSTREAM}${path}${search}`;
}

function filtered(headers: Headers, drop: Set<string>): Headers {
  const out = new Headers();
  headers.forEach((value, name) => {
    if (!HOP_BY_HOP.has(name) && !drop.has(name)) out.append(name, value);
  });
  return out;
}

export function forwardRequestHeaders(headers: Headers, apiKey: string): Headers {
  const out = filtered(headers, DROP_REQUEST);
  out.set("x-api-key", apiKey);
  return out;
}

export function forwardResponseHeaders(headers: Headers): Headers {
  return filtered(headers, DROP_RESPONSE);
}

export function anthropicError(status: number, type: string, message: string): Response {
  return Response.json({ type: "error", error: { type, message } }, { status });
}
