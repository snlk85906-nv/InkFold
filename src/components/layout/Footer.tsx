import React, { useState } from "react";
import { Link } from "react-router-dom";
import { BrandLogo } from "@/components/common/BrandLogo";
import {
  Truck,
  ShieldCheck,
  RotateCcw,
  CheckCircle2,
  Headphones,
  Phone,
  Clock,
  Lock,
  Award,
} from "lucide-react";
import { useCategories } from "@/hooks/useCategories";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useLabel } from "@/hooks/useLabel";
import type { NavigationConfig, StoreInfo } from "@/types/storeSettings";
import { SOCIAL_LINKS } from "@/config/constants";
import {
  InstagramBrandIcon,
  FacebookBrandIcon,
  YoutubeBrandIcon,
  XBrandIcon,
  VisaIcon,
  MastercardIcon,
  RuPayIcon,
  RazorpayIcon,
  UpiIcon,
} from "@/components/icons/BrandIcons";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// Fallback categories if database is loading/empty
const FALLBACK_FOOTER_CATEGORIES = [
  { id: "cervical", name: "Cervical Devices", slug: "cervical-devices" },
  { id: "posture", name: "Posture Correctors", slug: "posture-correctors" },
  { id: "massage", name: "Massage & Recovery", slug: "massage-tools" },
  { id: "ergonomic", name: "Ergonomic Accessories", slug: "ergonomic-accessories" },
  { id: "lumbar", name: "Lumbar Supports", slug: "lumbar-supports" },
];

// Fallback trust highlights
const FALLBACK_TRUST_ITEMS = [
  {
    icon: "truck",
    title: "Free Express Shipping",
    subtitle: "On all orders over ₹999",
  },
  {
    icon: "shield-check",
    title: "Clinical Guarantee",
    subtitle: "Doctor tested & certified",
  },
  {
    icon: "rotate-ccw",
    title: "30-Day Easy Returns",
    subtitle: "100% money-back policy",
  },
  {
    icon: "check-circle-2",
    title: "Secure Payments",
    subtitle: "UPI, Cards, NetBanking, COD",
  },
];

const DEFAULT_PAYMENT_METHODS = ["visa", "mastercard", "upi", "cod", "rupay"];

/**
 * Resolves trust highlight icon based on icon name
 */
function getTrustIcon(iconName: string) {
  const norm = (iconName || "").toLowerCase().replace(/_/g, "-");
  switch (norm) {
    case "truck":
    case "shipping":
    case "delivery":
      return <Truck className="h-5 w-5" />;
    case "shield":
    case "shield-check":
    case "guarantee":
    case "warranty":
      return <ShieldCheck className="h-5 w-5" />;
    case "rotate-ccw":
    case "return":
    case "returns":
    case "refund":
      return <RotateCcw className="h-5 w-5" />;
    case "check":
    case "check-circle":
    case "check-circle-2":
    case "secure":
    case "payment":
      return <CheckCircle2 className="h-5 w-5" />;
    case "headphones":
    case "support":
    case "customer-service":
      return <Headphones className="h-5 w-5" />;
    case "phone":
      return <Phone className="h-5 w-5" />;
    case "clock":
      return <Clock className="h-5 w-5" />;
    case "lock":
      return <Lock className="h-5 w-5" />;
    case "award":
      return <Award className="h-5 w-5" />;
    default:
      return <ShieldCheck className="h-5 w-5" />;
  }
}

/**
 * Storefront Footer Component
 * Reads configuration dynamically from Supabase `navigation_config` and `store_info`.
 * Supports '4-column', '3-column', and 'simple' layouts, dynamic trust badges,
 * newsletter visibility/copy, copyright token replacement, payment methods, and additional links.
 */
