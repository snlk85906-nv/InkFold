import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Menu,
  ChevronDown,
  ShoppingBag,
  User,
  Plus,
  Flame,
} from "lucide-react";
import { MegaMenu } from "./MegaMenu";
import { MobileDrawerMenu } from "./MobileDrawerMenu";
import { SearchBar } from "./SearchBar";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useLabel } from "@/hooks/useLabel";
import type { NavigationConfig } from "@/types/storeSettings";
import { BrandLogo } from "@/components/common/BrandLogo";
import { cn } from "@/lib/utils";
import { getUserInitials } from "@/lib/avatar";

export const Header: React.FC = () => {
  const { data: navConfig } = useStoreSettings<NavigationConfig>("navigation_config");
  const navHome = useLabel("nav_home");
  const navShop = useLabel("nav_shop");
  const navCategories = useLabel("nav_categories");
  const navAbout = useLabel("nav_about");
  const navContact = useLabel("nav_contact");
  const navTrackOrder = useLabel("nav_track_order");
  const searchPlaceholder = useLabel("search_placeholder");
  const bestsellerBadge = useLabel("bestseller_badge");

  const [isScrolled, setIsScrolled] = useState(false);
  const [isMegaMenuOpen, setIsMegaMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const megaMenuTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const location = useLocation();

  const { itemCount, openCart } = useCart();
  const { isAuthenticated, profile, user, avatarUrl, displayName } = useAuth();

  // Scroll listener to shrink header on scroll
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Close menus on route changes
  useEffect(() => {
    setIsMegaMenuOpen(false);
    setIsMobileMenuOpen(false);
    setIsSearchExpanded(false);
  }, [location.pathname]);

  // MegaMenu hover handlers with debounce delay
  const handleCategoriesMouseEnter = () => {
    if (megaMenuTimeoutRef.current) {
      clearTimeout(megaMenuTimeoutRef.current);
      megaMenuTimeoutRef.current = null;
    }
    setIsMegaMenuOpen(true);
  };

  const handleCategoriesMouseLeave = () => {
    megaMenuTimeoutRef.current = setTimeout(() => {
      setIsMegaMenuOpen(false);
    }, 200);
  };

  const isCurrentRoute = (path: string) => {
    if (path === "/" && location.pathname === "/") return true;
    if (path !== "/" && location.pathname.startsWith(path)) return true;
    return false;
  };

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-50 w-full border-b border-slate-100/90 bg-white/95 backdrop-blur-md transition-all duration-300 ease-in-out",
          isScrolled ? "py-2 shadow-sm" : "py-3.5 shadow-2xs"
        )}
      >
        <div className="container-custom px-2 xs:px-3 sm:px-4 md:px-6 flex items-center justify-between gap-1 sm:gap-4">
          {/* ─── LEFT: MOBILE MENU TRIGGER & BRAND LOGO ─── */}
          <div className="flex items-center gap-1 xs:gap-2 sm:gap-3 shrink-0">
            {/* Mobile Hamburger Toggle */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open mobile navigation menu"
              className="lg:hidden flex h-8 w-8 xs:h-9 xs:w-9 items-center justify-center rounded-lg xs:rounded-xl text-slate-700 hover:bg-slate-100 hover:text-slate-900 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 transition-colors"
            >
              <Menu className="h-4 w-4 xs:h-5 xs:w-5" />
            </button>

            {/* Dynamic Admin-Driven Brand Logo */}
            <Link
              to="/"
              className="shrink-0 group hover:opacity-95 transition-opacity"
              aria-label="Home"
            >
              <BrandLogo />
            </Link>
          </div>

          {/* ─── CENTER (DESKTOP): NAVIGATION LINKS ─── */}
          <nav
            aria-label="Main Navigation"
            className="hidden lg:flex items-center gap-1 xl:gap-2 text-sm font-semibold text-slate-700"
          >
            {(navConfig?.header?.main_nav && navConfig.header.main_nav.length > 0
              ? navConfig.header.main_nav.map((item) => {
                  let label = item.label;
                  if (item.id === "home" && (!label || label === "Home")) label = navHome;
                  else if (item.id === "shop" && (!label || label === "Shop" || label === "Shop All")) label = navShop;
                  else if (item.id === "about" && (!label || label === "About" || label === "About Us")) label = navAbout;
                  else if (item.id === "contact" && (!label || label === "Contact" || label === "Contact Us")) label = navContact;
                  else if (item.id === "track" && (!label || label === "Track Order" || label === "Track")) label = navTrackOrder;
                  return { ...item, label };
                })
              : [
                  { id: "home", label: navHome, link: "/", highlight: false },
                  { id: "shop", label: navShop, link: "/products", highlight: false },
                  { id: "about", label: navAbout, link: "/about", highlight: false },
                  { id: "contact", label: navContact, link: "/contact", highlight: false },
                  { id: "track", label: navTrackOrder, link: "/track", highlight: true },
                ]
            ).map((item) => (
              <Link
                key={item.id}
                to={item.link}
                className={cn(
                  "rounded-lg px-3 py-1.5 transition whitespace-nowrap hover:text-emerald-600 hover:bg-slate-50",
                  item.highlight
                    ? "bg-emerald-600 text-white font-bold hover:bg-emerald-700 hover:text-white shadow-xs"
                    : isCurrentRoute(item.link)
                    ? "text-emerald-600 font-bold"
                    : "text-slate-700"
                )}
              >
                {item.label}
              </Link>
            ))}

            {/* Categories with Mega Menu Hover & Click Trigger */}
            <div
              className="relative shrink-0"
              onMouseEnter={handleCategoriesMouseEnter}
              onMouseLeave={handleCategoriesMouseLeave}
            >
              <button
                type="button"
                onClick={() => setIsMegaMenuOpen((prev) => !prev)}
                aria-expanded={isMegaMenuOpen}
                aria-haspopup="true"
                className={cn(
                  "flex items-center gap-1 rounded-lg px-3 py-1.5 transition whitespace-nowrap hover:text-emerald-600 hover:bg-slate-50 cursor-pointer",
                  isMegaMenuOpen || location.pathname.startsWith("/category")
                    ? "text-emerald-600 font-bold bg-slate-50"
                    : "text-slate-700"
                )}
              >
                <span>{navCategories}</span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 transition-transform duration-200",
                    isMegaMenuOpen && "rotate-180 text-emerald-600"
                  )}
                />
              </button>

              {/* Desktop Mega Menu Flyout */}
              <MegaMenu
                isOpen={isMegaMenuOpen}
                onClose={() => setIsMegaMenuOpen(false)}
              />
            </div>

            {/* Hide Best Sellers and Contact when desktop search bar is expanded */}
            {!isSearchExpanded && (
              <>
                <Link
                  to="/products?sort=best_selling"
                  className={cn(
                    "flex items-center gap-1 rounded-lg px-3 py-1.5 transition whitespace-nowrap hover:text-emerald-600 hover:bg-slate-50",
                    location.search.includes("best_selling")
                      ? "text-emerald-600 font-bold"
                      : "text-slate-700"
                  )}
                >
                  <Flame className="h-3.5 w-3.5 text-amber-500" />
                  <span>{bestsellerBadge}</span>
                </Link>

                <Link
                  to="/contact"
                  className={cn(
                    "rounded-lg px-3 py-1.5 transition whitespace-nowrap hover:text-emerald-600 hover:bg-slate-50",
                    isCurrentRoute("/contact") ? "text-emerald-600 font-bold" : "text-slate-700"
                  )}
                >
                  {navContact}
                </Link>
              </>
            )}
          </nav>

          {/* ─── RIGHT: SEARCH, ACCOUNT, CART ACTIONS ─── */}
          <div className="flex items-center gap-0.5 xs:gap-1 sm:gap-2 shrink-0">
            {/* Search Bar Component (Expandable inline on desktop / modal on mobile) */}
            <SearchBar onExpandedChange={setIsSearchExpanded} placeholder={searchPlaceholder} />

            {/* User / Account Icon or Google Profile Picture */}
            {isAuthenticated ? (
              <Link
                to="/account"
                title={`Account: ${displayName}`}
                className="group relative flex h-8 w-8 xs:h-9 xs:w-9 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 hover:text-emerald-600 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 transition-colors"
                aria-label="My Account"
              >
                {avatarUrl ? (
                  <div className="relative h-7 w-7 xs:h-8 xs:w-8 shrink-0">
                    <img
                      src={avatarUrl}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full rounded-full object-cover ring-2 ring-emerald-500/30 group-hover:ring-emerald-500 transition-all shadow-2xs"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = "none";
                        const fallback = e.currentTarget.parentElement?.querySelector(".header-avatar-fallback");
                        if (fallback) (fallback as HTMLElement).classList.remove("hidden");
                      }}
                    />
                    <div className="header-avatar-fallback hidden absolute inset-0 flex items-center justify-center rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                      {getUserInitials(displayName)}
                    </div>
                    <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white" />
                  </div>
                ) : (
                  <div className="relative">
                    <User className="h-4 w-4 xs:h-4.5 xs:w-4.5 sm:h-5 sm:w-5 text-emerald-600" />
                    <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-emerald-500 ring-2 ring-white" />
                  </div>
                )}
              </Link>
            ) : (
              <div className="flex items-center">
                <Link
                  to="/login"
                  className="hidden sm:inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 hover:text-slate-900 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 transition whitespace-nowrap"
                >
                  <User className="h-3.5 w-3.5" />
                  <span>Sign In</span>
                </Link>
                <Link
                  to="/login"
                  aria-label="Sign In to your account"
                  className="sm:hidden flex h-8 w-8 xs:h-9 xs:w-9 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500"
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
              className="relative flex h-8 w-8 xs:h-9 xs:w-9 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 hover:text-slate-900 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 transition-colors cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4 xs:h-4.5 xs:w-4.5 sm:h-5 sm:w-5" />
              {itemCount > 0 && (
                <span className="absolute top-0.5 right-0.5 sm:top-0 sm:right-0 flex h-3.5 min-w-3.5 sm:h-4 sm:min-w-4 items-center justify-center rounded-full bg-emerald-600 px-0.5 sm:px-1 text-[8px] sm:text-[10px] font-black text-white shadow-xs animate-in zoom-in-50 duration-150">
                  {itemCount > 99 ? "99+" : itemCount}
                </span>
              )}
            </button>

          </div>
        </div>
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
