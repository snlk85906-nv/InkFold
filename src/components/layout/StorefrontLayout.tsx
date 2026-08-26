import React from "react";
import { Outlet } from "react-router-dom";
import { Toaster } from "sonner";
import { AnnouncementBar } from "./AnnouncementBar";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { CartDrawer } from "./CartDrawer";
import { WhatsAppFloat } from "@/components/cro/WhatsAppFloat";
import { ScrollToTop } from "@/components/common/ScrollToTop";

export function StorefrontLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900 selection:bg-emerald-500 selection:text-white">
      {/* 0. Scroll to top on route change */}
      <ScrollToTop />

      {/* 1. Rotating Store Announcement Bar */}
      <AnnouncementBar />

      {/* 2. Full Header & Navigation System */}
      <Header />

      {/* 3. Routed Main Page Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* 4. Responsive 4-Column Storefront Footer */}
      <Footer />

      {/* 5. Floating WhatsApp Support with Pulsing Halo & Live Chat */}
      <WhatsAppFloat />

      {/* 6. Slide-Over Mini-Cart Drawer with Free Shipping Progress */}
      <CartDrawer />

      {/* 7. Notification Toaster */}
      <Toaster position="top-right" richColors closeButton />
    </div>
  );
}

export default StorefrontLayout;
