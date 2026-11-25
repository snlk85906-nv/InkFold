import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Home, LayoutGrid, Search, ShoppingBag, User } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

/**
 * MobileBottomNav Component
 *
 * PRD §7.3: Fixed bottom navigation bar for mobile viewports (< 1024px).
 * Height: 56px (h-14) with safe-area bottom inset.
 * 5 touch targets: Home, Shop, Search, Cart (with live badge), Account.
 * All touch targets meet WCAG AA minimum >= 44x44px.
 */
export const MobileBottomNav: React.FC = () => {
  const location = useLocation();
  const { itemCount, openCart } = useCart();
  const { isAuthenticated } = useAuth();

  const pathname = location.pathname;

  const isHomeActive = pathname === "/";
  const isShopActive = pathname === "/products" || pathname.startsWith("/products/") || pathname.startsWith("/category/");
  const isSearchActive = pathname === "/search";
  const isAccountActive = pathname.startsWith("/account") || pathname.startsWith("/auth") || pathname === "/login" || pathname === "/register";

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[var(--color-border,#E8E6DD)] lg:hidden shadow-[0_-2px_10px_rgba(0,0,0,0.05)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-14 items-center px-1">
        {/* 1. Home */}
        <Link
          to="/"
          aria-label="Home"
          className={cn(
            "flex flex-col items-center justify-center min-h-[44px] min-w-[44px] py-1 transition-colors rounded-lg",
            "focus-visible:ring-2 focus-visible:ring-[var(--color-focus,#4F46E5)] focus-visible:outline-hidden",
            isHomeActive
              ? "text-[var(--color-primary,#4F46E5)] font-bold"
              : "text-[var(--color-text-muted,#78716C)] hover:text-[var(--color-text,#1B1B33)]"
          )}
        >
          <Home className="h-5 w-5" aria-hidden="true" />
          <span className="text-[10px] tracking-tight mt-0.5">Home</span>
        </Link>

        {/* 2. Shop */}
        <Link
          to="/products"
          aria-label="Shop Catalog"
          className={cn(
            "flex flex-col items-center justify-center min-h-[44px] min-w-[44px] py-1 transition-colors rounded-lg",
            "focus-visible:ring-2 focus-visible:ring-[var(--color-focus,#4F46E5)] focus-visible:outline-hidden",
            isShopActive
              ? "text-[var(--color-primary,#4F46E5)] font-bold"
              : "text-[var(--color-text-muted,#78716C)] hover:text-[var(--color-text,#1B1B33)]"
          )}
        >
          <LayoutGrid className="h-5 w-5" aria-hidden="true" />
          <span className="text-[10px] tracking-tight mt-0.5">Shop</span>
        </Link>

        {/* 3. Search */}
        <Link
          to="/search"
          aria-label="Search Catalog"
          className={cn(
            "flex flex-col items-center justify-center min-h-[44px] min-w-[44px] py-1 transition-colors rounded-lg",
            "focus-visible:ring-2 focus-visible:ring-[var(--color-focus,#4F46E5)] focus-visible:outline-hidden",
            isSearchActive
              ? "text-[var(--color-primary,#4F46E5)] font-bold"
              : "text-[var(--color-text-muted,#78716C)] hover:text-[var(--color-text,#1B1B33)]"
          )}
        >
          <Search className="h-5 w-5" aria-hidden="true" />
          <span className="text-[10px] tracking-tight mt-0.5">Search</span>
        </Link>

        {/* 4. Cart (Live Badge & Drawer Open) */}
        <button
          type="button"
          onClick={openCart}
          aria-label={`Open shopping cart with ${itemCount} items`}
          className={cn(
            "relative flex flex-col items-center justify-center min-h-[44px] min-w-[44px] py-1 transition-colors rounded-lg cursor-pointer",
            "focus-visible:ring-2 focus-visible:ring-[var(--color-focus,#4F46E5)] focus-visible:outline-hidden",
            "text-[var(--color-text-muted,#78716C)] hover:text-[var(--color-text,#1B1B33)]"
          )}
        >
          <div className="relative">
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            {itemCount > 0 && (
              <span
                className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] rounded-full bg-[var(--color-sale,#E11D48)] text-white text-[10px] font-bold flex items-center justify-center px-1 shadow-xs"
                aria-hidden="true"
              >
                {itemCount > 99 ? "99+" : itemCount}
              </span>
            )}
          </div>
          <span className="text-[10px] tracking-tight mt-0.5">Cart</span>
        </button>

        {/* 5. Account */}
        <Link
          to={isAuthenticated ? "/account" : "/login"}
          aria-label={isAuthenticated ? "My Account" : "Sign In"}
          className={cn(
            "flex flex-col items-center justify-center min-h-[44px] min-w-[44px] py-1 transition-colors rounded-lg",
            "focus-visible:ring-2 focus-visible:ring-[var(--color-focus,#4F46E5)] focus-visible:outline-hidden",
            isAccountActive
              ? "text-[var(--color-primary,#4F46E5)] font-bold"
              : "text-[var(--color-text-muted,#78716C)] hover:text-[var(--color-text,#1B1B33)]"
          )}
        >
          <User className="h-5 w-5" aria-hidden="true" />
          <span className="text-[10px] tracking-tight mt-0.5">
            {isAuthenticated ? "Account" : "Sign In"}
          </span>
        </Link>
      </div>
    </nav>
  );
};

export default MobileBottomNav;
