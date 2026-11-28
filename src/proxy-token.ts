// Proxy tokens: `cam1.<keyId>.<hmac>`, derived from the proxy secret, never stored.
import { createHmac, timingSafeEqual } from "node:crypto";

const PREFIX = "cam1";

function sign(secret: Buffer, keyId: string): string {
  return createHmac("sha256", secret).update(keyId).digest("base64url");
}

export function proxyToken(secret: Buffer, keyId: string): string {
  return `${PREFIX}.${keyId}.${sign(secret, keyId)}`;
}

/** The key id a genuine token was made for, or null. */
export function keyIdFromToken(secret: Buffer, token: string): string | null {
  const [prefix, keyId, mac, ...rest] = token.split(".");
  if (prefix !== PREFIX || !keyId || !mac || rest.length) return null;
  const given = Buffer.from(mac);
  const expected = Buffer.from(sign(secret, keyId));
  return given.length === expected.length && timingSafeEqual(given, expected) ? keyId : null;
}
