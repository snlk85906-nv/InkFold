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
          "rounded-2xl border border-blue-200 bg-blue-50/80 p-4 sm:p-5 text-blue-950 space-y-3.5 animate-fade-in",
          className
        )}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 ring-1 ring-blue-200">
            <ShieldCheck className="h-5 w-5" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-blue-200/90 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-blue-900">
                ₹{depositAmt} Advance Required
              </span>
            </div>

            <h4 className="font-heading text-sm sm:text-base font-bold text-blue-950 mt-1">
              Advance Payment Required for COD 💰
            </h4>
            <p className="text-xs text-blue-800/90 leading-relaxed mt-0.5">
              To prioritize courier dispatch and confirm your COD order, pay a nominal ₹{depositAmt}{" "}
              shipping advance. The remaining balance of {formatPrice(remainingBalance)} will be collected at your doorstep.
            </p>
          </div>
        </div>

        {onRequestDeposit && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 border-t border-blue-200/60 pt-3">
            <span className="text-[11px] text-blue-700 font-medium">
              Secure UPI & Card advance payment via Razorpay.
            </span>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={onRequestDeposit}
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2 px-4 shadow-sm"
            >
              <span>Pay ₹{depositAmt} Advance Now</span>
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>
    );
  }

  // 3. YELLOW WARNING: OTP Verification Required (Score 31-50)
  if (validation.requiresOtp) {
    return (
      <div className={cn("space-y-3 animate-fade-in", className)}>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-amber-950 space-y-2">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-amber-200/90 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-900">
                  Verification Required
                </span>
              </div>
              <h4 className="font-heading text-sm sm:text-base font-bold text-amber-950 mt-1">
                OTP Verification Required ⚠️
              </h4>
              <p className="text-xs text-amber-800/90 leading-relaxed mt-0.5">
                A 4-digit verification code will be sent to your mobile number when you click "Place Order" to prevent fraudulent deliveries.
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
    <div className={cn("space-y-3 animate-fade-in", className)}>
      <div className="rounded-[var(--radius-card)] border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 p-4 text-[var(--color-text-primary)] space-y-1.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-button)] bg-[var(--color-primary)]/15 text-[var(--color-primary-dark)]">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <h4 className="font-heading text-sm font-bold text-[var(--color-text-primary)]">
              COD Available ✅
            </h4>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Cash on Delivery is available for your address. Pay cash or UPI to the courier on delivery.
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
