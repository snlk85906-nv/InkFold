# Firebase & Google Cloud Phone OTP Setup Guide (From Scratch)

A complete, concise checklist to set up **Google Firebase Phone Authentication** from scratch with **Netrava** (both for local development and live production).

> **No `.env` or Firebase Service Account JSON is needed.** Only the 4 public Web App fields (`api_key`, `auth_domain`, `project_id`, `app_id`) are stored in **Admin → Settings → OTP & WhatsApp Providers** (`store_settings`).

---

## 1. Create Firebase Project & Enable Blaze Billing

1. Go to [Firebase Console](https://console.firebase.google.com/) → **Add project** (e.g., `inkfold-otp-v1`).
2. Upgrade the project plan (bottom-left of Firebase Console) from **Spark (Free)** to **Blaze (Pay-as-you-go)**.
   * *Why:* Spark only supports static **Test Phone Numbers**. Real SMS delivery to Indian (`+91`) numbers requires Blaze.

---

## 2. Configure Firebase Authentication

Open **Build → Authentication** in Firebase Console:

1. **Enable Phone Sign-In:**
   * **Sign-in method** tab → click **Phone** → toggle **Enable** ON → **Save**.
   * *(Optional QA)* Expand **Phone numbers for testing** and add e.g. `+919999999999` → `123456` to test UI flows without consuming SMS quota.
2. **Authorized Domains:**
   * **Settings → Authorized domains** → ensure all of these are added (without `http://` or port numbers):
     * `localhost`
     * `127.0.0.1`
     * `<project-id>.firebaseapp.com` & `<project-id>.web.app`
     * Your production domain(s) (e.g. `inkfold.netrava.in`, `netrava.in`)
3. **SMS Region Policy:**
   * **Settings → SMS region policy** → select **Allow** → add **India (IN)** → **Save**.
4. **App Check:**
   * Go to **Build → App Check → APIs** → confirm **Authentication** is **Unenforced**.
   * *(If you choose to Enforce App Check later, register your Web App with reCAPTCHA Enterprise in App Check and paste that Site Key into Admin → **App Check reCAPTCHA Enterprise Site Key**.)*

---

## 3. Google Cloud Console: APIs, IAM & API Key Setup

Open **Google Cloud Console** (or click **`>_` Activate Cloud Shell** at the top-right of [console.cloud.google.com](https://console.cloud.google.com/)) with your project selected:

### A. Enable APIs & Grant Identity Toolkit IAM Roles
Run in **Google Cloud Shell** (replace `inkfold-otp-v1` with your Project ID):

```bash
PROJECT_ID="inkfold-otp-v1"
gcloud config set project "$PROJECT_ID"

# 1. Enable required APIs
gcloud services enable identitytoolkit.googleapis.com recaptchaenterprise.googleapis.com --project="$PROJECT_ID"

# 2. Ensure the Identity Toolkit service agent exists
gcloud beta services identity create --service=identitytoolkit.googleapis.com --project="$PROJECT_ID"

# 3. Grant required IAM roles
PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format="value(projectNumber)")

gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:service-${PROJECT_NUMBER}@gcp-sa-identitytoolkit.iam.gserviceaccount.com" \
  --role="roles/identitytoolkit.serviceAgent"

gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:service-${PROJECT_NUMBER}@gcp-sa-identitytoolkit.iam.gserviceaccount.com" \
  --role="roles/recaptchaenterprise.agent"
```

### B. Check Browser API Key Restrictions
Open **Google Cloud Console → APIs & Services → Credentials** → click your **Browser key**:
* **API restrictions:** Ensure **`Identity Toolkit API`** (`identitytoolkit.googleapis.com`), **`Token Service API`** (`securetoken.googleapis.com`), and **`reCAPTCHA Enterprise API`** (`recaptchaenterprise.googleapis.com`) are allowed (or set to **Don't restrict key**).
* **Application restrictions (Websites):**
  * During local testing: set to **None** (or allow `http://localhost:5173/*` and `http://127.0.0.1:5173/*`).
  * In production: restrict to `https://inkfold.netrava.in/*` (and your production domains).

---

## 4. Fraud Defense & reCAPTCHA Configuration

> **Important:** Do **not** manually create and swap in a separate custom reCAPTCHA key if Fraud Defense already provisioned `Key for Identity Platform reCAPTCHA integration` — mismatched keys cause `INVALID_RECAPTCHA_TOKEN`.

Check or set your Identity Platform `recaptchaConfig` cleanly from **Google Cloud Shell**:

* **Inspect current config:**
  ```bash
  curl -s \
    -H "Authorization: Bearer $(gcloud auth print-access-token)" \
    -H "x-goog-user-project: inkfold-otp-v1" \
    "https://identitytoolkit.googleapis.com/admin/v2/projects/inkfold-otp-v1/config" | jq '.recaptchaConfig'
  ```

* **Clean Standard Setup (`OFF` — recommended for local `http://` testing):**
  ```bash
  curl -s -X PATCH \
    -H "Authorization: Bearer $(gcloud auth print-access-token)" \
    -H "x-goog-user-project: inkfold-otp-v1" \
    -H "Content-Type: application/json" \
    "https://identitytoolkit.googleapis.com/admin/v2/projects/inkfold-otp-v1/config?updateMask=recaptchaConfig" \
    -d '{"recaptchaConfig":{"phoneEnforcementState":"OFF","useSmsTollFraudProtection":false,"useSmsBotScore":false}}' | jq '.recaptchaConfig'
  ```

* **Production Fraud Defense (`ENFORCE` — enable on live HTTPS domain):**
  1. In **Firebase → Authentication → Settings → Fraud Defense**, use the auto-managed **`Key for Identity Platform reCAPTCHA integration`** (`Web`).
  2. Set enforcement mode to **`ENFORCE`** (with `Allow` / `Domain verification` configured for your production domain in Google Cloud → Security → Fraud Defense).

---

## 5. Register Web App & Save in Netrava Admin Panel

1. In **Firebase Console → Project Settings (gear icon) → General → Your apps**, click **`</>` (Web)** → **Register app**.
2. Copy the 4 values from `firebaseConfig`: `apiKey`, `authDomain`, `projectId`, `appId`.
3. In **Netrava Admin → Settings → OTP & WhatsApp Providers** (`/admin/settings`):
   * Check **Enabled** in **Google Firebase Phone Auth**.
   * Paste **API Key**, **Project ID**, **Auth Domain** (without `https://`), and **App ID**.
   * Set **Primary Provider** to **`Google Firebase — 6-Digit SMS`** for **Auth Flow** and/or **Checkout Flow**.
   * Click **Save Changes**.

---

## 6. Local Testing & Quick Troubleshooting

* **Test on `127.0.0.1` instead of `localhost`:** Google often rejects real-SMS reCAPTCHA checks from `http://localhost` with `400 INVALID_APP_CREDENTIAL`. Run:
  ```bash
  npm run dev -- --host 127.0.0.1
  ```
  and test at **`http://127.0.0.1:5173/login`** in an **Incognito** window.

| Error | Cause | Fix |
| :--- | :--- | :--- |
| `auth/invalid-app-credential` on `localhost` | Google rejecting `http://localhost` reCAPTCHA or stale Fraud Defense flag | Test on `http://127.0.0.1:5173` (or live HTTPS) with `recaptchaConfig` set cleanly (`OFF` locally) |
| `auth/invalid-recaptcha-token` | Site key mismatch between `v2/recaptchaConfig` and Fraud Defense, or missing IAM role | Use `Key for Identity Platform reCAPTCHA integration` and grant `roles/recaptchaenterprise.agent` |
| `auth/firebase-app-check-token-is-invalid` (`401`) | App Check is **Enforced** on Authentication without client App Check key | Set **App Check → Authentication** to **Unenforced** (or configure App Check Site Key in Admin) |
| `auth/operation-not-allowed` (region) | India (`+91`) not enabled in SMS Region Policy | **Authentication → Settings → SMS region policy → Allow → India (IN)** |
| `auth/too-many-requests` | IP or phone rate-limited by Google from repeated tests | Wait 30–60 min, test from another network/hotspot, or use Firebase Test Phone Numbers |
| `429` from `send-phone-otp` | Supabase 60s cooldown / hourly limit in `otp_audit_log` | Wait 60s, or clear QA rows in `public.otp_audit_log` |
