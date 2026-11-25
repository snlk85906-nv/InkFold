import React from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { AnnouncementBar } from "./AnnouncementBar";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { CartDrawer } from "./CartDrawer";
import { MobileBottomNav } from "./MobileBottomNav";
import { WhatsAppFloat } from "@/components/common/WhatsAppFloat";
import { ExitIntentPopup } from "@/components/common/ExitIntentPopup";
import { SocialProofToast } from "@/components/common/SocialProofToast";
import { FreeShippingBar } from "@/components/common/FreeShippingBar";
import { Container } from "@/components/ui/Container";
import { ScrollToTop } from "@/components/common/ScrollToTop";
import { PageTransition } from "@/components/common/PageTransition";
import { CustomScriptInjector } from "@/components/common/CustomScriptInjector";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useCart } from "@/hooks/useCart";
import type { NavigationConfig } from "@/types/storeSettings";

export interface StorefrontLayoutProps {
  children?: React.ReactNode;
}

/**
 * StorefrontLayout Component
 *
 * Primary wrapper layout for all public customer-facing storefront routes.
 *
 * ThemeProvider Note:
 * ThemeProvider is mounted at the application root in `src/main.tsx` to provide
 * global theme tokens and CSS variables across all routes, avoiding duplicate
 * provider wrapping here.
 *
 * Layout Structure:
 * - <AnnouncementBar /> (reads from homepage_config & navigation_config)
 * - <Header /> (reads from navigation_config & store_info)
 * - <main>
 *     {isCartRelatedPage && <FreeShippingBar />} (reads from cro_config)
 *     {children ?? <Outlet />}
 *   </main>
 * - <Footer /> (reads from navigation_config & store_info)
 * - <WhatsAppFloat /> (reads from cro_config & store_info)
 * - <ExitIntentPopup /> (reads from cro_config)
 * - <SocialProofToast /> (reads from cro_config)
 * - <CustomScriptInjector /> (reads from integrations)
 */
export function StorefrontLayout({ children }: StorefrontLayoutProps = {}) {
  const location = useLocation();
  const { total } = useCart();

  // Navigation settings from Supabase store_settings to control layout element visibility
  const { data: navConfig, isLoading: isNavLoading } =
    useStoreSettings<NavigationConfig>("navigation_config");

  // Prevent layout shifts: default to visible during loading, and only hide if explicitly disabled
  const showAnnouncementBar =
    !isNavLoading && navConfig ? (navConfig as any).announcement_bar?.enabled !== false : true;
  const showHeader =
    !isNavLoading && navConfig ? (navConfig as any).header?.enabled !== false : true;
  const showFooter =
    !isNavLoading && navConfig ? (navConfig as any).footer?.enabled !== false : true;

  // Determine if on cart-related pages to display the FreeShippingBar
  const isCartRelatedPage =
    location.pathname === "/cart" ||
    location.pathname.startsWith("/cart/") ||
    location.pathname === "/checkout" ||
    location.pathname.startsWith("/checkout/");

  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--color-text-primary)] selection:bg-[var(--color-primary)] selection:text-white">
      {/* Skip to Content Link (Accessibility WCAG 2.4.1) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[9999] focus:rounded-[var(--radius-card)] focus:bg-[var(--color-bg-dark)] focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-white focus:shadow-xl focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-hidden"
      >
        Skip to main content
      </a>

      {/* 0. Scroll to top on route change */}
      <ScrollToTop />

      {/* 1. Rotating Store Announcement Bar */}
      {showAnnouncementBar && <AnnouncementBar />}

      {/* 2. Full Header & Navigation System */}
      {showHeader && <Header />}

      {/* 3. Main Routed Content */}
      <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col focus:outline-hidden pb-16 lg:pb-0">
        {/* Dynamic Free Shipping Bar on cart-related pages */}
        {isCartRelatedPage && (
          <div className="border-b border-[var(--color-bg-tertiary)] bg-[var(--color-bg-secondary)]/70 py-2.5 backdrop-blur-xs shrink-0">
            <Container>
              <FreeShippingBar cartTotal={total} />
            </Container>
          </div>
        )}

        <PageTransition>
          {children ?? <Outlet />}
        </PageTransition>
      </main>

      {/* 4. Storefront Footer */}
      {showFooter && <Footer />}

      {/* 5. Floating WhatsApp Support with Pulsing Halo & Live Chat (Homepage & Product pages only) */}
      {(location.pathname === "/" ||
        location.pathname.startsWith("/products/") ||
        location.pathname.startsWith("/product/")) && <WhatsAppFloat />}

      {/* 6. Exit-Intent Discount Capture Modal */}
      <ExitIntentPopup />

      {/* 7. Live Social Proof Toast Notifications */}
      <SocialProofToast />

      {/* 8. Custom Third-Party Script Injector (Head & Body Scripts) */}
      <CustomScriptInjector />

      {/* Mini-Cart Slide-Over Drawer */}
      <CartDrawer />

      {/* 9. Mobile Fixed Bottom Navigation (PRD §7.3) */}
      <MobileBottomNav />

      {/* Global Notification Toaster */}
      <Toaster position="top-right" richColors closeButton />
    </div>
  );
}

export default StorefrontLayout;
