import React, { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Home,
  ShoppingBag,
  Layers,
  Award,
  Phone,
  User,
  Truck,
  ChevronRight,
  LogOut,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  Search,
  X,
  Link as LinkIcon,
  Download,
  Share,
  PlusSquare,
} from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/Accordion";
import { useAuth } from "@/hooks/useAuth";
import { usePwa } from "@/context/PwaContext";
import { useCategoryTree } from "@/hooks/useCategories";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useLabel } from "@/hooks/useLabel";
import type { NavigationConfig, StoreInfo } from "@/types/storeSettings";
import {
  DEFAULT_SUPPORT_INFO,
  DEFAULT_SOCIAL_LINKS,
  DEFAULT_NAV_LINKS,
} from "@/config/constants";
import {
  WhatsAppBrandIcon,
  InstagramBrandIcon,
  FacebookBrandIcon,
  YoutubeBrandIcon,
  XBrandIcon,
} from "@/components/icons/BrandIcons";
import { cn } from "@/lib/utils";
import { getUserInitials } from "@/lib/avatar";
import { BrandLogo } from "@/components/common/BrandLogo";
import { STATIONERY_CATEGORIES, CATEGORY_ACCENT_MAP } from "./MegaMenu";

interface MobileDrawerMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

type MainNavItem = NavigationConfig["header"]["main_nav"][number];

/**
 * Resolves Lucide icon or emoji for main navigation & custom drawer links.
 */
function renderNavIcon(iconOrId?: string, className: string = "h-4 w-4 shrink-0") {
  if (!iconOrId) return <ChevronRight className={className} />;
  const trimmed = iconOrId.trim();

  // If emoji or non-identifier, render directly as span
  const isNamedIcon = /^[a-zA-Z0-9_-]+$/.test(trimmed);
  if (!isNamedIcon) {
    return (
      <span className="text-sm shrink-0 inline-flex items-center justify-center mr-0.5" aria-hidden="true">
        {trimmed}
      </span>
    );
  }

  const norm = trimmed.toLowerCase().replace(/_/g, "-");
  switch (norm) {
    case "home":
      return <Home className={className} />;
    case "shop":
    case "shopping-bag":
    case "products":
    case "cart":
      return <ShoppingBag className={className} />;
    case "categories":
    case "layers":
      return <Layers className={className} />;
    case "about":
    case "shield":
    case "shield-check":
    case "security":
      return <ShieldCheck className={className} />;
    case "contact":
    case "phone":
    case "support":
      return <Phone className={className} />;
    case "track":
    case "track-order":
    case "truck":
    case "shipping":
    case "delivery":
      return <Truck className={className} />;
    case "award":
    case "bestseller":
    case "star":
      return <Award className={className} />;
    case "sparkles":
    case "featured":
      return <Sparkles className={className} />;
    case "user":
    case "account":
      return <User className={className} />;
    case "external":
    case "external-link":
      return <ExternalLink className={className} />;
    default:
      return <LinkIcon className={className} />;
  }
}

