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
} from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/Accordion";
import { useAuth } from "@/hooks/useAuth";
import { useCategoryTree } from "@/hooks/useCategories";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useLabel } from "@/hooks/useLabel";
import type { NavigationConfig, StoreInfo } from "@/types/storeSettings";
import { SUPPORT_INFO, SOCIAL_LINKS } from "@/config/constants";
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
  const { isAuthenticated, user, avatarUrl, displayName, signOut } = useAuth();
  const { categoriesTree } = useCategoryTree();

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

  // Compile main nav items matching Header.tsx hierarchy and labels
  const mainNavItems = useMemo<MainNavItem[]>(() => {
    const rawItems = navConfig?.header?.main_nav;
    if (!isNavLoading && Array.isArray(rawItems) && rawItems.length > 0) {
      return [...rawItems]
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
    }

    // Hardcoded fallback matching Header.tsx
    return [
      { id: "home", label: navHome || "Home", link: "/", type: "link", highlight: false, order: 1 },
      { id: "shop", label: navShop || "Shop All", link: "/products", type: "link", highlight: false, order: 2 },
      { id: "categories", label: navCategories || "Categories", link: "/products", type: "megamenu", highlight: false, order: 3 },
      { id: "about", label: navAbout || "About Us", link: "/about", type: "link", highlight: false, order: 4 },
      { id: "contact", label: navContact || "Contact", link: "/contact", type: "link", highlight: false, order: 5 },
      { id: "track", label: navTrackOrder || "Track Order", link: "/track", type: "link", highlight: true, order: 6 },
    ];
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

  // WhatsApp click destination
  const whatsappUrl = storeInfo?.whatsapp_number
    ? `https://wa.me/${storeInfo.whatsapp_number.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
        storeInfo.whatsapp_prefilled_message || "Hi! I need help with my order"
      )}`
    : SUPPORT_INFO.whatsappUrl;

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      side="left"
      size="md"
      className="p-0 flex flex-col bg-white"
      showCloseButton={true}
      title={<BrandLogo variant="full" />}
      aria-label={menuTitle}
    >
      <div className="flex flex-col h-full justify-between overflow-hidden">
        {/* Top Search & Nav Section */}
        <div className="flex-1 overflow-y-auto">
          {/* Dynamic Search Toggle */}
          {showSearch && (
            <div className="px-5 pt-3 pb-2 border-b border-[var(--color-border-default,#e2e8f0)]">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted,#94a3b8)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full rounded-xl border border-[var(--color-border-default,#e2e8f0)] bg-[var(--color-bg-secondary,#f8fafc)] py-2 pl-9 pr-8 text-xs font-medium text-[var(--color-text-primary,#0f172a)] placeholder:text-[var(--color-text-muted,#94a3b8)] focus:border-[var(--color-primary,#00b67a)] focus:bg-white focus:outline-none transition shadow-2xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search query"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--color-text-muted,#94a3b8)] hover:text-[var(--color-text-primary,#0f172a)] transition cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </form>
            </div>
          )}

          {/* Main Navigation Links */}
          <div className="px-5 py-4 divide-y divide-[var(--color-border-default,#e2e8f0)]">
            <nav className="py-2 space-y-1">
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
                          <AccordionTrigger className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-[var(--color-text-primary,#0f172a)] hover:bg-[var(--color-primary-light,#e6f7f0)] hover:text-[var(--color-primary,#00b67a)] transition cursor-pointer">
                            <div className="flex items-center gap-3">
                              {renderNavIcon(
                                item.id,
                                "h-4 w-4 text-[var(--color-primary,#00b67a)]"
                              )}
                              <span>{item.label}</span>
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="pt-1 pb-2 pl-4">
                            <div className="space-y-1 border-l-2 border-[var(--color-primary-100,#ccefe1)] pl-3">
                              {categoriesTree.length > 0 ? (
                                categoriesTree.map((cat) => (
                                  <div key={cat.id} className="space-y-1 py-1">
                                    <Link
                                      to={`/category/${cat.slug}`}
                                      onClick={onClose}
                                      className="flex items-center justify-between text-xs font-bold text-[var(--color-text-primary,#0f172a)] hover:text-[var(--color-primary,#00b67a)] py-1 transition"
                                    >
                                      <span>{cat.name}</span>
                                      {cat.product_count !== undefined && cat.product_count > 0 && (
                                        <span className="rounded-full bg-[var(--color-bg-tertiary,#f1f5f9)] px-1.5 py-0.5 text-[10px] text-[var(--color-text-secondary,#64748b)] font-semibold">
                                          {cat.product_count}
                                        </span>
                                      )}
                                    </Link>

                                    {/* Subcategories */}
                                    {cat.children && cat.children.length > 0 && (
                                      <div className="pl-2 space-y-0.5">
                                        {cat.children.map((child) => (
                                          <Link
                                            key={child.id}
                                            to={`/category/${child.slug}`}
                                            onClick={onClose}
                                            className="flex items-center gap-1.5 py-0.5 text-[11px] font-medium text-[var(--color-text-secondary,#64748b)] hover:text-[var(--color-primary,#00b67a)] transition"
                                          >
                                            <ChevronRight className="h-2.5 w-2.5 text-[var(--color-text-muted,#94a3b8)]" />
                                            <span>{child.name}</span>
                                          </Link>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                ))
                              ) : (
                                <div className="space-y-2 py-1">
                                  <Link
                                    to="/category/cervical-devices"
                                    onClick={onClose}
                                    className="block text-xs font-semibold text-[var(--color-text-primary,#0f172a)] hover:text-[var(--color-primary,#00b67a)]"
                                  >
                                    Cervical Devices
                                  </Link>
                                  <Link
                                    to="/category/posture-correctors"
                                    onClick={onClose}
                                    className="block text-xs font-semibold text-[var(--color-text-primary,#0f172a)] hover:text-[var(--color-primary,#00b67a)]"
                                  >
                                    Posture Correctors
                                  </Link>
                                  <Link
                                    to="/category/massage-tools"
                                    onClick={onClose}
                                    className="block text-xs font-semibold text-[var(--color-text-primary,#0f172a)] hover:text-[var(--color-primary,#00b67a)]"
                                  >
                                    Massage & Recovery
                                  </Link>
                                </div>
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
                          <AccordionTrigger className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-[var(--color-text-primary,#0f172a)] hover:bg-[var(--color-primary-light,#e6f7f0)] hover:text-[var(--color-primary,#00b67a)] transition cursor-pointer">
                            <div className="flex items-center gap-3">
                              {renderNavIcon(
                                item.id,
                                "h-4 w-4 text-[var(--color-primary,#00b67a)]"
                              )}
                              <span>{item.label}</span>
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="pt-1 pb-2 pl-4">
                            <div className="space-y-1 border-l-2 border-[var(--color-primary-100,#ccefe1)] pl-3">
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
                                    className="flex items-center gap-2 py-1 text-xs font-semibold text-[var(--color-text-primary,#0f172a)] hover:text-[var(--color-primary,#00b67a)] transition"
                                  >
                                    {subItem.icon && renderNavIcon(subItem.icon, "h-3 w-3 text-[var(--color-text-muted,#94a3b8)]")}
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
                    <div key={item.id} className="pt-1 pb-1">
                      <LinkComp
                        {...(linkProps as any)}
                        onClick={onClose}
                        className="flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold bg-[var(--color-primary,#00b67a)] text-white hover:bg-[var(--color-primary-hover,#009a67)] shadow-xs transition"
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
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-[var(--color-text-primary,#0f172a)] hover:bg-[var(--color-primary-light,#e6f7f0)] hover:text-[var(--color-primary,#00b67a)] transition"
                  >
                    {renderNavIcon(item.id, "h-4 w-4 text-[var(--color-primary,#00b67a)]")}
                    <span>{item.label}</span>
                  </LinkComp>
                );
              })}
            </nav>

            {/* Custom Links from mobile_drawer.custom_links */}
            {customLinks && customLinks.length > 0 && (
              <div className="py-2.5 space-y-1">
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
                      className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-[var(--color-text-secondary,#64748b)] hover:bg-[var(--color-primary-light,#e6f7f0)] hover:text-[var(--color-primary,#00b67a)] transition"
                    >
                      {renderNavIcon(
                        custom.icon,
                        "h-4 w-4 text-[var(--color-primary,#00b67a)]"
                      )}
                      <span>{custom.label}</span>
                    </Comp>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Bottom User & Social Section */}
        <div className="border-t border-[var(--color-border-default,#e2e8f0)] bg-[var(--color-bg-secondary,#f8fafc)] p-5 space-y-4">
          {/* User Account State (toggled via mobile_drawer.show_account) */}
          {showAccount && (
            <div>
              {isAuthenticated ? (
                <div className="flex items-center justify-between rounded-xl border border-[var(--color-border-default,#e2e8f0)] bg-white p-3 shadow-xs">
                  <Link
                    to="/account"
                    onClick={onClose}
                    className="flex items-center gap-2.5 min-w-0"
                  >
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={displayName}
                        referrerPolicy="no-referrer"
                        className="h-8 w-8 shrink-0 rounded-full object-cover ring-2 ring-[var(--color-primary,#00b67a)]/20"
                        onError={(e) => {
                          (e.currentTarget as HTMLElement).style.display = "none";
                          const fallback = e.currentTarget.parentElement?.querySelector(
                            ".drawer-avatar-fallback"
                          );
                          if (fallback) (fallback as HTMLElement).classList.remove("hidden");
                        }}
                      />
                    ) : (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-100,#ccefe1)] text-[var(--color-primary-dark,#008a5c)]">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                    <div className="drawer-avatar-fallback hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-100,#ccefe1)] text-[var(--color-primary-dark,#008a5c)] font-bold text-xs">
                      {getUserInitials(displayName)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[var(--color-text-primary,#0f172a)] truncate">
                        {displayName}
                      </p>
                      <p className="text-[10px] text-[var(--color-text-muted,#94a3b8)] truncate">
                        {user?.email}
                      </p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    title={signOutLabel}
                    className="p-1.5 text-[var(--color-text-muted,#94a3b8)] hover:text-[var(--color-danger)] rounded-[var(--radius-button)] hover:bg-[var(--color-bg-secondary)] transition cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={onClose}
                    className="btn btn-primary rounded-[var(--radius-button)] w-full py-2.5 text-xs font-bold text-center"
                  >
                    {signInLabel}
                  </Link>
                  <Link
                    to="/register"
                    onClick={onClose}
                    className="btn btn-outline rounded-[var(--radius-button)] w-full py-2.5 text-xs font-bold text-center"
                  >
                    {registerLabel}
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Social Links & Support */}
          <div className="space-y-3 pt-1">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-[var(--radius-card)] bg-[#25D366] py-2.5 px-4 text-xs font-bold text-white shadow-sm hover:opacity-95 transition"
            >
              <WhatsAppBrandIcon size={18} className="fill-white" />
              <span>{whatsappSupportText}</span>
            </a>

            <div className="flex items-center justify-between pt-1 text-xs text-[var(--color-text-secondary,#64748b)]">
              <div className="flex items-center gap-2">
                <a
                  href={storeInfo?.social_links?.instagram || SOCIAL_LINKS.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-button)] bg-[var(--color-bg-tertiary)] text-[var(--color-text-secondary)] hover:bg-[#E4405F] hover:text-white transition"
                >
                  <InstagramBrandIcon size={14} />
                </a>
                <a
                  href={storeInfo?.social_links?.facebook || SOCIAL_LINKS.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-button)] bg-[var(--color-bg-tertiary)] text-[var(--color-text-secondary)] hover:bg-[#1877F2] hover:text-white transition"
                >
                  <FacebookBrandIcon size={14} />
                </a>
                <a
                  href={storeInfo?.social_links?.youtube || SOCIAL_LINKS.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-button)] bg-[var(--color-bg-tertiary)] text-[var(--color-text-secondary)] hover:bg-[#FF0000] hover:text-white transition"
                >
                  <YoutubeBrandIcon size={14} />
                </a>
                <a
                  href={storeInfo?.social_links?.twitter || SOCIAL_LINKS.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X"
                  className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-button)] bg-[var(--color-bg-tertiary)] text-[var(--color-text-secondary)] hover:bg-black hover:text-white transition"
                >
                  <XBrandIcon size={12} />
                </a>
              </div>
              <span className="text-[11px] text-[var(--color-text-muted,#94a3b8)] font-semibold">
                {storeInfo?.store_name || "CervicalPro"} v2.0
              </span>
            </div>
          </div>
        </div>
      </div>
    </Sheet>
  );
};

export default MobileDrawerMenu;
