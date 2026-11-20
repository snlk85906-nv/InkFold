import React, { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { PhoneInput, GoogleOAuthButton, AuthHeader, AuthFooter } from "@/components/auth";
import { useAuth } from "@/hooks/useAuth";

interface AuthChoiceScreenProps {
  onContinuePhone: (phone: string) => Promise<void>;
  onContinueGoogle: () => Promise<void>;
  isLoading?: boolean;
}

export function AuthChoiceScreen({
  onContinuePhone,
  onContinueGoogle,
  isLoading = false,
}: AuthChoiceScreenProps) {
  const { isCheckoutGate, error, clearError } = useAuth();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isPhoneSubmitting, setIsPhoneSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);

  const cleanDigits = phoneNumber.replace(/\D/g, "");
  const isPhoneValid = cleanDigits.length === 10 && /^[6-9]/.test(cleanDigits);

  const handlePhoneSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isPhoneValid || isPhoneSubmitting || isLoading) return;

    try {
      setIsPhoneSubmitting(true);
      clearError();
      await onContinuePhone(cleanDigits);
    } finally {
      setIsPhoneSubmitting(false);
    }
  };

  const handleGoogleSubmit = async () => {
    if (isGoogleSubmitting || isLoading) return;
    try {
      setIsGoogleSubmitting(true);
      clearError();
      await onContinueGoogle();
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto rounded-2xl sm:rounded-3xl bg-white p-4 sm:p-8 shadow-xl border border-slate-100/80 animate-in fade-in duration-200">
      <AuthHeader
        title={isCheckoutGate ? "Login to complete your order 🔒" : "Welcome to NETRAVA! 👋"}
        subtitle="Enter your mobile number to continue"
        currentStep="choosing"
        flow="phone"
      />

      <form onSubmit={handlePhoneSubmit} className="mt-4 sm:mt-6 space-y-3 sm:space-y-4">
        <PhoneInput
          value={phoneNumber}
          onChange={(val) => {
            setPhoneNumber(val);
            if (error) clearError();
          }}
          error={error}
          disabled={isLoading || isPhoneSubmitting}
          onEnterPress={handlePhoneSubmit}
        />

        <button
          type="submit"
          disabled={!isPhoneValid || isLoading || isPhoneSubmitting}
          className="flex h-11 sm:h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs sm:text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition-all hover:bg-emerald-700 hover:shadow-emerald-600/35 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none cursor-pointer"
        >
          {isPhoneSubmitting ? (
            <Loader2 className="h-4 w-4 sm:h-5 sm:w-5 animate-spin text-white" />
          ) : (
            <>
              <span>Continue with OTP</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      {/* Divider */}
      <div className="relative my-4 sm:my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-slate-200" />
        </div>
        <div className="relative flex justify-center text-[10px] sm:text-xs uppercase">
          <span className="bg-white px-2.5 sm:px-3 font-medium text-slate-400">
            or continue with
          </span>
        </div>
      </div>

      {/* Google OAuth Button */}
      <GoogleOAuthButton
        onClick={handleGoogleSubmit}
        isLoading={isGoogleSubmitting}
        disabled={isLoading || isPhoneSubmitting}
      />

      <AuthFooter />
    </div>
  );
}

export default AuthChoiceScreen;
