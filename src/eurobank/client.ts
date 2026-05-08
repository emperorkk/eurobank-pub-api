import type { Env } from "../config.js";
import type { EurobankRequestContext } from "../types/berlin-group.js";
import { EurobankApiError } from "./errors.js";
import { buildSignatureHeader, computeDigest } from "./signing.js";

interface FetchOptions {
  method: "GET" | "POST" | "PUT" | "DELETE";
  body?: string;
  ctx: EurobankRequestContext;
}

export async function eurobankFetch(
  env: Env,
  path: string,
  options: FetchOptions,
): Promise<unknown> {
  const url = `${env.EUROBANK_BASE_URL}${env.EUROBANK_AIS_PATH_PREFIX}${path}`;
  const requestId = crypto.randomUUID();
  const date = new Date().toUTCString();

  const headers: Record<string, string> = {
    "X-Request-ID": requestId,
    Date: date,
    Accept: "application/json",
  };

  if (options.ctx.consentId) {
    headers["Consent-ID"] = options.ctx.consentId;
  }
  if (options.ctx.psuIpAddress) {
    headers["PSU-IP-Address"] = options.ctx.psuIpAddress;
  }
  if (options.ctx.accessToken) {
    headers["Authorization"] = `Bearer ${options.ctx.accessToken}`;
  }

  if (options.body) {
    headers["Content-Type"] = "application/json";
    const digest = await computeDigest(options.body);
    headers["Digest"] = digest;
  }

  if (env.QSEAL_PRIVATE_KEY_PEM && env.QSEAL_KEY_ID) {
    const headersToSign: Record<string, string> = {
      "x-request-id": requestId,
      date: date,
    };
    if (headers["Digest"]) {
      headersToSign["digest"] = headers["Digest"];
    }

    headers["Signature"] = await buildSignatureHeader(
      headersToSign,
      env.QSEAL_KEY_ID,
      env.QSEAL_PRIVATE_KEY_PEM,
    );

    if (env.QSEAL_CERT_PEM) {
      headers["TPP-Signature-Certificate"] = env.QSEAL_CERT_PEM;
    }
  }

  const init: RequestInit = {
    method: options.method,
    headers,
  };
  if (options.body) {
    init.body = options.body;
  }

  const fetcher = env.EUROBANK_MTLS ?? globalThis;
  const response = await fetcher.fetch(url, init);

  if (!response.ok) {
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      body = await response.text();
    }
    throw new EurobankApiError(response.status, body, requestId);
  }

  return response.json();
}
