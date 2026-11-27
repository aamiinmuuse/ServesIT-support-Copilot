import { createRoute, respond } from "@/lib/middleware/compose";
import {
  errorHandler,
  rawBody,
  requestLogger,
  trackMetrics,
  validateBody,
  webhookAuth,
} from "@/lib/middleware";
import { generateId } from "@/lib/utils/generateRequestId";
import { validateTicket } from "@/lib/utils/validation";

export const POST = createRoute(
  [
    requestLogger,
    trackMetrics,
    errorHandler,
    rawBody,
    webhookAuth, // Verify the signature before parsing the body.
    validateBody(validateTicket),
  ],
  (ctx) => {
    // Skeleton only: the ticket is not stored yet.
    return respond(
      ctx,
      {
        ticketId: generateId("tkt"),
        created: new Date().toISOString(),
      },
      201,
    );
  },
);
