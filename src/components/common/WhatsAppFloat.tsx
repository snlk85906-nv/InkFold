import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { X } from "lucide-react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useStickyBuyBar } from "@/hooks/useStickyBuyBar";
import type { StoreInfo, CROConfig } from "@/types/storeSettings";
import { WhatsAppBrandIcon } from "@/components/icons/BrandIcons";
import { cn } from "@/lib/utils";

export interface WhatsAppFloatProps {
  className?: string;
  defaultMessage?: string;
}

export const WhatsAppFloat: React.FC<WhatsAppFloatProps> = ({
  className,
  defaultMessage = "Hi NETRAVA Team! I have a question about your products.",
}) => {
  const location = useLocation();
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isScrollMet, setIsScrollMet] = useState(false);

  // Only show on Homepage and Product pages
  const isHomePage = location.pathname === "/" || location.pathname === "";
  const isProductPage =
    location.pathname.startsWith("/products/") ||
    location.pathname.startsWith("/product/");

  const { visible: isStickyBarVisible, height: stickyBarHeight } = useStickyBuyBar();

  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");
  const { data: croConfig } = useStoreSettings<CROConfig>("cro_config");

  const config = croConfig?.whatsapp_float;
  const isEnabled = config?.enabled !== false;
  const position = config?.position || "bottom-right";
  const size = config?.size || "md";
  const pulseAnimation = config?.pulse_animation !== false;
  const tooltipText =
    config?.tooltip_text ||
    "Got questions about stationery? Chat directly with our desk specialists on WhatsApp!";
  const scrollThresholdPercent = config?.show_after_scroll_percent ?? 0;

  // Track scroll percentage
  useEffect(() => {
    if (scrollThresholdPercent <= 0) {
      setIsScrollMet(true);
      return;
    }

    const handleScroll = () => {
      const scrollY = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setIsScrollMet(true);
        return;
      }
      const currentScrollPercent = (scrollY / docHeight) * 100;
      setIsScrollMet(currentScrollPercent >= scrollThresholdPercent);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [scrollThresholdPercent]);

  if (!isHomePage && !isProductPage) {
    return null;
  }

  if (isDismissed || !isEnabled || !isScrollMet) {
    return null;
  }

  // Format WhatsApp number (prefer real store setting, otherwise .env VITE_CONTACT_WHATSAPP / VITE_CONTACT_PHONE)
  const envWhatsApp =
    import.meta.env.VITE_CONTACT_WHATSAPP ||
    import.meta.env.VITE_CONTACT_PHONE ||
    "";
  const isDummyPhone = (val?: string | null) =>
    !val || val.replace(/\D/g, "").endsWith("9876543210");
  const dbPhone = !isDummyPhone(storeInfo?.whatsapp_number)
    ? storeInfo?.whatsapp_number
    : !isDummyPhone(storeInfo?.contact_phone)
      ? storeInfo?.contact_phone
      : "";
  const rawPhone = dbPhone || envWhatsApp || "918217503378";
  const cleanPhone = (rawPhone || "").replace(/\D/g, "");
  const finalPhone = cleanPhone.startsWith("91") ? cleanPhone : `91${cleanPhone}`;
  const prefilledText =
    storeInfo?.whatsapp_prefilled_message || defaultMessage;
  const whatsappUrl = `https://wa.me/${finalPhone}?text=${encodeURIComponent(prefilledText)}`;

  // Position above MobileBottomNav (< lg) and dynamically above StickyBuyBar when visible
  const effectiveHeight = stickyBarHeight > 0 ? stickyBarHeight : 76;
  const stickyBottomStyle = isStickyBarVisible
    ? { bottom: `${effectiveHeight + 12}px` }
    : undefined;

  // Size mappings (compact and mobile-friendly)
  const sizeClasses = {
    sm: "h-9 w-9 sm:h-10 sm:w-10",
    md: "h-10 w-10 sm:h-12 sm:w-12",
    lg: "h-12 w-12 sm:h-14 sm:w-14",
  }[size];

  const iconSizes = {
    sm: 18,
    md: 22,
    lg: 26,
  }[size];

  const isLeft = position === "bottom-left";

  return (
    <div
      data-whatsapp-float="true"
      style={stickyBottomStyle}
      className={cn(
        "fixed z-[45] flex items-center gap-2 sm:gap-3 transition-all duration-300 ease-out will-change-[bottom]",
        !isStickyBarVisible && "bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px))] lg:bottom-6",
        isLeft
          ? "left-3 lg:left-6 flex-row"
          : "right-3 lg:right-6 flex-row-reverse",
        className
      )}
    >
      {/* Floating Action Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with InkFold Support on WhatsApp"
        onMouseEnter={() => setIsTooltipOpen(true)}
        onMouseLeave={() => setIsTooltipOpen(false)}
        className={cn(
          "group relative flex items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-[#25D366]/30 hover:scale-108 active:scale-95 transition-all duration-300 ease-out cursor-pointer",
          sizeClasses
        )}
      >
        {/* Pulsing Outer Halo Effect */}
        {pulseAnimation && (
          <span className="absolute -inset-1 rounded-full bg-[#25D366] opacity-30 animate-ping pointer-events-none" />
        )}

        {/* WhatsApp Brand Icon */}
        <WhatsAppBrandIcon
          size={iconSizes}
          className="fill-white transition-transform duration-300 group-hover:scale-110"
        />

        {/* Live Online Badge */}
        <span className="absolute top-0 right-0 flex h-2.5 w-2.5 sm:h-3 sm:w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--color-primary)] opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 sm:h-3 sm:w-3 bg-[var(--color-primary)] border sm:border-2 border-white" />
        </span>
      </a>

      {/* Interactive Tooltip Card */}
      <div
        className={cn(
          "hidden sm:flex items-center gap-2 rounded-2xl bg-white/98 backdrop-blur-md p-3.5 shadow-xl border border-slate-100 text-slate-800 transition-all duration-300 ease-out max-w-xs",
          isLeft ? "origin-left" : "origin-right",
          isTooltipOpen
            ? "opacity-100 scale-100 translate-x-0"
            : isLeft
            ? "opacity-0 scale-95 -translate-x-4 pointer-events-none"
            : "opacity-0 scale-95 translate-x-4 pointer-events-none"
        )}
      >
        <div className="flex-1">
          <div className="flex items-center gap-1.5 font-heading text-xs font-bold text-[var(--color-text-primary)]">
            <span className="h-2 w-2 rounded-full bg-[var(--color-primary)]" />
            <span>InkFold Support</span>
          </div>
          <p className="text-[11px] text-[var(--color-text-secondary)] leading-tight mt-0.5">
            {tooltipText}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsDismissed(true)}
          aria-label="Dismiss WhatsApp Tooltip"
          className="text-[var(--color-text-muted)] hover:text-slate-600 p-1 -mr-1 -mt-1 rounded-lg cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

export default WhatsAppFloat;

