import { createHmac, timingSafeEqual } from "node:crypto";

/** Hex HMAC-SHA256 of the exact bytes being sent. */
export function signPayload(payload: Buffer | string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

/**
 * Checks a webhook signature against the raw request body.
 * Accepts the hex digest, optionally prefixed with `sha256=`.
 */
export function verifyWebhook(
  rawBody: Buffer | string,
  signature: string | null,
  secret: string,
): boolean {
  if (!signature || !secret) return false;

  const provided = signature.trim().replace(/^sha256=/i, "");
  if (!/^[0-9a-f]{64}$/i.test(provided)) return false;

  return timingSafeEqual(
    Buffer.from(provided, "hex"),
    Buffer.from(signPayload(rawBody, secret), "hex"),
  );
}
