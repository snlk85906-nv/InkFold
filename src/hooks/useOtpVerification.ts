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
  const [otpDigits, setOtpDigits] = useState<string[]>(() => emptyDigits(checkoutOtpLength));
  const [timerSeconds, setTimerSeconds] = useState(expiryMinutes * 60);
  const [resendCooldown, setResendCooldown] = useState(resendCooldownSeconds);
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
  const firebaseConfirmRef = useRef<FirebaseConfirmationHandle | null>(null);

  useEffect(() => {
    if (initialPhone) {
      setPhone(initialPhone);
    }
  }, [initialPhone]);

  useEffect(() => {
    setOtpDigits(emptyDigits(checkoutOtpLength));
  }, [checkoutOtpLength]);

  // Countdown timer handler
  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        setTimerSeconds((prev) => (prev > 0 ? prev - 1 : 0));
        setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive]);

  const enteredCode = otpDigits.join("");
  const isComplete = enteredCode.length === checkoutOtpLength;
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
    setOtpDigits(emptyDigits(checkoutOtpLength));
    setTimerSeconds(expiryMinutes * 60);
    setResendCooldown(resendCooldownSeconds);
    setAttempts(0);
    setIsSending(false);
    setIsVerifying(false);
    setIsVerified(false);
    setError(null);
    setDebugOtp(null);
    setIsActive(false);
    firebaseConfirmRef.current = null;
    clearFirebaseRecaptcha();
  }, [checkoutOtpLength, expiryMinutes, resendCooldownSeconds]);

  const sendOtp = useCallback(
    async (
      overridePhone?: string,
      overrideMethod?: "whatsapp" | "sms" | "both",
      action: "send" | "resend" = "send",
      retryType: "text" | "voice" = "text"
    ): Promise<boolean> => {
      const targetPhone = (overridePhone || phone).replace(/\D/g, "").slice(-10);
      const targetMethod = overrideMethod || method;

      if (targetPhone.length !== 10) {
        setError("Please provide a valid 10-digit mobile number");
        return false;
      }

      setIsSending(true);
      setError(null);
      setOtpDigits(emptyDigits(checkoutOtpLength));
      setTimerSeconds(expiryMinutes * 60);
      setResendCooldown(resendCooldownSeconds);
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
          throw new Error(
            data?.message || data?.error || invokeErr?.message || "Failed to send verification code"
          );
        }

        if (data?.clientDriven && data?.provider === "firebase") {
          const confirmation = await sendFirebasePhoneOtp(`+91${targetPhone}`, firebaseConfig);
          firebaseConfirmRef.current = confirmation;
          setActiveChannel("sms");
        } else {
          setActiveChannel(data?.method === "whatsapp" ? "whatsapp" : data?.method === "voice" ? "voice" : "sms");
        }

        setIsActive(true);

        const isDevEnv = import.meta.env.DEV && import.meta.env.VITE_APP_ENV !== "production";
        const serverDebugOtp = isDevEnv && data?.debugOtp ? String(data.debugOtp) : null;
        setDebugOtp(serverDebugOtp);

        toast.info(`Verification code sent to +91 ${targetPhone}`, {
          ...(serverDebugOtp
            ? { description: `Dev code: ${serverDebugOtp}`, duration: 7000 }
            : { duration: 4000 }),
        });

        setIsSending(false);
        return true;
      } catch (err: any) {
        console.error("[useOtpVerification] Failed to send OTP:", err);
        const errMsg = err?.message || "Failed to send verification code. Please try again.";
        setError(errMsg);
        setIsActive(false);
        setIsSending(false);
        toast.error("Could not send verification code", { description: errMsg });
        return false;
      }
    },
    [phone, method, checkoutOtpLength, expiryMinutes, resendCooldownSeconds, orderId, firebaseConfig]
  );

  const verifyOtp = useCallback(
    async (codeToVerify?: string): Promise<boolean> => {
      const finalCode = (codeToVerify || enteredCode).trim();
      const targetPhone = phone.replace(/\D/g, "").slice(-10);

      if (finalCode.length !== checkoutOtpLength) {
        setError(`Please enter the full ${checkoutOtpLength}-digit code`);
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
        if (checkoutProvider === "firebase" && firebaseConfirmRef.current) {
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

        const nextAttempts = attempts + 1;
        setAttempts(nextAttempts);
        setIsVerifying(false);

        if (nextAttempts >= maxAttempts) {
          setError("Maximum attempts exceeded. Cash on Delivery is blocked for this order.");
          setIsActive(false);
          if (onMaxAttemptsExceeded) onMaxAttemptsExceeded();
        } else {
          setError(
            data?.error ||
              verifyErr?.message ||
              `Invalid code. ${maxAttempts - nextAttempts} attempt(s) remaining.`
          );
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
      checkoutOtpLength,
      checkoutProvider,
      orderId,
      isExpired,
      attempts,
      maxAttempts,
      onSuccess,
      onMaxAttemptsExceeded,
    ]
  );

  return {
    otpLength: checkoutOtpLength,
    activeProvider: checkoutProvider,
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
