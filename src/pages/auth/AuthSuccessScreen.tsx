import React, { useEffect } from "react";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { AuthHeader } from "./components/AuthHeader";
import { AuthFooter } from "./components/AuthFooter";

interface AuthSuccessScreenProps {
  onContinue: () => void;
  message?: string;
  autoRedirectMs?: number;
}

export function AuthSuccessScreen({
  onContinue,
  message = "You are now securely logged in.",
  autoRedirectMs = 1500,
}: AuthSuccessScreenProps) {
  useEffect(() => {
    if (autoRedirectMs > 0) {
      const timer = setTimeout(() => {
        onContinue();
      }, autoRedirectMs);
      return () => clearTimeout(timer);
    }
  }, [autoRedirectMs, onContinue]);

  return (
    <div className="w-full max-w-md mx-auto rounded-2xl sm:rounded-3xl bg-white p-4 sm:p-8 shadow-xl border border-slate-100/80 text-center animate-in zoom-in-95 duration-300">
      <div className="mx-auto my-3 sm:my-4 flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] shadow-inner">
        <CheckCircle2 className="h-8 w-8 sm:h-10 sm:w-10 animate-in zoom-in duration-300" />
      </div>

      <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-2">
        Authentication Successful! 🎉
      </h2>
      <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-slate-600">
        {message}
      </p>

      <div className="mt-6 sm:mt-8">
        <button
          type="button"
          onClick={onContinue}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition-all hover:bg-emerald-700 hover:shadow-emerald-600/35 focus:outline-none active:scale-[0.99]"
        >
          <span>CONTINUE SHOPPING</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      <AuthFooter />
    </div>
  );
}

export default AuthSuccessScreen;
