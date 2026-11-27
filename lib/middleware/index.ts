import { verifyApiKey } from "@/lib/auth/verifyApiKey";
import { verifyWebhook } from "@/lib/auth/verifyWebhook";
import { logger } from "@/lib/logging/logger";
import { recordRequestEnd, recordRequestStart } from "@/lib/metrics/store";
import { HttpError } from "@/lib/utils/errors";
import type { Validator } from "@/lib/utils/validation";
import { respond, type Middleware } from "./compose";

const MAX_BODY_BYTES = 64 * 1024;

/** Logs one JSON line per request. Place first so it sees the final status. */
export const requestLogger: Middleware = async (ctx, next) => {
  const startedAt = performance.now();
  const response = await next();

  const fields = {
    requestId: ctx.requestId,
    method: ctx.request.method,
    path: new URL(ctx.request.url).pathname,
    status: response.status,
    durationMs: Math.round((performance.now() - startedAt) * 100) / 100,
  };

  if (response.status >= 500) logger.error("request completed", fields);
  else if (response.status >= 400) logger.warn("request completed", fields);
  else logger.info("request completed", fields);

  return response;
};

/** Counts requests and latency for `/api/metrics`. */
export const trackMetrics: Middleware = async (_ctx, next) => {
  const startedAt = performance.now();
  recordRequestStart();
  try {
    return await next();
  } finally {
    recordRequestEnd(performance.now() - startedAt);
  }
};

/** Turns thrown errors into JSON responses without leaking internals. */
export const errorHandler: Middleware = async (ctx, next) => {
  try {
    return await next();
  } catch (error) {
    if (error instanceof HttpError) {
      return respond(ctx, { error: error.message }, error.status);
    }

    logger.error("unhandled error", {
      requestId: ctx.requestId,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    return respond(ctx, { error: "Internal server error" }, 500);
  }
};

/** A missing secret is a server fault, so requests are refused, not allowed. */
function requireEnv(name: "API_KEY" | "WEBHOOK_SECRET"): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Environment variable ${name} is not set`);
  }
  return value;
}

export const apiKeyAuth: Middleware = async (ctx, next) => {
  const authorization = ctx.request.headers.get("authorization");

  if (!authorization) {
    throw new HttpError(401, "Missing Authorization header");
  }
  if (!verifyApiKey(authorization, requireEnv("API_KEY"))) {
    throw new HttpError(401, "Invalid API key");
  }
  return next();
};

/** Reads the body once, as bytes, so signatures match exactly. */
export const rawBody: Middleware = async (ctx, next) => {
  const declaredLength = Number(ctx.request.headers.get("content-length"));
  if (declaredLength > MAX_BODY_BYTES) {
    throw new HttpError(400, "Request body is too large");
  }

  const bytes = Buffer.from(await ctx.request.arrayBuffer());
  if (bytes.length > MAX_BODY_BYTES) {
    throw new HttpError(400, "Request body is too large");
  }

  ctx.rawBody = bytes;
  return next();
};

/** Requires `rawBody` to run first. */
export const webhookAuth: Middleware = async (ctx, next) => {
  const signature = ctx.request.headers.get("x-webhook-secret");

  if (!signature) {
    throw new HttpError(401, "Missing x-webhook-secret header");
  }
  if (!ctx.rawBody) {
    throw new Error("webhookAuth requires the rawBody middleware");
  }
  if (!verifyWebhook(ctx.rawBody, signature, requireEnv("WEBHOOK_SECRET"))) {
    throw new HttpError(401, "Invalid webhook signature");
  }
  return next();
};

/** Parses and validates the JSON body. Requires `rawBody` to run first. */
export function validateBody<T>(validator: Validator<T>): Middleware {
  return async (ctx, next) => {
    if (!ctx.rawBody) {
      throw new Error("validateBody requires the rawBody middleware");
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(ctx.rawBody.toString("utf8"));
    } catch {
      throw new HttpError(400, "Request body must be valid JSON");
    }

    ctx.body = validator(parsed);
    return next();
  };
}
