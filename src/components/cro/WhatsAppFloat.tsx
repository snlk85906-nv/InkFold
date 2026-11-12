import React, { useState } from "react";
import { X } from "lucide-react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useStickyBuyBar } from "@/hooks/useStickyBuyBar";
import type { StoreInfo, CROConfig } from "@/types/storeSettings";
import { SUPPORT_INFO } from "@/config/constants";
import { WhatsAppBrandIcon } from "@/components/icons/BrandIcons";
import { cn } from "@/lib/utils";

interface WhatsAppFloatProps {
  className?: string;
  defaultMessage?: string;
}

export const WhatsAppFloat: React.FC<WhatsAppFloatProps> = ({
  className,
  defaultMessage = "Hi CervicalPro Team! I have a question about your cervical traction devices and posture correctors.",
}) => {
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const { visible: isStickyBarVisible, height: stickyBarHeight } = useStickyBuyBar();

  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");
  const { data: croConfig } = useStoreSettings<CROConfig>("cro_config");

  if (isDismissed || croConfig?.whatsapp_float?.enabled === false) return null;

  const rawPhone =
    storeInfo?.whatsapp_number ||
    storeInfo?.contact_phone ||
    SUPPORT_INFO.whatsapp;
  const cleanPhone = (rawPhone || "").replace(/\D/g, "");
  const finalPhone = cleanPhone.startsWith("91") ? cleanPhone : `91${cleanPhone}`;
  const prefilledText =
    storeInfo?.whatsapp_prefilled_message || defaultMessage;
  const whatsappUrl = `https://wa.me/${finalPhone}?text=${encodeURIComponent(prefilledText)}`;

  // Calculate dynamic upward translation when StickyBuyBar is visible
  // stickyBarHeight is measured in real-time for both landscape and portrait orientations
  const effectiveHeight = stickyBarHeight > 0 ? stickyBarHeight : 76;
  const translateYStyle = isStickyBarVisible
    ? { transform: `translateY(-${effectiveHeight + 8}px)` }
    : undefined;

  return (
    <div
      style={translateYStyle}
      className={cn(
        "fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex items-center flex-row-reverse gap-3 transition-transform duration-300 ease-out will-change-transform",
        className
      )}
    >
      {/* Floating Action Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Orthopedic Expert on WhatsApp"
        onMouseEnter={() => setIsTooltipOpen(true)}
        onMouseLeave={() => setIsTooltipOpen(false)}
        className="group relative flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl shadow-[#25D366]/35 hover:scale-108 active:scale-95 transition-all duration-300 ease-out cursor-pointer"
      >
        {/* Pulsing Outer Halo Effect */}
        <span className="absolute -inset-1 rounded-full bg-[#25D366] opacity-30 animate-ping pointer-events-none" />

        {/* Official WhatsApp Vector Logo */}
        <WhatsAppBrandIcon size={28} className="fill-white transition-transform duration-300 group-hover:scale-110" />

        {/* Live Online Badge */}
        <span className="absolute top-0 right-0 flex h-3.5 w-3.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
          <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-400 border-2 border-white" />
        </span>
      </a>

      {/* Interactive Tooltip Card */}
      <div
        className={cn(
          "hidden sm:flex items-center gap-2 rounded-2xl bg-white/98 backdrop-blur-md p-3.5 shadow-xl border border-slate-100 text-slate-800 transition-all duration-300 ease-out origin-right max-w-xs",
          isTooltipOpen
            ? "opacity-100 scale-100 translate-x-0"
            : "opacity-0 scale-95 translate-x-4 pointer-events-none"
        )}
      >
        <div className="flex-1">
          <div className="flex items-center gap-1.5 font-heading text-xs font-bold text-slate-900">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>Orthopedic Support</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-tight mt-0.5">
            Got neck pain questions? Chat directly with our clinic specialists on WhatsApp!
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsDismissed(true)}
          aria-label="Dismiss WhatsApp Tooltip"
          className="text-slate-400 hover:text-slate-600 p-1 -mr-1 -mt-1 rounded-lg"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

export default WhatsAppFloat;
