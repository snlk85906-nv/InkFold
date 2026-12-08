import React, { useState } from "react";
import { ArrowRight, Loader2, Check, ShieldCheck, Truck, Lock } from "lucide-react";
import { Link } from "react-router-dom";
import { PhoneInput, GoogleOAuthButton } from "@/components/auth";
import { useAuth } from "@/hooks/useAuth";
import { sanitizeMobileNumber } from "@/lib/utils";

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

  const cleanDigits = sanitizeMobileNumber(phoneNumber);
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
    <div className="w-full max-w-md md:max-w-3xl lg:max-w-4xl mx-auto rounded-2xl sm:rounded-3xl bg-white shadow-xl border border-slate-100/80 overflow-hidden animate-in fade-in duration-200">
      <div className="grid grid-cols-1 md:grid-cols-12">
        {/* Left Info Pane (Horizontal Layout on desktop) */}
        <div className="md:col-span-5 bg-gradient-to-br from-[var(--color-paper,#FAF9F5)] to-slate-50/80 p-6 sm:p-8 md:p-10 flex flex-col justify-between border-b md:border-b-0 md:border-r border-[var(--color-border,#E8E6DD)]">
          <div>
            {/* Step Indicator */}
            <div className="mb-4 sm:mb-6 flex items-center gap-1.5 sm:gap-2">
              <div className="flex items-center gap-1.5 text-[var(--color-primary-dark,#3730A3)] font-bold">
                <div className="h-2.5 w-6 rounded-full bg-[var(--color-primary,#4F46E5)] shadow-xs" />
                <span className="text-xs">Mobile</span>
              </div>
              <div className="h-0.5 w-3 bg-slate-200 rounded-full" />
              <div className="flex items-center gap-1.5 text-slate-400 font-normal">
                <div className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                <span className="text-xs">Verify OTP</span>
              </div>
              <div className="h-0.5 w-3 bg-slate-200 rounded-full" />
              <div className="flex items-center gap-1.5 text-slate-400 font-normal">
                <div className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                <span className="text-xs">Profile</span>
              </div>
            </div>

            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--color-text,#1B1B33)] leading-tight">
              {isCheckoutGate ? "Login to complete order 🔒" : "Welcome back! 👋"}
            </h1>
            <p className="mt-2 text-xs sm:text-sm font-medium text-[var(--color-text-secondary,#5C5C75)] leading-relaxed">
              {isCheckoutGate
                ? "Enter your mobile number to quickly confirm your delivery address and checkout securely."
                : "Sign in with your mobile number to manage your stationery orders, track shipments in real time, and access saved carts."}
            </p>

            {/* Benefit Checkpoints */}
            <div className="mt-6 space-y-3 text-xs text-[var(--color-text,#1B1B33)] font-medium">
              <div className="flex items-center gap-2.5">
                <div className="h-5 w-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Check className="h-3 w-3 stroke-[2.5]" />
                </div>
                <span>Fast 6-digit SMS OTP verification</span>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="h-5 w-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Check className="h-3 w-3 stroke-[2.5]" />
                </div>
                <span>Live tracking & WhatsApp order alerts</span>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="h-5 w-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Check className="h-3 w-3 stroke-[2.5]" />
                </div>
                <span>256-Bit bank-grade SSL encryption</span>
              </div>
            </div>
          </div>

          {/* Trust strip at bottom of left panel */}
          <div className="pt-6 mt-6 border-t border-[var(--color-border,#E8E6DD)] flex items-center justify-between text-[11px] text-[var(--color-text-secondary,#5C5C75)]">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--color-primary,#4F46E5)]" />
              <span>Verified Phone</span>
            </div>
            <span>•</span>
            <div className="flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5 text-[var(--color-primary,#4F46E5)]" />
              <span>Fast Shipping ₹499+</span>
            </div>
          </div>
        </div>

        {/* Right Input Pane */}
        <div className="md:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
          <div className="w-full max-w-sm mx-auto space-y-4">
            <div>
              <h2 className="font-heading text-lg sm:text-xl font-bold text-[var(--color-text,#1B1B33)]">
                Enter Mobile Number
              </h2>
              <p className="text-xs text-[var(--color-text-secondary,#5C5C75)] mt-0.5">
                We will send an SMS with a 6-digit verification code.
              </p>
            </div>

            <form onSubmit={handlePhoneSubmit} className="space-y-4">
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
                className="flex h-11 sm:h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-primary,#4F46E5)] px-4 text-xs sm:text-sm font-bold text-white shadow-md transition-all hover:bg-[var(--color-primary-hover,#4338CA)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none cursor-pointer"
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
            <div className="relative my-4">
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

            {/* Terms & Privacy */}
            <p className="text-[11px] text-slate-500 text-center leading-relaxed pt-2">
              By continuing, you agree to our{" "}
              <Link
                to="/terms"
                className="font-semibold text-[var(--color-primary,#4F46E5)] underline underline-offset-2 hover:underline"
              >
                Terms of Service
              </Link>{" "}
              &amp;{" "}
              <Link
                to="/privacy-policy"
                className="font-semibold text-[var(--color-primary,#4F46E5)] underline underline-offset-2 hover:underline"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AuthChoiceScreen;
