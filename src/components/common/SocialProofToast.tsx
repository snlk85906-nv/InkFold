import React, { useState, useEffect, useRef, useMemo } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ShoppingBag, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useProducts } from "@/hooks/useProducts";
import { useStickyBuyBar } from "@/hooks/useStickyBuyBar";
import type { CROConfig } from "@/types/storeSettings";
import type { ProductListItem } from "@/types/product";

export interface SocialProofMessage {
  text: string;
  product_name: string;
  time_ago: string;
  image_url?: string;
  product_link?: string;
}

const DEFAULT_MESSAGES: SocialProofMessage[] = [
  {
    text: "Rahul from Mumbai just bought",
    product_name: "CervicalPro™ Smart Neck Traction Device",
    time_ago: "2 minutes ago",
    image_url: "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158",
    product_link: "/products/cervicalpro-traction-pillow",
  },
  {
    text: "Ananya from Bengaluru purchased",
    product_name: "TheraCurve™ Orthopedic Contour Pillow",
    time_ago: "7 minutes ago",
    image_url: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600&q=80",
    product_link: "/products/theracurve-orthopedic-pillow",
  },
  {
    text: "Dr. Vikram from Delhi ordered",
    product_name: "ThermaHeat™ Infrared Lumbar Belt",
    time_ago: "14 minutes ago",
    image_url: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&q=80",
    product_link: "/products/lumbarcare-traction-belt",
  },
  {
    text: "Pooja from Pune just bought",
    product_name: "PosturePro™ Clavicle Support & Brace",
    time_ago: "22 minutes ago",
    image_url: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600&q=80",
    product_link: "/products/posturepro-posture-corrector",
  },
];

// Fallback images map for common products if no direct match or url exists
const FALLBACK_PRODUCT_IMAGES: Record<string, { image: string; link: string }> = {
  traction: {
    image: "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158",
    link: "/products/cervicalpro-traction-pillow",
  },
  pillow: {
    image: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600&q=80",
    link: "/products/theracurve-orthopedic-pillow",
  },
  contour: {
    image: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600&q=80",
    link: "/products/theracurve-orthopedic-pillow",
  },
  lumbar: {
    image: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&q=80",
    link: "/products/lumbarcare-traction-belt",
  },
  belt: {
    image: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&q=80",
    link: "/products/lumbarcare-traction-belt",
  },
  posture: {
    image: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600&q=80",
    link: "/products/posturepro-posture-corrector",
  },
  brace: {
    image: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600&q=80",
    link: "/products/posturepro-posture-corrector",
  },
  massage: {
    image: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?w=600&q=80",
    link: "/products/deeprelief-massage-gun",
  },
};

/**
 * Resolves the real image and link for a given product name
 */
function resolveProductInfo(
  productName: string,
  customImageUrl?: string,
  customLink?: string,
  catalogProducts?: ProductListItem[]
) {
  if (customImageUrl && customLink) {
    return { imageUrl: customImageUrl, link: customLink };
  }

  const pNameLower = (productName || "").toLowerCase().trim();

  // 1. Try finding an exact or fuzzy match in active catalog products
  if (catalogProducts && catalogProducts.length > 0) {
    const matched = catalogProducts.find((p) => {
      const itemLower = p.name.toLowerCase();
      return (
        itemLower === pNameLower ||
        itemLower.includes(pNameLower) ||
        pNameLower.includes(itemLower)
      );
    });

    if (matched) {
      return {
        imageUrl: customImageUrl || matched.primary_image,
        link: customLink || `/products/${matched.slug}`,
      };
    }
  }

  // 2. Keyword fallback matching
  for (const [key, val] of Object.entries(FALLBACK_PRODUCT_IMAGES)) {
    if (pNameLower.includes(key)) {
      return {
        imageUrl: customImageUrl || val.image,
        link: customLink || val.link,
      };
    }
  }

  return {
    imageUrl: customImageUrl || "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158",
    link: customLink || "/products",
  };
}

export interface SocialProofToastProps {
  className?: string;
}

