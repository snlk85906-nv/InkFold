import React, { useState, useEffect } from "react";
import { Banknote, CreditCard, ShieldCheck, Check } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { cn, isUUID } from "@/lib/utils";
import type { ProductRtoSettings } from "@/types/rto";

// In-memory cache to prevent repeated 404 network requests if table is not created in Supabase
let isRtoTableSupported: boolean | null = null;
const rtoSettingsCache = new Map<string, ProductRtoSettings | null>();

export interface CodAvailabilityBadgeProps {
  productId?: string;
  codEnabled?: boolean;
  requirePartialDeposit?: boolean;
  partialDepositAmount?: number;
  size?: "xs" | "sm" | "md";
  variant?: "pill" | "badge" | "inline" | "card-overlay";
  className?: string;
}

export const CodAvailabilityBadge: React.FC<CodAvailabilityBadgeProps> = ({
  productId,
  codEnabled: propCodEnabled,
  requirePartialDeposit: propRequireDeposit,
  partialDepositAmount: propDepositAmount,
  size = "sm",
  variant = "pill",
  className,
}) => {
  const [settings, setSettings] = useState<ProductRtoSettings | null>(() => {
    return productId ? rtoSettingsCache.get(productId) || null : null;
  });
  const [isLoading, setIsLoading] = useState(false);

  // If productId is provided and explicit props not passed, fetch from DB
  useEffect(() => {
    if (!productId || typeof propCodEnabled === "boolean") return;
    const pid: string = productId;
    if (isRtoTableSupported === false) return;
    if (rtoSettingsCache.has(pid)) {
      setSettings(rtoSettingsCache.get(pid) || null);
      return;
    }

    // Only query DB for real UUIDs
    if (!isUUID(pid) || pid.startsWith("10000000-0000")) {
      rtoSettingsCache.set(pid, null);
      return;
    }

    let isMounted = true;
    async function loadSettings(targetId: string) {
      setIsLoading(true);
      try {
        const { data, error, status } = await (supabase
          .from("product_rto_settings") as any)
          .select("*")
          .eq("product_id", targetId)
          .maybeSingle();

        // If table doesn't exist (HTTP 404), disable future requests across all cards
        if (status === 404 || error?.code === "PGRST204" || error?.code === "42P01") {
          isRtoTableSupported = false;
          rtoSettingsCache.set(targetId, null);
          return;
        }

        isRtoTableSupported = true;
        const result = (!error && data) ? (data as unknown as ProductRtoSettings) : null;
        rtoSettingsCache.set(targetId, result);

        if (result && isMounted) {
          setSettings(result);
        }
      } catch {
        // fail silently
        rtoSettingsCache.set(targetId, null);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadSettings(pid);
    return () => {
      isMounted = false;
    };
  }, [productId, propCodEnabled]);

  const isCodEnabled =
    typeof propCodEnabled === "boolean"
      ? propCodEnabled
      : settings
      ? settings.cod_enabled
      : true;

  const requiresDeposit =
    typeof propRequireDeposit === "boolean"
      ? propRequireDeposit
      : settings
      ? settings.require_partial_deposit
      : false;

  const depositAmount =
    propDepositAmount || (settings ? settings.partial_deposit_amount : 99) || 99;

  if (isLoading) {
    return null;
  }

  // Size styling tokens
  const sizeClasses = {
    xs: "text-[10px] px-1.5 py-0.5 gap-1",
    sm: "text-[11px] px-2 py-0.5 gap-1.5",
    md: "text-xs px-2.5 py-1 gap-2",
  }[size];

  // 1. Partial Deposit Required
  if (isCodEnabled && requiresDeposit) {
    return (
      <span
        title={`Advance deposit of ₹${depositAmount} required for COD confirmation`}
        className={cn(
          "inline-flex items-center font-bold tracking-tight rounded-md transition-colors",
          variant === "card-overlay"
            ? "bg-blue-600 text-white shadow-xs"
            : variant === "pill"
            ? "rounded-full bg-blue-50 text-blue-800 border border-blue-200/80"
            : "bg-blue-100/90 text-blue-900 border border-blue-200",
          sizeClasses,
          className
        )}
      >
        <ShieldCheck className={size === "xs" ? "h-3 w-3" : "h-3.5 w-3.5 text-blue-600"} />
        <span>₹{depositAmount} Advance COD</span>
      </span>
    );
  }

  // 2. Prepaid Only (COD Disabled)
  if (!isCodEnabled) {
    return (
      <span
        title="This product is available exclusively with online payment"
        className={cn(
          "inline-flex items-center font-bold tracking-tight rounded-md transition-colors",
          variant === "card-overlay"
            ? "bg-indigo-600 text-white shadow-xs"
            : variant === "pill"
            ? "rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200/80"
            : "bg-indigo-100/90 text-indigo-900 border border-indigo-200",
          sizeClasses,
          className
        )}
      >
        <CreditCard className={size === "xs" ? "h-3 w-3" : "h-3.5 w-3.5 text-indigo-600"} />
        <span>Prepaid Only 💳</span>
      </span>
    );
  }

  // 3. COD Available
  return (
    <span
      title="Cash on Delivery is available for this product"
      className={cn(
        "inline-flex items-center font-bold tracking-tight rounded-md transition-colors",
        variant === "card-overlay"
          ? "bg-[var(--color-primary)] text-white shadow-xs"
          : variant === "pill"
          ? "rounded-[var(--radius-badge)] bg-[var(--color-primary-light)] text-[var(--color-primary-dark)] border border-[var(--color-primary)]/30"
          : "bg-[var(--color-primary-light)] text-[var(--color-primary-dark)] border border-[var(--color-primary)]/30",
        sizeClasses,
        className
      )}
    >
      <Banknote className={size === "xs" ? "h-3 w-3" : "h-3.5 w-3.5 text-[var(--color-primary)]"} />
      <span>COD Available ✅</span>
    </span>
  );
};

export default CodAvailabilityBadge;
