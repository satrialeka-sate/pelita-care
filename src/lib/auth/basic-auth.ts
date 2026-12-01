import { createHash, timingSafeEqual } from "node:crypto";

export type Credentials = { user: string; password: string };
export type ExpectedCredentials = {
  user: string | undefined;
  password: string | undefined;
};

export function parseBasicAuth(header: string | null): Credentials | null {
  if (!header) return null;
  const match = /^\s*basic\s+(\S+)\s*$/i.exec(header);
  if (!match) return null;

  const decoded = Buffer.from(match[1], "base64").toString("utf8");
  const separator = decoded.indexOf(":");
  if (separator === -1) return null;

  return {
    user: decoded.slice(0, separator),
    password: decoded.slice(separator + 1),
  };
}

// Hash first so both buffers have equal length; timingSafeEqual then avoids
// leaking how many leading characters matched.
function safeEqual(a: string, b: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export function isAuthorized(
  header: string | null,
  expected: ExpectedCredentials,
): boolean {
  if (!expected.user || !expected.password) return false;
  const given = parseBasicAuth(header);
  if (!given) return false;

  const userOk = safeEqual(given.user, expected.user);
  const passwordOk = safeEqual(given.password, expected.password);
  return userOk && passwordOk;
}
