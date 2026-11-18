import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Home, ShoppingBag, Layers, User } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { useStickyBuyBar } from "@/hooks/useStickyBuyBar";
import { cn } from "@/lib/utils";

/**
 * BottomTabBar Component
 * Mobile-first bottom navigation bar adhering strictly to MobiD.md spec:
 * - Base height: 56px (h-14) + env(safe-area-inset-bottom)
 * - 5 labels across 390px viewport next to 24px icons
 * - Tab internals: icon 24px, 3px gap, label 10px (weight 500, tracking +0.01em), active cap 2px
 * - Unread cart badge: 10px / line-height 16px sitting on 24px icon
 * - Touch targets: min 44px
 * - Automatically yields (hides) when StickyBuyBar is visible on product pages
 * - Replaced by desktop navigation above 1024px (hidden on lg:)
 */
export const BottomTabBar: React.FC = () => {
  const location = useLocation();
  const { itemCount, openCart } = useCart();
  const { isAuthenticated } = useAuth();
  const { visible: isStickyBarVisible } = useStickyBuyBar();

  // If sticky buy bar is visible on product page, hide bottom tab bar so they do not collide
  if (isStickyBarVisible) {
    return null;
  }

  const isCurrent = (path: string) => {
    if (path === "/" && location.pathname === "/") return true;
    if (path !== "/" && location.pathname.startsWith(path)) return true;
    return false;
  };

  const navItems = [
    {
      label: "Home",
      to: "/",
      icon: Home,
      isActive: isCurrent("/"),
    },
    {
      label: "Shop",
      to: "/products",
      icon: ShoppingBag,
      isActive: isCurrent("/products"),
    },
    {
      label: "Categories",
      to: "/categories",
      icon: Layers,
      isActive: isCurrent("/categories"),
    },
    {
      label: "Account",
      to: isAuthenticated ? "/account" : "/login",
      icon: User,
      isActive: isCurrent("/account") || isCurrent("/login"),
    },
  ];

  return (
    <nav
      aria-label="Bottom Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/80 bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom,0px)] shadow-[0_-2px_10px_rgba(0,0,0,0.04)]"
    >
      <div className="flex h-14 w-full items-stretch justify-around">
        {navItems.slice(0, 4).map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              to={item.to}
              aria-label={item.label}
              className={cn(
                "relative flex flex-1 flex-col items-center justify-center min-h-[44px] min-w-[44px] transition-colors select-none",
                item.isActive
                  ? "text-[var(--color-primary)] font-semibold"
                  : "text-slate-500 hover:text-slate-800"
              )}
            >
              {/* Active Indicator Cap (2px) */}
              {item.isActive && (
                <span className="absolute top-0 h-[2px] w-8 rounded-full bg-[var(--color-primary)] transition-all" />
              )}

              {/* Icon 24px */}
              <Icon className="h-6 w-6 shrink-0 transition-transform active:scale-90" />

              {/* Optical 3px gap to label 10px */}
              <span className="mt-[3px] text-[10px] leading-none font-medium tracking-[0.01em]">
                {item.label}
              </span>
            </Link>
          );
        })}

        {/* 5th Tab: Cart with badge count sitting on 24px icon */}
        <button
          type="button"
          onClick={openCart}
          aria-label={`Shopping Cart with ${itemCount} items`}
          className="relative flex flex-1 flex-col items-center justify-center min-h-[44px] min-w-[44px] text-slate-500 hover:text-slate-800 transition-colors select-none cursor-pointer"
        >
          <div className="relative">
            <ShoppingBag className="h-6 w-6 shrink-0 transition-transform active:scale-90" />
            {itemCount > 0 && (
              <span className="absolute -top-1 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-primary)] px-1 text-[10px] leading-[16px] font-bold text-white shadow-xs">
                {itemCount > 99 ? "99+" : itemCount}
              </span>
            )}
          </div>
          <span className="mt-[3px] text-[10px] leading-none font-medium tracking-[0.01em]">
            Cart
          </span>
        </button>
      </div>
    </nav>
  );
};

export default BottomTabBar;
