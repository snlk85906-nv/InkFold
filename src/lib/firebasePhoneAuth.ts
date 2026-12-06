import type { FirebasePublicConfig } from "@/types/otpMessaging";

export interface FirebaseConfirmationHandle {
  confirm: (verificationCode: string) => Promise<{ user: { getIdToken: () => Promise<string> } }>;
}

let activeRecaptchaVerifier: { clear: () => void } | null = null;
let activeRecaptchaContainerId: string | null = null;
const initializedAppCheckApps = new Set<string>();

function ensureRecaptchaContainer(containerId: string): HTMLElement {
  if (typeof document === "undefined") {
    throw new Error("Firebase Phone Auth can only run in the browser.");
  }

  const existing = document.getElementById(containerId);
  if (existing) {
    existing.remove();
  }

  const el = document.createElement("div");
  el.id = containerId;
  document.body.appendChild(el);
  activeRecaptchaContainerId = containerId;
  return el;
}

export function clearFirebaseRecaptcha() {
  if (activeRecaptchaVerifier) {
    try {
      activeRecaptchaVerifier.clear();
    } catch {
      // Ignore cleanup error
    }
    activeRecaptchaVerifier = null;
  }
  if (typeof document !== "undefined" && activeRecaptchaContainerId) {
    document.getElementById(activeRecaptchaContainerId)?.remove();
    activeRecaptchaContainerId = null;
  }
}

async function getFirebaseAuthInstance(fbConfig: FirebasePublicConfig) {
  if (!fbConfig.api_key || !fbConfig.project_id || !fbConfig.app_id) {
    throw new Error(
      "Firebase Phone Auth is not configured. Please fill API Key, Project ID, and App ID in Admin Settings → OTP & Messaging."
    );
  }

  const [{ initializeApp, getApps }, { getAuth }] = await Promise.all([
    import("firebase/app"),
    import("firebase/auth"),
  ]);

  const cleanApiKey = fbConfig.api_key.trim();
  const cleanProjectId = fbConfig.project_id.trim();
  const cleanAppId = fbConfig.app_id.trim();
  const cleanAuthDomain = (fbConfig.auth_domain || `${cleanProjectId}.firebaseapp.com`)
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");

  const appName = `netrava-otp-${cleanProjectId}`;
  const existingApp = getApps().find((a) => a.name === appName);
  const app =
    existingApp ||
    initializeApp(
      {
        apiKey: cleanApiKey,
        authDomain: cleanAuthDomain,
        projectId: cleanProjectId,
        appId: cleanAppId,
      },
      appName
    );

  const appCheckSiteKey = fbConfig.app_check_site_key?.trim();
  if (appCheckSiteKey && !initializedAppCheckApps.has(appName)) {
    if (import.meta.env.DEV && typeof self !== "undefined") {
      (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN =
        (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN ?? true;
    }
    const { initializeAppCheck, ReCaptchaEnterpriseProvider } = await import("firebase/app-check");
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(appCheckSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
    initializedAppCheckApps.add(appName);
  }

  return getAuth(app);
}

/**
 * Lazy-loads Firebase Auth SDK, mounts an invisible RecaptchaVerifier, and sends an SMS OTP.
 */
export async function sendFirebasePhoneOtp(
  e164Phone: string,
  fbConfig: FirebasePublicConfig,
  containerId = "firebase-recaptcha-container"
): Promise<FirebaseConfirmationHandle> {
  const [{ RecaptchaVerifier, signInWithPhoneNumber }, auth] = await Promise.all([
    import("firebase/auth"),
    getFirebaseAuthInstance(fbConfig),
  ]);

  clearFirebaseRecaptcha();
  const container = ensureRecaptchaContainer(containerId);

  const verifier = new RecaptchaVerifier(auth, container, {
    size: "invisible",
  });
  activeRecaptchaVerifier = verifier;

  try {
    await verifier.render();
    const confirmationResult = await signInWithPhoneNumber(auth, e164Phone, verifier);
    return confirmationResult as unknown as FirebaseConfirmationHandle;
  } catch (err: any) {
    clearFirebaseRecaptcha();
    const code = String(err?.code || "");
    console.error(
      "[firebasePhoneAuth] signInWithPhoneNumber failed:",
      code || "unknown",
      err?.message || ""
    );
    const throwCoded = (message: string): never => {
      const wrapped = new Error(message);
      (wrapped as any).code = code;
      throw wrapped;
    };

    if (code === "auth/billing-not-enabled") {
      throwCoded(
        "Firebase billing is not enabled (Blaze plan required for real SMS), or use a test phone number configured in Firebase Console."
      );
    }
    if (code === "auth/unauthorized-domain") {
      throwCoded(
        `Current domain (${window.location.hostname}) is not authorized in Firebase Console → Authentication → Settings → Authorized domains.`
      );
    }
    if (code === "auth/operation-not-allowed") {
      throwCoded(
        "Phone sign-in is disabled or +91 is blocked in Firebase Console → Authentication → Sign-in method / SMS region policy."
      );
    }
    if (
      code === "auth/invalid-app-credential" ||
      code === "auth/captcha-check-failed" ||
      code === "auth/invalid-recaptcha-token"
    ) {
      throwCoded(
        "Firebase reCAPTCHA / App credential check failed. Verify reCAPTCHA Enterprise key type (Score-based), Domain allowlist (localhost / 127.0.0.1), and Authorized Domains."
      );
    }
    if (code === "auth/too-many-requests") {
      throwCoded(
        "Firebase temporarily blocked OTP requests for this phone number or device due to repeated attempts. Please wait a few minutes or try a different mobile number."
      );
    }
    if (code === "auth/quota-exceeded") {
      throwCoded(
        "Firebase daily SMS quota exceeded for this project. Check your Firebase Blaze plan or SMS quota settings."
      );
    }
    if (code === "auth/firebase-app-check-token-is-invalid") {
      throwCoded(
        "Firebase App Check rejected the request (401). Either set App Check → Authentication to Unenforced in Firebase Console, or configure your App Check reCAPTCHA Enterprise Site Key (and localhost debug token) in Admin Settings."
      );
    }
    throw err;
  }
}

/**
 * Confirms the 6-digit SMS code with Firebase and returns the signed Firebase ID Token (JWT).
 */
export async function confirmFirebasePhoneOtp(
  confirmationHandle: FirebaseConfirmationHandle,
  code: string
): Promise<string> {
  const credential = await confirmationHandle.confirm(code);
  const idToken = await credential.user.getIdToken();
  clearFirebaseRecaptcha();
  return idToken;
}
