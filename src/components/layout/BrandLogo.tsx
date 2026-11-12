import React from "react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import type { BrandAssets, StoreInfo } from "@/types/storeSettings";
import { Plus } from "lucide-react";

export interface BrandLogoProps {
  variant?: "full" | "icon" | "white";
  className?: string;
  imageClassName?: string;
}

export function BrandLogo({
  variant = "full",
  className = "",
  imageClassName = "",
}: BrandLogoProps) {
  const { data: brandAssets } = useStoreSettings<BrandAssets>("brand_assets");
  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");

  const logoUrl =
    variant === "white"
      ? brandAssets?.logo?.white_url
      : variant === "icon"
        ? brandAssets?.logo?.icon_only_url
        : brandAssets?.logo?.primary_url;

  const storeName = storeInfo?.store_name || "Cervical Pro";
  const tagline = storeInfo?.tagline || "Orthopedic Tech";
  const altText = brandAssets?.logo?.alt_text || `${storeName} - ${tagline}`;

  // If a custom uploaded logo exists, render image
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={altText}
        width={brandAssets?.logo?.width || 160}
        height={brandAssets?.logo?.height || 40}
        className={`object-contain ${imageClassName} ${className}`}
      />
    );
  }

  // Fallback: Render dynamic coded logo with live store name & tagline
  // Split store name into first word and remaining (e.g. "Cervical" and "Pro")
  const parts = storeName.split(" ");
  const firstWord = parts[0] || "Cervical";
  const secondWord = parts.slice(1).join(" ") || "Pro";

  return (
    <div className={`flex items-center gap-1.5 xs:gap-2 sm:gap-2.5 ${className}`}>
      {/* Dynamic Emblem with Medical Cross */}
      <span className="relative flex h-7 w-7 xs:h-8 xs:w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--color-primary)] to-teal-700 text-white shadow-md shadow-[var(--color-primary)]/20 shrink-0">
        <Plus className="h-4 w-4 sm:h-5 sm:w-5 stroke-[3]" />
        <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--color-accent,#f59e0b)] opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--color-accent,#f59e0b)]" />
        </span>
      </span>

      {/* Dynamic Store Name and Tagline */}
      <div className="flex flex-col">
        <span
          className={`font-heading text-base sm:text-xl font-black tracking-tight leading-none ${
            variant === "white" ? "text-white" : "text-[var(--color-text-primary,#0f172a)]"
          }`}
        >
          {firstWord}
          <span style={{ color: "var(--color-primary, #00b67a)" }}>{secondWord ? ` ${secondWord}` : ""}</span>
        </span>
        {tagline && (
          <span
            className={`text-[8px] sm:text-[9px] font-bold uppercase tracking-wider sm:tracking-widest leading-none mt-0.5 ${
              variant === "white" ? "text-slate-400" : "text-[var(--color-text-muted,#94a3b8)]"
            }`}
          >
            {tagline}
          </span>
        )}
      </div>
    </div>
  );
}

export default BrandLogo;

