import React, { useState } from "react";
import { ArrowRight, ArrowLeft, Loader2 } from "lucide-react";
import { PhoneInput, AuthHeader, AuthFooter } from "@/components/auth";
import { useAuth } from "@/hooks/useAuth";
import { sanitizeMobileNumber } from "@/lib/utils";

interface PhoneInputScreenProps {
  onBack?: () => void;
  onSubmitPhone: (phone: string) => Promise<void>;
  isLoading?: boolean;
}

export function PhoneInputScreen({
  onBack,
  onSubmitPhone,
  isLoading = false,
}: PhoneInputScreenProps) {
  const { phone: currentPhone, error, clearError } = useAuth();
  const [phoneNumber, setPhoneNumber] = useState(sanitizeMobileNumber(currentPhone));
  const [isSubmitting, setIsSubmitting] = useState(false);

  const cleanDigits = sanitizeMobileNumber(phoneNumber);
  const isValid = cleanDigits.length === 10 && /^[6-9]/.test(cleanDigits);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isValid || isSubmitting || isLoading) return;

    try {
      setIsSubmitting(true);
      clearError();
      await onSubmitPhone(cleanDigits);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto rounded-2xl sm:rounded-3xl bg-white p-4 sm:p-8 shadow-xl border border-slate-100/80 animate-in fade-in duration-200">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          disabled={isLoading || isSubmitting}
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>
      )}

      <AuthHeader
        title="Enter Mobile Number"
        subtitle="We will send a 6-digit verification code to confirm your number."
        currentStep="entering_phone"
        flow="phone"
      />

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition-all hover:bg-emerald-700 hover:shadow-emerald-600/35 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
        >
          {isSubmitting ? (
            <Loader2 className="h-5 w-5 animate-spin text-white" />
          ) : (
            <>
              <span>Continue with OTP</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <AuthFooter />
    </div>
  );
}

export default PhoneInputScreen;
