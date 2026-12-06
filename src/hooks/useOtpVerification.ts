import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { useOtpConfig } from "@/hooks/useOtpConfig";
import {
  sendFirebasePhoneOtp,
  confirmFirebasePhoneOtp,
  clearFirebaseRecaptcha,
  type FirebaseConfirmationHandle,
} from "@/lib/firebasePhoneAuth";
import type { OtpProviderId } from "@/types/otpMessaging";

export interface UseOtpVerificationOptions {
  phone?: string;
  orderId?: string;
  method?: "whatsapp" | "sms" | "both";
  expiryMinutes?: number;
  resendCooldownSeconds?: number;
  maxAttempts?: number;
  onSuccess?: (verificationData: any) => void;
  onMaxAttemptsExceeded?: () => void;
}

export interface UseOtpVerificationReturn {
  otpLength: 4 | 6;
  activeProvider: OtpProviderId;
  activeChannel: "whatsapp" | "sms" | "voice";
  otpDigits: string[];
  setDigit: (index: number, value: string) => void;
  setOtpDigits: React.Dispatch<React.SetStateAction<string[]>>;
  enteredCode: string;
  isComplete: boolean;
  timerSeconds: number;
  resendCooldown: number;
  isExpired: boolean;
  canResend: boolean;
  attempts: number;
  remainingAttempts: number;
  maxAttempts: number;
  isSending: boolean;
  isVerifying: boolean;
  isVerified: boolean;
  error: string | null;
  debugOtp: string | null;
  sendOtp: (
    overridePhone?: string,
    overrideMethod?: "whatsapp" | "sms" | "both",
    action?: "send" | "resend",
    retryType?: "text" | "voice"
  ) => Promise<boolean>;
  verifyOtp: (codeToVerify?: string) => Promise<boolean>;
  reset: () => void;
  formattedTimer: string;
}

function emptyDigits(len: number): string[] {
  return Array.from({ length: len }, () => "");
}

async function extractEdgeFunctionError(
  invokeErr: any,
  data: any,
  fallbackMessage: string
): Promise<{ message: string; rateLimited?: boolean; retryAfter?: number }> {
  let errBody: any = data;
  if (!errBody && invokeErr?.context) {
    try {
      const ctx = invokeErr.context;
      if (typeof ctx.clone === "function") {
        errBody = await ctx.clone().json();
      } else if (typeof ctx.json === "function") {
        errBody = await ctx.json();
      }
    } catch {
      // ignore non-JSON error responses
    }
  }
  const retryAfterRaw = Number(errBody?.retry_after);
  return {
    message: errBody?.message || errBody?.error || invokeErr?.message || fallbackMessage,
    rateLimited: Boolean(errBody?.rateLimited),
    retryAfter: Number.isFinite(retryAfterRaw) && retryAfterRaw > 0 ? Math.ceil(retryAfterRaw) : undefined,
  };
}

