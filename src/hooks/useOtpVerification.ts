import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { sanitizeMobileNumber } from "@/lib/utils";
import { useOtpConfig } from "@/hooks/useOtpConfig";
import {
  sendFirebasePhoneOtp,
  confirmFirebasePhoneOtp,
  clearFirebaseRecaptcha,
  type FirebaseConfirmationHandle,
} from "@/lib/firebasePhoneAuth";
import type { OtpProviderId } from "@/types/otpMessaging";

export type OtpFlow =
  | "LOGIN"
  | "SIGNUP"
  | "PHONE_LINK"
  | "CHECKOUT"
  | "COD_RTO_VERIFICATION";

export type OtpErrorCode =
  | "INVALID_PHONE"
  | "INVALID_FLOW"
  | "UNAUTHORIZED"
  | "SECURITY_CHECK_FAILED"
  | "IDENTITY_ALREADY_VERIFIED"
  | "PHONE_ALREADY_VERIFIED"
  | "OTP_COOLDOWN_ACTIVE"
  | "OTP_DAILY_LIMIT_EXCEEDED"
  | "OTP_IP_RATE_LIMIT_EXCEEDED"
  | "OTP_RATE_LIMIT_EXCEEDED"
  | "PROVIDER_DISPATCH_FAILED"
  | "OTP_EXPIRED"
  | "OTP_INVALID"
  | "OTP_MAX_ATTEMPTS_EXCEEDED"
  | "CHALLENGE_NOT_FOUND";

export interface OtpAlreadyVerifiedInfo {
  errorCode: OtpErrorCode;
  belongsToCaller: boolean;
  message: string;
}

export interface OtpRateLimitInfo {
  errorCode: OtpErrorCode;
  retryAfterSeconds?: number;
  dailyQuotaLimit: number;
  dailyQuotaUsed: number;
  remainingDailyQuota: number;
  resetAt?: string | null;
  message: string;
}

export interface UseOtpVerificationOptions {
  flow?: OtpFlow;
  phone?: string;
  orderId?: string;
  method?: "whatsapp" | "sms" | "both";
  expiryMinutes?: number;
  resendCooldownSeconds?: number;
  maxAttempts?: number;
  onSuccess?: (verificationData: any) => void;
  onAlreadyVerified?: (info: OtpAlreadyVerifiedInfo) => void;
  onRateLimited?: (info: OtpRateLimitInfo) => void;
  onMaxAttemptsExceeded?: () => void;
}