export const SocialProofToast: React.FC<SocialProofToastProps> = ({
  className,
}) => {
  const { data: croConfig, isLoading } = useStoreSettings<CROConfig>("cro_config");
  const { data: productsData } = useProducts();
  const { visible: isStickyBarVisible, height: stickyBarHeight } = useStickyBuyBar();
  const config = croConfig?.social_proof_toast;

  // Responsive mobile viewport tracking (< 768px matches tablet/mobile breakpoint)
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth < 768;
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mql = window.matchMedia("(max-width: 767px)");
    const handleMediaChange = (e: MediaQueryListEvent) => {
      setIsMobile(e.matches);
    };

    if (mql.addEventListener) {
      mql.addEventListener("change", handleMediaChange);
    } else {
      (mql as any).addListener(handleMediaChange);
    }

    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleResize);

    return () => {
      if (mql.removeEventListener) {
        mql.removeEventListener("change", handleMediaChange);
      } else {
        (mql as any).removeListener(handleMediaChange);
      }
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleResize);
    };
  }, []);

  const isEnabled = config?.enabled !== false;
  const intervalMs = config?.interval_ms ?? 8000;
  const displayDurationMs = config?.display_duration_ms ?? 5000;
  const randomize = config?.randomize ?? false;

  const messages =
    config?.messages && config.messages.length > 0
      ? (config.messages as SocialProofMessage[])
      : DEFAULT_MESSAGES;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [imgError, setImgError] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Reset img error on index change
  useEffect(() => {
    setImgError(false);
  }, [currentIndex]);

  useEffect(() => {
    if (!isEnabled || isLoading || isDismissed || messages.length === 0) {
      return;
    }

    let isMounted = true;

    const runCycle = () => {
      // 1. Show toast
      if (isMounted) setIsVisible(true);

      // 2. Hide toast after displayDurationMs
      timerRef.current = setTimeout(() => {
        if (!isMounted) return;
        setIsVisible(false);

        // 3. Wait intervalMs then pick next message
        timerRef.current = setTimeout(() => {
          if (!isMounted) return;
          setCurrentIndex((prev) => {
            if (randomize) {
              let next = Math.floor(Math.random() * messages.length);
              if (next === prev && messages.length > 1) {
                next = (prev + 1) % messages.length;
              }
              return next;
            }
            return (prev + 1) % messages.length;
          });
          runCycle();
        }, intervalMs);
      }, displayDurationMs);
    };

    // Initial slight delay (e.g. 2.5s) before first toast appears
    const initialDelay = setTimeout(() => {
      runCycle();
    }, 2500);

    return () => {
      isMounted = false;
      clearTimeout(initialDelay);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isEnabled, isLoading, isDismissed, intervalMs, displayDurationMs, randomize, messages.length]);

  const current = messages[currentIndex] || messages[0];

  const productInfo = useMemo(() => {
    if (!current) return { imageUrl: "", link: "/products" };
    return resolveProductInfo(
      current.product_name,
      current.image_url,
      current.product_link,
      productsData?.products
    );
  }, [current, productsData?.products]);

  if (!isEnabled && !isLoading) return null;
  if (isDismissed || messages.length === 0 || !current) return null;

  // Whenever the StickyBuyBar appears on mobile devices, hide the social proof card
  const isHiddenOnMobileByStickyBar = isStickyBarVisible && isMobile;
  const isEffectiveVisible = isVisible && !isHiddenOnMobileByStickyBar;

  // On desktop, keep responsive and elevate above StickyBuyBar when it is visible
  const effectiveStickyHeight = stickyBarHeight > 0 ? stickyBarHeight : 76;
  const desktopBottomStyle =
    !isMobile && isStickyBarVisible
      ? { bottom: `${effectiveStickyHeight + 24}px` }
      : undefined;

  return (
    <div
      style={desktopBottomStyle}
      className={cn(
        "fixed bottom-4 left-4 z-40 w-[calc(100vw-2rem)] max-w-[340px] sm:w-auto sm:max-w-sm sm:bottom-6 sm:left-6 rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-md p-3 shadow-2xl transition-all duration-300 ease-out",
        isEffectiveVisible
          ? "opacity-100 translate-y-0 pointer-events-auto"
          : "opacity-0 translate-y-4 pointer-events-none",
        isStickyBarVisible && "max-md:opacity-0 max-md:pointer-events-none max-md:invisible max-md:translate-y-4 max-md:hidden",
        className
      )}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-3">
        {/* Real Product Image Thumbnail with Icon Fallback */}
        <Link
          to={productInfo.link}
          className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl overflow-hidden bg-slate-100 border border-slate-200/90 shadow-2xs group cursor-pointer"
          tabIndex={-1}
          aria-hidden="true"
        >
          {productInfo.imageUrl && !imgError ? (
            <img
              src={productInfo.imageUrl}
              alt={current.product_name}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
              loading="lazy"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
              <ShoppingBag className="h-5 w-5" />
            </div>
          )}
        </Link>

        {/* Message Content */}
        <div className="flex-1 min-w-0 pr-1">
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <span className="truncate">{current.text}</span>
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-primary)] shrink-0" />
          </div>
          <Link
            to={productInfo.link}
            className="block font-heading text-xs sm:text-sm font-bold text-[var(--color-text-primary)] truncate mt-0.5 hover:text-[var(--color-primary)] transition-colors"
          >
            {current.product_name}
          </Link>
          <div className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
            {current.time_ago} &bull;{" "}
            <span className="text-[var(--color-primary-dark)] font-semibold">
              Verified Purchase
            </span>
          </div>
        </div>

        {/* Dismiss Button */}
        <button
          type="button"
          onClick={() => setIsDismissed(true)}
          className="text-[var(--color-text-muted)] hover:text-slate-600 p-1 -mr-1 -mt-3 self-start rounded-md cursor-pointer transition-colors"
          aria-label="Dismiss notification"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

export default SocialProofToast;
