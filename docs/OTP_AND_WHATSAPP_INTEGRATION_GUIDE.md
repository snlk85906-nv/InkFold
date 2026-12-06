# Multi-Provider OTP & MSG91 WhatsApp Integration Guide

This document is the complete credentials, configuration, and operations reference for **Netrava's** multi-provider OTP verification (**MSG91**, **2Factor.in**, **Google Firebase**) and **MSG91 WhatsApp (Authentication, Lifecycle & Marketing)** system.

---

## 1. Architecture & Security Model

### Public Config vs. Admin-Only Secret Vault
* **`public.store_settings` (`key = 'otp_whatsapp_config'`)** — **Publicly readable (`USING (true)`)**. Stores **non-secret** settings only:
  * Active & fallback provider routing (`msg91` | `2factor` | `firebase`)
  * Channel priority (`whatsapp_first` | `sms_first` | `whatsapp_only` | `sms_only`)
  * OTP lengths, expiry, cooldowns, max attempts
  * DLT Template IDs / WhatsApp template names / MSG91 Integrated Number
  * Google Firebase public web client config (`api_key`, `auth_domain`, `project_id`, `app_id`)
* **`public.integration_secrets`** — **Admin-only RLS (`public.is_admin()` + `service_role`)**. Never readable by anonymous or customer users. Stores all provider API keys managed directly from **Admin → Settings → OTP & WhatsApp Providers** via the `manage-integration-secrets` Edge Function (no `.env` files needed for provider keys).

### Edge Functions & JWT Settings (`supabase/config.toml`)

| Edge Function | `verify_jwt` | Caller | Purpose |
| :--- | :---: | :--- | :--- |
| `send-phone-otp` | `false` | Storefront Auth | Rate-limit check + dispatch Auth/Signup/Phone-Link OTP (`msg91` / `2factor`) or authorize `firebase` client SMS |
| `verify-phone-otp` | `false` | Storefront Auth | Verifies OTP hash or Firebase RS256 ID Token and mints Supabase Auth session |
| `link-phone-oauth` | `true` | Authenticated Google User | Verifies OTP hash or Firebase ID Token and links phone to Google OAuth profile |
| `send-otp-verification` | `false` | Checkout Modal | Rate-limit check + dispatch COD/RTO OTP (4 or 6 digits) |
| `verify-otp` | `false` | Checkout Modal | Verifies COD OTP hash or Firebase ID Token and signs HMAC `verificationProof` |
| `manage-integration-secrets` | `true` | Admin Panel | Masked secret status (`get_status`), save secrets (`save_secrets`), live diagnostic test (`test_otp`) |
| `send-wa-campaign` | `true` | Admin Panel (`/admin/whatsapp`) | Audience count preview and batched MSG91 bulk WhatsApp marketing dispatch |
| `handle-msg91-wa-webhook` | `false` | MSG91 Webhooks | Delivery receipts (`sent`/`delivered`/`read`/`failed`), `STOP`/`START` opt-outs, Confirm/Cancel replies |
| `send-wa-confirmation` | `false` | Checkout / Order Flow | Sends COD order confirmation via MSG91 WhatsApp (Meta fallback) |
| `ndr-auto-outreach` | `false` | Shipping Webhook / Admin | Sends NDR reschedule alert via MSG91 WhatsApp (Meta & MSG91 SMS fallback) |

---

## 2. Complete Credentials & Secrets Inventory

> **No `.env` files are required for OTP/WhatsApp provider credentials.** All provider API keys and templates are managed directly from **Admin → Settings → OTP & WhatsApp Providers**.

### A. Admin-Managed Secrets (`public.integration_secrets`)

Managed via **Admin → Settings → OTP & WhatsApp Providers** (saved through `manage-integration-secrets`):

