export interface Env {
  CONSENTS_KV: KVNamespace;

  EUROBANK_BASE_URL: string;
  EUROBANK_AIS_PATH_PREFIX: string;
  TPP_REDIRECT_URI: string;

  QSEAL_PRIVATE_KEY_PEM?: string;
  QSEAL_CERT_PEM?: string;
  QSEAL_KEY_ID?: string;

  EUROBANK_MTLS?: Fetcher;
}

export function getBaseUrl(env: Env): string {
  return `${env.EUROBANK_BASE_URL}${env.EUROBANK_AIS_PATH_PREFIX}`;
}
