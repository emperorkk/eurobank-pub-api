import type { Env } from "../src/config.js";

const kvStore = new Map<string, { value: string; expiration?: number }>();

export function createMockEnv(): Env {
  kvStore.clear();
  return {
    CONSENTS_KV: {
      get: async (key: string, type?: string) => {
        const entry = kvStore.get(key);
        if (!entry) return null;
        if (entry.expiration && Date.now() > entry.expiration) {
          kvStore.delete(key);
          return null;
        }
        if (type === "json") return JSON.parse(entry.value);
        return entry.value;
      },
      put: async (key: string, value: string, opts?: { expirationTtl?: number }) => {
        kvStore.set(key, {
          value,
          expiration: opts?.expirationTtl ? Date.now() + opts.expirationTtl * 1000 : undefined,
        });
      },
      delete: async (key: string) => {
        kvStore.delete(key);
      },
    } as unknown as KVNamespace,
    EUROBANK_BASE_URL: "https://sandbox-apis.eurobank.gr",
    EUROBANK_AIS_PATH_PREFIX: "/psd2/v1",
    TPP_REDIRECT_URI: "https://test.workers.dev/consents/callback",
  };
}
