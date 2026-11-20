import React from "react";
import { AlertTriangle, RefreshCcw, ArrowLeft, MessageCircle } from "lucide-react";
import { AuthHeader } from "./components/AuthHeader";
import { AuthFooter } from "./components/AuthFooter";

interface AuthErrorScreenProps {
  errorMessage?: string | null;
  onRetry: () => void;
  onReset: () => void;
}

export function AuthErrorScreen({
  errorMessage = "Something went wrong during verification. Please try again.",
  onRetry,
  onReset,
}: AuthErrorScreenProps) {
  return (
    <div className="w-full max-w-md mx-auto rounded-2xl sm:rounded-3xl bg-white p-4 sm:p-8 shadow-xl border border-slate-100/80 text-center animate-in zoom-in-95 duration-200">
      <div className="mx-auto my-3 sm:my-4 flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-red-50 text-red-600 shadow-inner">
        <AlertTriangle className="h-8 w-8 sm:h-10 sm:w-10 animate-pulse" />
      </div>

      <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-2">
        Verification Issue
      </h2>
      <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-slate-600">
        {errorMessage}
      </p>

      <div className="mt-6 sm:mt-8 space-y-3">
        <button
          type="button"
          onClick={onRetry}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition-all hover:bg-emerald-700 hover:shadow-emerald-600/35 focus:outline-none active:scale-[0.99]"
        >
          <RefreshCcw className="h-4 w-4" />
          <span>TRY AGAIN</span>
        </button>

        <button
          type="button"
          onClick={onReset}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Start with Different Number</span>
        </button>
      </div>

      <div className="mt-6 pt-4 border-t border-slate-100">
        <a
          href="https://wa.me/919876543210?text=Hi%2C%20I%20am%20having%20trouble%20logging%20in%20to%20CervicalPro"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 hover:underline"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          <span>Need help? Chat with Support on WhatsApp</span>
        </a>
      </div>

      <AuthFooter />
    </div>
  );
}

export default AuthErrorScreen;
