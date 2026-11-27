import { getMetrics } from "@/lib/metrics/store";
import { createRoute, respond } from "@/lib/middleware/compose";
import { errorHandler, requestLogger } from "@/lib/middleware";

// Without this, Next.js 14 would prerender the response at build time.
export const dynamic = "force-dynamic";

// No trackMetrics here, so reading the metrics does not change them.
export const GET = createRoute([requestLogger, errorHandler], (ctx) =>
  respond(ctx, getMetrics()),
);
