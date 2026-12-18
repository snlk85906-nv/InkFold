import React, { useState } from "react";
import { Package, ShieldCheck, PhoneCall, ArrowRight, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PhoneInput } from "@/components/auth";
import { useAuth } from "@/hooks/useAuth";
import { sanitizeMobileNumber } from "@/lib/utils";
import { sanitizeInternalRedirectPath } from "@/utils/security";

interface PhoneLinkingScreenProps {
  onSendLinkingOtp: (phone: string) => Promise<void>;
  isLoading?: boolean;
}

export function PhoneLinkingScreen({
  onSendLinkingOtp,
  isLoading = false,
}: PhoneLinkingScreenProps) {
  const navigate = useNavigate();
  const { user, profile, error, clearError, redirectUrl } = useAuth();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const cleanDigits = sanitizeMobileNumber(phoneNumber);
  const isValid = cleanDigits.length === 10 && /^[6-9]/.test(cleanDigits);

  const displayName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    "there";

  const handleSkip = () => {
    const destination = sanitizeInternalRedirectPath(
      sessionStorage.getItem("cervicalpro_auth_redirect_url") || redirectUrl || "/",
      "/"
    );
    sessionStorage.removeItem("cervicalpro_auth_redirect_url");
    navigate(destination, { replace: true });
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isValid || isSubmitting || isLoading) return;

    try {
      setIsSubmitting(true);
      clearError();
      await onSendLinkingOtp(cleanDigits);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md md:max-w-3xl lg:max-w-4xl mx-auto rounded-2xl sm:rounded-3xl bg-white shadow-xl border border-slate-100/80 overflow-hidden animate-in fade-in duration-200">
      <div className="grid grid-cols-1 md:grid-cols-12 min-h-[460px]">
        {/* Left Side: Explanation & Benefits */}
        <div className="md:col-span-5 bg-gradient-to-br from-[var(--color-paper,#FAF9F5)] to-slate-50/80 p-6 sm:p-8 md:p-10 flex flex-col justify-between border-b md:border-b-0 md:border-r border-[var(--color-border,#E8E6DD)]">
          <div>
            {/* Step Indicator */}
            <div className="mb-4 sm:mb-6 flex items-center gap-1.5 sm:gap-2">
              <div className="flex items-center gap-1.5 text-[var(--color-primary,#4F46E5)] font-medium">
                <div className="h-2.5 w-2.5 rounded-full bg-[var(--color-primary,#4F46E5)]/70" />
                <span className="text-xs">Google</span>
              </div>
              <div className="h-0.5 w-3 bg-slate-200 rounded-full" />
              <div className="flex items-center gap-1.5 text-[var(--color-primary-dark,#3730A3)] font-bold">
                <div className="h-2.5 w-6 rounded-full bg-[var(--color-primary,#4F46E5)] shadow-xs" />
                <span className="text-xs">Mobile (Optional)</span>
              </div>
              <div className="h-0.5 w-3 bg-slate-200 rounded-full" />
              <div className="flex items-center gap-1.5 text-slate-400 font-normal">
                <div className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                <span className="text-xs">Verify</span>
              </div>
            </div>

            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--color-text,#1B1B33)] leading-tight">
              Link Mobile Number 📱
            </h1>
            <p className="mt-2 text-xs sm:text-sm font-medium text-[var(--color-text-secondary,#5C5C75)] leading-relaxed">
              Hi <strong className="text-slate-900">{displayName}</strong>! You can link your phone number to receive instant WhatsApp updates about your orders and shipments.
            </p>

            <div className="mt-6 space-y-3 text-xs text-slate-700">
              <div className="flex items-center gap-2.5">
                <Package className="h-4 w-4 text-[var(--color-primary,#4F46E5)] flex-shrink-0" />
                <span>Instant dispatch & delivery updates via WhatsApp</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[var(--color-primary,#4F46E5)] flex-shrink-0" />
                <span>Quick SMS login anytime</span>
              </div>
              <div className="flex items-center gap-2.5">
                <PhoneCall className="h-4 w-4 text-[var(--color-primary,#4F46E5)] flex-shrink-0" />
                <span>Priority concierge customer support</span>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-6 border-t border-[var(--color-border,#E8E6DD)] text-[11px] text-slate-500 flex items-center gap-1.5">
            <span>💡</span>
            <span>You can also add or change your number later in account settings.</span>
          </div>
        </div>

        {/* Right Side: Input Form */}
        <div className="md:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
          <div className="w-full max-w-sm mx-auto space-y-4">
            <div>
              <h2 className="font-heading text-lg sm:text-xl font-bold text-[var(--color-text,#1B1B33)]">
                Enter Mobile Number
              </h2>
              <p className="text-xs text-[var(--color-text-secondary,#5C5C75)] mt-0.5">
                We will send a 6-digit verification code via SMS.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <PhoneInput
                value={phoneNumber}
                onChange={(val) => {
                  setPhoneNumber(val);
                  if (error) clearError();
                }}
                error={error}
                disabled={isLoading || isSubmitting}
                onEnterPress={handleSubmit}
              />

              <button
                type="submit"
                disabled={!isValid || isLoading || isSubmitting}
                className="flex h-11 sm:h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-primary,#4F46E5)] px-4 text-xs sm:text-sm font-bold text-white shadow-md transition-all hover:bg-[var(--color-primary-hover,#4338CA)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none cursor-pointer"
              >
                {isSubmitting ? (
                  <Loader2 className="h-5 w-5 animate-spin text-white" />
                ) : (
                  <>
                    <span>Send Verification Code</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              {/* Skip option */}
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={handleSkip}
                  disabled={isLoading || isSubmitting}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  Skip for now →
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PhoneLinkingScreen;
