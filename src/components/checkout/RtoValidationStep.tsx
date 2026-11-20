import React, { useEffect } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Sparkles,
  Zap,
  ArrowRight,
  Clock,
  Banknote,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useCartRtoValidation } from "@/hooks/useCartRtoValidation";
import { PrepaidIncentiveBanner } from "./PrepaidIncentiveBanner";
import { CodRestrictionNotice } from "./CodRestrictionNotice";
import { formatPrice, cn } from "@/lib/utils";
import type { CartItem } from "@/types/cart";
import type { RtoValidationResult } from "@/types/rto";

export interface RtoValidationStepProps {
  cartItems: CartItem[];
  cartTotal: number;
  pincode?: string;
  phone?: string;
  state?: string;
  onValidationComplete?: (result: RtoValidationResult) => void;
  onSwitchToPrepaid?: () => void;
  onRequestDeposit?: () => void;
  onTriggerOtp?: () => void;
  className?: string;
}

export const RtoValidationStep: React.FC<RtoValidationStepProps> = ({
  cartItems,
  cartTotal,
  pincode = "",
  phone = "",
  state = "",
  onValidationComplete,
  onSwitchToPrepaid,
  onRequestDeposit,
  onTriggerOtp,
  className,
}) => {
  const validation = useCartRtoValidation({
    items: cartItems,
    cartTotal,
    phone,
    pinCode: pincode,
    state,
    paymentMethod: "cod",
  });

  useEffect(() => {
    if (onValidationComplete) {
      onValidationComplete(validation);
    }
  }, [validation, onValidationComplete]);

  // Loading spinner state while computing risk / validating backend
  if (validation.isLoading) {
    return (
      <div
        className={cn(
          "rounded-2xl border border-slate-200 bg-slate-50/70 p-4.5 text-center flex items-center justify-center gap-3 animate-pulse",
          className
        )}
      >
        <Loader2 className="h-5 w-5 animate-spin text-[var(--color-primary)]" />
        <span className="text-xs sm:text-sm font-semibold text-slate-700">
          Checking Cash on Delivery availability for your delivery address...
        </span>
      </div>
    );
  }

  // 1. RED BLOCK: COD Not Available (Blocked / Critical Risk / PIN restriction)
  if (!validation.allowed) {
    return (
      <CodRestrictionNotice
        reason={validation.blockReason}
        pincode={pincode}
        onPayOnline={() => {
          if (onSwitchToPrepaid) onSwitchToPrepaid();
        }}
        className={className}
      />
    );
  }

  // 2. ORANGE INFO: Advance Payment Required (Score 51-70 or SKU deposit)
  if (validation.requiresDeposit) {
    const depositAmt = validation.depositAmount || 99;
    const remainingBalance = Math.max(0, cartTotal - depositAmt);

    return (
      <div
        className={cn(
          "rounded-2xl border border-blue-200 bg-blue-50/80 p-3 sm:p-4 text-blue-950 space-y-2.5 sm:space-y-3 animate-fade-in",
          className
        )}
      >
        <div className="flex items-start gap-2.5 sm:gap-3">
          <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 ring-1 ring-blue-200">
            <ShieldCheck className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-blue-200/90 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-blue-900">
                ₹{depositAmt} Advance Required
              </span>
            </div>

            <h4 className="font-heading text-xs sm:text-sm font-bold text-blue-950 mt-0.5 leading-snug">
              Advance Payment Required for COD 💰
            </h4>
            <p className="text-[11px] sm:text-xs text-blue-800/90 leading-snug mt-0.5">
              Pay a nominal ₹{depositAmt} shipping advance to confirm your order. The remaining balance of {formatPrice(remainingBalance)} is due on delivery.
            </p>
          </div>
        </div>

        {onRequestDeposit && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 border-t border-blue-200/60 pt-2.5">
            <span className="text-[10px] sm:text-[11px] text-blue-700 font-medium">
              Secure UPI &amp; Card advance payment via Razorpay.
            </span>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={onRequestDeposit}
              rightIcon={<ArrowRight className="h-3.5 w-3.5 shrink-0" />}
              className="w-full sm:w-auto whitespace-nowrap bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2 px-3.5 rounded-xl shadow-xs shrink-0 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span className="whitespace-nowrap">Pay ₹{depositAmt} Advance Now</span>
            </Button>
          </div>
        )}
      </div>
    );
  }

  // 3. YELLOW WARNING: OTP Verification Required (Score 31-50)
  if (validation.requiresOtp) {
    return (
      <div className={cn("space-y-2.5 animate-fade-in", className)}>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-3 sm:p-4 text-amber-950 space-y-2">
          <div className="flex items-start gap-2.5 sm:gap-3">
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Clock className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-amber-200/90 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-amber-900">
                  Verification Required
                </span>
              </div>
              <h4 className="font-heading text-xs sm:text-sm font-bold text-amber-950 mt-0.5 leading-snug">
                OTP Verification Required ⚠️
              </h4>
              <p className="text-[11px] sm:text-xs text-amber-800/90 leading-snug mt-0.5">
                A 4-digit verification code will be sent to your mobile number when you click "Place Order".
              </p>
            </div>
          </div>
        </div>

        {/* Offer Prepaid Conversion Incentive Banner */}
        {validation.prepaidIncentive?.eligible && onSwitchToPrepaid && (
          <PrepaidIncentiveBanner
            discountAmount={validation.prepaidIncentive.discountAmount}
            message={validation.prepaidIncentive.message}
            onSwitchToPrepaid={onSwitchToPrepaid}
          />
        )}
      </div>
    );
  }

  // 4. GREEN CHECKMARK: COD Available (Score 0-30 Auto Approve)
  return (
    <div className={cn("space-y-2.5 animate-fade-in", className)}>
      <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 p-3 sm:p-3.5 text-[var(--color-text-primary)] space-y-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)]/15 text-[var(--color-primary-dark)]">
            <CheckCircle2 className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          </div>
          <div>
            <h4 className="font-heading text-xs sm:text-sm font-bold text-[var(--color-text-primary)]">
              COD Available ✅
            </h4>
            <p className="text-[11px] sm:text-xs text-[var(--color-text-secondary)] leading-snug">
              Cash on Delivery is available for your address. Pay cash or UPI on delivery.
            </p>
          </div>
        </div>
      </div>

      {/* Prepaid Incentive banner to maximize online payment conversions */}
      {validation.prepaidIncentive?.eligible && onSwitchToPrepaid && (
        <PrepaidIncentiveBanner
          discountAmount={validation.prepaidIncentive.discountAmount}
          message={validation.prepaidIncentive.message}
          onSwitchToPrepaid={onSwitchToPrepaid}
        />
      )}
    </div>
  );
};

export default RtoValidationStep;
