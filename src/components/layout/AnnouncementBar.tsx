import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Truck,
  Flame,
  Star,
  Zap,
  ShieldCheck,
  Sparkles,
  Tag,
  Gift,
  Bell,
  Award,
  Info,
  CheckCircle,
} from "lucide-react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import type { HomepageConfig } from "@/types/storeSettings";
import { DEFAULT_STORAGE_KEYS } from "@/config/constants";
import { cn } from "@/lib/utils";

interface NormalizedAnnouncementItem {
  id: string;
  text: string;
  linkText?: string;
  linkUrl?: string;
  icon?: string;
  bgColor?: string;
  textColor?: string;
}

interface LegacyAnnouncementConfig {
  enabled?: boolean;
  interval?: number;
  gradient?: string;
  messages?: (string | { id?: string; text: string; linkText?: string; linkUrl?: string })[];
}

const DEFAULT_ANNOUNCEMENTS: NormalizedAnnouncementItem[] = [
  {
    id: "sale",
    text: "🔥 Flash Sale — 50% Off All Products!",
    linkText: "Shop Now",
    linkUrl: "/products",
    icon: "flame",
  },
  {
    id: "shipping",
    text: "🚚 Free Shipping on Orders Above ₹999",
    linkText: "Explore Catalog",
    linkUrl: "/products",
    icon: "truck",
  },
  {
    id: "rating",
    text: "⭐ Rated 4.9/5 by 5000+ Happy Customers",
    linkText: "See Reviews",
    linkUrl: "/products",
    icon: "star",
  },
];

/**
 * Resolves icon for announcement items.
 * Supports Lucide icon names or direct emojis.
 */
function renderAnnouncementIcon(iconName?: string) {
  if (!iconName) return null;
  const trimmed = iconName.trim();
  if (!trimmed) return null;

  // If not a standard slug/word (contains emoji or unicode), render as text
  const isNamedIcon = /^[a-zA-Z0-9_-]+$/.test(trimmed);
  if (!isNamedIcon) {
    return (
      <span className="inline-block shrink-0 mr-1.5" aria-hidden="true">
        {trimmed}
      </span>
    );
  }

  const norm = trimmed.toLowerCase().replace(/_/g, "-");
  switch (norm) {
    case "truck":
    case "shipping":
    case "delivery":
      return <Truck className="h-3.5 w-3.5 shrink-0 inline-block mr-1.5" aria-hidden="true" />;
    case "flame":
    case "fire":
    case "sale":
      return <Flame className="h-3.5 w-3.5 shrink-0 inline-block mr-1.5" aria-hidden="true" />;
    case "star":
    case "rating":
      return <Star className="h-3.5 w-3.5 shrink-0 inline-block mr-1.5" aria-hidden="true" />;
    case "zap":
    case "flash":
    case "lightning":
      return <Zap className="h-3.5 w-3.5 shrink-0 inline-block mr-1.5" aria-hidden="true" />;
    case "shield":
    case "shield-check":
    case "guarantee":
      return <ShieldCheck className="h-3.5 w-3.5 shrink-0 inline-block mr-1.5" aria-hidden="true" />;
    case "sparkles":
      return <Sparkles className="h-3.5 w-3.5 shrink-0 inline-block mr-1.5" aria-hidden="true" />;
    case "tag":
    case "discount":
      return <Tag className="h-3.5 w-3.5 shrink-0 inline-block mr-1.5" aria-hidden="true" />;
    case "gift":
      return <Gift className="h-3.5 w-3.5 shrink-0 inline-block mr-1.5" aria-hidden="true" />;
    case "bell":
      return <Bell className="h-3.5 w-3.5 shrink-0 inline-block mr-1.5" aria-hidden="true" />;
    case "award":
      return <Award className="h-3.5 w-3.5 shrink-0 inline-block mr-1.5" aria-hidden="true" />;
    case "info":
      return <Info className="h-3.5 w-3.5 shrink-0 inline-block mr-1.5" aria-hidden="true" />;
    case "check":
    case "check-circle":
      return <CheckCircle className="h-3.5 w-3.5 shrink-0 inline-block mr-1.5" aria-hidden="true" />;
    default:
      return null;
  }
}