| Secret Vault Key | Provider | Where to Get It |
| :--- | :--- | :--- |
| `msg91_auth_key` | MSG91 | MSG91 Dashboard → Username / Profile → **Authkey** |
| `twofactor_api_key` | 2Factor.in | 2Factor.in Dashboard → **API Key** |
| `msg91_webhook_secret` | MSG91 Webhook | Optional shared secret (e.g. 32-char hex) passed in `x-webhook-token` header or `?token=` query param |
| `meta_whatsapp_access_token` | Meta (Optional Fallback) | Meta for Developers → WhatsApp → System User Permanent Token |

### B. Core Supabase Project Secrets

Only core Supabase project keys are required at the infrastructure level (plus optional Turnstile/hashing pepper):

| Variable | Required? | Purpose |
| :--- | :---: | :--- |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Auto-set | Auto-injected by Supabase Edge Runtime |
| `OTP_HASH_PEPPER` | Recommended | High-entropy secret for SHA-256 OTP hashing & checkout HMAC proof signing |
| `TURNSTILE_SECRET_KEY` | Optional | Cloudflare Turnstile secret if CAPTCHA enforcement is enabled |

> **Frontend:** Only your standard `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are needed in Vite. Provider configs (including Firebase `api_key`, `auth_domain`, `project_id`, `app_id`) are loaded dynamically from `store_settings` (`otp_whatsapp_config`).

---

## 3. Provider 1 Setup: MSG91 (SMS OTP + WhatsApp Auth & Marketing)

### Step 1: Get Your MSG91 Credentials
1. Log in to [MSG91](https://control.msg91.com/).
2. Copy your **Auth Key** (`msg91_auth_key`).
3. If using **SMS OTP** in India, complete **DLT Registration** (Jio/Airtel/Vodafone/BSNL DLT portal) and link your Entity ID, Sender ID, and approved OTP templates inside MSG91 → **OTP** → **Templates**.
   * Create/approve two SMS OTP templates (or share one):
     * **Auth OTP (6 digits):** e.g. `Your Netrava verification code is ##OTP##. Valid for 5 minutes.`
     * **Checkout/COD OTP (4 digits):** e.g. `Use OTP ##OTP## to confirm your Cash on Delivery order with Netrava.`
   * Copy each **MSG91 Template ID** into Admin → Settings → OTP & WhatsApp Providers.

### Step 2: Configure MSG91 WhatsApp Business Number & Templates
1. In MSG91 → **WhatsApp**, connect your WABA (WhatsApp Business API) number.
2. Copy the **Integrated Number** with country code and **no `+` sign** (e.g., `919876543210`).
3. Create and get Meta approval inside MSG91 WhatsApp for the templates your flows use:

| Purpose | Recommended Template Name | Category | Variables Expected by Edge Functions |
| :--- | :--- | :--- | :--- |
| **Auth Login / Signup OTP** | `netrava_auth_otp` | `AUTHENTICATION` | `body_1` = 6-digit OTP (`button_1` copy/URL button supported automatically) |
| **Checkout / COD OTP** | `netrava_order_otp` | `AUTHENTICATION` | `body_1` = 4-digit (or 6-digit) OTP (`button_1` copy/URL button supported) |
| **COD Order Confirmation** | `order_confirm_interactive` | `UTILITY` | `body_1` = Customer Name, `body_2` = Order Number, `body_3` = Order Total |
| **NDR Delivery Outreach** | `netrava_ndr_reschedule` | `UTILITY` | `body_1` = Customer Name, `body_2` = Order Number, `body_3` = AWB |
| **Marketing Broadcasts** | e.g. `netrava_promo_broadcast` | `MARKETING` | Any `body_1`..`body_N` registered in **Admin → WhatsApp Marketing → MSG91 Templates** |

4. Register marketing/utility templates in **Admin → WhatsApp Marketing → MSG91 Templates** so the exact template name, language (e.g. `en`), and variable count match what Meta approved in MSG91.

### Step 3: Connect MSG91 WhatsApp Webhook
1. In **Admin → Settings → OTP & WhatsApp Providers**, copy the **MSG91 Webhook URL**:
   ```
   https://<your-project-ref>.supabase.co/functions/v1/handle-msg91-wa-webhook
   ```
