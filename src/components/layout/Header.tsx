import React, { useState, useEffect, useRef, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Menu,
  ChevronDown,
  ChevronRight,
  ShoppingBag,
  User,
  Heart,
} from "lucide-react";
import { MegaMenu } from "./MegaMenu";
import { MobileDrawerMenu } from "./MobileDrawerMenu";
import { SearchBar } from "./SearchBar";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useLabel } from "@/hooks/useLabel";
import type { NavigationConfig, StoreInfo } from "@/types/storeSettings";
import { BrandLogo } from "@/components/common/BrandLogo";
import { DEFAULT_NAV_LINKS } from "@/config/constants";
import { cn } from "@/lib/utils";
import { getUserInitials } from "@/lib/avatar";

type MainNavItem = NavigationConfig["header"]["main_nav"][number];

export const Header: React.FC = () => {
  const { data: navConfig, isLoading: isNavLoading } =
    useStoreSettings<NavigationConfig>("navigation_config");
  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");

  const navHome = useLabel("nav_home");
  const navShop = useLabel("nav_shop");
  const navCategories = useLabel("nav_categories");
  const navAbout = useLabel("nav_about");
  const navContact = useLabel("nav_contact");
  const navTrackOrder = useLabel("nav_track_order");
  const searchPlaceholder = useLabel("search_placeholder");

  const [isScrolled, setIsScrolled] = useState(false);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const menuTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const location = useLocation();

  const { itemCount, openCart } = useCart();
  const { isAuthenticated, avatarUrl, displayName, isAuthInitializing } = useAuth();

  // Navigation settings & flags from Supabase store_settings
  const headerConfig = navConfig?.header;
  const layout = headerConfig?.layout || "standard";
  const isSticky = headerConfig?.sticky !== false;
  const transparentOnHero = Boolean(headerConfig?.transparent_on_hero);
  const isHomepage = location.pathname === "/";
  const isTransparent = transparentOnHero && isHomepage && !isScrolled;

  const showSearch = headerConfig?.show_search !== false;
  const showWishlist = Boolean(headerConfig?.show_wishlist);
  const showCartCount = headerConfig?.show_cart_count !== false;
  const topBar = headerConfig?.top_bar;
  const showTopBar = Boolean(topBar?.enabled);

  // Scroll listener to toggle sticky shrink & transparent-on-hero transition
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Close menus on route changes
  useEffect(() => {
    setActiveMenuId(null);
    setIsMobileMenuOpen(false);
    setIsSearchExpanded(false);
  }, [location.pathname]);

  // Menu hover handlers with debounce delay for dropdowns & megamenus
  const handleMenuMouseEnter = (id: string) => {
    if (menuTimeoutRef.current) {
      clearTimeout(menuTimeoutRef.current);
      menuTimeoutRef.current = null;
    }
    setActiveMenuId(id);
  };

  const handleMenuMouseLeave = () => {
    menuTimeoutRef.current = setTimeout(() => {
      setActiveMenuId(null);
    }, 200);
  };

  const isCurrentRoute = (path?: string) => {
    if (!path) return false;
    if (path === "/" && location.pathname === "/") return true;
    if (path !== "/" && location.pathname.startsWith(path)) return true;
    return false;
  };

  // Compile dynamic navigation links with fallback to hardcoded defaults (Tier 2)
  const mainNavItems = useMemo<MainNavItem[]>(() => {
    const rawItems = navConfig?.header?.main_nav;
    const items = (Array.isArray(rawItems) && rawItems.length > 0)
      ? rawItems
      : isNavLoading
      ? []
      : DEFAULT_NAV_LINKS;

    return [...items]
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((item) => {
        let label = item.label;
        if (item.id === "home" && (!label || label === "Home")) label = navHome || "Home";
        else if (item.id === "shop" && (!label || label === "Shop" || label === "Shop All")) label = navShop || "Shop All";
        else if (item.id === "categories" && (!label || label === "Categories")) label = navCategories || "Categories";
        else if (item.id === "about" && (!label || label === "About" || label === "About Us")) label = navAbout || "About Us";
        else if (item.id === "contact" && (!label || label === "Contact" || label === "Contact Us")) label = navContact || "Contact";
        else if (item.id === "track" && (!label || label === "Track Order" || label === "Track")) label = navTrackOrder || "Track Order";
        return {
          ...item,
          label: label || item.id,
          type: item.type || (item.children && item.children.length > 0 ? "dropdown" : "link"),
        };
      });
  }, [navConfig?.header?.main_nav, isNavLoading, navHome, navShop, navCategories, navAbout, navContact, navTrackOrder]);

  // ─── RENDER NAV ITEM (LINK / DROPDOWN / MEGAMENU) ───────────────
  const renderNavItem = (item: MainNavItem) => {
    const isExternal = item.link?.startsWith("http");
    const LinkComponent = isExternal ? "a" : Link;
    const linkProps = isExternal
      ? { href: item.link, target: "_blank", rel: "noopener noreferrer" }
      : { to: item.link || "/" };

    // 1. Highlighted CTA Button
    if (item.highlight) {
      return (
        <LinkComponent
          key={item.id}
          {...(linkProps as any)}
          className="inline-flex items-center justify-center rounded-[var(--radius-button)] px-3.5 py-1.5 text-xs sm:text-sm font-bold bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)] shadow-xs transition-all active:scale-95 whitespace-nowrap"
        >
          {item.label}
        </LinkComponent>
      );
    }

    // 2. Dropdown Menu with Children
    if (item.type === "dropdown") {
      const isDropdownOpen = activeMenuId === item.id;
      return (
        <div
          key={item.id}
          className="relative shrink-0"
          onMouseEnter={() => handleMenuMouseEnter(item.id)}
          onMouseLeave={handleMenuMouseLeave}
        >
          <button
            type="button"
            onClick={() => setActiveMenuId((prev) => (prev === item.id ? null : item.id))}
            aria-expanded={isDropdownOpen}
            aria-haspopup="true"
            className={cn(
              "flex items-center gap-1 rounded-lg px-3 py-1.5 transition whitespace-nowrap text-xs sm:text-sm font-semibold cursor-pointer",
              isTransparent
                ? isDropdownOpen
                  ? "text-white font-bold bg-white/20"
                  : "text-white/90 hover:text-white hover:bg-white/10"
                : isDropdownOpen || isCurrentRoute(item.link)
                ? "text-[var(--color-primary)] font-bold bg-[var(--color-bg-secondary)]"
                : "text-slate-700 hover:text-[var(--color-primary)] hover:bg-[var(--color-bg-secondary)]"
            )}
          >
            <span>{item.label}</span>
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 transition-transform duration-200",
                isDropdownOpen && "rotate-180 text-[var(--color-primary)]"
              )}
            />
          </button>

          {isDropdownOpen && item.children && item.children.length > 0 && (
            <div
              role="menu"
              className="absolute left-0 top-full mt-1.5 w-60 rounded-2xl border border-slate-200/90 bg-white/98 backdrop-blur-xl shadow-xl p-2 z-50 animate-dropdown-enter"
            >
              {item.children.map((child, cIdx) => {
                const isChildExternal = child.link?.startsWith("http");
                const ChildComp = isChildExternal ? "a" : Link;
                const childProps = isChildExternal
                  ? { href: child.link, target: "_blank", rel: "noopener noreferrer" }
                  : { to: child.link || "#" };

                return (
                  <ChildComp
                    key={cIdx}
                    {...(childProps as any)}
                    onClick={() => setActiveMenuId(null)}
                    className="group flex items-start gap-2.5 rounded-xl px-3 py-2 text-xs hover:bg-[var(--color-bg-secondary)] transition-colors"
                  >
                    {child.image_url ? (
                      <img
                        src={child.image_url}
                        alt={child.label}
                        className="h-8 w-8 rounded-lg object-cover shrink-0"
                      />
                    ) : child.icon ? (
                      <span className="shrink-0 text-[var(--color-text-muted)] group-hover:text-[var(--color-primary)] mt-0.5">
                        {child.icon}
                      </span>
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] transition-colors">
                        {child.label}
                      </div>
                      {child.description && (
                        <div className="text-[11px] text-[var(--color-text-secondary)] line-clamp-1 mt-0.5">
                          {child.description}
                        </div>
                      )}
                    </div>
                  </ChildComp>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    // 3. Mega Menu with Children, Descriptions, Images
    if (item.type === "megamenu") {
      const isMegaOpen = activeMenuId === item.id;
      const hasCustomChildren = item.children && item.children.length > 0;

      return (
        <div
          key={item.id}
          className="shrink-0"
          onMouseEnter={() => handleMenuMouseEnter(item.id)}
          onMouseLeave={handleMenuMouseLeave}
        >
          <button
            type="button"
            onClick={() => setActiveMenuId((prev) => (prev === item.id ? null : item.id))}
            aria-expanded={isMegaOpen}
            aria-haspopup="true"
            className={cn(
              "flex items-center gap-1 rounded-lg px-3 py-1.5 transition whitespace-nowrap text-xs sm:text-sm font-semibold cursor-pointer",
              isTransparent
                ? isMegaOpen
                  ? "text-white font-bold bg-white/20"
                  : "text-white/90 hover:text-white hover:bg-white/10"
                : isMegaOpen || isCurrentRoute(item.link)
                ? "text-[var(--color-primary)] font-bold bg-[var(--color-bg-secondary)]"
                : "text-slate-700 hover:text-[var(--color-primary)] hover:bg-[var(--color-bg-secondary)]"
            )}
          >
            <span>{item.label}</span>
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 transition-transform duration-200",
                isMegaOpen && "rotate-180 text-[var(--color-primary)]"
              )}
            />
          </button>

          {/* If custom children specified, render custom megamenu grid; otherwise Category tree MegaMenu */}
          {hasCustomChildren ? (
            isMegaOpen && (
              <div
                role="region"
                aria-label={`${item.label} Mega Menu`}
                className="absolute left-1/2 top-full mt-1.5 w-[800px] xl:w-[860px] max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200/80 bg-white/98 backdrop-blur-xl shadow-2xl z-50 overflow-hidden before:absolute before:-top-3 before:left-0 before:right-0 before:h-3 before:content-[''] animate-megamenu-enter"
              >
                <div className="flex items-center justify-between border-b border-[var(--color-border-light)] bg-[var(--color-bg-secondary)]/70 px-6 py-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
                    <span className="h-2 w-2 rounded-full bg-[var(--color-primary)]" />
                    <span>{item.label}</span>
                  </div>
                  {item.link && (
                    <Link
                      to={item.link}
                      onClick={() => setActiveMenuId(null)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:underline"
                    >
                      <span>View All</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {item.children!.map((child, cIdx) => {
                      const isChildExt = child.link?.startsWith("http");
                      const ChildComp = isChildExt ? "a" : Link;
                      const childProps = isChildExt
                        ? { href: child.link, target: "_blank", rel: "noopener noreferrer" }
                        : { to: child.link || "#" };
                      return (
                        <ChildComp
                          key={cIdx}
                          {...(childProps as any)}
                          onClick={() => setActiveMenuId(null)}
                          className="group flex flex-col rounded-[var(--radius-card)] border border-[var(--color-border-light)] p-3 hover:border-slate-200 hover:bg-[var(--color-bg-secondary)]/80 hover:shadow-xs transition-all"
                        >
                          {child.image_url && (
                            <div className="relative mb-2.5 h-24 w-full overflow-hidden rounded-[var(--radius-button)] bg-[var(--color-bg-tertiary)]">
                              <img
                                src={child.image_url}
                                alt={child.label}
                                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                loading="lazy"
                              />
                            </div>
                          )}
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-[var(--color-primary)] transition-colors">
                              {child.label}
                            </span>
                            <ChevronRight className="h-3 w-3 text-[var(--color-text-muted)] group-hover:text-[var(--color-primary)] group-hover:translate-x-0.5 transition-all" />
                          </div>
                          {child.description && (
                            <p className="mt-1 text-[11px] text-[var(--color-text-secondary)] line-clamp-2 leading-relaxed">
                              {child.description}
                            </p>
                          )}
                        </ChildComp>
                      );
                    })}
                  </div>
                </div>
              </div>
            )
          ) : (
            <MegaMenu
              isOpen={isMegaOpen}
              onClose={() => setActiveMenuId(null)}
            />
          )}
        </div>
      );
    }

    // 4. Default Simple Link
    return (
      <LinkComponent
        key={item.id}
        {...(linkProps as any)}
        className={cn(
          "rounded-lg px-3 py-1.5 transition whitespace-nowrap text-xs sm:text-sm font-semibold",
          isTransparent
            ? isCurrentRoute(item.link)
              ? "text-white font-bold bg-white/20"
              : "text-white/90 hover:text-white hover:bg-white/10"
            : isCurrentRoute(item.link)
            ? "text-[var(--color-primary)] font-bold bg-[var(--color-bg-secondary)]"
            : "text-slate-700 hover:text-[var(--color-primary)] hover:bg-[var(--color-bg-secondary)]"
        )}
      >
        {item.label}
      </LinkComponent>
    );
  };

  // ─── RENDER ACTIONS: SEARCH, WISHLIST, ACCOUNT, CART ──────────
  const renderActions = (options?: { hideSearch?: boolean }) => (
    <>
      {/* Search Bar Component */}
      {!options?.hideSearch && showSearch && (
        <SearchBar onExpandedChange={setIsSearchExpanded} placeholder={searchPlaceholder} />
      )}

      {/* Wishlist Action Icon */}
      {showWishlist && (
        <Link
          to="/account"
          title="Wishlist"
          aria-label="Wishlist"
          className={cn(
            "flex h-8 w-8 xs:h-9 xs:w-9 items-center justify-center rounded-full transition-colors",
            isTransparent
              ? "text-white/90 hover:bg-white/10 hover:text-white"
              : "text-slate-700 hover:bg-[var(--color-bg-tertiary)] hover:text-[var(--color-primary)] focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
          )}
        >
          <Heart className="h-4 w-4 xs:h-4.5 xs:w-4.5 sm:h-5 sm:w-5" />
        </Link>
      )}

      {/* User / Account Icon or Google Profile Picture (Gated by isAuthInitializing to prevent FOUC) */}
      {isAuthInitializing ? (
        <div
          className="h-8 w-8 xs:h-9 xs:w-9 rounded-full bg-slate-200/60 animate-pulse shrink-0"
          aria-hidden="true"
        />
      ) : isAuthenticated ? (
        <Link
          to="/account"
          title={`Account: ${displayName}`}
          className={cn(
            "group relative flex h-8 w-8 xs:h-9 xs:w-9 items-center justify-center rounded-full transition-colors",
            isTransparent
              ? "text-white/90 hover:bg-white/10 hover:text-white"
              : "text-slate-700 hover:bg-[var(--color-bg-tertiary)] hover:text-[var(--color-primary)] focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
          )}
          aria-label="My Account"
        >
          {avatarUrl ? (
            <div className="relative h-7 w-7 xs:h-8 xs:w-8 shrink-0">
              <img
                src={avatarUrl}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="h-full w-full rounded-full object-cover ring-2 ring-[var(--color-primary)]/30 group-hover:ring-[var(--color-primary)] transition-all shadow-2xs"
                onError={(e) => {
                  (e.currentTarget as HTMLElement).style.display = "none";
                  const fallback = e.currentTarget.parentElement?.querySelector(".header-avatar-fallback");
                  if (fallback) (fallback as HTMLElement).classList.remove("hidden");
                }}
              />
              <div className="header-avatar-fallback hidden absolute inset-0 flex items-center justify-center rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary-dark)] font-bold text-[11px]">
                {getUserInitials(displayName)}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-[var(--color-primary)] ring-2 ring-white" />
            </div>
          ) : (
            <div className="relative">
              <User className={cn("h-4 w-4 xs:h-4.5 xs:w-4.5 sm:h-5 sm:w-5", isTransparent ? "text-white" : "text-[var(--color-primary)]")} />
              <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-[var(--color-primary)] ring-2 ring-white" />
            </div>
          )}
        </Link>
      ) : (
        <div className="flex items-center">
          <Link
            to="/login"
            className={cn(
              "hidden sm:inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition whitespace-nowrap focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]",
              isTransparent
                ? "text-white hover:bg-white/15"
                : "text-slate-700 hover:bg-[var(--color-bg-tertiary)] hover:text-slate-900"
            )}
          >
            <User className="h-3.5 w-3.5" />
            <span>Sign In</span>
          </Link>
          <Link
            to="/login"
            aria-label="Sign In to your account"
            className={cn(
              "sm:hidden flex h-8 w-8 xs:h-9 xs:w-9 items-center justify-center rounded-full focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]",
              isTransparent
                ? "text-white hover:bg-white/10"
                : "text-slate-600 hover:bg-[var(--color-bg-tertiary)]"
            )}
          >
            <User className="h-4 w-4" />
          </Link>
        </div>
      )}

      {/* Shopping Cart Button with Dynamic Badge */}
      <button
        type="button"
        onClick={openCart}
        aria-label={`Shopping Cart with ${itemCount} items`}
        className={cn(
          "relative flex h-8 w-8 xs:h-9 xs:w-9 items-center justify-center rounded-full transition-colors cursor-pointer",
          isTransparent
            ? "text-white/90 hover:bg-white/10 hover:text-white"
            : "text-slate-700 hover:bg-[var(--color-bg-tertiary)] hover:text-slate-900 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
        )}
      >
        <ShoppingBag className="h-4 w-4 xs:h-4.5 xs:w-4.5 sm:h-5 sm:w-5" />
        {showCartCount && itemCount > 0 && (
          <span className="absolute top-0.5 right-0.5 sm:top-0 sm:right-0 flex h-3.5 min-w-3.5 sm:h-4 sm:min-w-4 items-center justify-center rounded-[var(--radius-badge)] bg-[var(--color-primary)] px-0.5 sm:px-1 text-[8px] sm:text-[10px] font-black text-white shadow-xs animate-in zoom-in-50 duration-150">
            {itemCount > 99 ? "99+" : itemCount}
          </span>
        )}
      </button>
    </>
  );

  return (
    <>
      {/* ─── TOP BAR (OPTIONAL FROM CONFIG) ─── */}
      {showTopBar && (
        <div className="w-full bg-[var(--color-bg-dark)] text-slate-300 text-xs py-1.5 px-4 border-b border-slate-800 transition-colors">
          <div className="container-custom px-2 xs:px-3 sm:px-4 md:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 truncate text-slate-300 text-xs">
              {topBar?.left_text ? (
                <span>{topBar.left_text}</span>
              ) : storeInfo?.contact_phone ? (
                <div className="flex items-center gap-3">
                  <span>Call: {storeInfo.contact_phone}</span>
                  {storeInfo.business_hours && (
                    <span className="hidden sm:inline text-[var(--color-text-muted)]">({storeInfo.business_hours})</span>
                  )}
                </div>
              ) : null}
            </div>

            {topBar?.right_links && topBar.right_links.length > 0 && (
              <div className="flex items-center gap-3 shrink-0">
                {topBar.right_links.map((link, idx) => {
                  const isExternal = link.link.startsWith("http");
                  const LinkComponent = isExternal ? "a" : Link;
                  const linkProps = isExternal
                    ? { href: link.link, target: "_blank", rel: "noopener noreferrer" }
                    : { to: link.link };
                  return (
                    <React.Fragment key={idx}>
                      {idx > 0 && <span className="text-slate-600">|</span>}
                      <LinkComponent
                        {...(linkProps as any)}
                        className="hover:text-white transition-colors text-xs font-medium"
                      >
                        {link.label}
                      </LinkComponent>
                    </React.Fragment>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── MAIN HEADER CONTAINER ─── */}
      <header
        className={cn(
          "w-full transition-all duration-300 ease-in-out relative",
          isSticky ? "sticky top-0 z-50" : "z-40",
          isTransparent
            ? "bg-transparent border-b border-transparent text-white"
            : "border-b border-[var(--color-border-light)]/90 bg-white/95 backdrop-blur-md text-[var(--color-text-primary)]",
          isScrolled
            ? "py-2 shadow-sm"
            : layout === "minimal"
            ? "py-2 shadow-2xs"
            : "py-3.5 shadow-2xs"
        )}
      >
        {/* ─── 1. STANDARD LAYOUT ─── */}
        {layout === "standard" && (
          <div className="container-custom px-2 xs:px-3 sm:px-4 md:px-6 flex items-center justify-between gap-1 sm:gap-4">
            {/* LEFT: Mobile Menu Toggle & Brand Logo */}
            <div className="flex items-center gap-1 xs:gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(true)}
                aria-label="Open mobile navigation menu"
                className={cn(
                  "lg:hidden flex h-8 w-8 xs:h-9 xs:w-9 items-center justify-center rounded-lg xs:rounded-xl transition-colors",
                  isTransparent
                    ? "text-white hover:bg-white/10"
                    : "text-slate-700 hover:bg-[var(--color-bg-tertiary)] hover:text-slate-900"
                )}
              >
                <Menu className="h-4 w-4 xs:h-5 xs:w-5" />
              </button>

              <Link
                to="/"
                className="shrink-0 group hover:opacity-95 transition-opacity"
                aria-label="Home"
              >
                <BrandLogo variant={isTransparent ? "white" : "full"} />
              </Link>
            </div>

            {/* CENTER: Main Desktop Navigation */}
            <nav
              aria-label="Main Navigation"
              className="relative hidden lg:flex items-center gap-1 xl:gap-2 text-sm font-semibold"
            >
              {!isSearchExpanded &&
                (isNavLoading && !navConfig ? (
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-16 bg-slate-200/70 rounded-lg animate-pulse" />
                    <div className="h-7 w-20 bg-slate-200/70 rounded-lg animate-pulse" />
                    <div className="h-7 w-24 bg-slate-200/70 rounded-lg animate-pulse" />
                    <div className="h-7 w-16 bg-slate-200/70 rounded-lg animate-pulse" />
                  </div>
                ) : (
                  mainNavItems.map(renderNavItem)
                ))}
            </nav>

            {/* RIGHT: Actions */}
            <div className="flex items-center gap-0.5 xs:gap-1 sm:gap-2 shrink-0">
              {renderActions()}
            </div>
          </div>
        )}

        {/* ─── 2. CENTERED LAYOUT (LOGO CENTERED, NAV BELOW) ─── */}
        {layout === "centered" && (
          <div className="container-custom px-2 xs:px-3 sm:px-4 md:px-6">
            {/* Top Row: Utilities, Center Logo, Actions */}
            <div className="flex items-center justify-between gap-2 sm:gap-4 pb-2">
              <div className="flex items-center gap-2 shrink-0 flex-1 lg:flex-initial">
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(true)}
                  aria-label="Open mobile navigation menu"
                  className={cn(
                    "lg:hidden flex h-8 w-8 xs:h-9 xs:w-9 items-center justify-center rounded-lg transition-colors",
                    isTransparent ? "text-white hover:bg-white/10" : "text-slate-700 hover:bg-[var(--color-bg-tertiary)]"
                  )}
                >
                  <Menu className="h-4 w-4 xs:h-5 xs:w-5" />
                </button>

                <div className="hidden lg:block w-48">
                  {showSearch && (
                    <SearchBar onExpandedChange={setIsSearchExpanded} placeholder={searchPlaceholder} />
                  )}
                </div>
              </div>

              {/* Centered Logo */}
              <div className="flex justify-center flex-1 shrink-0 py-0.5">
                <Link
                  to="/"
                  className="shrink-0 group hover:opacity-95 transition-opacity"
                  aria-label="Home"
                >
                  <BrandLogo variant={isTransparent ? "white" : "full"} />
                </Link>
              </div>

              {/* Right Actions */}
              <div className="flex items-center justify-end gap-0.5 xs:gap-1 sm:gap-2 shrink-0 flex-1 lg:flex-initial">
                <div className="lg:hidden">
                  {showSearch && (
                    <SearchBar onExpandedChange={setIsSearchExpanded} placeholder={searchPlaceholder} />
                  )}
                </div>
                {renderActions({ hideSearch: true })}
              </div>
            </div>

            {/* Bottom Row (Desktop): Centered Nav Items */}
            <nav
              aria-label="Main Navigation"
              className="relative hidden lg:flex items-center justify-center gap-1 xl:gap-2 text-sm font-semibold pt-2 border-t border-slate-100/70"
            >
              {mainNavItems.map(renderNavItem)}
            </nav>
          </div>
        )}

        {/* ─── 3. MINIMAL LAYOUT (SIMPLIFIED & COMPACT) ─── */}
        {layout === "minimal" && (
          <div className="container-custom px-2 xs:px-3 sm:px-4 md:px-6 flex items-center justify-between gap-2 sm:gap-4">
            {/* Left: Mobile Toggle & Logo */}
            <div className="flex items-center gap-1 xs:gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(true)}
                aria-label="Open mobile navigation menu"
                className={cn(
                  "lg:hidden flex h-8 w-8 xs:h-9 xs:w-9 items-center justify-center rounded-lg transition-colors",
                  isTransparent ? "text-white hover:bg-white/10" : "text-slate-700 hover:bg-[var(--color-bg-tertiary)]"
                )}
              >
                <Menu className="h-4 w-4 xs:h-5 xs:w-5" />
              </button>

              <Link
                to="/"
                className="shrink-0 group hover:opacity-95 transition-opacity"
                aria-label="Home"
              >
                <BrandLogo variant={isTransparent ? "white" : "full"} />
              </Link>
            </div>

            {/* Center: Simplified Nav */}
            <nav
              aria-label="Main Navigation"
              className="relative hidden lg:flex items-center gap-1 text-sm font-semibold"
            >
              {!isSearchExpanded && mainNavItems.slice(0, 4).map(renderNavItem)}
            </nav>

            {/* Right: Actions */}
            <div className="flex items-center gap-0.5 xs:gap-1 sm:gap-2 shrink-0">
              {renderActions()}
            </div>
          </div>
        )}
      </header>

      {/* Mobile Drawer Menu Slide-Over */}
      <MobileDrawerMenu
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />
    </>
  );
};

export default Header;
