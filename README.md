# Eurobank Open Banking API Worker

A Cloudflare Worker that integrates with Eurobank's PSD2 regulatory APIs (Berlin Group NextGenPSD2) to manage account consent and fetch transaction data.

## Features

- **Full consent flow**: create consent, handle SCA redirect callback, store consent in Workers KV
- **Transaction list**: fetch account transactions with booking status, date range, and balance filters
- **mTLS support**: optional QWAC certificate binding for production
- **QSEAL signing**: HTTP Signature + Digest headers via Web Crypto (conditional)
- **Bearer token forwarding**: caller-supplied OAuth2 tokens forwarded to Eurobank

## Prerequisites

- Node.js 18+
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/)
- A Cloudflare account
- Eurobank Open Banking developer portal access (for sandbox credentials)

## Setup

```bash
npm install
```

### Create KV namespace

```bash
wrangler kv namespace create CONSENTS_KV
wrangler kv namespace create CONSENTS_KV --preview
```

Update `wrangler.toml` with the returned namespace IDs.

### Configure environment

Edit `wrangler.toml` to set:
- `EUROBANK_BASE_URL` — sandbox or production base URL
- `EUROBANK_AIS_PATH_PREFIX` — API path prefix (e.g. `/psd2/v1`)
- `TPP_REDIRECT_URI` — your Worker's public callback URL

### Set secrets (optional, for QSEAL signing)

```bash
wrangler secret put QSEAL_PRIVATE_KEY_PEM
wrangler secret put QSEAL_CERT_PEM
wrangler secret put QSEAL_KEY_ID
```

### mTLS (production only)

```bash
wrangler mtls-certificate upload --cert qwac.pem --key qwac-key.pem
```

Uncomment the `[[mtls_certificates]]` section in `wrangler.toml` and set the returned certificate ID.

## Development

```bash
npm run dev        # Start local dev server on :8787
npm run build      # Type-check
npm test           # Run tests
npm run deploy     # Deploy to Cloudflare
```

## API Endpoints

### `GET /health`
Returns `{ "status": "ok" }`.

### `POST /consents`
Create a new AIS consent at Eurobank.

**Headers:**
- `Authorization: Bearer <token>` (optional)
- `PSU-IP-Address: <ip>` (optional, falls back to CF-Connecting-IP)

**Body:** Berlin Group consent request (see `src/types/berlin-group.ts` for schema).

**Response:** `{ consentId, consentStatus, scaRedirect, state }`

### `GET /consents/callback?state=<uuid>`
SCA redirect callback. The bank redirects here after the PSU completes authentication.

### `GET /consents/:consentId/status`
Check the status of a consent.

### `GET /accounts/:accountId/transactions`
Fetch transactions for an account.

**Headers:**
- `consent-id: <consentId>` (required)
- `Authorization: Bearer <token>` (optional)
- `PSU-IP-Address: <ip>` (optional)

**Query params:**
- `bookingStatus` — `booked` (default), `pending`, or `both`
- `dateFrom` — `YYYY-MM-DD`
- `dateTo` — `YYYY-MM-DD`
- `withBalance` — `true` or `false`

## Architecture

```
Caller → Worker (Hono) → Eurobank PSD2 API
                ↕
          Workers KV (consent storage)
```

The worker uses Cloudflare's mTLS certificate binding (when configured) for QWAC mutual TLS, and Web Crypto for QSEAL HTTP message signing. Both are conditional — sandbox environments typically don't require them.
