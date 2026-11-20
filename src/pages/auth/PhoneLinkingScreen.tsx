import React, { useState, useEffect } from "react";
import { Package, ShieldCheck, PhoneCall, ArrowRight, Loader2 } from "lucide-react";
import { PhoneInput, AuthHeader, AuthFooter } from "@/components/auth";
import { useAuth } from "@/hooks/useAuth";

interface PhoneLinkingScreenProps {
  onSendLinkingOtp: (phone: string) => Promise<void>;
  isLoading?: boolean;
}

export function PhoneLinkingScreen({
  onSendLinkingOtp,
  isLoading = false,
}: PhoneLinkingScreenProps) {
  const { user, profile, error, clearError } = useAuth();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Prevent user from accidentally navigating away before linking phone
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "Phone verification is required to complete your CervicalPro account.";
      return e.returnValue;
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  const cleanDigits = phoneNumber.replace(/\D/g, "");
  const isValid = cleanDigits.length === 10 && /^[6-9]/.test(cleanDigits);

  const displayName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    "there";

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
    <div className="w-full max-w-md mx-auto rounded-2xl sm:rounded-3xl bg-white p-4 sm:p-8 shadow-xl border border-slate-100/80 animate-in fade-in duration-200">
      <AuthHeader
        title="🔒 Verify your mobile number"
        subtitle={`Hi ${displayName}! To complete your registration and enable order updates, please verify your mobile number.`}
        currentStep="linking_phone"
        flow="google"
      />

      {/* Why is this required box */}
      <div className="my-6 rounded-2xl bg-slate-50 p-4 border border-slate-200/70">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2.5">
          Why is this required?
        </p>
        <ul className="space-y-2.5 text-xs text-slate-600">
          <li className="flex items-start gap-2.5">
            <Package className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" />
            <span>Delivery updates via WhatsApp</span>
          </li>
          <li className="flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" />
            <span>Secure order verification</span>
          </li>
          <li className="flex items-start gap-2.5">
            <PhoneCall className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" />
            <span>Customer support access</span>
          </li>
        </ul>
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
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition-all hover:bg-emerald-700 hover:shadow-emerald-600/35 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
        >
          {isSubmitting ? (
            <Loader2 className="h-5 w-5 animate-spin text-white" />
          ) : (
            <>
              <span>Send OTP</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>

        <div className="rounded-xl bg-amber-50 p-2.5 border border-amber-200 text-center">
          <p className="text-xs font-semibold text-amber-800">
            ⚠️ This step cannot be skipped
          </p>
        </div>
      </form>

      <AuthFooter />
    </div>
  );
}

export default PhoneLinkingScreen;
