import { NextResponse } from "next/server";
import { generateRequestId } from "@/lib/utils/generateRequestId";

export interface RequestContext {
  request: Request;
  requestId: string;
  /** Set by the `rawBody` middleware. */
  rawBody?: Buffer;
  /** Set by the `validateBody` middleware. */
  body?: unknown;
}

export type Next = () => Promise<Response>;

/** Express-style: act on the context, then call `next()` or respond. */
export type Middleware = (ctx: RequestContext, next: Next) => Promise<Response>;

export type Handler = (ctx: RequestContext) => Promise<Response> | Response;

/** JSON response that always carries the request ID. */
export function respond(
  ctx: RequestContext,
  data: object,
  status = 200,
): Response {
  return NextResponse.json(
    { ...data, requestId: ctx.requestId },
    {
      status,
      headers: {
        "X-Request-Id": ctx.requestId,
        "Cache-Control": "no-store",
      },
    },
  );
}

/** Builds a Next.js route handler that runs the middleware in order. */
export function createRoute(
  middleware: Middleware[],
  handler: Handler,
): (request: Request) => Promise<Response> {
  return (request) => {
    const ctx: RequestContext = { request, requestId: generateRequestId() };

    const dispatch = async (index: number): Promise<Response> => {
      const current = middleware[index];
      return current
        ? current(ctx, () => dispatch(index + 1))
        : handler(ctx);
    };

    return dispatch(0);
  };
}
