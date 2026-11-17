import React from "react";
import { AlertCircle, CreditCard, ArrowRight, Package, MapPin, AlertTriangle, ShieldX } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface CodRestrictionNoticeProps {
  reason?: string | null;
  restrictionType?: "global" | "cart_value" | "pincode" | "product" | "risk_score" | "unknown";
  affectedItems?: Array<{ id: string; name: string; message?: string }>;
  minCartValue?: number;
  maxCartValue?: number;
  pincode?: string;
  onPayOnline: () => void;
  className?: string;
}

export const CodRestrictionNotice: React.FC<CodRestrictionNoticeProps> = ({
  reason,
  restrictionType = "unknown",
  affectedItems = [],
  minCartValue = 299,
  maxCartValue = 3000,
  pincode,
  onPayOnline,
  className,
}) => {
  // Determine structured message & badge based on restrictionType
  let defaultTitle = "Cash on Delivery is Unavailable";
  let defaultExplanation =
    reason || "Cash on Delivery is currently disabled for this order. Please complete your checkout using online payment.";
  let IconComponent = AlertCircle;

  if (restrictionType === "product" || (affectedItems && affectedItems.length > 0)) {
    defaultTitle = "Prepaid Payment Required for Selected Products";
    defaultExplanation =
      reason || "One or more items in your shopping cart require prepaid online payment due to fragile handling or exclusive discounts.";
    IconComponent = Package;
  } else if (restrictionType === "pincode") {
    defaultTitle = `COD Unavailable for PIN ${pincode || ""}`;
    defaultExplanation =
      reason || `Courier cash collections are not currently supported in PIN code area ${pincode}. Online orders are delivered normally.`;
    IconComponent = MapPin;
  } else if (restrictionType === "cart_value") {
    defaultTitle = "Cart Value Restriction for COD";
    defaultExplanation =
      reason || `Cash on Delivery is supported on orders between ₹${minCartValue} and ₹${maxCartValue}.`;
    IconComponent = AlertTriangle;
  } else if (restrictionType === "global") {
    defaultTitle = "COD Temporarily Unavailable";
    defaultExplanation =
      reason || "Cash on Delivery is temporarily paused platform-wide. All prepaid orders will be dispatched with priority.";
    IconComponent = ShieldX;
  }

  return (
    <div
      className={cn(
        "rounded-2xl border border-rose-200/90 bg-rose-50/80 p-3 sm:p-4 text-rose-900 shadow-2xs space-y-2.5 sm:space-y-3 animate-fade-in",
        className
      )}
    >
      <div className="flex items-start gap-2.5 sm:gap-3">
        <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 ring-1 ring-rose-200/80">
          <IconComponent className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-rose-200/90 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-rose-900">
              COD Blocked
            </span>
          </div>

          <h4 className="font-heading text-xs sm:text-sm font-bold text-rose-950 mt-1 leading-snug">
            {defaultTitle}
          </h4>
          <p className="text-[11px] sm:text-xs text-rose-800/90 leading-snug mt-0.5">
            {defaultExplanation}
          </p>

          {/* List of affected items if product-level */}
          {affectedItems && affectedItems.length > 0 && (
            <div className="mt-2 rounded-xl bg-white/80 border border-rose-200/60 p-2.5 space-y-1 text-xs">
              <span className="font-bold text-slate-800 text-[10px] sm:text-[11px] uppercase tracking-wide">
                Restricted Cart Items:
              </span>
              <ul className="list-disc list-inside space-y-0.5 text-slate-700">
                {affectedItems.map((item, idx) => (
                  <li key={item.id || idx} className="text-[11px]">
                    <span className="font-semibold text-slate-900">{item.name}</span>
                    {item.message && <span className="text-slate-500 ml-1 font-normal">({item.message})</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Action footer */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 border-t border-rose-200/60 pt-2.5">
        <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-rose-700">
          <CreditCard className="h-3.5 w-3.5 text-rose-600 shrink-0" />
          <span>Pay securely via UPI (GPay/PhonePe), Cards or NetBanking</span>
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={onPayOnline}
          className="w-full sm:w-auto bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs py-2 px-3.5 rounded-xl shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span>Pay Online Instead</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
};

export default CodRestrictionNotice;
