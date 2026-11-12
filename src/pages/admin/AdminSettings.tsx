import React, { useState, useEffect } from "react";
import {
  Store,
  Home,
  Truck,
  Receipt,
  ShoppingCart,
  Zap,
  Share2,
  Globe,
  Plug,
  Save,
  Loader2,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Image as ImageIcon,
  CheckCircle2,
  HelpCircle,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
  Film,
  Instagram,
  ArrowUp,
  ArrowDown,
  Edit3,
  X,
  Check,
  Play,
  Video,
  Palette,
  Compass,
  Languages,
} from "lucide-react";
import { BrandThemeTab } from "./settings/BrandThemeTab";
import { NavigationTab } from "./settings/NavigationTab";
import { LocalizationTab } from "./settings/LocalizationTab";
import {
  useAllAdminSettings,
  useUpdateStoreSetting,
  mergeAdminSettings,
  type AllAdminSettings,
  type AnnouncementItem,
  type ReelItem,
} from "@/hooks/useAdminSettings";
import { useProducts } from "@/hooks/useProducts";
import { shopifySync } from "@/integrations";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type SettingsTab =
  | "store_info"
  | "brand_theme"
  | "homepage_config"
  | "reels_config"
  | "navigation"
  | "shipping"
  | "tax"
  | "checkout"
  | "cro"
  | "social_links"
  | "seo_defaults"
  | "integrations"
  | "localization";

