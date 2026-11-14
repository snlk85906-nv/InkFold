import React, { useState, useEffect, useRef, useMemo } from "react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useUpdateStoreSetting } from "@/hooks/useAdminSettings";
import type { LocalizationConfig } from "@/types/storeSettings";
import { DEFAULT_LOCALIZATION_CONFIG } from "@/config/defaultStoreSettings";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Languages,
  Search,
  Save,
  Loader2,
  RotateCcw,
  Clock,
  Calendar,
  Globe2,
  Compass,
  ShoppingBag,
  ShoppingCart,
  ShieldCheck,
  AlertOctagon,
  Sparkles,
  Check,
  Plus,
  X,
} from "lucide-react";

type LabelCategory = "all" | "navigation" | "product" | "cart" | "search" | "trust" | "errors";

const CATEGORY_MAP: Record<string, LabelCategory> = {
  // Navigation
  nav_home: "navigation",
  nav_shop: "navigation",
  nav_categories: "navigation",
  nav_about: "navigation",
  nav_contact: "navigation",
  nav_track_order: "navigation",
  mobile_menu_title: "navigation",
  footer_copyright: "navigation",
  footer_newsletter_title: "navigation",
  footer_newsletter_subtitle: "navigation",
  footer_newsletter_cta: "navigation",

  // Product
  add_to_cart: "product",
  buy_now: "product",
  out_of_stock: "product",
  sale_badge: "product",
  new_badge: "product",
  bestseller_badge: "product",
  free_shipping_badge: "product",
  reviews_tab: "product",
  description_tab: "product",
  specifications_tab: "product",
  related_products: "product",
  price_from: "product",
  price_was: "product",
  discount_off: "product",
  inclusive_tax: "product",
  sku_label: "product",
  quantity_label: "product",
  size_label: "product",
  color_label: "product",

  // Cart & Checkout
  cart_title: "cart",
  empty_cart: "cart",
  empty_cart_cta: "cart",
  cart_subtotal: "cart",
  cart_shipping: "cart",
  cart_tax: "cart",
  cart_total: "cart",
  proceed_checkout: "cart",
  order_summary: "cart",
  shipping_address: "cart",
  payment_method: "cart",
  place_order: "cart",
  cod_label: "cart",
  online_payment_label: "cart",
  applying_coupon: "cart",
  coupon_applied: "cart",
  coupon_invalid: "cart",
  coupon_placeholder: "cart",

  // Search
  search_placeholder: "search",
  search_no_results: "search",
  filter_title: "search",
  filter_price_range: "search",
  filter_category: "search",
  filter_clear_all: "search",
  sort_by: "search",
  sort_newest: "search",
  sort_price_low: "search",
  sort_price_high: "search",
  sort_popular: "search",
  showing_results: "search",

  // Trust & Urgency
  viewers_text: "trust",
  sold_recently: "trust",
  low_stock: "trust",
  free_ship_progress: "trust",
  free_ship_achieved: "trust",
  exit_popup_title: "trust",
  exit_popup_subtitle: "trust",
  exit_popup_cta: "trust",

  // Errors & Alerts
  error_404_title: "errors",
  error_404_text: "errors",
  error_generic: "errors",
  loading_text: "errors",
  added_to_cart: "errors",
  removed_from_cart: "errors",
  wishlist_added: "errors",
};

const AVAILABLE_LANGUAGES = [
  { code: "en", name: "English" },
  { code: "hi", name: "Hindi (हिन्दी)" },
  { code: "mr", name: "Marathi (मराठी)" },
  { code: "ta", name: "Tamil (தமிழ்)" },
  { code: "te", name: "Telugu (తెలుగు)" },
  { code: "bn", name: "Bengali (বাংলা)" },
  { code: "gu", name: "Gujarati (ગુજરાતી)" },
  { code: "kn", name: "Kannada (ಕನ್ನಡ)" },
];

