import React from "react";
import { Link } from "react-router-dom";
import { Lock, ShieldCheck, Truck } from "lucide-react";

export function AuthFooter() {
  return (
    <div className="mt-8 space-y-5 text-center">
      {/* Terms & Privacy */}
      <p className="text-xs text-slate-500 leading-relaxed">
        By continuing, you agree to our{" "}
        <Link
          to="/terms"
          className="font-semibold text-emerald-600 underline underline-offset-2 hover:text-emerald-700 transition-colors"
        >
          Terms of Service
        </Link>{" "}
        &amp;{" "}
        <Link
          to="/privacy-policy"
          className="font-semibold text-emerald-600 underline underline-offset-2 hover:text-emerald-700 transition-colors"
        >
          Privacy Policy
        </Link>
        .
      </p>

      {/* Trust Badges */}
      <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-slate-500">
        <div className="flex flex-col items-center gap-1">
          <Lock className="h-4 w-4 text-emerald-600" />
          <span className="text-[10px] font-medium leading-tight text-slate-600">
            256-Bit SSL
          </span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span className="text-[10px] font-medium leading-tight text-slate-600">
            Verified Phone
          </span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <Truck className="h-4 w-4 text-emerald-600" />
          <span className="text-[10px] font-medium leading-tight text-slate-600">
            Order Updates
          </span>
        </div>
      </div>
    </div>
  );
}

export default AuthFooter;
