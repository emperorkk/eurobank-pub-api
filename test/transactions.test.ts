import { describe, expect, it } from "vitest";
import app from "../src/index.js";
import { createMockEnv } from "./helpers.js";

describe("GET /accounts/:accountId/transactions", () => {
  const env = createMockEnv();

  it("returns 400 when consent-id header is missing", async () => {
    const res = await app.request(
      "/accounts/test-account/transactions?bookingStatus=booked",
      {},
      env,
    );
    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body.error).toBe("Missing consent-id header");
  });

  it("returns 400 for invalid dateFrom format", async () => {
    const res = await app.request(
      "/accounts/test-account/transactions?dateFrom=not-a-date",
      { headers: { "consent-id": "test-consent" } },
      env,
    );
    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body.error).toBe("Invalid query parameters");
  });

  it("returns 400 for invalid bookingStatus", async () => {
    const res = await app.request(
      "/accounts/test-account/transactions?bookingStatus=invalid",
      { headers: { "consent-id": "test-consent" } },
      env,
    );
    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body.error).toBe("Invalid query parameters");
  });
});

describe("GET /health", () => {
  const env = createMockEnv();

  it("returns ok", async () => {
    const res = await app.request("/health", {}, env);
    expect(res.status).toBe(200);
    const body = await res.json() as { status: string };
    expect(body.status).toBe("ok");
  });
});