export function useOtpVerification({
  phone: initialPhone = "",
  orderId,
  method = "whatsapp",
  expiryMinutes: overrideExpiryMinutes,
  resendCooldownSeconds: overrideCooldownSeconds,
  maxAttempts: overrideMaxAttempts,
  onSuccess,
  onMaxAttemptsExceeded,
}: UseOtpVerificationOptions = {}): UseOtpVerificationReturn {
  const { checkoutProvider, checkoutOtpLength, firebaseConfig, config } = useOtpConfig();

  const expiryMinutes = overrideExpiryMinutes ?? config.checkout_otp.expiry_minutes ?? 5;
  const resendCooldownSeconds =
    overrideCooldownSeconds ?? config.checkout_otp.resend_cooldown_seconds ?? 60;
  const maxAttempts = overrideMaxAttempts ?? config.checkout_otp.max_attempts ?? 3;

  const [phone, setPhone] = useState(initialPhone);
  const [effectiveOtpLength, setEffectiveOtpLength] = useState<4 | 6>(checkoutOtpLength);
  const [activeProviderState, setActiveProviderState] = useState<OtpProviderId>(checkoutProvider);
  const [otpDigits, setOtpDigits] = useState<string[]>(() => emptyDigits(checkoutOtpLength));
  const [timerSeconds, setTimerSeconds] = useState(expiryMinutes * 60);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [debugOtp, setDebugOtp] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [activeChannel, setActiveChannel] = useState<"whatsapp" | "sms" | "voice">(
    checkoutProvider === "msg91" && method !== "sms" ? "whatsapp" : "sms"
  );

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const cooldownRef = useRef<NodeJS.Timeout | null>(null);
  const isSendingRef = useRef(false);
  const firebaseConfirmRef = useRef<FirebaseConfirmationHandle | null>(null);

  useEffect(() => {
    if (initialPhone) {
      setPhone(initialPhone);
    }
  }, [initialPhone]);

  useEffect(() => {
    setEffectiveOtpLength(checkoutOtpLength);
  }, [checkoutOtpLength]);

  useEffect(() => {
    setActiveProviderState(checkoutProvider);
  }, [checkoutProvider]);

  useEffect(() => {
    setOtpDigits(emptyDigits(effectiveOtpLength));
  }, [effectiveOtpLength]);

  // Expiry countdown timer handler
  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        setTimerSeconds((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive]);

  // Independent resend cooldown timer so cooldowns tick down even after rate-limit errors
  const hasCooldown = resendCooldown > 0;
  useEffect(() => {
    if (!hasCooldown) return;

    cooldownRef.current = setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);

    return () => {
      if (cooldownRef.current) clearInterval(cooldownRef.current);
    };
  }, [hasCooldown]);

  const enteredCode = otpDigits.join("");
  const isComplete = enteredCode.length === effectiveOtpLength;
  const isExpired = timerSeconds <= 0;
  const canResend = resendCooldown <= 0;
  const remainingAttempts = Math.max(0, maxAttempts - attempts);

  const formattedTimer = `${Math.floor(timerSeconds / 60)}:${(timerSeconds % 60)
    .toString()
    .padStart(2, "0")}`;

  const setDigit = useCallback((index: number, value: string) => {
    const clean = value.replace(/\D/g, "");
    setOtpDigits((prev) => {
      const copy = [...prev];
      copy[index] = clean ? clean[clean.length - 1] : "";
      return copy;
    });
    setError(null);
  }, []);

  const reset = useCallback(() => {
    setEffectiveOtpLength(checkoutOtpLength);
    setActiveProviderState(checkoutProvider);
    setOtpDigits(emptyDigits(checkoutOtpLength));
    setTimerSeconds(expiryMinutes * 60);
    setResendCooldown(0);
    setAttempts(0);
    setIsSending(false);
    isSendingRef.current = false;
    setIsVerifying(false);
    setIsVerified(false);
    setError(null);
    setDebugOtp(null);
    setIsActive(false);
    firebaseConfirmRef.current = null;
    clearFirebaseRecaptcha();
  }, [checkoutOtpLength, checkoutProvider, expiryMinutes]);

  const sendOtp = useCallback(
    async (
      overridePhone?: string,
      overrideMethod?: "whatsapp" | "sms" | "both",
      action: "send" | "resend" = "send",
      retryType: "text" | "voice" = "text"
    ): Promise<boolean> => {
      if (isSendingRef.current) {
        return false;
      }

      const targetPhone = (overridePhone || phone).replace(/\D/g, "").slice(-10);
      const targetMethod = overrideMethod || method;

      if (targetPhone.length !== 10) {
        setError("Please provide a valid 10-digit mobile number");
        return false;
      }

      isSendingRef.current = true;
      setIsSending(true);
      setError(null);
      setOtpDigits(emptyDigits(effectiveOtpLength));
      setTimerSeconds(expiryMinutes * 60);
      firebaseConfirmRef.current = null;

      try {
        const { data, error: invokeErr } = await supabase.functions.invoke(
          "send-otp-verification",
          {
            body: {
              phone: targetPhone,
              orderId: orderId || null,
              method: targetMethod,
              action,
              retryType,
            },
          }
        );

        if (invokeErr || !data?.success) {
          const parsed = await extractEdgeFunctionError(
            invokeErr,
            data,
            "Failed to send verification code"
          );
          const errObj: any = new Error(parsed.message);
          errObj.rateLimited = parsed.rateLimited;
          errObj.retryAfter = parsed.retryAfter;
          throw errObj;
        }

        let resolvedData = data;

        if (data?.clientDriven && data?.provider === "firebase") {
          try {
            const confirmation = await sendFirebasePhoneOtp(`+91${targetPhone}`, firebaseConfig);
            firebaseConfirmRef.current = confirmation;
            setActiveProviderState("firebase");
            setActiveChannel("sms");
            setEffectiveOtpLength(6);
          } catch (fbErr: any) {
            // Report client-side Firebase failure so audit log is marked failed (avoiding false 429)
            // and trigger server-side fallback provider if configured.
            const { data: fbData, error: fbInvokeErr } = await supabase.functions.invoke(
              "send-otp-verification",
              {
                body: {
                  phone: targetPhone,
                  orderId: orderId || null,
                  method: targetMethod,
                  action: "firebase_failed",
                  auditLogId: data?.auditLogId || null,
                  verificationId: data?.verificationId || null,
                  firebaseErrorCode: fbErr?.code || "unknown",
                },
              }
            );

            if (!fbInvokeErr && fbData?.success) {
              resolvedData = fbData;
              const nextLen: 4 | 6 = fbData?.otpLength === 4 ? 4 : 6;
              setEffectiveOtpLength(nextLen);
              setOtpDigits(emptyDigits(nextLen));
              setActiveProviderState((fbData?.provider as OtpProviderId) || "msg91");
              setActiveChannel(
                fbData?.method === "whatsapp"
                  ? "whatsapp"
                  : fbData?.method === "voice"
                  ? "voice"
                  : "sms"
              );
            } else {
              throw fbErr;
            }
          }
        } else {
          const nextLen: 4 | 6 =
            resolvedData?.otpLength === 6 ? 6 : resolvedData?.otpLength === 4 ? 4 : checkoutOtpLength;
          setEffectiveOtpLength(nextLen);
          setOtpDigits(emptyDigits(nextLen));
          if (resolvedData?.provider) {
            setActiveProviderState(resolvedData.provider as OtpProviderId);
          }
          setActiveChannel(
            resolvedData?.method === "whatsapp"
              ? "whatsapp"
              : resolvedData?.method === "voice"
              ? "voice"
              : "sms"
          );
        }

        setResendCooldown(resolvedData?.cooldownSeconds || resendCooldownSeconds);
        setIsActive(true);

        const isDevEnv = import.meta.env.DEV && import.meta.env.VITE_APP_ENV !== "production";
        const serverDebugOtp = isDevEnv && resolvedData?.debugOtp ? String(resolvedData.debugOtp) : null;
        setDebugOtp(serverDebugOtp);

        toast.info(`Verification code sent to +91 ${targetPhone}`, {
          ...(serverDebugOtp
            ? { description: `Dev code: ${serverDebugOtp}`, duration: 7000 }
            : { duration: 4000 }),
        });

        setIsSending(false);
        isSendingRef.current = false;
        return true;
      } catch (err: any) {
        console.error("[useOtpVerification] Failed to send OTP:", err);
        const errMsg = err?.message || "Failed to send verification code. Please try again.";
        setError(errMsg);
        setIsActive(false);
        setResendCooldown(err?.rateLimited && err?.retryAfter ? err.retryAfter : 0);
        setIsSending(false);
        isSendingRef.current = false;
        toast.error("Could not send verification code", { description: errMsg });
        return false;
      }
    },
    [phone, method, effectiveOtpLength, checkoutOtpLength, expiryMinutes, resendCooldownSeconds, orderId, firebaseConfig]
  );

  const verifyOtp = useCallback(
    async (codeToVerify?: string): Promise<boolean> => {
      const finalCode = (codeToVerify || enteredCode).trim();
      const targetPhone = phone.replace(/\D/g, "").slice(-10);

      if (finalCode.length !== effectiveOtpLength) {
        setError(`Please enter the full ${effectiveOtpLength}-digit code`);
        return false;
      }

      if (isExpired) {
        setError("Verification code has expired. Please request a new code.");
        return false;
      }

      setIsVerifying(true);
      setError(null);

      try {
        let firebaseIdToken: string | undefined;
        if (firebaseConfirmRef.current) {
          firebaseIdToken = await confirmFirebasePhoneOtp(firebaseConfirmRef.current, finalCode);
        }

        const { data, error: verifyErr } = await supabase.functions.invoke("verify-otp", {
          body: {
            phone: targetPhone,
            ...(firebaseIdToken ? { firebaseIdToken } : { code: finalCode }),
            orderId: orderId || null,
          },
        });

        if (!verifyErr && data?.verified) {
          setIsVerified(true);
          setIsVerifying(false);
          setIsActive(false);
          if (onSuccess) onSuccess(data);
          return true;
        }

        const parsedErr = await extractEdgeFunctionError(
          verifyErr,
          data,
          `Invalid code. ${Math.max(0, maxAttempts - (attempts + 1))} attempt(s) remaining.`
        );

        const nextAttempts = attempts + 1;
        setAttempts(nextAttempts);
        setIsVerifying(false);

        if (nextAttempts >= maxAttempts) {
          setError("Maximum attempts exceeded. Cash on Delivery is blocked for this order.");
          setIsActive(false);
          if (onMaxAttemptsExceeded) onMaxAttemptsExceeded();
        } else {
          setError(parsedErr.message);
        }

        return false;
      } catch (err: any) {
        console.error("[useOtpVerification] verify-otp error:", err);
        const nextAttempts = attempts + 1;
        setAttempts(nextAttempts);
        setIsVerifying(false);

        if (nextAttempts >= maxAttempts) {
          setError("Maximum attempts exceeded. Please complete with online payment.");
          setIsActive(false);
          if (onMaxAttemptsExceeded) onMaxAttemptsExceeded();
        } else {
          setError(
            err?.message || `Verification failed. ${maxAttempts - nextAttempts} attempt(s) remaining.`
          );
        }

        return false;
      }
    },
    [
      enteredCode,
      phone,
      effectiveOtpLength,
      orderId,
      isExpired,
      attempts,
      maxAttempts,
      onSuccess,
      onMaxAttemptsExceeded,
    ]
  );

  return {
    otpLength: effectiveOtpLength,
    activeProvider: activeProviderState,
    activeChannel,
    otpDigits,
    setDigit,
    setOtpDigits,
    enteredCode,
    isComplete,
    timerSeconds,
    resendCooldown,
    isExpired,
    canResend,
    attempts,
    remainingAttempts,
    maxAttempts,
    isSending,
    isVerifying,
    isVerified,
    error,
    debugOtp,
    sendOtp,
    verifyOtp,
    reset,
    formattedTimer,
  };
}