export interface UseOtpVerificationReturn {
  flow: OtpFlow;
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
  cooldownSeconds: number;
  isExpired: boolean;
  canResend: boolean;
  attempts: number;
  remainingAttempts: number;
  maxAttempts: number;
  dailyQuotaLimit: number;
  dailyQuotaUsed: number;
  remainingDailyQuota: number;
  isRateLimited: boolean;
  rateLimitResetAt: string | null;
  isSending: boolean;
  isVerifying: boolean;
  isBusy: boolean;
  isVerified: boolean;
  isAlreadyVerified: boolean;
  error: string | null;
  errorCode: OtpErrorCode | null;
  clearError: () => void;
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

interface ParsedEdgeError {
  status?: number;
  message: string;
  errorCode?: OtpErrorCode;
  rateLimited?: boolean;
  alreadyVerified?: boolean;
  belongsToCaller?: boolean;
  retryAfterSeconds?: number;
  dailyQuotaLimit?: number;
  dailyQuotaUsed?: number;
  remainingDailyQuota?: number;
  resetAt?: string | null;
  attemptsRemaining?: number;
}

function emptyDigits(len: number): string[] {
  return Array.from({ length: len }, () => "");
}

function isAuthOtpFlow(flow: OtpFlow): boolean {
  return flow === "LOGIN" || flow === "SIGNUP" || flow === "PHONE_LINK";
}

async function parseEdgeError(
  invokeErr: any,
  data: any,
  fallbackMessage: string
): Promise<ParsedEdgeError> {
  let errBody: any = data;
  let status: number | undefined;

  if (!errBody && invokeErr?.context) {
    try {
      const ctx = invokeErr.context;
      if (typeof ctx.status === "number") {
        status = ctx.status;
      }
      if (typeof ctx.clone === "function") {
        errBody = await ctx.clone().json();
      } else if (typeof ctx.json === "function") {
        errBody = await ctx.json();
      }
    } catch {
      // ignore non-JSON error responses
    }
  }

  const retryRaw = Number(errBody?.retryAfterSeconds ?? errBody?.retry_after);
  const attemptsRaw = errBody?.remainingAttempts ?? errBody?.attempts_remaining;

  return {
    status,
    message: errBody?.message || errBody?.error || invokeErr?.message || fallbackMessage,
    errorCode: errBody?.errorCode,
    rateLimited: Boolean(errBody?.rateLimited) || status === 429,
    alreadyVerified: Boolean(errBody?.alreadyVerified) || status === 409,
    belongsToCaller: Boolean(errBody?.belongsToCaller),
    retryAfterSeconds: Number.isFinite(retryRaw) && retryRaw > 0 ? Math.ceil(retryRaw) : undefined,
    dailyQuotaLimit:
      typeof errBody?.dailyQuotaLimit === "number" ? errBody.dailyQuotaLimit : undefined,
    dailyQuotaUsed:
      typeof errBody?.dailyQuotaUsed === "number" ? errBody.dailyQuotaUsed : undefined,
    remainingDailyQuota:
      typeof errBody?.remainingDailyQuota === "number" ? errBody.remainingDailyQuota : undefined,
    resetAt: errBody?.resetAt ?? null,
    attemptsRemaining: typeof attemptsRaw === "number" ? attemptsRaw : undefined,
  };
}

export function useOtpVerification({
  flow = "COD_RTO_VERIFICATION",
  phone: initialPhone = "",
  orderId,
  method = "whatsapp",
  expiryMinutes: overrideExpiryMinutes,
  resendCooldownSeconds: overrideCooldownSeconds,
  maxAttempts: overrideMaxAttempts,
  onSuccess,
  onAlreadyVerified,
  onRateLimited,
  onMaxAttemptsExceeded,
}: UseOtpVerificationOptions = {}): UseOtpVerificationReturn {
  const { authProvider, checkoutProvider, checkoutOtpLength, firebaseConfig, config } =
    useOtpConfig();

  const isAuthFlow = isAuthOtpFlow(flow);
  const defaultProvider: OtpProviderId = isAuthFlow ? authProvider : checkoutProvider;
  const defaultOtpLength: 4 | 6 = isAuthFlow ? 6 : checkoutOtpLength;

  const expiryMinutes =
    overrideExpiryMinutes ??
    (isAuthFlow
      ? Math.max(1, Math.round((config.auth_otp.expiry_seconds ?? 300) / 60))
      : config.checkout_otp.expiry_minutes ?? 5);

  const resendCooldownSeconds =
    overrideCooldownSeconds ??
    (isAuthFlow
      ? config.auth_otp.resend_cooldown_seconds ?? 60
      : config.checkout_otp.resend_cooldown_seconds ?? 60);

  const maxAttempts =
    overrideMaxAttempts ??
    (isAuthFlow ? config.auth_otp.max_attempts ?? 3 : config.checkout_otp.max_attempts ?? 3);

  const [phone, setPhone] = useState(initialPhone);
  const [effectiveOtpLength, setEffectiveOtpLength] = useState<4 | 6>(defaultOtpLength);
  const [activeProviderState, setActiveProviderState] = useState<OtpProviderId>(defaultProvider);
  const [otpDigits, setOtpDigits] = useState<string[]>(() => emptyDigits(defaultOtpLength));
  const [timerSeconds, setTimerSeconds] = useState(expiryMinutes * 60);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [dailyQuotaLimit, setDailyQuotaLimit] = useState(5);
  const [dailyQuotaUsed, setDailyQuotaUsed] = useState(0);
  const [remainingDailyQuota, setRemainingDailyQuota] = useState(5);
  const [isRateLimited, setIsRateLimited] = useState(false);
  const [rateLimitResetAt, setRateLimitResetAt] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [isAlreadyVerified, setIsAlreadyVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<OtpErrorCode | null>(null);
  const [debugOtp, setDebugOtp] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [activeChannel, setActiveChannel] = useState<"whatsapp" | "sms" | "voice">(
    defaultProvider === "msg91" && method !== "sms" ? "whatsapp" : "sms"
  );

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isSendingRef = useRef(false);
  const firebaseConfirmRef = useRef<FirebaseConfirmationHandle | null>(null);

  useEffect(() => {
    if (initialPhone) {
      setPhone(initialPhone);
    }
  }, [initialPhone]);

  useEffect(() => {
    setEffectiveOtpLength(defaultOtpLength);
  }, [defaultOtpLength]);

  useEffect(() => {
    setActiveProviderState(defaultProvider);
  }, [defaultProvider]);

  useEffect(() => {
    setOtpDigits(emptyDigits(effectiveOtpLength));
  }, [effectiveOtpLength]);

  useEffect(() => {
    if (!isActive) return;
    timerRef.current = setInterval(() => {
      setTimerSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive]);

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
  const canResend = resendCooldown <= 0 && !isRateLimited;
  const remainingAttempts = Math.max(0, maxAttempts - attempts);

  const formattedTimer = `${Math.floor(timerSeconds / 60)}:${(timerSeconds % 60)
    .toString()
    .padStart(2, "0")}`;

  const clearError = useCallback(() => {
    setError(null);
    setErrorCode(null);
  }, []);

  const setDigit = useCallback((index: number, value: string) => {
    const clean = value.replace(/\D/g, "");
    setOtpDigits((prev) => {
      const copy = [...prev];
      copy[index] = clean ? clean[clean.length - 1] : "";
      return copy;
    });
    setError(null);
    setErrorCode(null);
  }, []);

  const reset = useCallback(() => {
    setEffectiveOtpLength(defaultOtpLength);
    setActiveProviderState(defaultProvider);
    setOtpDigits(emptyDigits(defaultOtpLength));
    setTimerSeconds(expiryMinutes * 60);
    setResendCooldown(0);
    setAttempts(0);
    setIsRateLimited(false);
    setRateLimitResetAt(null);
    setIsSending(false);
    isSendingRef.current = false;
    setIsVerifying(false);
    setIsVerified(false);
    setIsAlreadyVerified(false);
    setError(null);
    setErrorCode(null);
    setDebugOtp(null);
    setIsActive(false);
    firebaseConfirmRef.current = null;
    clearFirebaseRecaptcha();
  }, [defaultOtpLength, defaultProvider, expiryMinutes]);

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

      const targetPhone = sanitizeMobileNumber(overridePhone || phone);
      const targetMethod = overrideMethod || method;

      if (targetPhone.length !== 10 || !/^[6-9]\d{9}$/.test(targetPhone)) {
        const msg = "Please enter a valid 10-digit Indian mobile number (starting with 6, 7, 8, or 9).";
        setError(msg);
        setErrorCode("INVALID_PHONE");
        return false;
      }

      setPhone(targetPhone);
      isSendingRef.current = true;
      setIsSending(true);
      setError(null);
      setErrorCode(null);
      setIsAlreadyVerified(false);
      setOtpDigits(emptyDigits(effectiveOtpLength));
      setTimerSeconds(expiryMinutes * 60);
      firebaseConfirmRef.current = null;

      try {
        const { data, error: invokeErr } = await supabase.functions.invoke("otp-dispatch", {
          body: {
            flow,
            phone: targetPhone,
            orderId: orderId || null,
            method: targetMethod,
            action,
            retryType,
          },
        });

        if (invokeErr || !data?.success) {
          const parsed = await parseEdgeError(
            invokeErr,
            data,
            "Failed to send verification code"
          );

          if (parsed.alreadyVerified) {
            setIsAlreadyVerified(true);
            setErrorCode(parsed.errorCode || "PHONE_ALREADY_VERIFIED");
            setError(parsed.message);
            if (onAlreadyVerified) {
              onAlreadyVerified({
                errorCode: parsed.errorCode || "PHONE_ALREADY_VERIFIED",
                belongsToCaller: Boolean(parsed.belongsToCaller),
                message: parsed.message,
              });
            }
            return false;
          }

          if (parsed.rateLimited) {
            const limit = parsed.dailyQuotaLimit ?? 5;
            const used = parsed.dailyQuotaUsed ?? limit;
            const remaining = parsed.remainingDailyQuota ?? Math.max(0, limit - used);
            const code = parsed.errorCode || "OTP_RATE_LIMIT_EXCEEDED";

            setDailyQuotaLimit(limit);
            setDailyQuotaUsed(used);
            setRemainingDailyQuota(remaining);
            setErrorCode(code);

            if (code === "OTP_DAILY_LIMIT_EXCEEDED" || remaining <= 0) {
              setIsRateLimited(true);
              setRateLimitResetAt(parsed.resetAt ?? null);
            } else if (parsed.retryAfterSeconds) {
              setResendCooldown(parsed.retryAfterSeconds);
            }

            if (onRateLimited) {
              onRateLimited({
                errorCode: code,
                retryAfterSeconds: parsed.retryAfterSeconds,
                dailyQuotaLimit: limit,
                dailyQuotaUsed: used,
                remainingDailyQuota: remaining,
                resetAt: parsed.resetAt,
                message: parsed.message,
              });
            }
          }

          throw new Error(parsed.message);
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
            const { data: fbData, error: fbInvokeErr } = await supabase.functions.invoke(
              "otp-dispatch",
              {
                body: {
                  flow,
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
            resolvedData?.otpLength === 6 ? 6 : resolvedData?.otpLength === 4 ? 4 : defaultOtpLength;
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
        setDailyQuotaLimit(resolvedData?.dailyQuotaLimit ?? 5);
        setDailyQuotaUsed(resolvedData?.dailyQuotaUsed ?? 1);
        setRemainingDailyQuota(resolvedData?.remainingDailyQuota ?? 4);
        setIsRateLimited(false);
        setIsActive(true);

        const isDevEnv = import.meta.env.DEV && import.meta.env.VITE_APP_ENV !== "production";
        const serverDebugOtp =
          isDevEnv && resolvedData?.debugOtp ? String(resolvedData.debugOtp) : null;
        setDebugOtp(serverDebugOtp);

        toast.info(`Verification code sent to +91 ${targetPhone}`, {
          ...(serverDebugOtp
            ? { description: `Dev code: ${serverDebugOtp}`, duration: 7000 }
            : { duration: 4000 }),
        });

        return true;
      } catch (err: any) {
        console.error(`[useOtpVerification:${flow}] Failed to send OTP:`, err);
        const errMsg = err?.message || "Failed to send verification code. Please try again.";
        setError(errMsg);
        toast.error(errMsg);
        return false;
      } finally {
        setIsSending(false);
        isSendingRef.current = false;
      }
    },
    [
      flow,
      phone,
      orderId,
      method,
      effectiveOtpLength,
      defaultOtpLength,
      expiryMinutes,
      resendCooldownSeconds,
      firebaseConfig,
      onAlreadyVerified,
      onRateLimited,
    ]
  );

  const verifyOtp = useCallback(
    async (codeToVerify?: string): Promise<boolean> => {
      const finalCode = (codeToVerify || enteredCode).trim();
      const targetPhone = sanitizeMobileNumber(phone);

      if (finalCode.length !== effectiveOtpLength) {
        setError(`Please enter the full ${effectiveOtpLength}-digit code`);
        setErrorCode("OTP_INVALID");
        return false;
      }

      if (isExpired) {
        setError("Verification code has expired. Please request a new code.");
        setErrorCode("OTP_EXPIRED");
        return false;
      }

      setIsVerifying(true);
      setError(null);
      setErrorCode(null);

      try {
        let firebaseIdToken: string | undefined;
        if (firebaseConfirmRef.current) {
          firebaseIdToken = await confirmFirebasePhoneOtp(firebaseConfirmRef.current, finalCode);
        }

        const { data, error: verifyErr } = await supabase.functions.invoke("otp-verify", {
          body: {
            flow,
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

        const parsedErr = await parseEdgeError(
          verifyErr,
          data,
          `Invalid code. ${Math.max(0, maxAttempts - (attempts + 1))} attempt(s) remaining.`
        );

        const nextAttempts = attempts + 1;
        setAttempts(nextAttempts);
        setIsVerifying(false);
        setErrorCode(parsedErr.errorCode || "OTP_INVALID");

        if (nextAttempts >= maxAttempts || parsedErr.attemptsRemaining === 0) {
          setError(
            parsedErr.message ||
              "Maximum verification attempts exceeded. Please request a new OTP."
          );
          setIsActive(false);
          if (onMaxAttemptsExceeded) onMaxAttemptsExceeded();
        } else {
          setError(parsedErr.message);
        }

        return false;
      } catch (err: any) {
        console.error(`[useOtpVerification:${flow}] verifyOtp error:`, err);
        const nextAttempts = attempts + 1;
        setAttempts(nextAttempts);
        setIsVerifying(false);
        setErrorCode("OTP_INVALID");

        if (nextAttempts >= maxAttempts) {
          setError("Maximum attempts exceeded. Please request a new OTP.");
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
      flow,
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
    flow,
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
    cooldownSeconds: resendCooldown,
    isExpired,
    canResend,
    attempts,
    remainingAttempts,
    maxAttempts,
    dailyQuotaLimit,
    dailyQuotaUsed,
    remainingDailyQuota,
    isRateLimited,
    rateLimitResetAt,
    isSending,
    isVerifying,
    isBusy: isSending || isVerifying,
    isVerified,
    isAlreadyVerified,
    error,
    errorCode,
    clearError,
    debugOtp,
    sendOtp,
    verifyOtp,
    reset,
    formattedTimer,
  };
}

export default useOtpVerification;
