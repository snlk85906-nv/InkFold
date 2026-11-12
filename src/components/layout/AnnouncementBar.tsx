import React, { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { STORAGE_KEYS } from "@/config/constants";
import { cn } from "@/lib/utils";

interface AnnouncementItem {
  id?: string;
  text: string;
  linkText?: string;
  linkUrl?: string;
  badge?: string;
}

interface AnnouncementConfigSetting {
  enabled?: boolean;
  interval?: number;
  gradient?: string;
  messages?: (string | AnnouncementItem)[];
}

const DEFAULT_ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: "sale",
    text: "🔥 Flash Sale — 50% Off All Products!",
    linkText: "Shop Now",
    linkUrl: "/products",
  },
  {
    id: "shipping",
    text: "🚚 Free Shipping on Orders Above ₹999",
    linkText: "Explore Catalog",
    linkUrl: "/products",
  },
  {
    id: "rating",
    text: "⭐ Rated 4.9/5 by 5000+ Happy Customers",
    linkText: "See Reviews",
    linkUrl: "/products",
  },
];

export const AnnouncementBar: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [isFading, setIsFading] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch optional dynamic announcements from store_settings
  const { data: remoteSettings } = useStoreSettings<AnnouncementConfigSetting>(
    "announcement_bar_config"
  );
  const { data: homepageConfig } = useStoreSettings<any>("homepage_config");

  // Check sessionStorage for dismissal on mount
  useEffect(() => {
    try {
      const isDismissed = sessionStorage.getItem(STORAGE_KEYS.ANNOUNCEMENT_DISMISSED);
      if (isDismissed === "true") {
        setIsVisible(false);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  // Format messages into AnnouncementItem objects
  const messages: AnnouncementItem[] = React.useMemo(() => {
    // 1. Check homepage_config.announcements.items first (PRD master format)
    if (homepageConfig?.announcements?.items && Array.isArray(homepageConfig.announcements.items) && homepageConfig.announcements.items.length > 0) {
      const enabledItems = homepageConfig.announcements.items.filter((it: any) => it.enabled !== false);
      if (enabledItems.length > 0) {
        return enabledItems.map((item: any, idx: number) => ({
          id: item.id || `hp-ann-${idx}`,
          text: item.text,
          linkText: "Shop Now",
          linkUrl: item.link || "/products",
        }));
      }
    }

    // 2. Check legacy announcement_bar_config format
    if (remoteSettings?.messages && Array.isArray(remoteSettings.messages) && remoteSettings.messages.length > 0) {
      return remoteSettings.messages.map((item, idx) => {
        if (typeof item === "string") {
          return { id: `remote-${idx}`, text: item, linkText: "Shop Now", linkUrl: "/products" };
        }
        return {
          id: item.id || `remote-${idx}`,
          text: item.text,
          linkText: item.linkText || "Shop Now",
          linkUrl: item.linkUrl || "/products",
        };
      });
    }
    return DEFAULT_ANNOUNCEMENTS;
  }, [remoteSettings, homepageConfig]);

  const rotationInterval =
    homepageConfig?.announcements?.rotation_interval_ms ||
    remoteSettings?.interval ||
    5000;

  const goToNext = useCallback(() => {
    if (messages.length <= 1) return;
    setIsFading(true);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % messages.length);
      setIsFading(false);
    }, 200);
  }, [messages.length]);

  const goToPrev = useCallback(() => {
    if (messages.length <= 1) return;
    setIsFading(true);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev - 1 + messages.length) % messages.length);
      setIsFading(false);
    }, 200);
  }, [messages.length]);

  // Handle auto-rotation every 5 seconds
  useEffect(() => {
    if (!isVisible || isPaused || messages.length <= 1) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    timerRef.current = setInterval(() => {
      goToNext();
    }, rotationInterval);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isVisible, isPaused, messages.length, rotationInterval, goToNext]);

  const handleDismiss = () => {
    setIsVisible(false);
    try {
      sessionStorage.setItem(STORAGE_KEYS.ANNOUNCEMENT_DISMISSED, "true");
    } catch {
      // Ignore storage access errors
    }
  };

  if (!isVisible || messages.length === 0 || remoteSettings?.enabled === false) {
    return null;
  }

  const currentItem = messages[currentIndex] || messages[0];

  return (
    <div
      role="banner"
      aria-label="Store Announcement"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative z-40 bg-gradient-to-r from-emerald-800 via-teal-700 to-emerald-900 text-white shadow-xs select-none overflow-hidden"
    >
      <div className="container-custom px-2 xs:px-3 sm:px-4 md:px-6 flex h-8 sm:h-10 items-center justify-between">
        {/* Left Arrow Controls (Desktop) */}
        <div className="hidden md:flex items-center">
          {messages.length > 1 && (
            <button
              type="button"
              onClick={goToPrev}
              aria-label="Previous announcement"
              className="rounded-full p-1 text-white/75 hover:bg-white/15 hover:text-white transition cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Center Rotating Content */}
        <div className="flex flex-1 items-center justify-center text-center px-1 overflow-hidden min-w-0">
          <div
            className={cn(
              "flex items-center justify-center gap-1.5 sm:gap-2 text-[11px] xs:text-xs sm:text-sm font-semibold tracking-wide transition-all duration-300 ease-in-out truncate",
              isFading ? "opacity-0 -translate-y-1" : "opacity-100 translate-y-0"
            )}
          >
            <span className="truncate">{currentItem.text}</span>
            {currentItem.linkUrl && (
              <Link
                to={currentItem.linkUrl}
                className="hidden sm:inline-flex items-center text-xs font-bold underline underline-offset-3 hover:text-emerald-200 transition shrink-0"
              >
                {currentItem.linkText || "Shop Now"}
              </Link>
            )}
          </div>
        </div>

        {/* Right Controls: Next & Dismiss */}
        <div className="flex items-center gap-1">
          {messages.length > 1 && (
            <button
              type="button"
              onClick={goToNext}
              aria-label="Next announcement"
              className="hidden md:flex rounded-full p-1 text-white/75 hover:bg-white/15 hover:text-white transition cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}

          {/* Dismiss Button */}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss announcement bar"
            className="rounded-full p-1 text-white/75 hover:bg-white/15 hover:text-white transition cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AnnouncementBar;
