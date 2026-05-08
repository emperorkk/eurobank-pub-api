import { describe, expect, it } from "vitest";
import app from "../src/index.js";
import { createMockEnv } from "./helpers.js";

describe("POST /consents", () => {
  it("returns 400 for invalid JSON body", async () => {
    const env = createMockEnv();
    const res = await app.request(
      "/consents",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "not json",
      },
      env,
    );
    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body.error).toBe("Invalid JSON body");
  });

  it("returns 400 for missing required fields", async () => {
    const env = createMockEnv();
    const res = await app.request(
      "/consents",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ access: {} }),
      },
      env,
    );
    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body.error).toBe("Validation failed");
  });
});

describe("GET /consents/callback", () => {
  it("returns 400 when state is missing", async () => {
    const env = createMockEnv();
    const res = await app.request("/consents/callback", {}, env);
    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body.error).toBe("Missing state parameter");
  });

  it("returns 404 for unknown state", async () => {
    const env = createMockEnv();
    const res = await app.request(
      "/consents/callback?state=unknown-state",
      {},
      env,
    );
    expect(res.status).toBe(404);
    const body = await res.json() as { error: string };
    expect(body.error).toBe("Unknown or expired state");
  });
});