export default function AdminSettings() {
  const { data: initialSettings, isLoading } = useAllAdminSettings();
  const { data: productsData } = useProducts({ limit: 100 });
  const products = productsData?.products || [];

  const updateSettingMutation = useUpdateStoreSetting();

  const [activeTab, setActiveTab] = useState<SettingsTab>("store_info");
  const [formData, setFormData] = useState<AllAdminSettings | null>(null);
  const [isSyncingShopify, setIsSyncingShopify] = useState(false);

  // Password masking state for integrations
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});

  // Reel management modal state
  const [editingReel, setEditingReel] = useState<ReelItem | null>(null);
  const [isEditingReelModalOpen, setIsEditingReelModalOpen] = useState(false);

  const handleOpenAddReelModal = () => {
    setEditingReel({
      id: `reel-${Date.now()}`,
      title: "",
      views: "150K",
      likes: "12K",
      thumbnail: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=600&h=1067&q=80",
      creator: "@creator_handle",
      creatorRole: "Orthopedic Specialist",
      caption: "",
      productName: products[0]?.name || "CervicalPro™ Traction Device",
      productPrice: products[0]?.base_price ? `₹${products[0].base_price}` : "₹1,499",
      productUrl: "/category/neck-care",
      videoUrl: "https://instagram.com",
      enabled: true,
    });
    setIsEditingReelModalOpen(true);
  };

  const handleOpenEditReelModal = (reel: ReelItem) => {
    setEditingReel({ ...reel });
    setIsEditingReelModalOpen(true);
  };

  const handleSaveReel = () => {
    if (!editingReel || !formData) return;
    if (!editingReel.title.trim()) {
      toast.error("Reel title is required");
      return;
    }
    if (!editingReel.thumbnail.trim()) {
      toast.error("Thumbnail image URL is required");
      return;
    }

    const currentReels = formData.reels_config?.reels || [];
    const index = currentReels.findIndex((r) => r.id === editingReel.id);
    let updatedReels: ReelItem[];

    if (index >= 0) {
      updatedReels = currentReels.map((r, i) => (i === index ? editingReel : r));
    } else {
      updatedReels = [...currentReels, editingReel];
    }

    setFormData({
      ...formData,
      reels_config: {
        ...formData.reels_config,
        reels: updatedReels,
      },
    });

    setIsEditingReelModalOpen(false);
    setEditingReel(null);
    toast.success("Reel updated! Click 'Save Settings' to persist changes.");
  };

  const handleDeleteReel = (reelId: string) => {
    if (!formData) return;
    const currentReels = formData.reels_config?.reels || [];
    setFormData({
      ...formData,
      reels_config: {
        ...formData.reels_config,
        reels: currentReels.filter((r) => r.id !== reelId),
      },
    });
    toast.info("Reel removed. Click 'Save Settings' to persist changes.");
  };

  const handleToggleReelEnabled = (reelId: string) => {
    if (!formData) return;
    const currentReels = formData.reels_config?.reels || [];
    setFormData({
      ...formData,
      reels_config: {
        ...formData.reels_config,
        reels: currentReels.map((r) =>
          r.id === reelId ? { ...r, enabled: r.enabled !== false ? false : true } : r
        ),
      },
    });
  };

  const handleMoveReel = (index: number, direction: "up" | "down") => {
    if (!formData) return;
    const currentReels = [...(formData.reels_config?.reels || [])];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= currentReels.length) return;

    const [moved] = currentReels.splice(index, 1);
    currentReels.splice(targetIndex, 0, moved);

    setFormData({
      ...formData,
      reels_config: {
        ...formData.reels_config,
        reels: currentReels,
      },
    });
  };

  useEffect(() => {
    if (initialSettings) {
      setFormData(mergeAdminSettings(initialSettings));
    }
  }, [initialSettings]);

  const toggleSecret = (key: string) => {
    setShowSecrets((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleTriggerShopifySync = async () => {
    setIsSyncingShopify(true);
    try {
      const res = await shopifySync.triggerFullSync();
      if (res.success) {
        toast.success("Shopify catalog synchronized!", {
          description: `Reconciled ${res.syncedCount} products from Shopify.`,
        });
        if (formData) {
          setFormData({
            ...formData,
            integrations: {
              ...formData.integrations,
              shopify: {
                ...formData.integrations.shopify,
                last_sync_at: res.lastSyncAt,
              },
            },
          });
        }
      } else {
        toast.error("Shopify sync failed", {
          description: res.message,
        });
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to trigger Shopify sync");
    } finally {
      setIsSyncingShopify(false);
    }
  };

  const handleSaveTab = async (key: SettingsTab) => {
    if (!formData) return;
    if (key === "brand_theme" || key === "navigation" || key === "localization") {
      toast.info("Please use the save button inside the tab to persist these settings.");
      return;
    }
    try {
      await updateSettingMutation.mutateAsync({
        key,
        value: (formData as any)[key],
      });
      toast.success(`Settings for "${key.replace(/_/g, " ").toUpperCase()}" saved successfully.`);
    } catch (err: any) {
      toast.error(err.message || "Failed to save settings.");
    }
  };

  if (isLoading || !formData) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="text-xs text-slate-500 font-medium">Loading store settings...</p>
      </div>
    );
  }

  const tabs: { id: SettingsTab; label: string; icon: any }[] = [
    { id: "store_info", label: "Store Information", icon: Store },
    { id: "brand_theme", label: "Brand & Theme", icon: Palette },
    { id: "navigation", label: "Navigation & Layout", icon: Compass },
    { id: "homepage_config", label: "Homepage & Hero", icon: Home },
    { id: "reels_config", label: "Instagram Reels", icon: Film },
    { id: "shipping", label: "Shipping & Zones", icon: Truck },
    { id: "tax", label: "Tax & GST", icon: Receipt },
    { id: "checkout", label: "Checkout & COD", icon: ShoppingCart },
    { id: "cro", label: "CRO & Urgency", icon: Zap },
    { id: "social_links", label: "Social Links", icon: Share2 },
    { id: "seo_defaults", label: "SEO Defaults", icon: Globe },
    { id: "integrations", label: "Integrations & APIs", icon: Plug },
    { id: "localization", label: "Labels & Copy", icon: Languages },
  ];

  return (
    <div className="space-y-6">
      {/* ── 1. Page Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 tracking-tight">
            Store Settings & Configuration
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage global store metadata, shipping zones, CRO countdowns, and third-party API integrations.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleSaveTab(activeTab)}
          disabled={updateSettingMutation.isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-700/20 hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
        >
          {updateSettingMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              <span>Save Current Tab</span>
            </>
          )}
        </button>
      </div>

      {/* ── 2. Settings Grid (Tabs on Left, Content on Right) ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Left Vertical Navigation Rails (1 col) */}
        <div className="space-y-1 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-xs">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-bold transition-all cursor-pointer",
                  isActive
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <Icon
                  className={cn("h-4 w-4 shrink-0", isActive ? "text-emerald-400" : "text-slate-400")}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Settings Form Body (3 cols) */}
        <div className="lg:col-span-3 space-y-6">
          {/* TAB: BRAND & THEME (COLORS, TYPOGRAPHY, LOGOS) */}
          {activeTab === "brand_theme" && <BrandThemeTab />}

          {/* TAB: NAVIGATION & LAYOUT */}
          {activeTab === "navigation" && <NavigationTab />}

          {/* TAB: LABELS & LOCALIZATION */}
          {activeTab === "localization" && <LocalizationTab />}

          {/* TAB 1: STORE INFORMATION */}
          {activeTab === "store_info" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
              <h2 className="text-base font-bold font-heading text-slate-900 border-b border-slate-100 pb-3">
                Store Identity & Contact Information
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Store Brand Name
                  </label>
                  <input
                    type="text"
                    value={formData.store_info.name}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        store_info: { ...formData.store_info, name: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Contact Email Address
                  </label>
                  <input
                    type="email"
                    value={formData.store_info.email}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        store_info: { ...formData.store_info, email: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Customer Support Phone
                  </label>
                  <input
                    type="text"
                    value={formData.store_info.phone}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        store_info: { ...formData.store_info, phone: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    WhatsApp Helpline Number
                  </label>
                  <input
                    type="text"
                    value={formData.store_info.whatsapp}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        store_info: { ...formData.store_info, whatsapp: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Brand Logo URL (or upload to brand-assets bucket)
                </label>
                <input
                  type="url"
                  value={formData.store_info.logo_url}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      store_info: { ...formData.store_info, logo_url: e.target.value },
                    })
                  }
                  placeholder="https://.../brand-logo.png"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Registered Physical Headquarters Address
                </label>
                <textarea
                  rows={3}
                  value={formData.store_info.address}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      store_info: { ...formData.store_info, address: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>
          )}

          {/* TAB 2: HOMEPAGE CONFIG */}
          {activeTab === "homepage_config" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-6">
              <h2 className="text-base font-bold font-heading text-slate-900 border-b border-slate-100 pb-3">
                Homepage Hero, Spotlight & Announcements
              </h2>

              {/* Spotlight Product Selector */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Spotlight Hero Product
                </label>
                <select
                  value={formData.homepage_config.spotlight_product_id || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      homepage_config: {
                        ...formData.homepage_config,
                        spotlight_product_id: e.target.value || null,
                      },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                >
                  <option value="">-- No Spotlight (Auto-detect Featured) --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Hero Banner Editor */}
              <div className="space-y-4 pt-2 border-t border-slate-100">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-900 block">
                  Hero Banner Content
                </span>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Headline</label>
                  <input
                    type="text"
                    value={formData.homepage_config.hero.headline}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        homepage_config: {
                          ...formData.homepage_config,
                          hero: { ...formData.homepage_config.hero, headline: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Subheadline</label>
                  <textarea
                    rows={2}
                    value={formData.homepage_config.hero.subheadline}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        homepage_config: {
                          ...formData.homepage_config,
                          hero: { ...formData.homepage_config.hero, subheadline: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">CTA Button Text</label>
                    <input
                      type="text"
                      value={formData.homepage_config.hero.cta_text}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          homepage_config: {
                            ...formData.homepage_config,
                            hero: { ...formData.homepage_config.hero, cta_text: e.target.value },
                          },
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">CTA Target Link</label>
                    <input
                      type="text"
                      value={formData.homepage_config.hero.cta_link}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          homepage_config: {
                            ...formData.homepage_config,
                            hero: { ...formData.homepage_config.hero, cta_link: e.target.value },
                          },
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              {/* Dynamic Announcement Bar List */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Announcement Bar Messages
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const newAnn: AnnouncementItem = {
                        id: `ann-${Date.now()}`,
                        text: "🎉 New Announcement Message",
                        gradient: "from-emerald-600 to-teal-700",
                      };
                      setFormData({
                        ...formData,
                        homepage_config: {
                          ...formData.homepage_config,
                          announcements: [...formData.homepage_config.announcements, newAnn],
                        },
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add Message</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {formData.homepage_config.announcements.map((ann, idx) => (
                    <div key={ann.id} className="flex items-center gap-2 rounded-xl border border-slate-200 p-2.5 bg-slate-50">
                      <input
                        type="text"
                        value={ann.text}
                        onChange={(e) => {
                          const updated = [...formData.homepage_config.announcements];
                          updated[idx].text = e.target.value;
                          setFormData({
                            ...formData,
                            homepage_config: {
                              ...formData.homepage_config,
                              announcements: updated,
                            },
                          });
                        }}
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const updated = formData.homepage_config.announcements.filter((_, i) => i !== idx);
                          setFormData({
                            ...formData,
                            homepage_config: {
                              ...formData.homepage_config,
                              announcements: updated,
                            },
                          });
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-600 transition"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: INSTAGRAM REELS CONFIGURATION */}
          {activeTab === "reels_config" && (
            <div className="space-y-6">
              {/* Card A: Section Header & Visibility Controls */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-base font-bold font-heading text-slate-900 flex items-center gap-2">
                      <Instagram className="h-5 w-5 text-pink-500" />
                      <span>Instagram Reels Section Settings</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Configure heading, social links, and video reels displayed on your storefront homepage.
                    </p>
                  </div>

                  {/* Section Enabled Toggle */}
                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                    <span className="text-xs font-bold text-slate-700">Section Enabled:</span>
                    <input
                      type="checkbox"
                      checked={formData.reels_config?.enabled !== false}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          reels_config: {
                            ...formData.reels_config,
                            enabled: e.target.checked,
                          },
                        })
                      }
                      className="h-4 w-4 rounded-md border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-bold",
                        formData.reels_config?.enabled !== false
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-slate-100 text-slate-500 border border-slate-200"
                      )}
                    >
                      {formData.reels_config?.enabled !== false ? "Visible on Homepage" : "Hidden"}
                    </span>
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Section Tag / Label
                    </label>
                    <input
                      type="text"
                      value={formData.reels_config?.section_label || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          reels_config: {
                            ...formData.reels_config,
                            section_label: e.target.value,
                          },
                        })
                      }
                      placeholder="@CervicalPro On Instagram"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Main Section Title
                    </label>
                    <input
                      type="text"
                      value={formData.reels_config?.section_title || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          reels_config: {
                            ...formData.reels_config,
                            section_title: e.target.value,
                          },
                        })
                      }
                      placeholder="Real Relief. Real People."
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Section Subtitle Description
                  </label>
                  <textarea
                    rows={2}
                    value={formData.reels_config?.section_subtitle || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        reels_config: {
                          ...formData.reels_config,
                          section_subtitle: e.target.value,
                        },
                      })
                    }
                    placeholder="Watch how physical therapists, fitness trainers, and desk workers relieve pain with Cervical Pro."
                    className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Instagram Profile Handle
                    </label>
                    <input
                      type="text"
                      value={formData.reels_config?.instagram_handle || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          reels_config: {
                            ...formData.reels_config,
                            instagram_handle: e.target.value,
                          },
                        })
                      }
                      placeholder="@CervicalPro"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Instagram Profile Link URL
                    </label>
                    <input
                      type="url"
                      value={formData.reels_config?.instagram_url || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          reels_config: {
                            ...formData.reels_config,
                            instagram_url: e.target.value,
                          },
                        })
                      }
                      placeholder="https://instagram.com/cervicalpro.in"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Card B: Individual Reels Management */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="text-sm font-bold font-heading text-slate-900 flex items-center gap-2">
                      <Film className="h-4 w-4 text-emerald-600" />
                      <span>Reels Video List ({formData.reels_config?.reels?.length || 0})</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Add, edit, reorder, or toggle Instagram reel demonstrations shown on your store.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenAddReelModal}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add New Reel</span>
                  </button>
                </div>

                {/* Reels Grid / List */}
                {(!formData.reels_config?.reels || formData.reels_config.reels.length === 0) ? (
                  <div className="text-center py-10 border-2 border-dashed border-slate-200 rounded-2xl">
                    <Film className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                    <p className="text-xs font-bold text-slate-600">No Instagram Reels configured yet</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Click &quot;Add New Reel&quot; above to create your first social video showcase.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {formData.reels_config.reels.map((reel, idx) => (
                      <div
                        key={reel.id}
                        className={cn(
                          "relative flex gap-3.5 rounded-2xl border p-3.5 transition-all bg-white shadow-2xs hover:shadow-md",
                          reel.enabled === false
                            ? "border-slate-200 opacity-60 bg-slate-50/70"
                            : "border-slate-200/90"
                        )}
                      >
                        {/* 9:16 Thumbnail Preview */}
                        <div className="relative aspect-[9/16] w-20 shrink-0 overflow-hidden rounded-xl bg-slate-900 border border-slate-200">
                          {reel.thumbnail ? (
                            <img
                              src={reel.thumbnail}
                              alt={reel.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-500">
                              <ImageIcon className="h-6 w-6" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                            <Play className="h-5 w-5 fill-white text-white drop-shadow-md" />
                          </div>
                          <span className="absolute bottom-1 right-1 rounded-md bg-black/70 px-1 py-0.2 text-[8px] font-bold text-white">
                            {reel.views}
                          </span>
                        </div>

                        {/* Reel Metadata Info */}
                        <div className="flex flex-1 flex-col justify-between min-w-0">
                          <div>
                            <div className="flex items-start justify-between gap-1">
                              <span className="text-[11px] font-bold text-pink-600 truncate">
                                {reel.creator}
                              </span>
                              <span
                                className={cn(
                                  "rounded-full px-1.5 py-0.2 text-[9px] font-extrabold uppercase shrink-0",
                                  reel.enabled !== false
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-slate-200 text-slate-600"
                                )}
                              >
                                {reel.enabled !== false ? "Active" : "Disabled"}
                              </span>
                            </div>

                            <h4 className="font-heading text-xs font-bold text-slate-900 line-clamp-2 mt-0.5 leading-snug">
                              {reel.title}
                            </h4>
                            <p className="text-[10px] text-slate-500 truncate mt-0.5">{reel.creatorRole}</p>

                            {/* Product linked */}
                            <div className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] text-slate-700 max-w-full truncate">
                              <span className="font-bold text-slate-900 truncate">{reel.productName}</span>
                              <span className="text-emerald-700 font-extrabold shrink-0">• {reel.productPrice}</span>
                            </div>
                          </div>

                          {/* Action Toolbar */}
                          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2">
                            {/* Reorder Buttons */}
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveReel(idx, "up")}
                                title="Move Up"
                                className="p-1 text-slate-400 hover:text-slate-800 disabled:opacity-30 transition cursor-pointer"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === formData.reels_config.reels.length - 1}
                                onClick={() => handleMoveReel(idx, "down")}
                                title="Move Down"
                                className="p-1 text-slate-400 hover:text-slate-800 disabled:opacity-30 transition cursor-pointer"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            {/* Edit / Toggle / Delete */}
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleReelEnabled(reel.id)}
                                title={reel.enabled !== false ? "Disable Reel" : "Enable Reel"}
                                className={cn(
                                  "rounded-lg px-2 py-1 text-[10px] font-bold transition cursor-pointer",
                                  reel.enabled !== false
                                    ? "text-slate-600 hover:bg-slate-100"
                                    : "text-emerald-600 bg-emerald-50 hover:bg-emerald-100"
                                )}
                              >
                                {reel.enabled !== false ? "Hide" : "Show"}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenEditReelModal(reel)}
                                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-200 transition cursor-pointer"
                              >
                                <Edit3 className="h-3 w-3" />
                                <span>Edit</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteReel(reel.id)}
                                title="Delete Reel"
                                className="p-1 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: SHIPPING */}
          {activeTab === "shipping" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
              <h2 className="text-base font-bold font-heading text-slate-900 border-b border-slate-100 pb-3">
                Shipping Zones & Free Shipping Thresholds
              </h2>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Free Shipping Minimum Cart Value (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={formData.shipping.free_shipping_threshold}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      shipping: {
                        ...formData.shipping,
                        free_shipping_threshold: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 pt-2">
                {/* Metro Zone */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-900 block">
                    Metro Zone (Delhi, Mumbai, BLR, etc.)
                  </span>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Flat Rate (₹)</label>
                    <input
                      type="number"
                      value={formData.shipping.zones.metro.flat_rate}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          shipping: {
                            ...formData.shipping,
                            zones: {
                              ...formData.shipping.zones,
                              metro: {
                                ...formData.shipping.zones.metro,
                                flat_rate: Number(e.target.value),
                              },
                            },
                          },
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Estimated Days</label>
                    <input
                      type="text"
                      value={formData.shipping.zones.metro.estimated_days}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          shipping: {
                            ...formData.shipping,
                            zones: {
                              ...formData.shipping.zones,
                              metro: {
                                ...formData.shipping.zones.metro,
                                estimated_days: e.target.value,
                              },
                            },
                          },
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800"
                    />
                  </div>
                </div>

                {/* Rest of India Zone */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-900 block">
                    Rest of India (Tier 2/3 & Rural)
                  </span>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Flat Rate (₹)</label>
                    <input
                      type="number"
                      value={formData.shipping.zones.rest_of_india.flat_rate}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          shipping: {
                            ...formData.shipping,
                            zones: {
                              ...formData.shipping.zones,
                              rest_of_india: {
                                ...formData.shipping.zones.rest_of_india,
                                flat_rate: Number(e.target.value),
                              },
                            },
                          },
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Estimated Days</label>
                    <input
                      type="text"
                      value={formData.shipping.zones.rest_of_india.estimated_days}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          shipping: {
                            ...formData.shipping,
                            zones: {
                              ...formData.shipping.zones,
                              rest_of_india: {
                                ...formData.shipping.zones.rest_of_india,
                                estimated_days: e.target.value,
                              },
                            },
                          },
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: TAX */}
          {activeTab === "tax" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
              <h2 className="text-base font-bold font-heading text-slate-900 border-b border-slate-100 pb-3">
                Taxation & GST Configuration
              </h2>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Default GST / Tax Rate (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={formData.tax.default_tax_rate}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      tax: { ...formData.tax, default_tax_rate: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="taxable_default"
                  checked={formData.tax.taxable_by_default}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      tax: { ...formData.tax, taxable_by_default: e.target.checked },
                    })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <label htmlFor="taxable_default" className="text-xs font-semibold text-slate-800 cursor-pointer">
                  Products are taxable by default upon creation
                </label>
              </div>
            </div>
          )}

          {/* TAB 5: CHECKOUT */}
          {activeTab === "checkout" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
              <h2 className="text-base font-bold font-heading text-slate-900 border-b border-slate-100 pb-3">
                Checkout Experience & Cash on Delivery (COD)
              </h2>

              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
                  <div>
                    <span className="font-bold text-xs text-slate-900 block">
                      Enable Cash on Delivery (COD)
                    </span>
                    <span className="text-xs text-slate-500">
                      Allow customers to pay cash upon package arrival
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.checkout.cod_enabled}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        checkout: { ...formData.checkout, cod_enabled: e.target.checked },
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    COD Handling Surcharge (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formData.checkout.cod_surcharge}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        checkout: {
                          ...formData.checkout,
                          cod_surcharge: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
                  <div>
                    <span className="font-bold text-xs text-slate-900 block">
                      Allow Guest Checkout
                    </span>
                    <span className="text-xs text-slate-500">
                      Customers can purchase without creating a password-protected account
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.checkout.guest_checkout_enabled}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        checkout: {
                          ...formData.checkout,
                          guest_checkout_enabled: e.target.checked,
                        },
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: CRO SETTINGS */}
          {activeTab === "cro" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-6">
              <div>
                <h2 className="text-base font-bold font-heading text-slate-900 border-b border-slate-100 pb-3">
                  Conversion Rate Optimization (CRO) Urgency & Engagement Widgets
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Configure real-time scarcity, social proof, exit-intent capture, and checkout upsell mechanisms.
                </p>
              </div>

              {/* 1. Urgency Countdown Timer */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200/70 pb-3">
                  <div>
                    <span className="font-bold text-xs text-slate-900 block">
                      Urgency Countdown Timer
                    </span>
                    <span className="text-xs text-slate-500">
                      Displays countdown urgency banner on PDP and hero section
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.cro.countdown_enabled ?? true}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        cro: { ...formData.cro, countdown_enabled: e.target.checked },
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Fixed Target End Time (ISO / DateTime)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 2026-12-31T23:59:59"
                      value={formData.cro.countdown_end_time || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          cro: { ...formData.cro, countdown_end_time: e.target.value },
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                    />
                    <span className="text-[10px] text-slate-400 mt-0.5 block">
                      Leave empty to use rolling evergreen timer
                    </span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Rolling Evergreen Duration (Minutes)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={1440}
                      value={formData.cro.countdown_timer_minutes ?? 15}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          cro: {
                            ...formData.cro,
                            countdown_timer_minutes: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                    />
                    <span className="text-[10px] text-slate-400 mt-0.5 block">
                      Persisted in user's browser across page visits
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. Live Viewers Counter */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200/70 pb-3">
                  <div>
                    <span className="font-bold text-xs text-slate-900 block">
                      Live Viewers Social Proof Badge
                    </span>
                    <span className="text-xs text-slate-500">
                      Shows fluctuating active visitor count on PDPs
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.cro.live_viewers_enabled ?? true}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        cro: { ...formData.cro, live_viewers_enabled: e.target.checked },
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Live Viewers Min Range
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={formData.cro.live_viewers_min}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          cro: { ...formData.cro, live_viewers_min: Number(e.target.value) },
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Live Viewers Max Range
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={formData.cro.live_viewers_max}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          cro: { ...formData.cro, live_viewers_max: Number(e.target.value) },
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Stock Urgency & Floating Sticky Bar & Cart Upsell Toggles */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Stock Urgency Warning (Units)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={formData.cro.stock_urgency_threshold}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        cro: {
                          ...formData.cro,
                          stock_urgency_threshold: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  />
                  <span className="text-[10px] text-slate-400 block">
                    Displays "Only X left in stock" badge
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between">
                  <div>
                    <span className="font-bold text-xs text-slate-900 block">
                      Sticky Buy Bar
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Slides in when main buy box scrolls past top
                    </span>
                  </div>
                  <div className="pt-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">Enabled</span>
                    <input
                      type="checkbox"
                      checked={formData.cro.sticky_bar_enabled ?? true}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          cro: { ...formData.cro, sticky_bar_enabled: e.target.checked },
                        })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between">
                  <div>
                    <span className="font-bold text-xs text-slate-900 block">
                      Cart Upsell & Shipping Bar
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Recommends add-ons under free shipping threshold
                    </span>
                  </div>
                  <div className="pt-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">Enabled</span>
                    <input
                      type="checkbox"
                      checked={formData.cro.cart_upsell_enabled ?? true}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          cro: { ...formData.cro, cart_upsell_enabled: e.target.checked },
                        })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* 4. Exit-Intent Discount Popup */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200/70 pb-3">
                  <div>
                    <span className="font-bold text-xs text-slate-900 block">
                      Exit-Intent Discount Popup
                    </span>
                    <span className="text-xs text-slate-500">
                      Captures emails with a discount modal upon mouseleave or mobile inactivity
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.cro.exit_intent.enabled}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        cro: {
                          ...formData.cro,
                          exit_intent: {
                            ...formData.cro.exit_intent,
                            enabled: e.target.checked,
                          },
                        },
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Exit Popup Headline / Pitch
                    </label>
                    <input
                      type="text"
                      value={formData.cro.exit_intent.discount_text}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          cro: {
                            ...formData.cro,
                            exit_intent: {
                              ...formData.cro.exit_intent,
                              discount_text: e.target.value,
                            },
                          },
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Coupon Code to Reveal
                    </label>
                    <input
                      type="text"
                      value={formData.cro.exit_intent.coupon_code || "WELCOME10"}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          cro: {
                            ...formData.cro,
                            exit_intent: {
                              ...formData.cro.exit_intent,
                              coupon_code: e.target.value.toUpperCase(),
                            },
                          },
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-mono font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div className="w-full sm:w-1/3">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Mobile Inactivity Delay (Seconds)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={formData.cro.exit_intent.delay_seconds || 30}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        cro: {
                          ...formData.cro,
                          exit_intent: {
                            ...formData.cro.exit_intent,
                            delay_seconds: Number(e.target.value),
                          },
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: SOCIAL LINKS */}
          {activeTab === "social_links" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
              <h2 className="text-base font-bold font-heading text-slate-900 border-b border-slate-100 pb-3">
                Social Media Profiles & Channels
              </h2>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Instagram Profile URL
                </label>
                <input
                  type="url"
                  value={formData.social_links.instagram}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      social_links: { ...formData.social_links, instagram: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Facebook Page URL
                </label>
                <input
                  type="url"
                  value={formData.social_links.facebook}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      social_links: { ...formData.social_links, facebook: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  YouTube Channel URL
                </label>
                <input
                  type="url"
                  value={formData.social_links.youtube}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      social_links: { ...formData.social_links, youtube: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Twitter / X Profile URL
                </label>
                <input
                  type="url"
                  value={formData.social_links.twitter}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      social_links: { ...formData.social_links, twitter: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>
          )}

          {/* TAB 8: SEO DEFAULTS */}
          {activeTab === "seo_defaults" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
              <h2 className="text-base font-bold font-heading text-slate-900 border-b border-slate-100 pb-3">
                Global Search Engine Optimization (SEO) Defaults
              </h2>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Default Title Template (Use {"{page_title}"})
                </label>
                <input
                  type="text"
                  value={formData.seo_defaults.title_template}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      seo_defaults: { ...formData.seo_defaults, title_template: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Default Meta Description
                </label>
                <textarea
                  rows={3}
                  value={formData.seo_defaults.description}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      seo_defaults: { ...formData.seo_defaults, description: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Default Open Graph (OG) Social Sharing Image URL
                </label>
                <input
                  type="url"
                  value={formData.seo_defaults.og_image_url}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      seo_defaults: { ...formData.seo_defaults, og_image_url: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>
          )}

          {/* TAB 9: INTEGRATIONS */}
          {activeTab === "integrations" && (
            <div className="space-y-6">
              {/* Razorpay Card */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-bold font-heading text-slate-900">
                      Razorpay Payment Gateway
                    </h3>
                    <p className="text-xs text-slate-500">
                      Accept UPI, Debit/Credit Cards, Netbanking, and EMI across India.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.integrations.payment.razorpay.enabled}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        integrations: {
                          ...formData.integrations,
                          payment: {
                            ...formData.integrations.payment,
                            razorpay: {
                              ...formData.integrations.payment.razorpay,
                              enabled: e.target.checked,
                            },
                          },
                        },
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Key ID (rzp_live_xxx / rzp_test_xxx)
                    </label>
                    <input
                      type="text"
                      value={formData.integrations.payment.razorpay.key_id}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          integrations: {
                            ...formData.integrations,
                            payment: {
                              ...formData.integrations.payment,
                              razorpay: {
                                ...formData.integrations.payment.razorpay,
                                key_id: e.target.value,
                              },
                            },
                          },
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Key Secret
                    </label>
                    <div className="relative">
                      <input
                        type={showSecrets["rzp_secret"] ? "text" : "password"}
                        value={formData.integrations.payment.razorpay.key_secret}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            integrations: {
                              ...formData.integrations,
                              payment: {
                                ...formData.integrations.payment,
                                razorpay: {
                                  ...formData.integrations.payment.razorpay,
                                  key_secret: e.target.value,
                                },
                              },
                            },
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 pr-9 text-xs font-mono text-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => toggleSecret("rzp_secret")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showSecrets["rzp_secret"] ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="rzp_test_mode"
                    checked={formData.integrations.payment.razorpay.test_mode}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        integrations: {
                          ...formData.integrations,
                          payment: {
                            ...formData.integrations.payment,
                            razorpay: {
                              ...formData.integrations.payment.razorpay,
                              test_mode: e.target.checked,
                            },
                          },
                        },
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                  />
                  <label htmlFor="rzp_test_mode" className="text-xs font-bold text-amber-700 cursor-pointer">
                    Enable Test Mode (Sandbox Simulation)
                  </label>
                </div>
              </div>

              {/* Shiprocket Card */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-bold font-heading text-slate-900">
                      Shiprocket Logistics Integration
                    </h3>
                    <p className="text-xs text-slate-500">
                      Automate courier assignment, AWB generation, and live SMS/Email tracking.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.integrations.logistics.shiprocket.enabled}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        integrations: {
                          ...formData.integrations,
                          logistics: {
                            ...formData.integrations.logistics,
                            shiprocket: {
                              ...formData.integrations.logistics.shiprocket,
                              enabled: e.target.checked,
                            },
                          },
                        },
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Shiprocket Account Email
                    </label>
                    <input
                      type="email"
                      value={formData.integrations.logistics.shiprocket.email}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          integrations: {
                            ...formData.integrations,
                            logistics: {
                              ...formData.integrations.logistics,
                              shiprocket: {
                                ...formData.integrations.logistics.shiprocket,
                                email: e.target.value,
                              },
                            },
                          },
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Webhook Secret Token
                    </label>
                    <input
                      type="text"
                      value={formData.integrations.logistics.shiprocket.webhook_token}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          integrations: {
                            ...formData.integrations,
                            logistics: {
                              ...formData.integrations.logistics,
                              shiprocket: {
                                ...formData.integrations.logistics.shiprocket,
                                webhook_token: e.target.value,
                              },
                            },
                          },
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono text-slate-800"
                    />
                  </div>
                </div>
              </div>

              {/* Shopify Deep Integration Card */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold font-heading text-slate-900">
                        Shopify Deep Integration & Catalog Sync
                      </h3>
                      {formData.integrations.shopify.enabled && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          Connected
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      Bidirectional synchronization for products, prices, stock levels, and draft orders.
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleTriggerShopifySync}
                      disabled={isSyncingShopify}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800 transition shadow-xs cursor-pointer disabled:opacity-50"
                    >
                      {isSyncingShopify ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      <span>{isSyncingShopify ? "Syncing Catalog..." : "Full Sync Now"}</span>
                    </button>

                    <input
                      type="checkbox"
                      checked={formData.integrations.shopify.enabled}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          integrations: {
                            ...formData.integrations,
                            shopify: {
                              ...formData.integrations.shopify,
                              enabled: e.target.checked,
                            },
                          },
                        })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Last Sync Info & Checkout Mode Banner */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                      Catalog Sync Status
                    </span>
                    <p className="text-slate-800 font-semibold">
                      Last Synced:{" "}
                      <strong className="text-slate-900">
                        {formData.integrations.shopify.last_sync_at
                          ? new Date(formData.integrations.shopify.last_sync_at).toLocaleString("en-IN", {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })
                          : "Never synced"}
                      </strong>
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs space-y-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                      Storefront Checkout Mode
                    </span>
                    <div className="flex items-center gap-4">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="shopify_checkout_mode"
                          value="native"
                          checked={formData.integrations.shopify.checkout_mode === "native"}
                          onChange={() =>
                            setFormData({
                              ...formData,
                              integrations: {
                                ...formData.integrations,
                                shopify: {
                                  ...formData.integrations.shopify,
                                  checkout_mode: "native",
                                },
                              },
                            })
                          }
                          className="h-3.5 w-3.5 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
                        <span className="text-xs font-semibold text-slate-800">Native (Razorpay/Stripe)</span>
                      </label>

                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="shopify_checkout_mode"
                          value="shopify"
                          checked={formData.integrations.shopify.checkout_mode === "shopify"}
                          onChange={() =>
                            setFormData({
                              ...formData,
                              integrations: {
                                ...formData.integrations,
                                shopify: {
                                  ...formData.integrations.shopify,
                                  checkout_mode: "shopify",
                                },
                              },
                            })
                          }
                          className="h-3.5 w-3.5 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
                        <span className="text-xs font-semibold text-slate-800">Shopify Redirect</span>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Shop Domain (e.g. yourstore.myshopify.com)
                    </label>
                    <input
                      type="text"
                      value={formData.integrations.shopify.shop_domain}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          integrations: {
                            ...formData.integrations,
                            shopify: {
                              ...formData.integrations.shopify,
                              shop_domain: e.target.value,
                            },
                          },
                        })
                      }
                      placeholder="store.myshopify.com"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Webhook Verification Secret
                    </label>
                    <input
                      type="text"
                      value={formData.integrations.shopify.webhook_secret}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          integrations: {
                            ...formData.integrations,
                            shopify: {
                              ...formData.integrations.shopify,
                              webhook_secret: e.target.value,
                            },
                          },
                        })
                      }
                      placeholder="shpss_xxxxxxxxxxxxxx"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono text-slate-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Admin API Access Token (shpat_xxx)
                    </label>
                    <div className="relative">
                      <input
                        type={showSecrets["shopify_admin_token"] ? "text" : "password"}
                        value={formData.integrations.shopify.admin_access_token}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            integrations: {
                              ...formData.integrations,
                              shopify: {
                                ...formData.integrations.shopify,
                                admin_access_token: e.target.value,
                              },
                            },
                          })
                        }
                        placeholder="shpat_xxxxxxxxxxxx"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 pr-9 text-xs font-mono text-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => toggleSecret("shopify_admin_token")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showSecrets["shopify_admin_token"] ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Storefront Access Token
                    </label>
                    <div className="relative">
                      <input
                        type={showSecrets["shopify_sf_token"] ? "text" : "password"}
                        value={formData.integrations.shopify.storefront_access_token}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            integrations: {
                              ...formData.integrations,
                              shopify: {
                                ...formData.integrations.shopify,
                                storefront_access_token: e.target.value,
                              },
                            },
                          })
                        }
                        placeholder="xxxxxxxxxxxxxxxx"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 pr-9 text-xs font-mono text-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => toggleSecret("shopify_sf_token")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showSecrets["shopify_sf_token"] ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* GA4 & Meta Pixel Cards */}
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="font-bold text-xs text-slate-900">Google Analytics 4 (GA4)</span>
                    <input
                      type="checkbox"
                      checked={formData.integrations.ga4.enabled}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          integrations: {
                            ...formData.integrations,
                            ga4: { ...formData.integrations.ga4, enabled: e.target.checked },
                          },
                        })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Measurement ID</label>
                    <input
                      type="text"
                      value={formData.integrations.ga4.measurement_id}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          integrations: {
                            ...formData.integrations,
                            ga4: {
                              ...formData.integrations.ga4,
                              measurement_id: e.target.value,
                            },
                          },
                        })
                      }
                      placeholder="G-XXXXXXXXXX"
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="font-bold text-xs text-slate-900">Meta Pixel (Facebook Ads)</span>
                    <input
                      type="checkbox"
                      checked={formData.integrations.meta_pixel.enabled}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          integrations: {
                            ...formData.integrations,
                            meta_pixel: {
                              ...formData.integrations.meta_pixel,
                              enabled: e.target.checked,
                            },
                          },
                        })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Pixel ID</label>
                    <input
                      type="text"
                      value={formData.integrations.meta_pixel.pixel_id}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          integrations: {
                            ...formData.integrations,
                            meta_pixel: {
                              ...formData.integrations.meta_pixel,
                              pixel_id: e.target.value,
                            },
                          },
                        })
                      }
                      placeholder="123456789012345"
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── REEL EDITOR MODAL ── */}
      {isEditingReelModalOpen && editingReel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150"
          onClick={() => setIsEditingReelModalOpen(false)}
        >
          <div
            className="relative w-full max-w-2xl max-h-[90vh] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-pink-100 text-pink-600">
                  <Instagram className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-sm text-slate-900">
                    {editingReel.id.startsWith("reel-") ? "Configure Instagram Reel" : "Edit Instagram Reel"}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Update video thumbnail, creator info, metrics, and linked product.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsEditingReelModalOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Form Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                {/* 9:16 Vertical Thumbnail Preview on Left */}
                <div className="md:col-span-4 flex flex-col items-center">
                  <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-2 self-start">
                    Thumbnail (9:16)
                  </span>
                  <div className="relative aspect-[9/16] w-full max-w-[140px] rounded-2xl overflow-hidden bg-slate-950 border-2 border-slate-200 shadow-md">
                    {editingReel.thumbnail ? (
                      <img
                        src={editingReel.thumbnail}
                        alt="Reel preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center text-slate-500 p-2 text-center">
                        <ImageIcon className="h-8 w-8 mb-1" />
                        <span className="text-[10px]">Enter image URL below</span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center pointer-events-none">
                      <Play className="h-8 w-8 fill-white text-white drop-shadow-lg" />
                    </div>
                  </div>
                </div>

                {/* Main Fields on Right */}
                <div className="md:col-span-8 space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Reel Title *
                    </label>
                    <input
                      type="text"
                      value={editingReel.title}
                      onChange={(e) => setEditingReel({ ...editingReel, title: e.target.value })}
                      placeholder="e.g. 10-Minute Tech Neck Reset Routine"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Vertical Thumbnail URL (9:16) *
                    </label>
                    <input
                      type="url"
                      value={editingReel.thumbnail}
                      onChange={(e) => setEditingReel({ ...editingReel, thumbnail: e.target.value })}
                      placeholder="https://images.unsplash.com/..."
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden font-mono"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Creator Handle
                      </label>
                      <input
                        type="text"
                        value={editingReel.creator}
                        onChange={(e) => setEditingReel({ ...editingReel, creator: e.target.value })}
                        placeholder="@dr.sneha_ortho"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Creator Role / Specialty
                      </label>
                      <input
                        type="text"
                        value={editingReel.creatorRole}
                        onChange={(e) => setEditingReel({ ...editingReel, creatorRole: e.target.value })}
                        placeholder="Senior Orthopedic Physiotherapist"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Views Counter
                      </label>
                      <input
                        type="text"
                        value={editingReel.views}
                        onChange={(e) => setEditingReel({ ...editingReel, views: e.target.value })}
                        placeholder="184K"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Likes Counter
                      </label>
                      <input
                        type="text"
                        value={editingReel.likes}
                        onChange={(e) => setEditingReel({ ...editingReel, likes: e.target.value })}
                        placeholder="12.4K"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Reel Caption / Review
                </label>
                <textarea
                  rows={3}
                  value={editingReel.caption}
                  onChange={(e) => setEditingReel({ ...editingReel, caption: e.target.value })}
                  placeholder="Share the full routine breakdown or quote from the creator..."
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              {/* Linked Product Selection */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-900 block">
                  Featured Product in Reel
                </span>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Select Catalog Product (Auto-fills details)
                  </label>
                  <select
                    onChange={(e) => {
                      const selected = products.find((p) => p.id === e.target.value);
                      if (selected) {
                        setEditingReel({
                          ...editingReel,
                          productName: selected.name,
                          productPrice: `₹${selected.base_price}`,
                          productUrl: `/products/${selected.slug}`,
                        });
                      }
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                  >
                    <option value="">-- Choose a Product --</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (₹{p.base_price})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Display Product Name
                    </label>
                    <input
                      type="text"
                      value={editingReel.productName}
                      onChange={(e) => setEditingReel({ ...editingReel, productName: e.target.value })}
                      placeholder="CervicalPro™ Traction Device"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Display Product Price
                    </label>
                    <input
                      type="text"
                      value={editingReel.productPrice}
                      onChange={(e) => setEditingReel({ ...editingReel, productPrice: e.target.value })}
                      placeholder="₹1,499"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Instagram Post / Video URL
                  </label>
                  <input
                    type="url"
                    value={editingReel.videoUrl}
                    onChange={(e) => setEditingReel({ ...editingReel, videoUrl: e.target.value })}
                    placeholder="https://instagram.com/reel/..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              {/* Reel Active State */}
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={editingReel.enabled !== false}
                  onChange={(e) => setEditingReel({ ...editingReel, enabled: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <span className="text-xs font-bold text-slate-700">Enable this reel on storefront</span>
              </label>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-100 bg-slate-50/70">
              <button
                type="button"
                onClick={() => setIsEditingReelModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveReel}
                className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
