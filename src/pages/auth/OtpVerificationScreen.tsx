import React, { useState } from "react";
import { CheckCircle2, Loader2, Edit2, AlertCircle } from "lucide-react";
import { OtpInput, ResendTimer } from "@/components/auth";
import { useAuth } from "@/hooks/useAuth";

interface OtpVerificationScreenProps {
  onVerifyOtp: (code: string) => Promise<void>;
  onChangeNumber: () => void;
  onResendOtp: () => Promise<void>;
  isLoading?: boolean;
}

export function OtpVerificationScreen({
  onVerifyOtp,
  onChangeNumber,
  onResendOtp,
  isLoading = false,
}: OtpVerificationScreenProps) {
  const { phone, error, clearError, otpAttempts, maxOtpAttempts, resendCooldown } = useAuth();
  const [otpCode, setOtpCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendCount, setResendCount] = useState(0);

  const isComplete = otpCode.length === 6;
  const isLocked = otpAttempts >= maxOtpAttempts;

  const handleVerify = async (codeToVerify?: string) => {
    const code = codeToVerify || otpCode;
    if (code.length !== 6 || isVerifying || isLoading || isLocked) return;

    try {
      setIsVerifying(true);
      await onVerifyOtp(code);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (isResending || resendCooldown > 0 || resendCount >= 3) return;
    try {
      setIsResending(true);
      setOtpCode("");
      clearError();
      await onResendOtp();
      setResendCount((prev) => prev + 1);
    } finally {
      setIsResending(false);
    }
  };

  const formattedPhone = phone.startsWith("+91")
    ? `+91 ${phone.slice(3, 8)} ${phone.slice(8)}`
    : phone;

  return (
    <div className="w-full max-w-md md:max-w-3xl lg:max-w-4xl mx-auto rounded-2xl sm:rounded-3xl bg-white shadow-xl border border-slate-100/80 overflow-hidden animate-in fade-in duration-200">
      <div className="grid grid-cols-1 md:grid-cols-12 min-h-[460px]">
        {/* Left Side: Step info & destination confirmation */}
        <div className="md:col-span-5 bg-gradient-to-br from-[var(--color-paper,#FAF9F5)] to-slate-50/80 p-6 sm:p-8 md:p-10 flex flex-col justify-between border-b md:border-b-0 md:border-r border-[var(--color-border,#E8E6DD)]">
          <div>
            {/* Step Indicator */}
            <div className="mb-4 sm:mb-6 flex items-center gap-1.5 sm:gap-2">
              <div className="flex items-center gap-1.5 text-[var(--color-primary,#4F46E5)] font-medium">
                <div className="h-2.5 w-2.5 rounded-full bg-[var(--color-primary,#4F46E5)]/70" />
                <span className="text-xs">Mobile</span>
              </div>
              <div className="h-0.5 w-3 bg-slate-200 rounded-full" />
              <div className="flex items-center gap-1.5 text-[var(--color-primary-dark,#3730A3)] font-bold">
                <div className="h-2.5 w-6 rounded-full bg-[var(--color-primary,#4F46E5)] shadow-xs" />
                <span className="text-xs">Verify OTP</span>
              </div>
              <div className="h-0.5 w-3 bg-slate-200 rounded-full" />
              <div className="flex items-center gap-1.5 text-slate-400 font-normal">
                <div className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                <span className="text-xs">Profile</span>
              </div>
            </div>

            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--color-text,#1B1B33)] leading-tight">
              Verify your number 📱
            </h1>
            <p className="mt-2 text-xs sm:text-sm font-medium text-[var(--color-text-secondary,#5C5C75)] leading-relaxed">
              We've sent a 6-digit verification code to:
            </p>

            <div className="mt-3 inline-flex items-center gap-2 rounded-xl bg-white border border-[var(--color-border,#E8E6DD)] px-3 py-2 shadow-2xs">
              <span className="font-mono text-sm font-bold text-[var(--color-text,#1B1B33)]">
                {formattedPhone}
              </span>
              <button
                type="button"
                onClick={onChangeNumber}
                disabled={isLoading || isVerifying}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary,#4F46E5)] hover:underline ml-1 cursor-pointer"
              >
                <Edit2 className="h-3 w-3" />
                <span>Change</span>
              </button>
            </div>

            <p className="mt-6 text-xs text-[var(--color-text-secondary,#5C5C75)] leading-relaxed">
              Didn't receive the SMS? Check your messages or wait for the resend countdown before requesting a new code.
            </p>
          </div>

          <div className="pt-6 mt-6 border-t border-[var(--color-border,#E8E6DD)] flex items-center justify-between text-[11px] text-[var(--color-text-secondary,#5C5C75)]">
            <span>256-Bit SSL Encrypted</span>
            <span>•</span>
            <span>Code expires in 5 mins</span>
          </div>
        </div>

        {/* Right Side: OTP Input Boxes & Submit */}
        <div className="md:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
          <div className="w-full max-w-sm mx-auto space-y-6">
            <div>
              <h2 className="font-heading text-lg sm:text-xl font-bold text-[var(--color-text,#1B1B33)]">
                Enter 6-Digit Code
              </h2>
              <p className="text-xs text-[var(--color-text-secondary,#5C5C75)] mt-0.5">
                Type the verification code received on your phone.
              </p>
            </div>

            <div className="space-y-3">
              <OtpInput
                value={otpCode}
                onChange={(val) => {
                  setOtpCode(val);
                  if (error) clearError();
                }}
                onComplete={(code) => handleVerify(code)}
                hasError={Boolean(error)}
                disabled={isLoading || isVerifying || isLocked}
                autoFocus
              />

              {error && (
                <div className="flex items-center justify-center gap-1.5 text-center text-xs font-semibold text-[var(--color-sale,#E11D48)]">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {!error && otpAttempts > 0 && !isLocked && (
                <p className="text-center text-xs font-medium text-amber-600">
                  Invalid OTP. {maxOtpAttempts - otpAttempts} attempts remaining.
                </p>
              )}

              {isLocked && !error && (
                <p className="text-center text-xs font-medium text-[var(--color-sale,#E11D48)]">
                  Too many wrong attempts. Please request a new OTP.
                </p>
              )}
            </div>

            {/* Verify Button */}
            <button
              type="button"
              onClick={() => handleVerify()}
              disabled={!isComplete || isLoading || isVerifying || isLocked}
              className="flex h-11 sm:h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-primary,#4F46E5)] px-4 text-xs sm:text-sm font-bold text-white shadow-md transition-all hover:bg-[var(--color-primary-hover,#4338CA)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none cursor-pointer"
            >
              {isVerifying ? (
                <Loader2 className="h-4 w-4 sm:h-5 sm:w-5 animate-spin text-white" />
              ) : (
                <>
                  <span>Verify &amp; Continue</span>
                  <CheckCircle2 className="h-4 w-4" />
                </>
              )}
            </button>

            {/* Resend Timer Component */}
            <div className="pt-2">
              <ResendTimer
                cooldownSeconds={resendCooldown}
                onResend={handleResend}
                maxResends={3}
                currentResendCount={resendCount}
                isLoading={isResending}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default OtpVerificationScreen;
