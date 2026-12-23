# NETRAVA WA CRM V2 — Deployment & Secret Configuration Guide

This guide covers deploying the additive database migration, Edge Functions, Supabase Vault secrets, and `pg_cron` sweep for **Inkfold → NETRAVA WA CRM V2** real-time syncing.

> **Security Rule:** Never put `NETRAVA_API_KEY`, `NETRAVA_WEBHOOK_SECRET`, `NETRAVA_WEBHOOK_URL`, `NETRAVA_BRIDGE_SECRET`, or `SUPABASE_SERVICE_ROLE_KEY` into `.env`, `.env.local`, or any `VITE_*` variable.

---

## 1. Required Environment Variables & Secrets

### A. Frontend (`.env` / Hosting Provider — Public Only)
| Variable | Scope | Example | Purpose |
|---|---|---|---|
| `VITE_SUPABASE_URL` | Client (Public) | `https://qbireuxqgvpphytjpmgl.supabase.co` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Client (Public) | `eyJ...` | Supabase publishable `anon` key |
| `VITE_APP_URL` | Client (Public) | `https://netrava.com` | Public storefront origin |
| `VITE_RAZORPAY_KEY_ID` | Client (Public) | `rzp_live_...` | Razorpay public key ID |

### B. Supabase Edge Function Secrets (Server-Only)
| Secret Name | Required | Example | Purpose |
|---|---|---|---|
| `NETRAVA_WEBHOOK_URL` | Yes | `https://<crm-domain>/api/webhooks/ecom/<ORG_ID>/<CONNECTION_ID>` | Target NETRAVA WA CRM V2 webhook URL |
| `NETRAVA_API_KEY` | Yes | `ntv_ecom_...` | Sent in `X-API-Key` header |
| `NETRAVA_WEBHOOK_SECRET` | Yes | `whsec_...` | HMAC-SHA256 key for `X-Netrava-Signature` |
| `NETRAVA_BRIDGE_SECRET` | Yes | `<32+ byte random hex/base64>` | Shared secret authenticating `pg_net` / `pg_cron` → `netrava-sync` via `X-Bridge-Secret` |
| `STORE_PUBLIC_URL` | Recommended | `https://netrava.com` | Base URL for `cart.abandoned` `checkoutUrl` links |

*(Built-in automatically in Supabase Edge Runtime: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.)*

### C. Postgres Vault Secrets (Used by `private.dispatch_netrava_sync` via `pg_net` & `pg_cron`)
| Vault Secret Name | Value |
|---|---|
| `netrava_project_url` | `https://qbireuxqgvpphytjpmgl.supabase.co` |
| `netrava_bridge_secret` | Exact same value as Edge Function secret `NETRAVA_BRIDGE_SECRET` |

---

## 2. Deployment Commands (Supabase CLI)

### Step 1: Link Project & Push Database Migration
```bash
npx supabase login
npx supabase link --project-ref qbireuxqgvpphytjpmgl
npx supabase db push
```

### Step 2: Generate a Bridge Secret & Set Edge Function Secrets
Generate a strong random bridge secret first (do not reuse `NETRAVA_WEBHOOK_SECRET`):
```bash
# PowerShell (Windows)
$BRIDGE_SECRET = -join ((1..32) | ForEach-Object { "{0:x2}" -f (Get-Random -Minimum 0 -Maximum 256) })
echo "Bridge Secret: $BRIDGE_SECRET"
```
```bash
# macOS / Linux
BRIDGE_SECRET=$(openssl rand -hex 32)
echo "Bridge Secret: $BRIDGE_SECRET"
```

Set secrets on Supabase:
```bash
npx supabase secrets set \
  --project-ref qbireuxqgvpphytjpmgl \
  NETRAVA_WEBHOOK_URL="https://<crm-domain>/api/webhooks/ecom/<ORG_ID>/<CONNECTION_ID>" \
  NETRAVA_API_KEY="ntv_ecom_<your_api_key>" \
  NETRAVA_WEBHOOK_SECRET="<your_webhook_hmac_secret>" \
  NETRAVA_BRIDGE_SECRET="$BRIDGE_SECRET" \
  STORE_PUBLIC_URL="https://netrava.com"
```

### Step 3: Deploy Edge Functions
```bash
npx supabase functions deploy netrava-sync --no-verify-jwt --project-ref qbireuxqgvpphytjpmgl
npx supabase functions deploy create-checkout-order --no-verify-jwt --project-ref qbireuxqgvpphytjpmgl
```
*(Or run `.\scripts\deploy-functions.ps1` / `./scripts/deploy-functions.sh`.)*

### Step 4: Configure Vault Secrets & Verify `pg_cron`
Run this SQL in **Supabase Dashboard → SQL Editor** (replacing `<YOUR_BRIDGE_SECRET>` with the exact `NETRAVA_BRIDGE_SECRET` set in Step 2):

```sql
-- 1. Upsert project URL and bridge secret into Supabase Vault (never exposed to anon/authenticated)
DO $$
DECLARE
  v_id UUID;
BEGIN
  SELECT id INTO v_id FROM vault.secrets WHERE name = 'netrava_project_url';
  IF v_id IS NULL THEN
    PERFORM vault.create_secret('https://qbireuxqgvpphytjpmgl.supabase.co', 'netrava_project_url', 'Supabase project URL for pg_net triggers');
  ELSE
    PERFORM vault.update_secret(v_id, 'https://qbireuxqgvpphytjpmgl.supabase.co');
  END IF;

  SELECT id INTO v_id FROM vault.secrets WHERE name = 'netrava_bridge_secret';
  IF v_id IS NULL THEN
    PERFORM vault.create_secret('<YOUR_BRIDGE_SECRET>', 'netrava_bridge_secret', 'Shared X-Bridge-Secret for netrava-sync Edge Function');
  ELSE
    PERFORM vault.update_secret(v_id, '<YOUR_BRIDGE_SECRET>');
  END IF;
END $$;

-- 2. Confirm pg_cron job is scheduled every 5 minutes (created automatically by migration)
SELECT jobid, jobname, schedule, active
FROM cron.job
WHERE jobname = 'netrava-sweep-abandoned-carts';
```

If `pg_cron` wasn't active when the migration ran, schedule it manually with:
```sql
SELECT cron.schedule(
  'netrava-sweep-abandoned-carts',
  '*/5 * * * *',
  $$
  SELECT private.dispatch_netrava_sync(
    jsonb_build_object('mode', 'sweep_abandoned_carts')
  );
  $$
);
```

---

## 3. Operational Verification Queries

```sql
-- Inspect outbound CRM delivery outbox
SELECT event_id, event_type, entity_type, status, http_status, attempts, last_error, updated_at
FROM public.netrava_webhook_deliveries
ORDER BY updated_at DESC
LIMIT 25;

-- Inspect pg_net async HTTP responses
SELECT id, status_code, error_msg, created
FROM net._http_response
ORDER BY created DESC
LIMIT 20;

-- Manually trigger an abandoned-cart sweep on demand
SELECT private.dispatch_netrava_sync(jsonb_build_object('mode', 'sweep_abandoned_carts'));
```
