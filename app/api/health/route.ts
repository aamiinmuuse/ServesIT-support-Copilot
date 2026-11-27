import { createRoute, respond } from "@/lib/middleware/compose";
import {
  errorHandler,
  requestLogger,
  trackMetrics,
} from "@/lib/middleware";
import packageJson from "@/package.json";

// Without this, Next.js 14 would prerender the response at build time.
export const dynamic = "force-dynamic";

export const GET = createRoute(
  [requestLogger, trackMetrics, errorHandler],
  (ctx) =>
    respond(ctx, {
      status: "ok",
      timestamp: new Date().toISOString(),
      version: packageJson.version,
    }),
);
