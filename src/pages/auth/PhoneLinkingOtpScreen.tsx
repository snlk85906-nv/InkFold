import React, { useState } from "react";
import { CheckCircle2, Loader2, Edit2, AlertCircle } from "lucide-react";
import { OtpInput, ResendTimer, AuthHeader, AuthFooter } from "@/components/auth";
import { useAuth } from "@/hooks/useAuth";

interface PhoneLinkingOtpScreenProps {
  onVerifyLinkedOtp: (code: string) => Promise<void>;
  onChangeNumber: () => void;
  onResendOtp: () => Promise<void>;
  isLoading?: boolean;
}

export function PhoneLinkingOtpScreen({
  onVerifyLinkedOtp,
  onChangeNumber,
  onResendOtp,
  isLoading = false,
}: PhoneLinkingOtpScreenProps) {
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
      await onVerifyLinkedOtp(code);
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
    <div className="w-full max-w-md mx-auto rounded-2xl sm:rounded-3xl bg-white p-4 sm:p-8 shadow-xl border border-slate-100/80 animate-in fade-in duration-200">
      <AuthHeader
        title="Verify your number 📱"
        subtitle={`We've sent a 6-digit OTP to ${formattedPhone}`}
        currentStep="linking_otp"
        flow="google"
      />

      {/* Change Number Button */}
      <div className="mt-2 flex justify-center">
        <button
          type="button"
          onClick={onChangeNumber}
          disabled={isLoading || isVerifying}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors"
        >
          <Edit2 className="h-3.5 w-3.5" />
          <span>Change mobile number</span>
        </button>
      </div>

      <div className="mt-6 space-y-6">
        {/* OTP Input Boxes */}
        <div className="space-y-2">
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
            <div className="mt-2 flex items-center justify-center gap-1.5 text-center text-xs font-semibold text-red-600 animate-in fade-in slide-in-from-top-1">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!error && otpAttempts > 0 && !isLocked && (
            <p className="text-center text-xs font-medium text-amber-600">
              Invalid OTP. {maxOtpAttempts - otpAttempts} attempts remaining.
            </p>
          )}

          {isLocked && !error && (
            <p className="text-center text-xs font-medium text-red-600">
              Too many wrong attempts. Please request a new OTP.
            </p>
          )}
        </div>

        {/* Verify & Link Button */}
        <button
          type="button"
          onClick={() => handleVerify()}
          disabled={!isComplete || isLoading || isVerifying || isLocked}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition-all hover:bg-emerald-700 hover:shadow-emerald-600/35 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
        >
          {isVerifying ? (
            <Loader2 className="h-5 w-5 animate-spin text-white" />
          ) : (
            <>
              <span>Verify &amp; Link Number</span>
              <CheckCircle2 className="h-4 w-4" />
            </>
          )}
        </button>

        {/* Resend Timer */}
        <ResendTimer
          cooldownSeconds={resendCooldown}
          onResend={handleResend}
          maxResends={3}
          currentResendCount={resendCount}
          isLoading={isResending}
        />
      </div>

      <AuthFooter />
    </div>
  );
}

export default PhoneLinkingOtpScreen;
