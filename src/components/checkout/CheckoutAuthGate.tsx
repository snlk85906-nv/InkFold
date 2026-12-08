import React, { useState, useEffect } from "react";
import { ArrowRight, ShieldCheck, Loader2, UserCheck, ArrowLeft } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { PhoneInput } from "@/components/auth/PhoneInput";
import { OtpInput } from "@/components/auth/OtpInput";
import { GoogleOAuthButton } from "@/components/auth/GoogleOAuthButton";
import { ResendTimer } from "@/components/auth/ResendTimer";
import { useAuth } from "@/hooks/useAuth";
import { useCheckoutSettings } from "@/hooks/useStoreSettings";
import { sanitizeMobileNumber } from "@/lib/utils";

export interface CheckoutAuthGateProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: () => void;
  allowGuest?: boolean;
  onGuestContinue?: () => void;
  redirectUrl?: string;
}

export function CheckoutAuthGate({
  isOpen,
  onClose,
  onAuthSuccess,
  allowGuest,
  onGuestContinue,
  redirectUrl = "/checkout",
}: CheckoutAuthGateProps) {
  const {
    startPhoneAuth,
    verifyOtp,
    startGoogleAuth,
    completeProfile,
    resendOtp,
    resendCooldown,
    otpAttempts,
    maxOtpAttempts,
    error,
    clearError,
    setIsCheckoutGate,
    setRedirectUrl,
  } = useAuth();

  const { checkoutSettings } = useCheckoutSettings();
  const isGuestAllowed = allowGuest !== undefined ? allowGuest : checkoutSettings.guest_checkout_enabled;

  const [mode, setMode] = useState<"phone_input" | "otp_input" | "completing_profile">("phone_input");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);

  // Reset state when modal is reopened
  useEffect(() => {
    if (isOpen) {
      setMode("phone_input");
      setPhoneNumber("");
      setOtpCode("");
      setFullName("");
      setUserEmail("");
      clearError();
      setIsCheckoutGate(true);
      setRedirectUrl(redirectUrl);
    }
  }, [isOpen, clearError, setIsCheckoutGate, setRedirectUrl, redirectUrl]);

  const cleanDigits = sanitizeMobileNumber(phoneNumber);
  const isPhoneValid = cleanDigits.length === 10 && /^[6-9]/.test(cleanDigits);

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isPhoneValid || isSubmitting) return;

    try {
      setIsSubmitting(true);
      clearError();
      const res = await startPhoneAuth(cleanDigits);
      if (res.success) {
        setMode("otp_input");
        setOtpCode("");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (codeToVerify?: string) => {
    const code = codeToVerify || otpCode;
    if (code.length !== 6 || isSubmitting) return;

    try {
      setIsSubmitting(true);
      clearError();
      const res = await verifyOtp(code);
      if (res.success) {
        if (res.isNewUser) {
          setMode("completing_profile");
        } else {
          onClose();
          onAuthSuccess();
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCompleteProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!fullName.trim() || isSubmitting) return;

    try {
      setIsSubmitting(true);
      clearError();
      const res = await completeProfile(fullName.trim(), userEmail.trim() || undefined);
      if (res.success) {
        onClose();
        onAuthSuccess();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setIsGoogleSubmitting(true);
      clearError();
      setIsCheckoutGate(true);
      setRedirectUrl(redirectUrl);
      await startGoogleAuth({ redirectUrl });
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (isResending || resendCooldown > 0) return;
    try {
      setIsResending(true);
      await resendOtp();
    } finally {
      setIsResending(false);
    }
  };

  const handleGuestCheckout = () => {
    onClose();
    if (onGuestContinue) {
      onGuestContinue();
    } else {
      onAuthSuccess();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      title={
        <div className="flex items-center gap-2">
          <span>🔒</span>
          <span>Login to Complete Your Order</span>
        </div>
      }
      description="Your cart is saved! Login to continue checkout."
      closeOnOverlayClick={mode === "phone_input"}
      closeOnEsc={mode === "phone_input"}
      showCloseButton={true}
      className="max-w-md"
    >
      <div className="space-y-4 pt-1">
        {/* Step 1: Phone Number Input */}
        {mode === "phone_input" && (
          <div className="space-y-4">
            <form onSubmit={handleSendOtp} className="space-y-4">
              <PhoneInput
                value={phoneNumber}
                onChange={setPhoneNumber}
                error={error}
                disabled={isSubmitting}
                onEnterPress={handleSendOtp}
                autoFocus
              />

              <button
                type="submit"
                disabled={!isPhoneValid || isSubmitting}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-button)] bg-[var(--color-primary)] px-4 text-sm font-bold text-white shadow-[var(--shadow-card)] shadow-[var(--color-primary)]/25 transition-all hover:bg-[var(--color-primary-hover)] hover:shadow-[var(--shadow-card-hover)] focus:outline-none active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none cursor-pointer"
              >
                {isSubmitting ? (
                  <Loader2 className="h-5 w-5 animate-spin text-white" />
                ) : (
                  <>
                    <span>CONTINUE WITH OTP</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-3 font-medium text-[var(--color-text-muted)]">or</span>
              </div>
            </div>

            <GoogleOAuthButton
              onClick={handleGoogleSignIn}
              isLoading={isGoogleSubmitting}
              disabled={isSubmitting}
            />

            {isGuestAllowed && (
              <div className="pt-2 text-center border-t border-slate-100 mt-4">
                <button
                  type="button"
                  onClick={handleGuestCheckout}
                  className="text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors py-1 px-3 rounded-[var(--radius-button)] hover:bg-[var(--color-bg-secondary)] cursor-pointer"
                >
                  Continue as Guest &rarr;
                </button>
              </div>
            )}
          </div>
        )}

        {/* Step 2: OTP Verification */}
        {mode === "otp_input" && (
          <div className="space-y-5">
            <div className="text-center">
              <p className="text-xs text-slate-600">
                Enter the 6-digit verification code sent to{" "}
                <span className="font-bold text-[var(--color-text-primary)]">+91 {cleanDigits}</span>
              </p>
              <button
                type="button"
                onClick={() => {
                  setMode("phone_input");
                  clearError();
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:underline mt-1.5 cursor-pointer"
              >
                <ArrowLeft className="h-3 w-3" />
                <span>Change mobile number</span>
              </button>
            </div>

            <OtpInput
              value={otpCode}
              onChange={setOtpCode}
              onComplete={(c) => handleVerifyOtp(c)}
              hasError={Boolean(error)}
              disabled={isSubmitting || otpAttempts >= maxOtpAttempts}
              autoFocus
            />

            {error && (
              <p className="text-center text-xs font-medium text-red-600 animate-in fade-in">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={() => handleVerifyOtp()}
              disabled={otpCode.length !== 6 || isSubmitting || otpAttempts >= maxOtpAttempts}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-button)] bg-[var(--color-primary)] px-4 text-sm font-bold text-white shadow-[var(--shadow-card)] shadow-[var(--color-primary)]/25 transition-all hover:bg-[var(--color-primary-hover)] hover:shadow-[var(--shadow-card-hover)] focus:outline-none active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="h-5 w-5 animate-spin text-white" />
              ) : (
                <>
                  <span>VERIFY &amp; PROCEED</span>
                  <ShieldCheck className="h-4 w-4" />
                </>
              )}
            </button>

            <ResendTimer
              cooldownSeconds={resendCooldown}
              onResend={handleResend}
              isLoading={isResending}
            />

            {isGuestAllowed && (
              <div className="pt-2 text-center border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleGuestCheckout}
                  className="text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors py-1 px-3 rounded-[var(--radius-button)] hover:bg-[var(--color-bg-secondary)] cursor-pointer"
                >
                  Continue as Guest &rarr;
                </button>
              </div>
            )}
          </div>
        )}

        {/* Step 3: Complete Profile (for newly registered users) */}
        {mode === "completing_profile" && (
          <form onSubmit={handleCompleteProfile} className="space-y-4">
            <div className="text-center">
              <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-[var(--radius-button)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                <UserCheck className="h-5 w-5" />
              </div>
              <h4 className="text-sm font-bold text-[var(--color-text-primary)]">Welcome to Inkfold!</h4>
              <p className="text-xs text-[var(--color-text-secondary)]">Please provide your name for order dispatch</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Email Address <span className="font-normal text-[var(--color-text-muted)]">(Optional)</span>
                </label>
                <input
                  type="email"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  placeholder="e.g. rahul@example.com"
                  className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
                />
              </div>
            </div>

            {error && (
              <p className="text-center text-xs font-medium text-red-600">{error}</p>
            )}

            <button
              type="submit"
              disabled={!fullName.trim() || isSubmitting}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-button)] bg-[var(--color-primary)] px-4 text-sm font-bold text-white shadow-[var(--shadow-card)] shadow-[var(--color-primary)]/25 transition-all hover:bg-[var(--color-primary-hover)] hover:shadow-[var(--shadow-card-hover)] focus:outline-none active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="h-5 w-5 animate-spin text-white" />
              ) : (
                <>
                  <span>SAVE &amp; CONTINUE TO CHECKOUT</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </Modal>
  );
}

export default CheckoutAuthGate;
