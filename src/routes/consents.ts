import { Hono } from "hono";
import { z } from "zod/v4";
import type { Env } from "../config.js";
import { createConsent, getConsentStatus } from "../eurobank/consent.js";
import { EurobankApiError } from "../eurobank/errors.js";

const consentRequestSchema = z.object({
  access: z.object({
    accounts: z.array(z.object({ iban: z.string().optional(), bban: z.string().optional(), currency: z.string().optional() })).optional(),
    balances: z.array(z.object({ iban: z.string().optional(), bban: z.string().optional(), currency: z.string().optional() })).optional(),
    transactions: z.array(z.object({ iban: z.string().optional(), bban: z.string().optional(), currency: z.string().optional() })).optional(),
    allPsd2: z.enum(["allAccounts", "allAccountsWithOwnerName"]).optional(),
    availableAccounts: z.enum(["allAccounts", "allAccountsWithOwnerName"]).optional(),
  }),
  recurringIndicator: z.boolean(),
  validUntil: z.string(),
  frequencyPerDay: z.number().int().min(1),
  combinedServiceIndicator: z.boolean(),
});

const app = new Hono<{ Bindings: Env }>();

app.post("/consents", async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body) {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const parsed = consentRequestSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Validation failed", details: parsed.error.issues }, 400);
  }

  const authorization = c.req.header("authorization");
  const psuIpAddress = c.req.header("psu-ip-address") ?? c.req.header("cf-connecting-ip") ?? "127.0.0.1";

  const state = crypto.randomUUID();

  try {
    const result = await createConsent(
      parsed.data,
      {
        psuIpAddress,
        accessToken: authorization?.replace(/^Bearer\s+/i, ""),
      },
      c.env,
      c.env.TPP_REDIRECT_URI,
    );

    await c.env.CONSENTS_KV.put(
      `state:${state}`,
      JSON.stringify({
        consentId: result.consentId,
        status: "pending",
        createdAt: new Date().toISOString(),
      }),
      { expirationTtl: 3600 },
    );

    return c.json({
      consentId: result.consentId,
      consentStatus: result.consentStatus,
      scaRedirect: result._links?.scaRedirect,
      state,
    });
  } catch (err) {
    if (err instanceof EurobankApiError) {
      return c.json({ error: "Eurobank API error", status: err.status, body: err.body, requestId: err.requestId }, err.status as 400);
    }
    throw err;
  }
});

app.get("/consents/callback", async (c) => {
  const state = c.req.query("state");
  if (!state) {
    return c.json({ error: "Missing state parameter" }, 400);
  }

  const pending = await c.env.CONSENTS_KV.get(`state:${state}`, "json") as { consentId: string; status: string } | null;
  if (!pending) {
    return c.json({ error: "Unknown or expired state" }, 404);
  }

  const authorization = c.req.header("authorization");
  const psuIpAddress = c.req.header("psu-ip-address") ?? c.req.header("cf-connecting-ip") ?? "127.0.0.1";

  try {
    const statusResult = await getConsentStatus(
      pending.consentId,
      {
        psuIpAddress,
        accessToken: authorization?.replace(/^Bearer\s+/i, ""),
        consentId: pending.consentId,
      },
      c.env,
    );

    await c.env.CONSENTS_KV.put(
      `consent:${pending.consentId}`,
      JSON.stringify({
        consentId: pending.consentId,
        status: statusResult.consentStatus,
        confirmedAt: new Date().toISOString(),
      }),
      { expirationTtl: 15552000 },
    );

    await c.env.CONSENTS_KV.delete(`state:${state}`);

    return c.json({
      status: "ok",
      consentId: pending.consentId,
      consentStatus: statusResult.consentStatus,
    });
  } catch (err) {
    if (err instanceof EurobankApiError) {
      return c.json({ error: "Eurobank API error", status: err.status, body: err.body, requestId: err.requestId }, err.status as 400);
    }
    throw err;
  }
});

app.get("/consents/:consentId/status", async (c) => {
  const consentId = c.req.param("consentId");
  const authorization = c.req.header("authorization");
  const psuIpAddress = c.req.header("psu-ip-address") ?? c.req.header("cf-connecting-ip") ?? "127.0.0.1";

  try {
    const result = await getConsentStatus(
      consentId,
      {
        psuIpAddress,
        accessToken: authorization?.replace(/^Bearer\s+/i, ""),
        consentId,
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

export { app as consentsRouter };
