import { Hono } from "hono";
import { z } from "zod/v4";
import type { Env } from "../config.js";
import { EurobankApiError } from "../eurobank/errors.js";
import { getTransactions } from "../eurobank/transactions.js";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const querySchema = z.object({
  bookingStatus: z.enum(["booked", "pending", "both"]).optional().default("booked"),
  dateFrom: z.string().regex(dateRegex, "Must be YYYY-MM-DD").optional(),
  dateTo: z.string().regex(dateRegex, "Must be YYYY-MM-DD").optional(),
  withBalance: z.enum(["true", "false"]).optional(),
});

const app = new Hono<{ Bindings: Env }>();

app.get("/accounts/:accountId/transactions", async (c) => {
  const accountId = c.req.param("accountId");
  if (!accountId) {
    return c.json({ error: "Missing accountId" }, 400);
  }

  const consentId = c.req.header("consent-id");
  if (!consentId) {
    return c.json({ error: "Missing consent-id header" }, 400);
  }

  const parsed = querySchema.safeParse(c.req.query());
  if (!parsed.success) {
    return c.json({ error: "Invalid query parameters", details: parsed.error.issues }, 400);
  }

  const authorization = c.req.header("authorization");
  const psuIpAddress = c.req.header("psu-ip-address") ?? c.req.header("cf-connecting-ip") ?? "127.0.0.1";

  try {
    const result = await getTransactions(
      accountId,
      {
        bookingStatus: parsed.data.bookingStatus,
        dateFrom: parsed.data.dateFrom,
        dateTo: parsed.data.dateTo,
        withBalance: parsed.data.withBalance === "true",
      },
      {
        consentId,
        psuIpAddress,
        accessToken: authorization?.replace(/^Bearer\s+/i, ""),
      },
      c.env,
    );

    return c.json(result);
  } catch (err) {
    if (err instanceof EurobankApiError) {
      return c.json({ error: "Eurobank API error", status: err.status, body: err.body, requestId: err.requestId }, err.status as 400);
    }
    throw err;
  }
});

export { app as transactionsRouter };
