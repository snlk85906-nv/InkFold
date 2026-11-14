import React from "react";
import { Outlet } from "react-router-dom";
import { Toaster } from "sonner";
import { AnnouncementBar } from "./AnnouncementBar";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { CartDrawer } from "./CartDrawer";
import { WhatsAppFloat } from "@/components/common/WhatsAppFloat";
import { ExitIntentPopup } from "@/components/common/ExitIntentPopup";
import { SocialProofToast } from "@/components/common/SocialProofToast";
import { ScrollToTop } from "@/components/common/ScrollToTop";
import { CustomScriptInjector } from "@/components/common/CustomScriptInjector";

export function StorefrontLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900 selection:bg-emerald-500 selection:text-white">
      {/* Skip to Content Link (Accessibility WCAG 2.4.1) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[9999] focus:rounded-xl focus:bg-slate-900 focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-white focus:shadow-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
      >
        Skip to main content
      </a>

      {/* Custom Third-Party Script Injector (Head & Body Scripts) */}
      <CustomScriptInjector />

      {/* 0. Scroll to top on route change */}
      <ScrollToTop />

      {/* 1. Rotating Store Announcement Bar */}
      <AnnouncementBar />

      {/* 2. Full Header & Navigation System */}
      <Header />

      {/* 3. Routed Main Page Content */}
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-hidden">
        <Outlet />
      </main>


      {/* 4. Responsive 4-Column Storefront Footer */}
      <Footer />

      {/* 5. Floating WhatsApp Support with Pulsing Halo & Live Chat */}
      <WhatsAppFloat />

      {/* 6. Live Social Proof Toast Notifications */}
      <SocialProofToast />

      {/* 7. Slide-Over Mini-Cart Drawer with Free Shipping Progress */}
      <CartDrawer />

      {/* 8. Exit-Intent Discount Capture Modal */}
      <ExitIntentPopup />

      {/* 8. Notification Toaster */}
      <Toaster position="top-right" richColors closeButton />
    </div>
  );
}

export default StorefrontLayout;