export const AnnouncementBar: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [isFading, setIsFading] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch Supabase store_settings
  const { data: homepageConfig, isLoading } = useStoreSettings<HomepageConfig>("homepage_config");
  const { data: legacySettings } = useStoreSettings<LegacyAnnouncementConfig>(
    "announcement_bar_config"
  );

  const announcementsConfig = homepageConfig?.announcements;
  const barStyle = announcementsConfig?.bar_style;
  const isDismissible = barStyle?.dismissible !== false;
  const dismissDurationHours = barStyle?.dismiss_duration_hours ?? 24;

  // Check dismissal on mount or when dismissible config changes
  useEffect(() => {
    if (!isDismissible) {
      setIsVisible(true);
      return;
    }

    try {
      // 1. Check timestamp-based localStorage dismissal duration
      const dismissedAtStr = localStorage.getItem(DEFAULT_STORAGE_KEYS.ANNOUNCEMENT_DISMISSED);
      if (dismissedAtStr) {
        const dismissedAt = parseInt(dismissedAtStr, 10);
        if (!isNaN(dismissedAt)) {
          const diffHours = (Date.now() - dismissedAt) / (1000 * 60 * 60);
          if (diffHours < dismissDurationHours) {
            setIsVisible(false);
            return;
          } else {
            localStorage.removeItem(DEFAULT_STORAGE_KEYS.ANNOUNCEMENT_DISMISSED);
          }
        }
      }

      // 2. Check fallback sessionStorage dismissal
      const isSessionDismissed = sessionStorage.getItem(DEFAULT_STORAGE_KEYS.ANNOUNCEMENT_DISMISSED);
      if (isSessionDismissed === "true") {
        setIsVisible(false);
      }
    } catch {
      // Ignore storage access errors
    }
  }, [isDismissible, dismissDurationHours]);

  // Format messages into NormalizedAnnouncementItem objects
  const messages: NormalizedAnnouncementItem[] = useMemo(() => {
    // 1. Primary: homepage_config.announcements.items (or announcements if array)
    const rawItems = Array.isArray(announcementsConfig?.items)
      ? announcementsConfig.items
      : Array.isArray(announcementsConfig)
      ? (announcementsConfig as any)
      : null;

    if (rawItems && rawItems.length > 0) {
      const enabledItems = rawItems
        .filter((it: any) => it.enabled !== false)
        .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));

      if (enabledItems.length > 0) {
        return enabledItems.map((item: any, idx: number) => ({
          id: item.id || `hp-ann-${idx}`,
          text: item.text,
          linkText: item.linkText || "Shop Now",
          linkUrl: item.link || item.linkUrl || "/products",
          icon: item.icon,
          bgColor: item.bg_color || undefined,
          textColor: item.text_color || undefined,
        }));
      }
    }

    // 2. Fallback: Legacy announcement_bar_config format
    if (
      legacySettings?.messages &&
      Array.isArray(legacySettings.messages) &&
      legacySettings.messages.length > 0
    ) {
      return legacySettings.messages.map((item, idx) => {
        if (typeof item === "string") {
          return {
            id: `legacy-${idx}`,
            text: item,
            linkText: "Shop Now",
            linkUrl: "/products",
          };
        }
        return {
          id: item.id || `legacy-${idx}`,
          text: item.text,
          linkText: item.linkText || "Shop Now",
          linkUrl: item.linkUrl || "/products",
        };
      });
    }

    // 3. Fallback: Default hardcoded announcements
    return DEFAULT_ANNOUNCEMENTS;
  }, [announcementsConfig, legacySettings]);

  // Dynamic rotation interval from config (announcements.rotation_interval_ms)
  const rotationInterval =
    announcementsConfig?.rotation_interval_ms ||
    legacySettings?.interval ||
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

  // Handle auto-rotation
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
      localStorage.setItem(DEFAULT_STORAGE_KEYS.ANNOUNCEMENT_DISMISSED, Date.now().toString());
      sessionStorage.setItem(DEFAULT_STORAGE_KEYS.ANNOUNCEMENT_DISMISSED, "true");
    } catch {
      // Ignore storage access errors
    }
  };

  // Show/hide based on announcements.enabled
  const isEnabled =
    announcementsConfig?.enabled !== undefined
      ? announcementsConfig.enabled
      : legacySettings?.enabled !== false;

  if (isLoading && !homepageConfig) {
    return (
      <div
        role="banner"
        aria-label="Loading announcements"
        className="w-full bg-[var(--color-bg-dark)] min-h-[40px] flex items-center justify-center animate-pulse"
      >
        <div className="h-2.5 w-48 bg-white/20 rounded-full" />
      </div>
    );
  }

  if (!isVisible || !isEnabled || messages.length === 0) {
    return null;
  }

  const currentItem = messages[currentIndex] || messages[0];

  // Dynamic styling from bar_style and per-item colors
  const containerStyle: React.CSSProperties = {
    minHeight: barStyle?.height || "40px",
    height: barStyle?.height || undefined,
    fontSize: barStyle?.font_size || undefined,
    color: currentItem.textColor || barStyle?.text_color || "#ffffff",
  };

  if (currentItem.bgColor) {
    containerStyle.backgroundColor = currentItem.bgColor;
  } else if (barStyle?.bg_gradient_from && barStyle?.bg_gradient_to) {
    containerStyle.background = `linear-gradient(90deg, ${barStyle.bg_gradient_from}, ${barStyle.bg_gradient_to})`;
  }

  const isExternalLink = currentItem.linkUrl?.startsWith("http");
  const LinkComponent = isExternalLink ? "a" : Link;
  const linkProps = isExternalLink
    ? { href: currentItem.linkUrl, target: "_blank", rel: "noopener noreferrer" }
    : { to: currentItem.linkUrl || "/products" };

  return (
    <div
      role="banner"
      aria-label="Store Announcement"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      style={containerStyle}
      className={cn(
        "relative z-40 shadow-xs select-none overflow-hidden transition-colors duration-300",
        !containerStyle.background &&
          !containerStyle.backgroundColor &&
          "bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-dark)] text-white"
      )}
    >
      <div
        className="container-custom px-2 xs:px-3 sm:px-4 md:px-6 flex items-center justify-between"
        style={{ minHeight: barStyle?.height || "40px" }}
      >
        {/* Left Arrow Controls (Desktop) */}
        <div className="hidden md:flex items-center">
          {messages.length > 1 && (
            <button
              type="button"
              onClick={goToPrev}
              aria-label="Previous announcement"
              className="rounded-full p-1 opacity-80 hover:opacity-100 hover:bg-white/15 transition cursor-pointer"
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
            style={{ fontSize: barStyle?.font_size || undefined }}
          >
            {renderAnnouncementIcon(currentItem.icon)}
            <span className="truncate">{currentItem.text}</span>
            {currentItem.linkUrl && (
              <LinkComponent
                {...(linkProps as any)}
                className="hidden sm:inline-flex items-center text-xs font-bold underline underline-offset-3 opacity-90 hover:opacity-100 hover:underline transition shrink-0 ml-1"
                style={{ color: currentItem.textColor || barStyle?.text_color || undefined }}
              >
                {currentItem.linkText || "Shop Now"}
              </LinkComponent>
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
              className="hidden md:flex rounded-full p-1 opacity-80 hover:opacity-100 hover:bg-white/15 transition cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}

          {/* Dismiss Button */}
          {isDismissible && (
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss announcement bar"
              className="rounded-full p-1 opacity-80 hover:opacity-100 hover:bg-white/15 transition cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AnnouncementBar;
