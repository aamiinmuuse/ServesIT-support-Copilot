import { createRoute, respond } from "@/lib/middleware/compose";
import {
  apiKeyAuth,
  errorHandler,
  rawBody,
  requestLogger,
  trackMetrics,
  validateBody,
} from "@/lib/middleware";
import { generateId } from "@/lib/utils/generateRequestId";
import { validateChat } from "@/lib/utils/validation";

export const POST = createRoute(
  [
    requestLogger,
    trackMetrics,
    errorHandler,
    apiKeyAuth,
    rawBody,
    validateBody(validateChat),
  ],
  (ctx) => {
    // Skeleton only: the validated input in ctx.body is not processed yet.
    return respond(ctx, {
      id: generateId("msg"),
      timestamp: new Date().toISOString(),
      status: "received",
    });
  },
);
