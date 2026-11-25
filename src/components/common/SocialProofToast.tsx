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

const BUYER_PROMPTS = [
  "Ananya from Mumbai just ordered",
  "Rahul from Bangalore purchased",
  "Vikram from Delhi ordered",
  "Pooja from Pune just bought",
  "Sneha from Hyderabad ordered",
  "Arjun from Chennai just bought",
  "Meera from Ahmedabad ordered",
  "Karan from Kolkata purchased",
];

const TIME_AGO_OPTIONS = [
  "2 minutes ago",
  "5 minutes ago",
  "9 minutes ago",
  "14 minutes ago",
  "21 minutes ago",
  "34 minutes ago",
];

/**
 * Builds social proof messages from live published catalog products.
 */
function buildMessagesFromProducts(
  products: ProductListItem[],
  customTemplates?: SocialProofMessage[]
): SocialProofMessage[] {
  if (!products || products.length === 0) return [];

  // Shuffle products so order is randomized on mount
  const shuffled = [...products].sort(() => Math.random() - 0.5);

  return shuffled.map((product, idx) => {
    const customTemplate =
      customTemplates && customTemplates.length > 0
        ? customTemplates[idx % customTemplates.length]
        : null;

    return {
      text: customTemplate?.text || BUYER_PROMPTS[idx % BUYER_PROMPTS.length],
      product_name: product.name,
      time_ago: customTemplate?.time_ago || TIME_AGO_OPTIONS[idx % TIME_AGO_OPTIONS.length],
      image_url: product.primary_image,
      product_link: `/products/${product.slug}`,
    };
  });
}

export interface SocialProofToastProps {
  className?: string;
}

export const SocialProofToast: React.FC<SocialProofToastProps> = ({
  className,
}) => {
  const { data: croConfig, isLoading } = useStoreSettings<CROConfig>("cro_config");
  const { data: productsData } = useProducts(undefined, 1, "featured", 50);
  const { visible: isStickyBarVisible, height: stickyBarHeight } = useStickyBuyBar();
  const config = croConfig?.social_proof_toast;

  // Responsive laptop/desktop screen tracking (>= 1024px for laptops & desktops only)
  const [isLaptopScreen, setIsLaptopScreen] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth >= 1024;
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mql = window.matchMedia("(min-width: 1024px)");
    const handleMediaChange = (e: MediaQueryListEvent) => {
      setIsLaptopScreen(e.matches);
    };

    if (mql.addEventListener) {
      mql.addEventListener("change", handleMediaChange);
    } else {
      (mql as any).addListener(handleMediaChange);
    }

    const handleResize = () => {
      setIsLaptopScreen(window.innerWidth >= 1024);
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
  const randomize = config?.randomize ?? true;

  const publishedProducts = productsData?.products || [];
  const messages = useMemo(
    () =>
      buildMessagesFromProducts(
        publishedProducts,
        config?.messages as SocialProofMessage[] | undefined
      ),
    [publishedProducts, config?.messages]
  );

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
    if (!isLaptopScreen || !isEnabled || isLoading || isDismissed || messages.length === 0) {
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
  }, [isLaptopScreen, isEnabled, isLoading, isDismissed, intervalMs, displayDurationMs, randomize, messages.length]);

  const current = messages[currentIndex] || messages[0];

  const productInfo = {
    imageUrl: current?.image_url || "",
    link: current?.product_link || "/products",
  };

  // Strictly show only on laptops & desktops (>= 1024px)
  if (!isLaptopScreen) return null;
  if (!isEnabled && !isLoading) return null;
  if (isDismissed || messages.length === 0 || !current) return null;

  // On laptop/desktop, elevate above StickyBuyBar when it is visible
  const effectiveStickyHeight = stickyBarHeight > 0 ? stickyBarHeight : 76;
  const desktopBottomStyle = isStickyBarVisible
    ? { bottom: `${effectiveStickyHeight + 24}px` }
    : undefined;

  return (
    <div
      data-social-proof-toast="true"
      style={desktopBottomStyle}
      className={cn(
        "hidden lg:block fixed bottom-6 left-6 z-40 max-w-sm rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-md p-3 shadow-2xl transition-all duration-300 ease-out",
        isVisible
          ? "opacity-100 translate-y-0 pointer-events-auto"
          : "opacity-0 translate-y-4 pointer-events-none",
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
