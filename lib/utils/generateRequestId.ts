import { randomUUID } from "node:crypto";

/** Returns a unique, prefixed ID such as `req_3f0c...`. */
export function generateId(prefix: string): string {
  return `${prefix}_${randomUUID()}`;
}

export function generateRequestId(): string {
  return generateId("req");
}
