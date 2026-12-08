import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Store,
  Palette,
  Home,
  Compass,
  Globe,
  Plug,
  Zap,
  Truck,
  ShoppingCart,
  CreditCard,
  Languages,
  Mail,
  Printer,
  Loader2,
  MessageSquare,
  Hash,
} from "lucide-react";
import { StoreInfoTab } from "./settings/StoreInfoTab";
import { BrandThemeTab } from "./settings/BrandThemeTab";
import { HomepageHeroTab } from "./settings/HomepageHeroTab";
import { NavigationTab } from "./settings/NavigationTab";
import { SEOEngineTab } from "./settings/SEOEngineTab";
import { IntegrationsTab } from "./settings/IntegrationsTab";
import { CROTab } from "./settings/CROTab";
import { ShippingTaxTab } from "./settings/ShippingTaxTab";
import { CheckoutPaymentTab } from "./settings/CheckoutPaymentTab";
import { LocalizationTab } from "./settings/LocalizationTab";
import { EmailTemplatesTab } from "./settings/EmailTemplatesTab";
import { PrintTemplatesTab } from "./settings/PrintTemplatesTab";
import { OtpMessagingTab } from "./settings/OtpMessagingTab";
import { OrderNumberingTab } from "./settings/OrderNumberingTab";
import { cn } from "@/lib/utils";

export type SettingsTab =
  | "store_info"
  | "brand_theme"
  | "homepage_config"
  | "navigation"
  | "seo_defaults"
  | "integrations"
  | "cro"
  | "shipping_tax"
  | "shipping"
  | "tax"
  | "checkout"
  | "localization"
  | "email_templates"
  | "print_templates"
  | "otp_messaging"
  | "order_numbering"
  | "reels_config";

export default function AdminSettings() {
  const [searchParams, setSearchParams] = useSearchParams();

  const tabs: { id: SettingsTab; label: string; icon: any; tag?: string }[] = [
    { id: "store_info", label: "Store Information", icon: Store },
    { id: "brand_theme", label: "Brand & Theme", icon: Palette },
    { id: "homepage_config", label: "Homepage & Hero", icon: Home },
    { id: "navigation", label: "Navigation & Layout", icon: Compass },
    { id: "seo_defaults", label: "SEO Engine", icon: Globe },
    { id: "integrations", label: "Integrations & APIs", icon: Plug },
    { id: "otp_messaging", label: "OTP & WhatsApp Providers", icon: MessageSquare },
    { id: "cro", label: "CRO & Urgency", icon: Zap },
    { id: "shipping_tax", label: "Shipping & Tax", icon: Truck },
    { id: "checkout", label: "Payments, Security & Checkout", icon: CreditCard },
    { id: "order_numbering", label: "Order IDs & Numbering", icon: Hash },
    { id: "localization", label: "Labels & Localization", icon: Languages },
    { id: "email_templates", label: "Email Templates", icon: Mail },
    { id: "print_templates", label: "Print Templates", icon: Printer },
  ];

  const validTabIds = new Set<string>(tabs.map((t) => t.id));
  const paramTab = searchParams.get("tab") || "";
  const [activeTab, setActiveTab] = useState<SettingsTab>(
    validTabIds.has(paramTab) ? (paramTab as SettingsTab) : "store_info"
  );

  useEffect(() => {
    const nextParam = searchParams.get("tab") || "";
    if (validTabIds.has(nextParam) && nextParam !== activeTab) {
      setActiveTab(nextParam as SettingsTab);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleSelectTab = (tabId: SettingsTab) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId }, { replace: true });
  };

  return (
    <div className="space-y-6">
      {/* ── 1. Page Header ── */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 tracking-tight">
            Store Settings &amp; Configuration
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage global store metadata, brand colors, third-party APIs, CRO urgency widgets, shipping zones, taxes, and email templates.
          </p>
        </div>
      </div>

      {/* ── 2. Settings Grid (Tabs on Left, Content on Right) ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Left Vertical Navigation Rail (1 col) */}
        <div className="space-y-1 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-xs h-fit sticky top-6">
          <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Configuration Tabs
          </div>
          {tabs.map((tab, idx) => {
            const Icon = tab.icon;
            const isSelected =
              activeTab === tab.id ||
              (tab.id === "shipping_tax" &&
                (activeTab === "shipping" || activeTab === "tax")) ||
              (tab.id === "homepage_config" && activeTab === "reels_config");

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-bold transition-all cursor-pointer",
                  isSelected
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isSelected ? "text-emerald-400" : "text-slate-400"
                    )}
                  />
                  <span className="truncate">{tab.label}</span>
                </div>
                <span
                  className={cn(
                    "text-[10px] font-mono px-1.5 py-0.2 rounded-md font-medium",
                    isSelected
                      ? "bg-slate-800 text-slate-300"
                      : "text-slate-400"
                  )}
                >
                  {idx + 1}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right Settings Form Body (3 cols) */}
        <div className="lg:col-span-3 space-y-6">
          {/* TAB 1: STORE INFORMATION */}
          {activeTab === "store_info" && <StoreInfoTab />}

          {/* TAB 2: BRAND & THEME (COLORS, TYPOGRAPHY, LOGOS) */}
          {activeTab === "brand_theme" && <BrandThemeTab />}

          {/* TAB 3: HOMEPAGE & HERO (EDITS homepage_config AND reels_config) */}
          {(activeTab === "homepage_config" || activeTab === "reels_config") && (
            <HomepageHeroTab />
          )}

          {/* TAB 4: NAVIGATION & LAYOUT */}
          {activeTab === "navigation" && <NavigationTab />}

          {/* TAB 5: SEO ENGINE */}
          {activeTab === "seo_defaults" && <SEOEngineTab />}

          {/* TAB 6: INTEGRATIONS & APIS */}
          {activeTab === "integrations" && <IntegrationsTab />}

          {/* TAB 7: CRO & URGENCY */}
          {activeTab === "cro" && <CROTab />}

          {/* TAB 8: SHIPPING & TAX */}
          {(activeTab === "shipping_tax" ||
            activeTab === "shipping" ||
            activeTab === "tax") && <ShippingTaxTab />}

          {/* TAB 9: CHECKOUT & PAYMENT */}
          {activeTab === "checkout" && <CheckoutPaymentTab />}

          {/* TAB 10: LABELS & LOCALIZATION */}
          {activeTab === "localization" && <LocalizationTab />}

          {/* TAB 11: EMAIL TEMPLATES */}
          {activeTab === "email_templates" && <EmailTemplatesTab />}

          {/* TAB 12: PRINT TEMPLATES */}
          {activeTab === "print_templates" && <PrintTemplatesTab />}

          {/* TAB 13: OTP & WHATSAPP PROVIDERS */}
          {activeTab === "otp_messaging" && <OtpMessagingTab />}

          {/* TAB 14: ORDER NUMBERING & CUSTOM IDS */}
          {activeTab === "order_numbering" && <OrderNumberingTab />}
        </div>
      </div>
    </div>
  );
}