export const MobileDrawerMenu: React.FC<MobileDrawerMenuProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const { isAuthenticated, user, avatarUrl, displayName, signOut, isAuthInitializing } = useAuth();
  const { isInstalled, canInstall, isIos, promptInstall } = usePwa();
  const { categoriesTree } = useCategoryTree();

  // Local state for iOS install instructions inside drawer
  const [showIosInstallSteps, setShowIosInstallSteps] = useState(false);

  // Fetch navigation & store info from Supabase store_settings
  const { data: navConfig, isLoading: isNavLoading } =
    useStoreSettings<NavigationConfig>("navigation_config");
  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");

  // Dynamic text labels with useLabel
  const navHome = useLabel("nav_home");
  const navShop = useLabel("nav_shop");
  const navCategories = useLabel("nav_categories");
  const navAbout = useLabel("nav_about");
  const navContact = useLabel("nav_contact");
  const navTrackOrder = useLabel("nav_track_order");
  const menuTitle = useLabel("mobile_menu_title");
  const searchPlaceholder = useLabel("search_placeholder");
  const signInLabel = useLabel("sign_in");
  const registerLabel = useLabel("register");
  const signOutLabel = useLabel("sign_out");
  const whatsappSupportText = useLabel("whatsapp_support_text");

  // Local state for mobile search input
  const [searchQuery, setSearchQuery] = useState("");

  const drawerConfig = navConfig?.mobile_drawer;

  // Drawer toggles from navigation_config.mobile_drawer
  const showSearch = drawerConfig ? drawerConfig.show_search !== false : true;
  const showAccount = drawerConfig ? drawerConfig.show_account !== false : true;
  const showCategories = (drawerConfig as any)?.show_categories !== false;
  const showCategoriesExpanded = Boolean(drawerConfig?.show_categories_expanded);
  const customLinks = drawerConfig?.custom_links || [];

  // Compile main nav items matching Header.tsx hierarchy and labels (Tier 2 fallback)
  const mainNavItems = useMemo<MainNavItem[]>(() => {
    const rawItems = navConfig?.header?.main_nav ?? DEFAULT_NAV_LINKS;
    const items = (!isNavLoading && Array.isArray(rawItems) && rawItems.length > 0)
      ? rawItems
      : DEFAULT_NAV_LINKS;

    return [...items]
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((item) => {
        let label = item.label;
        if (item.id === "home" && (!label || label === "Home")) label = navHome || "Home";
        else if (item.id === "shop" && (!label || label === "Shop" || label === "Shop All"))
          label = navShop || "Shop All";
        else if (item.id === "categories" && (!label || label === "Categories"))
          label = navCategories || "Categories";
        else if (item.id === "about" && (!label || label === "About" || label === "About Us"))
          label = navAbout || "About Us";
        else if (item.id === "contact" && (!label || label === "Contact" || label === "Contact Us"))
          label = navContact || "Contact";
        else if (item.id === "track" && (!label || label === "Track Order" || label === "Track"))
          label = navTrackOrder || "Track Order";
        return {
          ...item,
          label: label || item.id,
          type: item.type || (item.children && item.children.length > 0 ? "dropdown" : "link"),
        };
      });
  }, [navConfig?.header?.main_nav, isNavLoading, navHome, navShop, navCategories, navAbout, navContact, navTrackOrder]);

  const handleSignOut = async () => {
    await signOut();
    onClose();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      onClose();
      setSearchQuery("");
    }
  };

  const handleInstallApp = async () => {
    const outcome = await promptInstall();
    if (outcome === "accepted") {
      onClose();
    } else if (outcome === "ios-instructions") {
      setShowIosInstallSteps((prev) => !prev);
    }
  };

  // WhatsApp click destination (store_info -> DEFAULT_SUPPORT_INFO fallback)
  const whatsappUrl = storeInfo?.whatsapp_number
    ? `https://wa.me/${storeInfo.whatsapp_number.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
        storeInfo.whatsapp_prefilled_message || "Hi! I need help with my order"
      )}`
    : DEFAULT_SUPPORT_INFO.whatsappUrl;

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      side="left"
      size="md"
      className="bg-white flex flex-col"
      headerClassName="px-4 py-3 sm:px-5 sm:py-3.5 border-b border-slate-100"
      bodyClassName="p-0 flex-1 overflow-y-auto no-scrollbar flex flex-col"
      showCloseButton={true}
      title={<BrandLogo variant="full" />}
      aria-label={menuTitle}
    >
      <div className="flex flex-col min-h-full justify-between">
        {/* Top Search & Nav Section */}
        <div className="flex-1">
          {/* Dynamic Search Toggle */}
          {showSearch && (
            <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/60">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8.5 pr-8 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[var(--color-primary)] focus:bg-white focus:outline-hidden transition shadow-2xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search query"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 transition cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </form>
            </div>
          )}

          {/* Main Navigation Links */}
          <div className="px-3 py-2">
            <nav className="space-y-0.5">
              {mainNavItems.map((item) => {
                const isCategoriesItem = item.id === "categories" || item.type === "megamenu";

                // ── 1. Categories Accordion Trigger ──
                if (isCategoriesItem) {
                  if (!showCategories) return null;

                  return (
                    <div key={item.id} className="pt-0.5 pb-0.5">
                      <Accordion
                        type="single"
                        defaultValue={showCategoriesExpanded ? "categories-accordion" : undefined}
                        className="border-none divide-none"
                      >
                        <AccordionItem value="categories-accordion" className="border-none py-0">
                          <AccordionTrigger className="flex items-center justify-between rounded-xl px-3 py-2.5 min-h-[44px] text-xs sm:text-sm font-bold text-slate-800 hover:bg-[var(--color-primary-light)] hover:text-[var(--color-primary)] transition-colors cursor-pointer group focus-visible:outline-2 focus-visible:outline-[var(--color-focus,#4F46E5)]">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--color-primary-light)] text-[var(--color-primary)] transition-transform duration-200 group-hover:scale-105">
                                {renderNavIcon(item.id, "h-3.5 w-3.5")}
                              </div>
                              <span>{item.label}</span>
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="pt-1 pb-1.5 pl-6 pr-2">
                            <div className="space-y-1 border-l-2 border-[var(--color-border,#E8E6DD)] pl-3">
                              {categoriesTree.length > 0 ? (
                                categoriesTree.map((cat) => {
                                  const accent = CATEGORY_ACCENT_MAP[cat.slug] || "var(--color-primary)";
                                  return (
                                    <div key={cat.id} className="space-y-0.5 py-0.5">
                                      <Link
                                        to={`/category/${cat.slug}`}
                                        onClick={onClose}
                                        className="flex items-center justify-between rounded-lg px-2 py-1.5 min-h-[38px] text-xs font-semibold text-slate-700 hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)]/50 transition-colors"
                                      >
                                        <div className="flex items-center gap-2 min-w-0">
                                          <span
                                            className="h-2 w-2 rounded-full shrink-0"
                                            style={{ backgroundColor: accent }}
                                            aria-hidden="true"
                                          />
                                          <span className="truncate">{cat.name}</span>
                                        </div>
                                        {cat.product_count !== undefined && cat.product_count > 0 && (
                                          <span className="rounded-full bg-[var(--color-bg-tertiary,#F3F2EC)] px-1.5 py-0.5 text-[10px] text-slate-500 font-bold shrink-0 ml-2">
                                            {cat.product_count}
                                          </span>
                                        )}
                                      </Link>

                                      {/* Subcategories */}
                                      {cat.children && cat.children.length > 0 && (
                                        <div className="pl-4 space-y-0.5">
                                          {cat.children.map((child) => (
                                            <Link
                                              key={child.id}
                                              to={`/category/${child.slug}`}
                                              onClick={onClose}
                                              className="flex items-center gap-1.5 rounded-md px-2 py-1 min-h-[34px] text-[11px] font-medium text-slate-500 hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)]/40 transition-colors"
                                            >
                                              <ChevronRight className="h-2.5 w-2.5 text-slate-400 shrink-0" />
                                              <span className="truncate">{child.name}</span>
                                            </Link>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })
                              ) : (
                                STATIONERY_CATEGORIES.map((cat) => (
                                  <div key={cat.slug} className="space-y-0.5 py-0.5">
                                    <Link
                                      to={`/category/${cat.slug}`}
                                      onClick={onClose}
                                      className="flex items-center justify-between rounded-lg px-2 py-1.5 min-h-[38px] text-xs font-semibold text-slate-700 hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)]/50 transition-colors"
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span
                                          className="h-2 w-2 rounded-full shrink-0"
                                          style={{ backgroundColor: cat.accent }}
                                          aria-hidden="true"
                                        />
                                        <span className="truncate">{cat.name}</span>
                                      </div>
                                    </Link>

                                    {/* Subcategories */}
                                    {cat.subcategories && cat.subcategories.length > 0 && (
                                      <div className="pl-4 space-y-0.5">
                                        {cat.subcategories.map((sub) => (
                                          <Link
                                            key={sub.slug}
                                            to={`/category/${cat.slug}?type=${sub.slug}`}
                                            onClick={onClose}
                                            className="flex items-center gap-1.5 rounded-md px-2 py-1 min-h-[34px] text-[11px] font-medium text-slate-500 hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)]/40 transition-colors"
                                          >
                                            <ChevronRight className="h-2.5 w-2.5 text-slate-400 shrink-0" />
                                            <span className="truncate">{sub.name}</span>
                                          </Link>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                ))
                              )}
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>
                    </div>
                  );
                }

                // ── 2. Dropdown with Sublinks ──
                if (item.children && item.children.length > 0) {
                  return (
                    <div key={item.id} className="pt-0.5 pb-0.5">
                      <Accordion type="single" className="border-none divide-none">
                        <AccordionItem value={`nav-${item.id}`} className="border-none py-0">
                          <AccordionTrigger className="flex items-center justify-between rounded-xl px-3 py-2.5 min-h-[44px] text-xs sm:text-sm font-bold text-slate-800 hover:bg-[var(--color-primary-light)] hover:text-[var(--color-primary)] transition-colors cursor-pointer group focus-visible:outline-2 focus-visible:outline-[var(--color-focus,#4F46E5)]">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--color-primary-light)] text-[var(--color-primary)] transition-transform duration-200 group-hover:scale-105">
                                {renderNavIcon(item.id, "h-3.5 w-3.5")}
                              </div>
                              <span>{item.label}</span>
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="pt-1 pb-1.5 pl-6 pr-2">
                            <div className="space-y-0.5 border-l-2 border-[var(--color-primary-100,#ccefe1)] pl-3">
                              {item.children.map((subItem, sIdx) => {
                                const isSubExt = subItem.link?.startsWith("http");
                                const SubComp = isSubExt ? "a" : Link;
                                const subProps = isSubExt
                                  ? { href: subItem.link, target: "_blank", rel: "noopener noreferrer" }
                                  : { to: subItem.link || "/" };

                                return (
                                  <SubComp
                                    key={sIdx}
                                    {...(subProps as any)}
                                    onClick={onClose}
                                    className="flex items-center gap-2 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)]/50 transition-colors"
                                  >
                                    {subItem.icon && renderNavIcon(subItem.icon, "h-3 w-3 text-slate-400")}
                                    <span>{subItem.label}</span>
                                  </SubComp>
                                );
                              })}
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>
                    </div>
                  );
                }

                // ── 3. Standard Direct Nav Links ──
                const isExternal = item.link?.startsWith("http");
                const LinkComp = isExternal ? "a" : Link;
                const linkProps = isExternal
                  ? { href: item.link, target: "_blank", rel: "noopener noreferrer" }
                  : { to: item.link || "/" };

                // Highlighted CTA Button style
                if (item.highlight) {
                  return (
                    <div key={item.id} className="pt-0.5 pb-0.5">
                      <LinkComp
                        {...(linkProps as any)}
                        onClick={onClose}
                        className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold bg-[var(--color-primary,#00b67a)] text-white hover:bg-[var(--color-primary-hover,#009a67)] shadow-xs transition"
                      >
                        <div className="flex items-center gap-2.5">
                          {renderNavIcon(item.id, "h-4 w-4 text-white")}
                          <span>{item.label}</span>
                        </div>
                        <ChevronRight className="h-3.5 w-3.5 text-white/80" />
                      </LinkComp>
                    </div>
                  );
                }

                return (
                  <LinkComp
                    key={item.id}
                    {...(linkProps as any)}
                    onClick={onClose}
                    className="flex items-center justify-between rounded-xl px-3 py-2.5 min-h-[44px] text-xs sm:text-sm font-bold text-slate-800 hover:bg-[var(--color-primary-light)] hover:text-[var(--color-primary)] transition-colors group focus-visible:outline-2 focus-visible:outline-[var(--color-focus,#4F46E5)]"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--color-primary-light)] text-[var(--color-primary)] transition-transform duration-200 group-hover:scale-105">
                        {renderNavIcon(item.id, "h-3.5 w-3.5")}
                      </div>
                      <span>{item.label}</span>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-[var(--color-primary)] group-hover:translate-x-0.5 transition-all" />
                  </LinkComp>
                );
              })}
            </nav>

            {/* Custom Links from mobile_drawer.custom_links */}
            {customLinks && customLinks.length > 0 && (
              <div className="pt-2 border-t border-slate-100 mt-2 space-y-0.5">
                {customLinks.map((custom, idx) => {
                  const isExternal = custom.link?.startsWith("http");
                  const Comp = isExternal ? "a" : Link;
                  const props = isExternal
                    ? { href: custom.link, target: "_blank", rel: "noopener noreferrer" }
                    : { to: custom.link || "/" };

                  return (
                    <Comp
                      key={`custom-${idx}`}
                      {...(props as any)}
                      onClick={onClose}
                      className="flex items-center justify-between rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-[var(--color-primary-light)] hover:text-[var(--color-primary)] transition-colors group"
                    >
                      <div className="flex items-center gap-2">
                        {renderNavIcon(custom.icon, "h-3.5 w-3.5 text-[var(--color-primary)]")}
                        <span>{custom.label}</span>
                      </div>
                      <ChevronRight className="h-3 w-3 text-slate-300 group-hover:text-[var(--color-primary)] transition-colors" />
                    </Comp>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Bottom User, Install App & Social Section */}
        <div className="border-t border-slate-100 bg-slate-50/70 p-3.5 sm:p-4 space-y-3 shrink-0">
          {/* Install PWA App CTA (visible when installable & not already installed) */}
          {!isInstalled && canInstall && (
            <div className="rounded-xl border border-[var(--color-primary)]/20 bg-white p-2.5 shadow-2xs space-y-2">
              <button
                type="button"
                onClick={handleInstallApp}
                className="flex w-full items-center justify-between gap-2.5 rounded-lg text-left transition hover:opacity-90 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--color-focus,#4F46E5)]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src="/icons/icon-192.svg"
                    alt=""
                    width={32}
                    height={32}
                    className="h-8 w-8 shrink-0 rounded-lg border border-slate-100"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      Install {storeInfo?.store_name || "Inkfold"} App
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">
                      Quick access &amp; offline browsing
                    </p>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--color-primary)] px-2.5 py-1.5 text-[11px] font-bold text-white shadow-2xs">
                  <Download className="h-3 w-3" aria-hidden="true" />
                  {isIos ? (showIosInstallSteps ? "Hide" : "Install") : "Install"}
                </span>
              </button>

              {showIosInstallSteps && isIos && (
                <ol className="rounded-lg bg-[var(--color-paper,#FAF9F5)] border border-[var(--color-border,#E8E6DD)] p-2.5 text-[11px] text-slate-600 space-y-1.5">
                  <li className="flex items-center gap-1.5">
                    <span>1. Tap</span>
                    <Share className="inline h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                    <span className="font-semibold text-slate-800">Share</span>
                    <span>in Safari’s toolbar.</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span>2. Select</span>
                    <PlusSquare className="inline h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                    <span className="font-semibold text-slate-800">Add to Home Screen</span>.
                  </li>
                </ol>
              )}
            </div>
          )}

          {/* User Account State (toggled via mobile_drawer.show_account) */}
          {showAccount && (
            <div>
              {isAuthInitializing ? (
                <div className="h-14 w-full rounded-xl bg-slate-200/60 animate-pulse" aria-hidden="true" />
              ) : isAuthenticated ? (
                <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white p-2.5 shadow-2xs">
                  <Link
                    to="/account"
                    onClick={onClose}
                    className="flex items-center gap-2.5 min-w-0 flex-1"
                  >
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={displayName}
                        referrerPolicy="no-referrer"
                        className="h-8 w-8 shrink-0 rounded-full object-cover ring-2 ring-[var(--color-primary)]/20"
                        onError={(e) => {
                          (e.currentTarget as HTMLElement).style.display = "none";
                          const fallback = e.currentTarget.parentElement?.querySelector(
                            ".drawer-avatar-fallback"
                          );
                          if (fallback) (fallback as HTMLElement).classList.remove("hidden");
                        }}
                      />
                    ) : (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                    <div className="drawer-avatar-fallback hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary-dark)] font-bold text-xs">
                      {getUserInitials(displayName)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {displayName}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">
                        {user?.email}
                      </p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    title={signOutLabel}
                    aria-label={signOutLabel}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition cursor-pointer shrink-0"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={onClose}
                    className="flex items-center justify-center rounded-xl bg-[var(--color-primary)] px-3 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[var(--color-primary-hover)] transition text-center"
                  >
                    {signInLabel}
                  </Link>
                  <Link
                    to="/register"
                    onClick={onClose}
                    className="flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition text-center"
                  >
                    {registerLabel}
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Social Links & Support */}
          <div className="space-y-2.5 pt-0.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] hover:bg-[#20ba59] py-2 px-3 text-xs font-bold text-white shadow-xs transition active:scale-98"
            >
              <WhatsAppBrandIcon size={16} className="fill-white" />
              <span>{whatsappSupportText}</span>
            </a>

            <div className="flex items-center justify-between pt-0.5 text-xs text-slate-500">
              <div className="flex items-center gap-1.5">
                <a
                  href={storeInfo?.social_links?.instagram ?? DEFAULT_SOCIAL_LINKS.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="flex h-6.5 w-6.5 items-center justify-center rounded-lg bg-white border border-slate-200/80 text-slate-600 hover:bg-[#E4405F] hover:text-white hover:border-[#E4405F] transition"
                >
                  <InstagramBrandIcon size={12} />
                </a>
                <a
                  href={storeInfo?.social_links?.facebook ?? DEFAULT_SOCIAL_LINKS.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="flex h-6.5 w-6.5 items-center justify-center rounded-lg bg-white border border-slate-200/80 text-slate-600 hover:bg-[#1877F2] hover:text-white hover:border-[#1877F2] transition"
                >
                  <FacebookBrandIcon size={12} />
                </a>
                <a
                  href={storeInfo?.social_links?.youtube ?? DEFAULT_SOCIAL_LINKS.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="flex h-6.5 w-6.5 items-center justify-center rounded-lg bg-white border border-slate-200/80 text-slate-600 hover:bg-[#FF0000] hover:text-white hover:border-[#FF0000] transition"
                >
                  <YoutubeBrandIcon size={12} />
                </a>
                <a
                  href={storeInfo?.social_links?.twitter ?? DEFAULT_SOCIAL_LINKS.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X"
                  className="flex h-6.5 w-6.5 items-center justify-center rounded-lg bg-white border border-slate-200/80 text-slate-600 hover:bg-black hover:text-white hover:border-black transition"
                >
                  <XBrandIcon size={11} />
                </a>
              </div>
              <span className="text-[10px] text-slate-400 font-semibold">
                {storeInfo?.store_name || "Inkfold"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Sheet>
  );
};

export default MobileDrawerMenu;
