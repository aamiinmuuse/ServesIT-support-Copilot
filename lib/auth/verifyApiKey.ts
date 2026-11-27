import { createHash, timingSafeEqual } from "node:crypto";

function sha256(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

/** Accepts `Authorization: Bearer <key>` or `Authorization: <key>`. */
export function verifyApiKey(
  authorization: string | null,
  apiKey: string,
): boolean {
  if (!authorization || !apiKey) return false;

  const provided = authorization.trim().replace(/^Bearer\s+/i, "");

  // Hashing first gives equal-length buffers for a constant-time comparison.
  return timingSafeEqual(sha256(provided), sha256(apiKey));
}