export const Footer: React.FC = () => {
  const { data: categories = [] } = useCategories();
  const { data: navConfig } = useStoreSettings<NavigationConfig>("navigation_config");
  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");

  // Call hooks unconditionally at top level
  const defaultNewsletterTitle = useLabel("footer_newsletter_title");
  const defaultNewsletterSubtitle = useLabel("footer_newsletter_subtitle");
  const defaultNewsletterButtonText = useLabel("footer_newsletter_cta");
  const defaultCopyrightText = useLabel("footer_copyright", {
    year: new Date().getFullYear(),
    store_name: storeInfo?.store_name || "Cervical Pro",
  });

  const [newsletterEmail, setNewsletterEmail] = useState("");

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newsletterEmail.trim()) {
      toast.success("Thank you for subscribing to our clinical newsletter!");
      setNewsletterEmail("");
    }
  };

  // ─── 1. TRUST HIGHLIGHTS BAR RESOLUTION ──────────────────────────────────────
  const trustBadgesConfig = navConfig?.footer?.trust_badges;
  const showTrustBadges = trustBadgesConfig ? trustBadgesConfig.enabled !== false : true;
  const trustBadgeItems =
    trustBadgesConfig?.items && trustBadgesConfig.items.length > 0
      ? trustBadgesConfig.items
      : FALLBACK_TRUST_ITEMS;

  // ─── 2. FOOTER LAYOUT & COLUMNS RESOLUTION ──────────────────────────────────
  const layout = navConfig?.footer?.layout || "4-column";

  const topCategories =
    categories.length > 0
      ? categories.slice(0, 5)
      : FALLBACK_FOOTER_CATEGORIES;

  // Hardcoded fallback columns if database configuration is null or empty
  const fallbackColumns = [
    {
      title: "Quick Links",
      links: [
        { label: "Home", url: "/", is_external: false },
        { label: "All Products", url: "/products", is_external: false },
        { label: "Best Sellers", url: "/products?sort=best_selling", is_external: false },
        { label: "Contact Us", url: "/contact", is_external: false },
        { label: "Track Order", url: "/track", is_external: false },
      ],
    },
    {
      title: "Categories",
      links: topCategories.map((cat) => ({
        label: cat.name,
        url: `/category/${cat.slug}`,
        is_external: false,
      })),
    },
    {
      title: "Policies & Support",
      links: [
        { label: "Shipping Policy", url: "/shipping-policy", is_external: false },
        { label: "Refund & Return Policy", url: "/refund-policy", is_external: false },
        { label: "Privacy Policy", url: "/privacy-policy", is_external: false },
        { label: "Terms of Service", url: "/terms", is_external: false },
        { label: "About Our Brand", url: "/about", is_external: false },
      ],
    },
  ];

  const columnsToRender =
    navConfig?.footer?.columns && navConfig.footer.columns.length > 0
      ? navConfig.footer.columns
      : fallbackColumns;

  // ─── 3. NEWSLETTER SECTION RESOLUTION ────────────────────────────────────────
  const showNewsletter =
    navConfig?.footer ? navConfig.footer.show_newsletter !== false : true;
  const newsletterTitle =
    navConfig?.footer?.newsletter_title || defaultNewsletterTitle || "Stay Updated";
  const newsletterSubtitle =
    navConfig?.footer?.newsletter_subtitle ||
    defaultNewsletterSubtitle ||
    "Get exclusive deals, health tips & new product launches";
  const newsletterButtonText =
    navConfig?.footer?.newsletter_button_text ||
    defaultNewsletterButtonText ||
    "Subscribe";
  const newsletterPlaceholder =
    navConfig?.footer?.newsletter_placeholder || "Enter your email";

  // ─── 4. BOTTOM BAR & COPYRIGHT RESOLUTION ────────────────────────────────────
  const storeName = storeInfo?.store_name || "Cervical Pro";
  const currentYear = new Date().getFullYear();

  const copyrightTemplate =
    navConfig?.footer?.bottom_bar?.copyright_text ||
    defaultCopyrightText ||
    "© {year} {store_name}. All rights reserved.";

  const formattedCopyright = copyrightTemplate
    .replace(/\{year\}/g, String(currentYear))
    .replace(/\{store_name\}/g, storeName);

  const showPaymentIcons =
    navConfig?.footer?.bottom_bar ? navConfig.footer.bottom_bar.show_payment_icons !== false : true;

  const paymentMethods =
    navConfig?.footer?.bottom_bar?.payment_methods &&
    navConfig.footer.bottom_bar.payment_methods.length > 0
      ? navConfig.footer.bottom_bar.payment_methods
      : DEFAULT_PAYMENT_METHODS;

  const additionalLinks = navConfig?.footer?.bottom_bar?.additional_links || [];

  // Social URLs (prioritize store_info with constants fallback)
  const instagramUrl = storeInfo?.social_links?.instagram || SOCIAL_LINKS.instagram;
  const facebookUrl = storeInfo?.social_links?.facebook || SOCIAL_LINKS.facebook;
  const youtubeUrl = storeInfo?.social_links?.youtube || SOCIAL_LINKS.youtube;
  const twitterUrl = storeInfo?.social_links?.twitter || SOCIAL_LINKS.twitter;

  // Helper to render individual footer link (internal vs external)
  const renderFooterLink = (link: { label: string; url: string; is_external?: boolean }) => {
    const isExt =
      link.is_external ||
      link.url.startsWith("http://") ||
      link.url.startsWith("https://");

    if (isExt) {
      return (
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-[var(--color-primary,#00b67a)] transition-colors"
        >
          {link.label}
        </a>
      );
    }

    return (
      <Link
        to={link.url}
        className="hover:text-[var(--color-primary,#00b67a)] transition-colors"
      >
        {link.label}
      </Link>
    );
  };

  // Helper to render official social media icons
  const renderSocialChannels = () => (
    <div className="pt-2">
      <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted,#94a3b8)] mb-3">
        Follow Our Clinical Channel
      </div>
      <div className="flex items-center gap-2.5">
        {instagramUrl && (
          <a
            href={instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Follow CervicalPro on Instagram"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-bg-dark-secondary,#0f172a)]/80 text-[var(--color-text-muted,#94a3b8)] hover:bg-[#E4405F] hover:text-white transition-all shadow-xs"
          >
            <InstagramBrandIcon size={18} />
          </a>
        )}
        {facebookUrl && (
          <a
            href={facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Follow CervicalPro on Facebook"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-bg-dark-secondary,#0f172a)]/80 text-[var(--color-text-muted,#94a3b8)] hover:bg-[#1877F2] hover:text-white transition-all shadow-xs"
          >
            <FacebookBrandIcon size={18} />
          </a>
        )}
        {youtubeUrl && (
          <a
            href={youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Subscribe to CervicalPro on YouTube"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-bg-dark-secondary,#0f172a)]/80 text-[var(--color-text-muted,#94a3b8)] hover:bg-[#FF0000] hover:text-white transition-all shadow-xs"
          >
            <YoutubeBrandIcon size={18} />
          </a>
        )}
        {twitterUrl && (
          <a
            href={twitterUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Follow CervicalPro on X (Twitter)"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-bg-dark-secondary,#0f172a)]/80 text-[var(--color-text-muted,#94a3b8)] hover:bg-black hover:text-white transition-all shadow-xs"
          >
            <XBrandIcon size={16} />
          </a>
        )}
      </div>
    </div>
  );

  // Helper to render individual payment icon
  const renderPaymentIcon = (method: string) => {
    const m = (method || "").toLowerCase().trim();
    switch (m) {
      case "visa":
        return (
          <span
            key={method}
            className="flex h-7 items-center justify-center rounded-md bg-[var(--color-bg-dark,#020617)]/90 px-2 border border-[var(--color-border-dark,#1e293b)] text-slate-300"
            title="Visa"
          >
            <VisaIcon size={14} />
          </span>
        );
      case "mastercard":
        return (
          <span
            key={method}
            className="flex h-7 items-center justify-center rounded-md bg-[var(--color-bg-dark,#020617)]/90 px-2 border border-[var(--color-border-dark,#1e293b)] text-slate-300"
            title="Mastercard"
          >
            <MastercardIcon size={16} />
          </span>
        );
      case "upi":
        return (
          <span
            key={method}
            className="flex h-7 items-center justify-center rounded-md bg-[var(--color-bg-dark,#020617)]/90 px-2 border border-[var(--color-border-dark,#1e293b)] text-slate-300"
            title="UPI"
          >
            <UpiIcon size={14} />
          </span>
        );
      case "rupay":
        return (
          <span
            key={method}
            className="flex h-7 items-center justify-center rounded-md bg-[var(--color-bg-dark,#020617)]/90 px-2 border border-[var(--color-border-dark,#1e293b)] text-slate-300"
            title="RuPay"
          >
            <RuPayIcon size={14} />
          </span>
        );
      case "razorpay":
        return (
          <span
            key={method}
            className="flex h-7 items-center justify-center rounded-md bg-[var(--color-bg-dark,#020617)]/90 px-2 border border-[var(--color-border-dark,#1e293b)] text-slate-300"
            title="Razorpay"
          >
            <RazorpayIcon size={16} />
          </span>
        );
      case "cod":
        return (
          <span
            key={method}
            className="flex h-7 items-center justify-center rounded-md bg-[var(--color-bg-dark,#020617)]/90 px-2.5 border border-[var(--color-border-dark,#1e293b)] text-[10px] font-bold uppercase tracking-wider text-slate-300"
            title="Cash on Delivery"
          >
            COD
          </span>
        );
      case "netbanking":
        return (
          <span
            key={method}
            className="flex h-7 items-center justify-center rounded-md bg-[var(--color-bg-dark,#020617)]/90 px-2 border border-[var(--color-border-dark,#1e293b)] text-[10px] font-bold text-slate-300"
            title="Net Banking"
          >
            NetBanking
          </span>
        );
      default:
        return (
          <span
            key={method}
            className="flex h-7 items-center justify-center rounded-md bg-[var(--color-bg-dark,#020617)]/90 px-2 border border-[var(--color-border-dark,#1e293b)] text-[10px] font-medium text-slate-300 capitalize"
          >
            {method}
          </span>
        );
    }
  };

  return (
    <footer className="border-t border-[var(--color-border-dark,#1e293b)] bg-[var(--color-bg-dark,#020617)] text-[var(--color-text-muted,#94a3b8)] font-sans">
      {/* ─── TRUST HIGHLIGHTS BAR ─── */}
      {showTrustBadges && trustBadgeItems.length > 0 && (
        <div className="border-b border-[var(--color-border-dark,#1e293b)]/80 bg-[var(--color-bg-dark-secondary,#0f172a)]/60 py-6">
          <div className="container-custom">
            <div
              className={cn(
                "grid grid-cols-1 xs:grid-cols-2 gap-4 sm:grid-cols-2 lg:gap-8",
                trustBadgeItems.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"
              )}
            >
              {trustBadgeItems.map((badge, idx) => {
                const title = (badge as any).title || badge.text;
                const subtitle = (badge as any).subtitle;

                return (
                  <div key={idx} className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary,#00b67a)]/10 text-[var(--color-primary,#00b67a)]">
                      {getTrustIcon(badge.icon)}
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-[var(--color-text-inverse,#ffffff)]">
                        {title}
                      </h4>
                      {subtitle ? (
                        <p className="text-[11px] text-[var(--color-text-muted,#94a3b8)]">
                          {subtitle}
                        </p>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ─── MAIN FOOTER CONTENT ─── */}
      <div className="container-custom sm:py-16" style={{ padding: "14px 0" }}>
        {layout === "simple" ? (
          /* Simple Minimal Layout */
          <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-8 py-4">
            {/* Column: Brand & Socials */}
            <div className="space-y-4 max-w-sm text-center md:text-left">
              <Link to="/" className="group inline-flex items-center gap-2 font-heading tracking-tight" aria-label="Home">
                <BrandLogo variant="white" />
              </Link>
              <p className="text-xs sm:text-sm text-[var(--color-text-muted,#94a3b8)] leading-relaxed">
                India's premier orthopedic wellness brand engineering clinical-grade cervical traction collars, posture trainers, and spinal decompression equipment.
              </p>
              {renderSocialChannels()}
            </div>

            {/* Dynamic Link Groups */}
            <div className="flex flex-wrap items-start justify-center md:justify-end gap-8 sm:gap-12">
              {columnsToRender.map((col, idx) => (
                <div key={idx} className="min-w-[130px]">
                  <h4 className="font-heading text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--color-text-inverse,#ffffff)] mb-3">
                    {col.title}
                  </h4>
                  <ul className="space-y-2 text-xs sm:text-sm">
                    {col.links.map((link, lIdx) => (
                      <li key={lIdx}>
                        {renderFooterLink(link)}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* 3-Column or 4-Column Grid Layout */
          <div
            className={cn(
              "grid grid-cols-1 gap-10 sm:grid-cols-2 lg:gap-12",
              layout === "3-column" ? "lg:grid-cols-3" : "lg:grid-cols-4"
            )}
          >
            {/* COLUMN 1: Brand & Official Socials */}
            <div className="space-y-4">
              <Link to="/" className="group inline-flex items-center gap-2 font-heading tracking-tight" aria-label="Home">
                <BrandLogo variant="white" />
              </Link>

              <p className="text-xs sm:text-sm text-[var(--color-text-muted,#94a3b8)] leading-relaxed">
                India's premier orthopedic wellness brand engineering clinical-grade cervical traction collars, posture trainers, and spinal decompression equipment.
              </p>

              {renderSocialChannels()}
            </div>

            {/* DYNAMIC COLUMNS (Columns 2, 3, 4...) */}
            {columnsToRender.map((col, idx) => (
              <div key={idx}>
                <h4 className="font-heading text-sm font-bold uppercase tracking-wider text-[var(--color-text-inverse,#ffffff)] mb-4">
                  {col.title}
                </h4>
                <ul className="space-y-2.5 text-xs sm:text-sm">
                  {col.links.map((link, lIdx) => (
                    <li key={lIdx}>
                      {renderFooterLink(link)}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {/* ─── NEWSLETTER SUBSCRIPTION SECTION ─── */}
        {showNewsletter && (
          <div className="mt-12 rounded-2xl border border-[var(--color-border-dark,#1e293b)] bg-[var(--color-bg-dark-secondary,#0f172a)]/60 p-6 sm:p-8">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="text-center md:text-left">
                <h4 className="font-heading text-base sm:text-lg font-bold text-[var(--color-text-inverse,#ffffff)]">
                  {newsletterTitle}
                </h4>
                <p className="mt-1 text-xs sm:text-sm text-[var(--color-text-muted,#94a3b8)]">
                  {newsletterSubtitle}
                </p>
              </div>
              <form
                onSubmit={handleNewsletterSubmit}
                className="flex w-full md:w-auto max-w-md items-center gap-2"
              >
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder={newsletterPlaceholder}
                  required
                  className="w-full rounded-xl border border-[var(--color-border-dark,#334155)] bg-[var(--color-bg-dark,#020617)]/80 px-4 py-2.5 text-xs sm:text-sm text-[var(--color-text-inverse,#ffffff)] placeholder:text-[var(--color-text-muted,#64748b)] focus:border-[var(--color-primary,#00b67a)] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[var(--color-primary,#00b67a)] px-5 py-2.5 text-xs sm:text-sm font-bold text-[var(--color-text-inverse,#ffffff)] hover:bg-[var(--color-primary-hover,#009a67)] transition-colors shrink-0 cursor-pointer shadow-xs"
                >
                  {newsletterButtonText}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ─── BOTTOM BAR: COPYRIGHT, ADDITIONAL LINKS & PAYMENT ICONS ─── */}
        <div className="mt-12 sm:mt-16 border-t border-[var(--color-border-dark,#1e293b)]/90 pt-8 pb-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[var(--color-text-muted,#94a3b8)]">
            {/* Copyright */}
            <p className="text-center md:text-left">
              {formattedCopyright}
            </p>

            {/* Additional Links from Config */}
            {additionalLinks.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
                {additionalLinks.map((link, idx) => (
                  <React.Fragment key={idx}>
                    {idx > 0 && <span className="text-slate-700 hidden sm:inline">•</span>}
                    {link.url.startsWith("http") ? (
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-[var(--color-primary,#00b67a)] transition-colors"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        to={link.url}
                        className="hover:text-[var(--color-primary,#00b67a)] transition-colors"
                      >
                        {link.label}
                      </Link>
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}

            {/* Payment Method Badges */}
            {showPaymentIcons && paymentMethods.length > 0 && (
              <div className="flex flex-wrap items-center justify-center md:justify-end gap-2">
                {paymentMethods.map(renderPaymentIcon)}
              </div>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
