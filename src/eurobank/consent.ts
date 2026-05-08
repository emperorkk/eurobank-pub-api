import type { Env } from "../config.js";
import type {
  ConsentRequest,
  ConsentResponse,
  ConsentStatusResponse,
  EurobankRequestContext,
} from "../types/berlin-group.js";
import { eurobankFetch } from "./client.js";

export async function createConsent(
  body: ConsentRequest,
  ctx: EurobankRequestContext,
  env: Env,
  tppRedirectUri: string,
): Promise<ConsentResponse> {
  const result = await eurobankFetch(env, "/consents", {
    method: "POST",
    body: JSON.stringify(body),
    ctx: {
      ...ctx,
      consentId: undefined,
    },
  });

  return result as ConsentResponse;
}

export async function getConsentStatus(
  consentId: string,
  ctx: EurobankRequestContext,
  env: Env,
): Promise<ConsentStatusResponse> {
  const result = await eurobankFetch(
    env,
    `/consents/${encodeURIComponent(consentId)}/status`,
    {
      method: "GET",
      ctx: { ...ctx, consentId },
    },
  );

  return result as ConsentStatusResponse;
}