2. (Optional, recommended) Set a `msg91_webhook_secret` in `integration_secrets` and append `?token=<your_secret>` to the URL (or send header `x-webhook-token: <your_secret>`).
3. Paste the URL into MSG91 → **WhatsApp** → **Webhook / Delivery Report & Inbound Messages**.
4. The webhook automatically:
   * Updates `wa_message_logs.status` (`sent` → `delivered` → `read` / `failed`) and increments `wa_campaigns` counters.
   * Opts out customers (`profiles.whatsapp_opt_in = false`) when they reply `STOP`, `UNSUBSCRIBE`, or `OPT OUT` (and re-opts in on `START` / `SUBSCRIBE`).
   * Processes `confirm` / `cancel` customer replies for COD verification.

---

## 4. Provider 2 Setup: 2Factor.in (SMS & Voice OTP)

1. Log in to [2Factor.in](https://2factor.in/) and copy your **API Key**.
2. Register and approve your DLT OTP SMS templates in 2Factor.in (e.g., `AUTH_OTP_TEMPLATE` and `COD_OTP_TEMPLATE`) using the `#VAR1#` / OTP placeholder matching 2Factor's custom OTP format.
   * **Important:** Netrava calls `GET https://2factor.in/API/V1/{api_key}/SMS/+91{10_digits}/{otp}/{template_name}` using a server-generated CSPRNG OTP so SHA-256 verification, attempt limits, and automatic failover between MSG91 and 2Factor.in work identically.
3. In **Admin → Settings → OTP & WhatsApp Providers**:
   * Paste **2Factor API Key** (stored securely in `integration_secrets`).
   * Enter **DLT Auth OTP Template Name** and **DLT Checkout/RTO Template Name** (leave blank only if using 2Factor's transactional default where permitted).
   * Optionally check **Enable 2Factor Voice OTP fallback when SMS fails**.
4. **Automatic Failover Setup:** You can set **Primary Provider = MSG91** and **Auto-Fallback = Fallback to 2Factor.in** (or vice versa) so if one carrier/gateway has an outage, OTPs automatically route through the backup provider.

---

## 5. Provider 3 Setup: Google Firebase Phone Auth

Firebase Phone Auth runs via the lazy-loaded browser SDK (`src/lib/firebasePhoneAuth.ts`) and verifies signed RS256 ID Tokens on the backend (`supabase/functions/_shared/firebaseAuth.ts`).

> **Full GCP / Cloud Shell & Fraud Defense Walkthrough:** See [FIREBASE_OTP_SETUP_GUIDE.md](./FIREBASE_OTP_SETUP_GUIDE.md) for the complete from-scratch Firebase + Google Cloud Console setup, IAM commands, and troubleshooting reference.

### Step 1: Firebase Console Setup
1. Open [Firebase Console](https://console.firebase.google.com/) and create or select your project.
2. Go to **Build → Authentication → Sign-in method** and enable **Phone**.
3. Go to **Authentication → Settings → Authorized domains** and add:
   * `localhost` (already present for local dev)
   * Your production domain(s) (e.g. `netrava.com`, `www.netrava.com`)
4. *(Optional for QA)* Under **Phone numbers for testing**, add test numbers + static 6-digit OTPs so you don't consume SMS quota during testing.
5. Note that Firebase Phone Auth requires the **Blaze (pay-as-you-go)** plan in production (includes a free monthly SMS tier before billing applies).

### Step 2: Copy Web App Config into Admin Panel
1. In Firebase Console → **Project Settings (gear icon) → General → Your apps**, click **Add app → Web (`</>`)**.
2. Copy the 4 public fields from `firebaseConfig`:
   * **API Key** (`apiKey`)
   * **Auth Domain** (`authDomain`, e.g. `your-project.firebaseapp.com`)
   * **Project ID** (`projectId`)
   * **App ID** (`appId`)
3. Enter these 4 fields in **Admin → Settings → OTP & WhatsApp Providers → Google Firebase Phone Auth**, check **Enabled**, and select **Google Firebase** as the Primary Provider for Auth and/or Checkout.

### Behavior Notes for Firebase
* Firebase always sends **6-digit SMS OTPs**. When Firebase is selected for Checkout/COD verification, `OtpVerificationModal` automatically switches from 4 boxes to 6 boxes.
* Server-side rate limiting (`check_otp_rate_limit` RPC) and `otp_audit_log` still run before the browser calls `signInWithPhoneNumber`.
* `verify-phone-otp`, `link-phone-oauth`, and `verify-otp` cryptographically verify the Firebase ID Token's RS256 signature against Google's X.509 certificates, `aud` (`project_id`), `iss`, expiration, and `phone_number`.

---

## 6. Deployment & Activation Checklist

### 1. Push Database Migration
```bash
supabase db push
```
Verify these new tables exist with RLS enabled: `integration_secrets`, `wa_templates`, `wa_campaigns`, `wa_message_logs`.

### 2. Set Core Server Secrets (Recommended for Production)
```bash
supabase secrets set OTP_HASH_PEPPER="$(openssl rand -hex 32)"
# Optional Turnstile CAPTCHA enforcement:
# supabase secrets set TURNSTILE_SECRET_KEY="your-cloudflare-turnstile-secret"
```

### 3. Deploy Edge Functions
```bash
supabase functions deploy \
  manage-integration-secrets \
  send-phone-otp \
  verify-phone-otp \
  link-phone-oauth \
  send-otp-verification \
  verify-otp \
  send-wa-confirmation \
  ndr-auto-outreach \
  handle-msg91-wa-webhook \
  send-wa-campaign
```

### 4. Configure & Test in Admin Panel
1. Log in as an Admin (`profiles.role = 'admin'`).
2. Open **Admin → Settings → OTP & WhatsApp Providers**:
   * Enter your **MSG91 Auth Key**, **2Factor API Key**, and/or **Firebase Web Config**.
   * Fill in your WhatsApp Integrated Number & Template Names / DLT Template IDs.
   * Click **Save Changes**.
   * Scroll to **Live Provider Diagnostics & Test Send**, enter your 10-digit mobile number, and click **Send Test** to confirm real delivery before switching live traffic.
3. Open **Admin → WhatsApp Marketing** (`/admin/whatsapp`):
   * Verify/add your approved MSG91 templates under **MSG91 Templates**.
   * Create a campaign with a small `Custom Phone List` first, preview the message, click **Send Now**, and confirm status updates in **Delivery Logs**.

---

## 7. Troubleshooting Reference

| Symptom | Likely Cause | Fix |
| :--- | :--- | :--- |
| `403 Forbidden: Admin privileges required` in Settings | Logged-in user's `profiles.role` is not `'admin'` or `'manager'` | Update user role in `public.profiles` or sign in with an admin account |
| MSG91 SMS succeeds in API but SMS never arrives | DLT Template ID mismatch or unregistered Principal Entity ID | Verify exact `sms_auth_template_id` / `sms_rto_template_id` in MSG91 DLT panel |
| MSG91 WhatsApp fails with template error | Template name, language code (`en` vs `en_US`), or variable count mismatch | Match exact template name & language in MSG91 WhatsApp Manager; include `button_1` only if template has a Copy/URL button |
| 2Factor.in returns `Error` on send | Template name not approved for custom OTP or DLT sender mismatch | Check 2Factor DLT template name and verify `/SMS/+91{phone}/{otp}/{template}` works in 2Factor API logs |
| Firebase throws `auth/unauthorized-domain` | Storefront domain missing from Firebase Console | Add your domain under Firebase → Authentication → Settings → Authorized domains |
| Firebase verification fails on server (`aud` mismatch) | `project_id` in Admin Settings differs from the Firebase Web App used on frontend | Ensure `project_id`, `api_key`, and `app_id` belong to the same Firebase project and click **Save Changes** |
| `429 Too many OTP requests` during testing | `check_otp_rate_limit` enforces 60s cooldown, 5/hr & 10/day per phone | Wait 60s between sends or clear test rows in `otp_audit_log` during QA |