export function LocalizationTab() {
  const { data: dbLoc, isLoading } =
    useStoreSettings<LocalizationConfig>("localization_config");
  const updateSettingMutation = useUpdateStoreSetting("localization_config");

  const [localization, setLocalization] = useState<LocalizationConfig>(() => ({
    ...DEFAULT_LOCALIZATION_CONFIG,
    ...(dbLoc || {}),
    supported_languages: Array.isArray(dbLoc?.supported_languages)
      ? dbLoc.supported_languages
      : DEFAULT_LOCALIZATION_CONFIG.supported_languages,
    labels: {
      ...DEFAULT_LOCALIZATION_CONFIG.labels,
      ...(dbLoc?.labels || {}),
    },
  }));

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<LabelCategory>("all");
  const [isSaving, setIsSaving] = useState(false);

  const prevLocRef = useRef<string | null>(null);

  useEffect(() => {
    if (dbLoc) {
      const serialized = JSON.stringify(dbLoc);
      if (prevLocRef.current !== serialized) {
        prevLocRef.current = serialized;
        setLocalization({
          ...DEFAULT_LOCALIZATION_CONFIG,
          ...dbLoc,
          supported_languages: Array.isArray(dbLoc.supported_languages)
            ? dbLoc.supported_languages
            : DEFAULT_LOCALIZATION_CONFIG.supported_languages,
          labels: {
            ...DEFAULT_LOCALIZATION_CONFIG.labels,
            ...(dbLoc.labels || {}),
          },
        });
      }
    }
  }, [dbLoc]);

  const handleLabelChange = (key: string, value: string) => {
    setLocalization((prev) => ({
      ...prev,
      labels: {
        ...prev.labels,
        [key]: value,
      },
    }));
  };

  const handleResetToDefault = (key: string) => {
    const defaultValue = (DEFAULT_LOCALIZATION_CONFIG.labels as Record<string, string>)[key] || "";
    handleLabelChange(key, defaultValue);
    toast.info(`Reset "${key}" to original default`);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateSettingMutation.mutateAsync(localization);
      toast.success("Labels & localization dictionary saved successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save labels");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleSupportedLanguage = (langCode: string) => {
    setLocalization((prev) => {
      const current = prev.supported_languages || ["en"];
      const hasLang = current.includes(langCode);
      if (hasLang && current.length === 1) {
        toast.warning("At least one supported language must remain active.");
        return prev;
      }
      return {
        ...prev,
        supported_languages: hasLang
          ? current.filter((l) => l !== langCode)
          : [...current, langCode],
      };
    });
  };

  const labelEntries = useMemo(() => {
    const labels = localization.labels || {};
    return Object.entries(labels);
  }, [localization.labels]);

  const filteredLabels = useMemo(() => {
    return labelEntries.filter(([key, val]) => {
      const stringVal = String(val || "");
      const matchesSearch =
        key.toLowerCase().includes(searchQuery.toLowerCase()) ||
        stringVal.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      if (selectedCategory === "all") return true;
      const category = CATEGORY_MAP[key] || "product";
      return category === selectedCategory;
    });
  }, [labelEntries, searchQuery, selectedCategory]);

  const categoryCounts = useMemo(() => {
    const counts: Record<LabelCategory, number> = {
      all: labelEntries.length,
      navigation: 0,
      product: 0,
      cart: 0,
      search: 0,
      trust: 0,
      errors: 0,
    };
    labelEntries.forEach(([key]) => {
      const cat = CATEGORY_MAP[key] || "product";
      if (counts[cat] !== undefined) {
        counts[cat]++;
      }
    });
    return counts;
  }, [labelEntries]);

  if (isLoading) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="text-xs text-slate-500 font-medium">Loading localization settings...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── Tab Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-base font-bold font-heading text-slate-900 flex items-center gap-2">
            <Languages className="h-5 w-5 text-emerald-600" />
            Labels, Localization &amp; Formats
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure default language, regional date/time formats, and customize every storefront string across categories.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving || updateSettingMutation.isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-700/20 hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
        >
          {isSaving || updateSettingMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              <span>Save Localization</span>
            </>
          )}
        </button>
      </div>

      {/* ── 1. Regional Languages, Timezone, and Date Formats ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
        <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
          Language &amp; Regional Formatting
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {/* Default Language */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Default Storefront Language
            </label>
            <select
              value={localization.default_language}
              onChange={(e) =>
                setLocalization((prev) => ({
                  ...prev,
                  default_language: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            >
              {AVAILABLE_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name} ({lang.code})
                </option>
              ))}
            </select>
          </div>

          {/* Date Format */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Date Display Format
            </label>
            <select
              value={localization.date_format}
              onChange={(e) =>
                setLocalization((prev) => ({
                  ...prev,
                  date_format: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            >
              <option value="DD MMM YYYY">DD MMM YYYY (e.g. 14 Nov 2026)</option>
              <option value="DD/MM/YYYY">DD/MM/YYYY (e.g. 14/11/2026)</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY (e.g. 11/14/2026)</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD (ISO standard)</option>
            </select>
          </div>

          {/* Time Format & Timezone */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Time Format
              </label>
              <select
                value={localization.time_format}
                onChange={(e) =>
                  setLocalization((prev) => ({
                    ...prev,
                    time_format: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
              >
                <option value="12h">12-Hour (AM/PM)</option>
                <option value="24h">24-Hour (Military)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Store Timezone
              </label>
              <select
                value={localization.timezone}
                onChange={(e) =>
                  setLocalization((prev) => ({
                    ...prev,
                    timezone: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
              >
                <option value="Asia/Kolkata">IST (UTC+5:30)</option>
                <option value="UTC">UTC (00:00)</option>
                <option value="Asia/Dubai">GST (UTC+4:00)</option>
                <option value="Asia/Singapore">SGT (UTC+8:00)</option>
                <option value="Europe/London">GMT / BST</option>
                <option value="America/New_York">EST / EDT</option>
              </select>
            </div>
          </div>
        </div>

        {/* Supported Languages Multi-Select Badges */}
        <div className="pt-2 border-t border-slate-100">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
            Supported Languages for Customers
          </label>
          <div className="flex flex-wrap gap-2">
            {AVAILABLE_LANGUAGES.map((lang) => {
              const isSupported = (localization.supported_languages || []).includes(lang.code);
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => toggleSupportedLanguage(lang.code)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer",
                    isSupported
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold shadow-xs"
                      : "bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200"
                  )}
                >
                  {isSupported ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Plus className="h-3.5 w-3.5 text-slate-400" />
                  )}
                  <span>{lang.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── 2. Labels Dictionary Editor ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Interactive Storefront Labels Dictionary
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Search, group, customize, or reset any button label, header text, badge, or error alert.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">
              Showing {filteredLabels.length} of {labelEntries.length} keys
            </span>
          </div>
        </div>

        {/* Category Filters & Search Bar */}
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-3">
            {[
              { id: "all", label: "All Strings", count: categoryCounts.all, icon: Globe2 },
              { id: "navigation", label: "Navigation", count: categoryCounts.navigation, icon: Compass },
              { id: "product", label: "Product & PDP", count: categoryCounts.product, icon: ShoppingBag },
              { id: "cart", label: "Cart & Checkout", count: categoryCounts.cart, icon: ShoppingCart },
              { id: "search", label: "Search & Filters", count: categoryCounts.search, icon: Search },
              { id: "trust", label: "Trust & CRO", count: categoryCounts.trust, icon: ShieldCheck },
              { id: "errors", label: "Errors & Status", count: categoryCounts.errors, icon: AlertOctagon },
            ].map((cat) => {
              const Icon = cat.icon;
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id as LabelCategory)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer",
                    isActive
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  <Icon className={cn("h-3.5 w-3.5", isActive ? "text-emerald-400" : "text-slate-400")} />
                  <span>{cat.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.2 text-[10px]",
                      isActive ? "bg-slate-800 text-slate-200" : "bg-slate-200 text-slate-600"
                    )}
                  >
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search keys or translated copy (e.g. 'Add to Cart', 'free_shipping', 'discount')..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-10 py-2.5 text-xs font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:border-emerald-500 focus:outline-hidden"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Labels Grid */}
        {filteredLabels.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
            <Search className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-xs font-semibold text-slate-600 mt-2">No matching labels found</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Try adjusting your search query or selecting a different category filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredLabels.map(([key, value]) => {
              const stringVal = String(value || "");
              const defaultValue =
                (DEFAULT_LOCALIZATION_CONFIG.labels as Record<string, string>)[key] || "";
              const isModified = stringVal !== defaultValue;
              const hasToken = stringVal.includes("{");

              return (
                <div
                  key={key}
                  className={cn(
                    "flex flex-col justify-between gap-2 p-3.5 rounded-xl border transition",
                    isModified
                      ? "border-emerald-200 bg-emerald-50/20 shadow-2xs"
                      : "border-slate-200/80 bg-slate-50/40 hover:border-slate-300"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-slate-700 truncate" title={key}>
                      {key}
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {hasToken && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                          {`Token`}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleResetToDefault(key)}
                        disabled={!isModified}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold transition cursor-pointer",
                          isModified
                            ? "text-slate-600 hover:text-emerald-700 hover:bg-emerald-100/50"
                            : "text-slate-300 cursor-not-allowed"
                        )}
                        title={isModified ? `Reset to "${defaultValue}"` : "Already default"}
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Reset</span>
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={stringVal}
                    onChange={(e) => handleLabelChange(key, e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default LocalizationTab;
