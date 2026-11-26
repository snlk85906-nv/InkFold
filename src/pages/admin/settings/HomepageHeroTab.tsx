import React, { useState, useEffect, useRef } from "react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useUpdateStoreSetting } from "@/hooks/useAdminSettings";
import { useProducts } from "@/hooks/useProducts";
import type {
  HomepageConfig,
  ReelsConfig,
  ReelItem,
} from "@/types/storeSettings";
import {
  DEFAULT_HOMEPAGE_CONFIG,
  DEFAULT_REELS_CONFIG,
} from "@/config/defaultStoreSettings";
import { uploadBrandAsset } from "@/utils/supabaseStorage";
import { ImageSelectionModal } from "@/components/admin/ImageSelectionModal";
import {
  extractInstagramShortcode,
  fetchInstagramReelMeta,
} from "@/utils/instagramReel";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Home,
  Save,
  Loader2,
  Plus,
  Trash2,
  MoveUp,
  MoveDown,
  Sparkles,
  Zap,
  ShieldCheck,
  Truck,
  Star,
  CheckCircle2,
  Film,
  Instagram,
  Upload,
  Image as ImageIcon,
  Play,
  RotateCcw,
  HelpCircle,
  MessageSquare,
  Package,
  Layers,
  Clock,
  Layout,
  Sliders,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

export function HomepageHeroTab() {
  const { data: dbHomepage, isLoading: loadingHome } =
    useStoreSettings<HomepageConfig>("homepage_config");
  const { data: dbReels, isLoading: loadingReels } =
    useStoreSettings<ReelsConfig>("reels_config");
  const { data: productsData } = useProducts({ limit: 100 });
  const products = productsData?.products || [];

  const updateSettingMutation = useUpdateStoreSetting();

  // Local state for homepage config
  const [home, setHome] = useState<HomepageConfig>(() => ({
    ...DEFAULT_HOMEPAGE_CONFIG,
    ...(dbHomepage || {}),
    announcements: {
      ...DEFAULT_HOMEPAGE_CONFIG.announcements,
      ...(dbHomepage?.announcements || {}),
      bar_style: {
        ...DEFAULT_HOMEPAGE_CONFIG.announcements.bar_style,
        ...(dbHomepage?.announcements?.bar_style || {}),
      },
      items:
        dbHomepage?.announcements?.items ||
        DEFAULT_HOMEPAGE_CONFIG.announcements.items,
    },
    hero: {
      ...DEFAULT_HOMEPAGE_CONFIG.hero,
      ...(dbHomepage?.hero || {}),
      primary_cta: {
        ...DEFAULT_HOMEPAGE_CONFIG.hero.primary_cta,
        ...(dbHomepage?.hero?.primary_cta || {}),
      },
      secondary_cta: {
        ...DEFAULT_HOMEPAGE_CONFIG.hero.secondary_cta,
        ...(dbHomepage?.hero?.secondary_cta || {}),
      },
      trust_indicators:
        dbHomepage?.hero?.trust_indicators ||
        DEFAULT_HOMEPAGE_CONFIG.hero.trust_indicators,
    },
    spotlight_product: {
      ...DEFAULT_HOMEPAGE_CONFIG.spotlight_product,
      ...(dbHomepage?.spotlight_product || {}),
      bundles:
        dbHomepage?.spotlight_product?.bundles ||
        DEFAULT_HOMEPAGE_CONFIG.spotlight_product.bundles,
    },
    sections_order:
      dbHomepage?.sections_order || DEFAULT_HOMEPAGE_CONFIG.sections_order,
    trust_bar: {
      ...DEFAULT_HOMEPAGE_CONFIG.trust_bar,
      ...(dbHomepage?.trust_bar || {}),
      items:
        dbHomepage?.trust_bar?.items || DEFAULT_HOMEPAGE_CONFIG.trust_bar.items,
    },
    testimonials: {
      ...DEFAULT_HOMEPAGE_CONFIG.testimonials,
      ...(dbHomepage?.testimonials || {}),
      items:
        dbHomepage?.testimonials?.items ||
        DEFAULT_HOMEPAGE_CONFIG.testimonials.items,
    },
    faq: {
      ...DEFAULT_HOMEPAGE_CONFIG.faq,
      ...(dbHomepage?.faq || {}),
      items: dbHomepage?.faq?.items || DEFAULT_HOMEPAGE_CONFIG.faq.items,
    },
  }));

  // Local state for reels config
  const [reels, setReels] = useState<ReelsConfig>(() => ({
    ...DEFAULT_REELS_CONFIG,
    ...(dbReels || {}),
    display: {
      ...DEFAULT_REELS_CONFIG.display,
      ...(dbReels?.display || {}),
    },
    items: dbReels?.items || DEFAULT_REELS_CONFIG.items,
  }));

  const [isSaving, setIsSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState<string | null>(null);

  // Modal / accordion state for editing a reel & media library picker
  const [editingReel, setEditingReel] = useState<ReelItem | null>(null);
  const [fetchingReelId, setFetchingReelId] = useState<string | null>(null);
  const [mediaPickerTarget, setMediaPickerTarget] = useState<{
    type: "testimonial_avatar" | "reel_thumb" | "reel_avatar";
    id: string;
  } | null>(null);

  const handleFetchInstagramReel = async (reelId: string, url: string) => {
    if (!url.trim()) {
      toast.error("Paste an official Instagram Reel URL first.");
      return;
    }
    setFetchingReelId(reelId);
    try {
      const meta = await fetchInstagramReelMeta(url.trim());
      setReels((prev) => ({
        ...prev,
        items: prev.items.map((r) =>
          r.id === reelId
            ? {
                ...r,
                video_url: url.trim(),
                thumbnail_url: meta.thumbnail_url || r.thumbnail_url,
                creator_name: meta.creator_name || r.creator_name,
                creator_handle: meta.creator_handle || r.creator_handle,
                title: meta.title || r.title,
                caption: meta.caption || r.caption,
                likes_count: meta.likes_count || r.likes_count,
                views_count: meta.views_count || (r.views_count === "184K" ? "" : r.views_count),
              }
            : r
        ),
      }));
      toast.success("Fetched reel info from Instagram!");
    } catch (err: any) {
      toast.warning(err.message || "Could not fetch Instagram metadata.");
    } finally {
      setFetchingReelId(null);
    }
  };

  // Sync from DB once loaded
  const prevHomeRef = useRef<string | null>(null);
  useEffect(() => {
    if (dbHomepage) {
      const serialized = JSON.stringify(dbHomepage);
      if (prevHomeRef.current !== serialized) {
        prevHomeRef.current = serialized;
        setHome({
          ...DEFAULT_HOMEPAGE_CONFIG,
          ...dbHomepage,
          announcements: {
            ...DEFAULT_HOMEPAGE_CONFIG.announcements,
            ...(dbHomepage.announcements || {}),
            bar_style: {
              ...DEFAULT_HOMEPAGE_CONFIG.announcements.bar_style,
              ...(dbHomepage.announcements?.bar_style || {}),
            },
            items:
              dbHomepage.announcements?.items ||
              DEFAULT_HOMEPAGE_CONFIG.announcements.items,
          },
          hero: {
            ...DEFAULT_HOMEPAGE_CONFIG.hero,
            ...(dbHomepage.hero || {}),
            primary_cta: {
              ...DEFAULT_HOMEPAGE_CONFIG.hero.primary_cta,
              ...(dbHomepage.hero?.primary_cta || {}),
            },
            secondary_cta: {
              ...DEFAULT_HOMEPAGE_CONFIG.hero.secondary_cta,
              ...(dbHomepage.hero?.secondary_cta || {}),
            },
            trust_indicators:
              dbHomepage.hero?.trust_indicators ||
              DEFAULT_HOMEPAGE_CONFIG.hero.trust_indicators,
          },
          spotlight_product: {
            ...DEFAULT_HOMEPAGE_CONFIG.spotlight_product,
            ...(dbHomepage.spotlight_product || {}),
            bundles:
              dbHomepage.spotlight_product?.bundles ||
              DEFAULT_HOMEPAGE_CONFIG.spotlight_product.bundles,
          },
          sections_order:
            dbHomepage.sections_order ||
            DEFAULT_HOMEPAGE_CONFIG.sections_order,
          trust_bar: {
            ...DEFAULT_HOMEPAGE_CONFIG.trust_bar,
            ...(dbHomepage.trust_bar || {}),
            items:
              dbHomepage.trust_bar?.items ||
              DEFAULT_HOMEPAGE_CONFIG.trust_bar.items,
          },
          testimonials: {
            ...DEFAULT_HOMEPAGE_CONFIG.testimonials,
            ...(dbHomepage.testimonials || {}),
            items:
              dbHomepage.testimonials?.items ||
              DEFAULT_HOMEPAGE_CONFIG.testimonials.items,
          },
          faq: {
            ...DEFAULT_HOMEPAGE_CONFIG.faq,
            ...(dbHomepage.faq || {}),
            items: dbHomepage.faq?.items || DEFAULT_HOMEPAGE_CONFIG.faq.items,
          },
        });
      }
    }
  }, [dbHomepage]);

  const prevReelsRef = useRef<string | null>(null);
  useEffect(() => {
    if (dbReels) {
      const serialized = JSON.stringify(dbReels);
      if (prevReelsRef.current !== serialized) {
        prevReelsRef.current = serialized;
        setReels({
          ...DEFAULT_REELS_CONFIG,
          ...dbReels,
          display: {
            ...DEFAULT_REELS_CONFIG.display,
            ...(dbReels.display || {}),
          },
          items: dbReels.items || DEFAULT_REELS_CONFIG.items,
        });
      }
    }
  }, [dbReels]);

  // Save handler for both homepage_config and reels_config
  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      await Promise.all([
        updateSettingMutation.mutateAsync({
          key: "homepage_config",
          value: home,
        }),
        updateSettingMutation.mutateAsync({
          key: "reels_config",
          value: reels,
        }),
      ]);
      toast.success("Homepage & Reels configuration saved successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save homepage settings");
    } finally {
      setIsSaving(false);
    }
  };

  // Image upload helper
  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "hero_bg" | "testimonial" | "reel" | "reel_avatar",
    extraId?: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(type + (extraId || ""));
    try {
      const res = await uploadBrandAsset(file, "homepage");
      if (res.error || !res.url) {
        toast.error(res.error || "Upload failed");
        return;
      }

      if (type === "hero_bg") {
        setHome((prev) => ({
          ...prev,
          hero: { ...prev.hero, background_image_url: res.url! },
        }));
        toast.success("Hero background image uploaded!");
      } else if (type === "testimonial" && extraId) {
        setHome((prev) => ({
          ...prev,
          testimonials: {
            ...prev.testimonials,
            items: prev.testimonials.items.map((item) =>
              item.id === extraId ? { ...item, avatar_url: res.url! } : item
            ),
          },
        }));
        toast.success("Avatar image uploaded!");
      } else if (type === "reel" && extraId) {
        setReels((prev) => ({
          ...prev,
          items: prev.items.map((r) =>
            r.id === extraId ? { ...r, thumbnail_url: res.url! } : r
          ),
        }));
        if (editingReel && editingReel.id === extraId) {
          setEditingReel({ ...editingReel, thumbnail_url: res.url! });
        }
        toast.success("Reel thumbnail uploaded!");
      } else if (type === "reel_avatar" && extraId) {
        setReels((prev) => ({
          ...prev,
          items: prev.items.map((r) =>
            r.id === extraId ? { ...r, creator_avatar_url: res.url! } : r
          ),
        }));
        toast.success("Creator avatar uploaded!");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to upload image");
    } finally {
      setUploadingImage(null);
    }
  };

  if (loadingHome || loadingReels) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="text-xs text-slate-500 font-medium">
          Loading homepage & hero configuration...
        </p>
      </div>
    );
  }

  // Section names mapping for drag/sort
  const SECTION_LABELS: Record<string, { label: string; icon: any }> = {
    hero: { label: "Hero Banner", icon: Home },
    trust_bar: { label: "Trust Badges Bar", icon: ShieldCheck },
    spotlight: { label: "Spotlight Product & Bundles", icon: Sparkles },
    categories: { label: "Shop by Category Grid", icon: Layout },
    reels: { label: "Instagram Social Reels", icon: Instagram },
    testimonials: { label: "Customer Reviews & Social Proof", icon: Star },
    faq: { label: "Frequently Asked Questions", icon: HelpCircle },
  };

  const moveSectionOrder = (index: number, direction: "up" | "down") => {
    const list = [...home.sections_order];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= list.length) return;
    const temp = list[index];
    list[index] = list[targetIndex];
    list[targetIndex] = temp;
    setHome({ ...home, sections_order: list });
  };

  return (
    <div className="space-y-8">
      {/* ── Page Header / Sticky Action Bar ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Home className="h-5 w-5 text-emerald-600" />
            Homepage & Hero Configuration
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure announcement bar, hero banner, spotlight product, trust
            bar, testimonials, FAQ, and Instagram video reels.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSaveAll}
          disabled={isSaving}
          className="flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700 shadow-md transition disabled:opacity-50 cursor-pointer"
        >
          {isSaving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>Save Homepage & Reels</span>
        </button>
      </div>

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* 1. ANNOUNCEMENT BAR SUB-SECTION                                       */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Zap className="h-4 w-4 text-amber-500" />
              <span>Announcement Bar</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Sticky or top rotating message strip shown at the very top of the
              entire storefront.
            </p>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <span className="text-xs font-semibold text-slate-700">Enabled:</span>
            <input
              type="checkbox"
              checked={home.announcements.enabled}
              onChange={(e) =>
                setHome({
                  ...home,
                  announcements: {
                    ...home.announcements,
                    enabled: e.target.checked,
                  },
                })
              }
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
          </label>
        </div>

        {/* Live Preview of Announcement Bar */}
        {home.announcements.enabled && (
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Live Preview:
            </span>
            <div
              style={{
                background: `linear-gradient(to right, ${home.announcements.bar_style.bg_gradient_from}, ${home.announcements.bar_style.bg_gradient_to})`,
                color: home.announcements.bar_style.text_color,
                height: home.announcements.bar_style.height || "40px",
                fontSize: home.announcements.bar_style.font_size || "13px",
              }}
              className="w-full rounded-xl flex items-center justify-center px-4 font-semibold text-center transition-all shadow-inner"
            >
              <span>
                {home.announcements.items[0]?.text || "No announcement text"}
              </span>
            </div>
          </div>
        )}

        {/* Bar Style Settings */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Gradient From
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={home.announcements.bar_style.bg_gradient_from || "#059669"}
                onChange={(e) =>
                  setHome({
                    ...home,
                    announcements: {
                      ...home.announcements,
                      bar_style: {
                        ...home.announcements.bar_style,
                        bg_gradient_from: e.target.value,
                      },
                    },
                  })
                }
                className="h-8 w-8 rounded-lg border border-slate-300 cursor-pointer p-0.5 bg-white"
              />
              <input
                type="text"
                value={home.announcements.bar_style.bg_gradient_from}
                onChange={(e) =>
                  setHome({
                    ...home,
                    announcements: {
                      ...home.announcements,
                      bar_style: {
                        ...home.announcements.bar_style,
                        bg_gradient_from: e.target.value,
                      },
                    },
                  })
                }
                className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Gradient To
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={home.announcements.bar_style.bg_gradient_to || "#0f766e"}
                onChange={(e) =>
                  setHome({
                    ...home,
                    announcements: {
                      ...home.announcements,
                      bar_style: {
                        ...home.announcements.bar_style,
                        bg_gradient_to: e.target.value,
                      },
                    },
                  })
                }
                className="h-8 w-8 rounded-lg border border-slate-300 cursor-pointer p-0.5 bg-white"
              />
              <input
                type="text"
                value={home.announcements.bar_style.bg_gradient_to}
                onChange={(e) =>
                  setHome({
                    ...home,
                    announcements: {
                      ...home.announcements,
                      bar_style: {
                        ...home.announcements.bar_style,
                        bg_gradient_to: e.target.value,
                      },
                    },
                  })
                }
                className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Text Color
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={home.announcements.bar_style.text_color || "#ffffff"}
                onChange={(e) =>
                  setHome({
                    ...home,
                    announcements: {
                      ...home.announcements,
                      bar_style: {
                        ...home.announcements.bar_style,
                        text_color: e.target.value,
                      },
                    },
                  })
                }
                className="h-8 w-8 rounded-lg border border-slate-300 cursor-pointer p-0.5 bg-white"
              />
              <input
                type="text"
                value={home.announcements.bar_style.text_color}
                onChange={(e) =>
                  setHome({
                    ...home,
                    announcements: {
                      ...home.announcements,
                      bar_style: {
                        ...home.announcements.bar_style,
                        text_color: e.target.value,
                      },
                    },
                  })
                }
                className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Rotation Interval (sec)
            </label>
            <input
              type="number"
              min={1}
              max={30}
              value={Math.round(home.announcements.rotation_interval_ms / 1000)}
              onChange={(e) =>
                setHome({
                  ...home,
                  announcements: {
                    ...home.announcements,
                    rotation_interval_ms: Number(e.target.value) * 1000,
                  },
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold"
            />
          </div>
        </div>

        {/* Dismissible Toggle */}
        <div className="flex items-center justify-between pt-1">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={home.announcements.bar_style.dismissible}
              onChange={(e) =>
                setHome({
                  ...home,
                  announcements: {
                    ...home.announcements,
                    bar_style: {
                      ...home.announcements.bar_style,
                      dismissible: e.target.checked,
                    },
                  },
                })
              }
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            Allow customer to dismiss announcement bar (saved for{" "}
            {home.announcements.bar_style.dismiss_duration_hours || 24} hours)
          </label>
        </div>

        {/* Announcement Messages List */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              Rotating Messages ({home.announcements.items.length})
            </span>
            <button
              type="button"
              onClick={() => {
                const newId = `ann-${Date.now()}`;
                setHome({
                  ...home,
                  announcements: {
                    ...home.announcements,
                    items: [
                      ...home.announcements.items,
                      {
                        id: newId,
                        text: "🎉 New Announcement Offer",
                        link: "/products",
                        icon: "",
                        enabled: true,
                        order: home.announcements.items.length + 1,
                      },
                    ],
                  },
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition"
            >
              <Plus className="h-3 w-3" />
              <span>Add Message</span>
            </button>
          </div>

          <div className="space-y-2">
            {home.announcements.items.map((item, idx) => (
              <div
                key={item.id || idx}
                className="flex items-center gap-2 rounded-xl border border-slate-200 p-2.5 bg-slate-50/70"
              >
                {/* Reorder Buttons */}
                <div className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => {
                      const items = [...home.announcements.items];
                      const temp = items[idx];
                      items[idx] = items[idx - 1];
                      items[idx - 1] = temp;
                      setHome({
                        ...home,
                        announcements: { ...home.announcements, items },
                      });
                    }}
                    className="p-0.5 text-slate-400 hover:text-slate-800 disabled:opacity-30"
                  >
                    <MoveUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === home.announcements.items.length - 1}
                    onClick={() => {
                      const items = [...home.announcements.items];
                      const temp = items[idx];
                      items[idx] = items[idx + 1];
                      items[idx + 1] = temp;
                      setHome({
                        ...home,
                        announcements: { ...home.announcements, items },
                      });
                    }}
                    className="p-0.5 text-slate-400 hover:text-slate-800 disabled:opacity-30"
                  >
                    <MoveDown className="h-3 w-3" />
                  </button>
                </div>

                <input
                  type="text"
                  value={item.text}
                  placeholder="Message text..."
                  onChange={(e) => {
                    const items = [...home.announcements.items];
                    items[idx].text = e.target.value;
                    setHome({
                      ...home,
                      announcements: { ...home.announcements, items },
                    });
                  }}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 font-medium"
                />

                <input
                  type="text"
                  value={item.link}
                  placeholder="Target URL (/products)"
                  onChange={(e) => {
                    const items = [...home.announcements.items];
                    items[idx].link = e.target.value;
                    setHome({
                      ...home,
                      announcements: { ...home.announcements, items },
                    });
                  }}
                  className="w-36 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 font-mono"
                />

                <button
                  type="button"
                  onClick={() => {
                    const items = home.announcements.items.filter(
                      (_, i) => i !== idx
                    );
                    setHome({
                      ...home,
                      announcements: { ...home.announcements, items },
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

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* 2. HERO SECTION SUB-SECTION                                            */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-6">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Layout className="h-4 w-4 text-emerald-600" />
            <span>Hero Banner Section</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            The main above-the-fold centerpiece that converts incoming visitors.
          </p>
        </div>

        {/* Layout Selector */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
            Hero Layout Style
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { id: "split", label: "Split (Text + Product)", desc: "Best for single physical product focus" },
              { id: "fullwidth", label: "Fullwidth Hero", desc: "Edge-to-edge high impact visual banner" },
              { id: "centered", label: "Centered Minimal", desc: "Clean headline & high urgency CTA" },
              { id: "video", label: "Video Background", desc: "Immersive looping video background" },
            ].map((layout) => (
              <button
                key={layout.id}
                type="button"
                onClick={() =>
                  setHome({
                    ...home,
                    hero: { ...home.hero, layout: layout.id as any },
                  })
                }
                className={cn(
                  "p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between",
                  home.hero.layout === layout.id
                    ? "border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-500/20"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                )}
              >
                <div>
                  <span className="text-xs font-bold text-slate-900 block">
                    {layout.label}
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    {layout.desc}
                  </span>
                </div>
                <div className="mt-2 text-[10px] font-bold text-emerald-700">
                  {home.hero.layout === layout.id ? "✓ Active" : "Select"}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Badge & Headline */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Top Badge Text
            </label>
            <input
              type="text"
              value={home.hero.badge_text || ""}
              onChange={(e) =>
                setHome({
                  ...home,
                  hero: { ...home.hero, badge_text: e.target.value },
                })
              }
              placeholder="⚡ Limited Time Offer"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Main Headline
            </label>
            <input
              type="text"
              value={home.hero.headline}
              onChange={(e) =>
                setHome({
                  ...home,
                  hero: { ...home.hero, headline: e.target.value },
                })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-900"
            />
          </div>
        </div>

        {/* Highlight Text & Subheadline */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Headline Highlight Word(s)
            </label>
            <input
              type="text"
              value={home.hero.headline_highlight_text || ""}
              onChange={(e) =>
                setHome({
                  ...home,
                  hero: {
                    ...home.hero,
                    headline_highlight_text: e.target.value,
                  },
                })
              }
              placeholder="Word(s) colored in primary green"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-emerald-700 font-bold"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Subheadline Description
            </label>
            <textarea
              rows={2}
              value={home.hero.subheadline}
              onChange={(e) =>
                setHome({
                  ...home,
                  hero: { ...home.hero, subheadline: e.target.value },
                })
              }
              className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800"
            />
          </div>
        </div>

        {/* CTAs (Primary & Secondary) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
          {/* Primary CTA */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-900 block">
              Primary Action Button
            </span>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Button Text"
                value={home.hero.primary_cta.text}
                onChange={(e) =>
                  setHome({
                    ...home,
                    hero: {
                      ...home.hero,
                      primary_cta: {
                        ...home.hero.primary_cta,
                        text: e.target.value,
                      },
                    },
                  })
                }
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold"
              />
              <input
                type="text"
                placeholder="URL Path (/products)"
                value={home.hero.primary_cta.link}
                onChange={(e) =>
                  setHome({
                    ...home,
                    hero: {
                      ...home.hero,
                      primary_cta: {
                        ...home.hero.primary_cta,
                        link: e.target.value,
                      },
                    },
                  })
                }
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                Button Style:
              </label>
              <select
                value={home.hero.primary_cta.style}
                onChange={(e) =>
                  setHome({
                    ...home,
                    hero: {
                      ...home.hero,
                      primary_cta: {
                        ...home.hero.primary_cta,
                        style: e.target.value as any,
                      },
                    },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs"
              >
                <option value="solid">Solid Primary Color</option>
                <option value="gradient">Gradient Glow</option>
                <option value="outline">Outline</option>
              </select>
            </div>
          </div>

          {/* Secondary CTA */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-900 block">
              Secondary Action Button
            </span>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Button Text"
                value={home.hero.secondary_cta.text}
                onChange={(e) =>
                  setHome({
                    ...home,
                    hero: {
                      ...home.hero,
                      secondary_cta: {
                        ...home.hero.secondary_cta,
                        text: e.target.value,
                      },
                    },
                  })
                }
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold"
              />
              <input
                type="text"
                placeholder="URL Path (/about)"
                value={home.hero.secondary_cta.link}
                onChange={(e) =>
                  setHome({
                    ...home,
                    hero: {
                      ...home.hero,
                      secondary_cta: {
                        ...home.hero.secondary_cta,
                        link: e.target.value,
                      },
                    },
                  })
                }
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                Button Style:
              </label>
              <select
                value={home.hero.secondary_cta.style}
                onChange={(e) =>
                  setHome({
                    ...home,
                    hero: {
                      ...home.hero,
                      secondary_cta: {
                        ...home.hero.secondary_cta,
                        style: e.target.value as any,
                      },
                    },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs"
              >
                <option value="outline">Outline Border</option>
                <option value="solid">Solid Fill</option>
                <option value="text">Subtle Text Link</option>
              </select>
            </div>
          </div>
        </div>

        {/* Background Image Upload & Opacity Slider */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Hero Background Image
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="https://..."
                value={home.hero.background_image_url}
                onChange={(e) =>
                  setHome({
                    ...home,
                    hero: {
                      ...home.hero,
                      background_image_url: e.target.value,
                    },
                  })
                }
                className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-mono"
              />
              <label className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition cursor-pointer">
                {uploadingImage === "hero_bg" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>Upload</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, "hero_bg")}
                  className="hidden"
                />
              </label>
            </div>

            {home.hero.background_image_url && (
              <div className="mt-2 h-20 rounded-xl overflow-hidden border border-slate-200 bg-slate-900 relative">
                <img
                  src={home.hero.background_image_url}
                  alt="Hero Preview"
                  className="w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0 bg-black"
                  style={{ opacity: home.hero.overlay_opacity ?? 0.3 }}
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Overlay Dark Opacity: {Math.round((home.hero.overlay_opacity ?? 0.3) * 100)}%
            </label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={home.hero.overlay_opacity ?? 0.3}
              onChange={(e) =>
                setHome({
                  ...home,
                  hero: {
                    ...home.hero,
                    overlay_opacity: parseFloat(e.target.value),
                  },
                })
              }
              className="w-full accent-emerald-600 cursor-pointer"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">
              Darkens background image to improve text contrast.
            </span>

            {home.hero.layout === "video" && (
              <div className="mt-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Background MP4 Video URL
                </label>
                <input
                  type="text"
                  placeholder="https://.../video.mp4"
                  value={home.hero.background_video_url || ""}
                  onChange={(e) =>
                    setHome({
                      ...home,
                      hero: {
                        ...home.hero,
                        background_video_url: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-mono"
                />
              </div>
            )}
          </div>
        </div>

        {/* Hero Trust Indicators List */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              Hero Trust Badges Under Buttons
            </span>
            <button
              type="button"
              onClick={() => {
                setHome({
                  ...home,
                  hero: {
                    ...home.hero,
                    trust_indicators: [
                      ...home.hero.trust_indicators,
                      { icon: "check-circle", text: "New Guarantee" },
                    ],
                  },
                });
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 transition"
            >
              <Plus className="h-3 w-3" />
              <span>Add Badge</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {home.hero.trust_indicators.map((ind, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-slate-50"
              >
                <input
                  type="text"
                  value={ind.text}
                  onChange={(e) => {
                    const updated = [...home.hero.trust_indicators];
                    updated[idx].text = e.target.value;
                    setHome({
                      ...home,
                      hero: { ...home.hero, trust_indicators: updated },
                    });
                  }}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium"
                />
                <button
                  type="button"
                  onClick={() => {
                    const updated = home.hero.trust_indicators.filter(
                      (_, i) => i !== idx
                    );
                    setHome({
                      ...home,
                      hero: { ...home.hero, trust_indicators: updated },
                    });
                  }}
                  className="p-1 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* 3. SPOTLIGHT PRODUCT & BUNDLE SELECTOR                                */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-600" />
              <span>Spotlight Product & Bundle Offers</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Highlight your hero best-seller directly on the homepage with an
              urgency countdown and tier bundles.
            </p>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <span className="text-xs font-semibold text-slate-700">Enabled:</span>
            <input
              type="checkbox"
              checked={home.spotlight_product.enabled}
              onChange={(e) =>
                setHome({
                  ...home,
                  spotlight_product: {
                    ...home.spotlight_product,
                    enabled: e.target.checked,
                  },
                })
              }
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
          </label>
        </div>

        {/* Product Selector Dropdown */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Featured Product
            </label>
            <select
              value={home.spotlight_product.product_id || ""}
              onChange={(e) =>
                setHome({
                  ...home,
                  spotlight_product: {
                    ...home.spotlight_product,
                    product_id: e.target.value,
                  },
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
            >
              <option value="">-- Auto Select First Available Product --</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (₹{p.base_price})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Section Title
            </label>
            <input
              type="text"
              value={home.spotlight_product.section_title}
              onChange={(e) =>
                setHome({
                  ...home,
                  spotlight_product: {
                    ...home.spotlight_product,
                    section_title: e.target.value,
                  },
                })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-900"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
            Section Subtitle
          </label>
          <input
            type="text"
            value={home.spotlight_product.section_subtitle}
            onChange={(e) =>
              setHome({
                ...home,
                spotlight_product: {
                  ...home.spotlight_product,
                  section_subtitle: e.target.value,
                },
              })
            }
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
        </div>

        {/* Countdown Timer Config */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-amber-500" />
              Urgency Countdown Timer on Spotlight
            </span>
            <input
              type="checkbox"
              checked={home.spotlight_product.show_countdown}
              onChange={(e) =>
                setHome({
                  ...home,
                  spotlight_product: {
                    ...home.spotlight_product,
                    show_countdown: e.target.checked,
                  },
                })
              }
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
          </div>

          {home.spotlight_product.show_countdown && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Target Countdown End Date & Time:
              </label>
              <input
                type="datetime-local"
                value={
                  home.spotlight_product.countdown_end_date
                    ? new Date(home.spotlight_product.countdown_end_date)
                        .toISOString()
                        .slice(0, 16)
                    : ""
                }
                onChange={(e) =>
                  setHome({
                    ...home,
                    spotlight_product: {
                      ...home.spotlight_product,
                      countdown_end_date: e.target.value
                        ? new Date(e.target.value).toISOString()
                        : "",
                    },
                  })
                }
                className="w-full sm:w-72 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-mono"
              />
            </div>
          )}
        </div>

        {/* Bundle Selector Config */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-900 block">
                Quantity Tier Bundles Selector
              </span>
              <span className="text-[11px] text-slate-500">
                Offers 1-pack, 2-pack (Most Popular), or 3-pack with tiered discounts.
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                const newBundle = {
                  id: `bundle-${Date.now()}`,
                  name: "Family Pack (Buy 2, Get 10% OFF)",
                  quantity: 2,
                  price: 2499,
                  compare_at_price: 3499,
                  badge: "MOST POPULAR",
                  is_default: false,
                };
                setHome({
                  ...home,
                  spotlight_product: {
                    ...home.spotlight_product,
                    bundles: [
                      ...(home.spotlight_product.bundles || []),
                      newBundle,
                    ],
                  },
                });
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition"
            >
              <Plus className="h-3 w-3" />
              <span>Add Bundle Preset</span>
            </button>
          </div>

          <div className="space-y-2">
            {(home.spotlight_product.bundles || []).map((bundle, bIdx) => (
              <div
                key={bundle.id || bIdx}
                className="grid grid-cols-1 sm:grid-cols-6 gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50 items-center"
              >
                <div className="sm:col-span-2">
                  <input
                    type="text"
                    placeholder="Bundle Name"
                    value={bundle.name}
                    onChange={(e) => {
                      const updated = [...home.spotlight_product.bundles];
                      updated[bIdx].name = e.target.value;
                      setHome({
                        ...home,
                        spotlight_product: {
                          ...home.spotlight_product,
                          bundles: updated,
                        },
                      });
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold"
                  />
                </div>

                <div>
                  <input
                    type="number"
                    placeholder="Qty"
                    value={bundle.quantity}
                    onChange={(e) => {
                      const updated = [...home.spotlight_product.bundles];
                      updated[bIdx].quantity = Number(e.target.value);
                      setHome({
                        ...home,
                        spotlight_product: {
                          ...home.spotlight_product,
                          bundles: updated,
                        },
                      });
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                  />
                </div>

                <div>
                  <input
                    type="number"
                    placeholder="Price ₹"
                    value={bundle.price}
                    onChange={(e) => {
                      const updated = [...home.spotlight_product.bundles];
                      updated[bIdx].price = Number(e.target.value);
                      setHome({
                        ...home,
                        spotlight_product: {
                          ...home.spotlight_product,
                          bundles: updated,
                        },
                      });
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-emerald-700"
                  />
                </div>

                <div>
                  <input
                    type="text"
                    placeholder="Badge (e.g. BEST VALUE)"
                    value={bundle.badge || ""}
                    onChange={(e) => {
                      const updated = [...home.spotlight_product.bundles];
                      updated[bIdx].badge = e.target.value;
                      setHome({
                        ...home,
                        spotlight_product: {
                          ...home.spotlight_product,
                          bundles: updated,
                        },
                      });
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px]"
                  />
                </div>

                <div className="flex items-center justify-end gap-2">
                  <label className="text-[10px] font-semibold text-slate-500 flex items-center gap-1 cursor-pointer">
                    <input
                      type="radio"
                      name="default_bundle"
                      checked={bundle.is_default}
                      onChange={() => {
                        const updated = home.spotlight_product.bundles.map(
                          (b, i) => ({ ...b, is_default: i === bIdx })
                        );
                        setHome({
                          ...home,
                          spotlight_product: {
                            ...home.spotlight_product,
                            bundles: updated,
                          },
                        });
                      }}
                    />
                    Default
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = home.spotlight_product.bundles.filter(
                        (_, i) => i !== bIdx
                      );
                      setHome({
                        ...home,
                        spotlight_product: {
                          ...home.spotlight_product,
                          bundles: updated,
                        },
                      });
                    }}
                    className="p-1 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* 4. SECTIONS ORDER DRAG / SORT                                         */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Layers className="h-4 w-4 text-emerald-600" />
            <span>Homepage Sections Order</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Reorder the vertical sequence of sections rendered on the storefront
            homepage.
          </p>
        </div>

        <div className="space-y-2">
          {home.sections_order.map((secKey, idx) => {
            const info = SECTION_LABELS[secKey] || {
              label: secKey,
              icon: Layers,
            };
            const Icon = info.icon;

            return (
              <div
                key={secKey}
                className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50/80"
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-lg bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <Icon className="h-4 w-4 text-emerald-600" />
                  <span className="text-xs font-bold text-slate-900">
                    {info.label}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    ({secKey})
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveSectionOrder(idx, "up")}
                    className="p-1 rounded text-slate-400 hover:text-slate-800 disabled:opacity-30"
                  >
                    <MoveUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === home.sections_order.length - 1}
                    onClick={() => moveSectionOrder(idx, "down")}
                    className="p-1 rounded text-slate-400 hover:text-slate-800 disabled:opacity-30"
                  >
                    <MoveDown className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* 5. TRUST BAR SUB-SECTION                                              */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Trust Bar (Icon Highlights)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Highlight key assurances such as Free Delivery, Warranty, and 30-Day Returns.
            </p>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <span className="text-xs font-semibold text-slate-700">Enabled:</span>
            <input
              type="checkbox"
              checked={home.trust_bar.enabled}
              onChange={(e) =>
                setHome({
                  ...home,
                  trust_bar: { ...home.trust_bar, enabled: e.target.checked },
                })
              }
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
          </label>
        </div>

        <div className="space-y-2">
          {home.trust_bar.items.map((item, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50 items-center"
            >
              <input
                type="text"
                placeholder="Icon Name (truck, shield-check...)"
                value={item.icon}
                onChange={(e) => {
                  const updated = [...home.trust_bar.items];
                  updated[idx].icon = e.target.value;
                  setHome({
                    ...home,
                    trust_bar: { ...home.trust_bar, items: updated },
                  });
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-mono"
              />
              <input
                type="text"
                placeholder="Title"
                value={item.title}
                onChange={(e) => {
                  const updated = [...home.trust_bar.items];
                  updated[idx].title = e.target.value;
                  setHome({
                    ...home,
                    trust_bar: { ...home.trust_bar, items: updated },
                  });
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold"
              />
              <input
                type="text"
                placeholder="Subtitle"
                value={item.subtitle}
                onChange={(e) => {
                  const updated = [...home.trust_bar.items];
                  updated[idx].subtitle = e.target.value;
                  setHome({
                    ...home,
                    trust_bar: { ...home.trust_bar, items: updated },
                  });
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const updated = home.trust_bar.items.filter(
                      (_, i) => i !== idx
                    );
                    setHome({
                      ...home,
                      trust_bar: { ...home.trust_bar, items: updated },
                    });
                  }}
                  className="p-1 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              setHome({
                ...home,
                trust_bar: {
                  ...home.trust_bar,
                  items: [
                    ...home.trust_bar.items,
                    {
                      icon: "check-circle",
                      title: "New Guarantee",
                      subtitle: "Detail description",
                    },
                  ],
                },
              });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Trust Item</span>
          </button>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* 6. TESTIMONIALS SUB-SECTION                                           */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
              <span>Customer Testimonials & Social Proof</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Showcase verified doctor and customer ratings and experiences.
            </p>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <span className="text-xs font-semibold text-slate-700">Enabled:</span>
            <input
              type="checkbox"
              checked={home.testimonials.enabled}
              onChange={(e) =>
                setHome({
                  ...home,
                  testimonials: {
                    ...home.testimonials,
                    enabled: e.target.checked,
                  },
                })
              }
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Section Title
            </label>
            <input
              type="text"
              value={home.testimonials.section_title}
              onChange={(e) =>
                setHome({
                  ...home,
                  testimonials: {
                    ...home.testimonials,
                    section_title: e.target.value,
                  },
                })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Section Subtitle
            </label>
            <input
              type="text"
              value={home.testimonials.section_subtitle}
              onChange={(e) =>
                setHome({
                  ...home,
                  testimonials: {
                    ...home.testimonials,
                    section_subtitle: e.target.value,
                  },
                })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
        </div>

        {/* Testimonials List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              Reviews List ({home.testimonials.items.length})
            </span>
            <button
              type="button"
              onClick={() => {
                const newRev = {
                  id: `test-${Date.now()}`,
                  name: "Pooja Sharma",
                  location: "Bengaluru, India",
                  avatar_url:
                    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80",
                  rating: 5,
                  title: "Zero bleed-through with fountain pens",
                  text: "The 160 GSM pages handle my fountain pens with zero bleed-through!",
                  date: "2 days ago",
                  verified: true,
                  product_name: "A5 Dotted Journal — 160 GSM",
                };
                setHome({
                  ...home,
                  testimonials: {
                    ...home.testimonials,
                    items: [...home.testimonials.items, newRev],
                  },
                });
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition"
            >
              <Plus className="h-3 w-3" />
              <span>Add Testimonial</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {home.testimonials.items.map((item, idx) => (
              <div
                key={item.id || idx}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3 relative"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex flex-col items-center gap-1 shrink-0">
                      <label className="relative cursor-pointer group" title="Upload avatar">
                        <img
                          src={item.avatar_url || "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80"}
                          alt={item.name}
                          className="w-10 h-10 rounded-full object-cover border border-slate-300 group-hover:opacity-75 transition"
                        />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, "testimonial", item.id)}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setMediaPickerTarget({
                            type: "testimonial_avatar",
                            id: item.id,
                          })
                        }
                        className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                        title="Select avatar from Media Library"
                      >
                        <ImageIcon className="h-2.5 w-2.5" />
                        <span>Pick</span>
                      </button>
                    </div>
                    <div>
                      <input
                        type="text"
                        value={item.name}
                        placeholder="Reviewer Name"
                        onChange={(e) => {
                          const updated = [...home.testimonials.items];
                          updated[idx].name = e.target.value;
                          setHome({
                            ...home,
                            testimonials: {
                              ...home.testimonials,
                              items: updated,
                            },
                          });
                        }}
                        className="rounded border border-slate-200 bg-white px-2 py-0.5 text-xs font-bold text-slate-900"
                      />
                      <input
                        type="text"
                        value={item.location}
                        placeholder="City, Country"
                        onChange={(e) => {
                          const updated = [...home.testimonials.items];
                          updated[idx].location = e.target.value;
                          setHome({
                            ...home,
                            testimonials: {
                              ...home.testimonials,
                              items: updated,
                            },
                          });
                        }}
                        className="block mt-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-500"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const updated = home.testimonials.items.filter(
                        (_, i) => i !== idx
                      );
                      setHome({
                        ...home,
                        testimonials: {
                          ...home.testimonials,
                          items: updated,
                        },
                      });
                    }}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <input
                  type="text"
                  value={item.product_name || ""}
                  placeholder="Product Name (e.g. A5 Dotted Journal — 160 GSM)"
                  onChange={(e) => {
                    const updated = [...home.testimonials.items];
                    updated[idx].product_name = e.target.value;
                    setHome({
                      ...home,
                      testimonials: { ...home.testimonials, items: updated },
                    });
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-700"
                />

                <input
                  type="text"
                  value={item.title || ""}
                  placeholder="Heading / Pull-Quote (e.g. Zero bleed-through with fountain pens)"
                  onChange={(e) => {
                    const updated = [...home.testimonials.items];
                    updated[idx].title = e.target.value;
                    setHome({
                      ...home,
                      testimonials: { ...home.testimonials, items: updated },
                    });
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900"
                />

                <textarea
                  rows={2}
                  value={item.text}
                  placeholder="Review comment..."
                  onChange={(e) => {
                    const updated = [...home.testimonials.items];
                    updated[idx].text = e.target.value;
                    setHome({
                      ...home,
                      testimonials: { ...home.testimonials, items: updated },
                    });
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs"
                />

                <div className="flex items-center justify-between text-xs pt-1">
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] font-bold text-slate-600">
                      Rating:
                    </span>
                    <select
                      value={item.rating}
                      onChange={(e) => {
                        const updated = [...home.testimonials.items];
                        updated[idx].rating = Number(e.target.value);
                        setHome({
                          ...home,
                          testimonials: {
                            ...home.testimonials,
                            items: updated,
                          },
                        });
                      }}
                      className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-xs font-bold text-amber-600"
                    >
                      {[5, 4, 3, 2, 1].map((r) => (
                        <option key={r} value={r}>
                          {r} Stars
                        </option>
                      ))}
                    </select>
                  </div>

                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.verified}
                      onChange={(e) => {
                        const updated = [...home.testimonials.items];
                        updated[idx].verified = e.target.checked;
                        setHome({
                          ...home,
                          testimonials: {
                            ...home.testimonials,
                            items: updated,
                          },
                        });
                      }}
                      className="rounded border-slate-300 text-emerald-600"
                    />
                    Verified Buyer
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* 7. FAQ SUB-SECTION                                                    */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-emerald-600" />
              <span>FAQ Accordion Section</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Address common buyer questions, usage guidelines, and return policies.
            </p>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <span className="text-xs font-semibold text-slate-700">Enabled:</span>
            <input
              type="checkbox"
              checked={home.faq.enabled}
              onChange={(e) =>
                setHome({
                  ...home,
                  faq: { ...home.faq, enabled: e.target.checked },
                })
              }
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Section Title
            </label>
            <input
              type="text"
              value={home.faq.section_title}
              onChange={(e) =>
                setHome({
                  ...home,
                  faq: { ...home.faq, section_title: e.target.value },
                })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Section Subtitle
            </label>
            <input
              type="text"
              value={home.faq.section_subtitle}
              onChange={(e) =>
                setHome({
                  ...home,
                  faq: { ...home.faq, section_subtitle: e.target.value },
                })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="space-y-3 pt-2">
          {home.faq.items.map((item, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  placeholder="Question..."
                  value={item.question}
                  onChange={(e) => {
                    const updated = [...home.faq.items];
                    updated[idx].question = e.target.value;
                    setHome({
                      ...home,
                      faq: { ...home.faq, items: updated },
                    });
                  }}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => {
                    const updated = home.faq.items.filter((_, i) => i !== idx);
                    setHome({
                      ...home,
                      faq: { ...home.faq, items: updated },
                    });
                  }}
                  className="p-1 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <textarea
                rows={2}
                placeholder="Answer explanation..."
                value={item.answer}
                onChange={(e) => {
                  const updated = [...home.faq.items];
                  updated[idx].answer = e.target.value;
                  setHome({
                    ...home,
                    faq: { ...home.faq, items: updated },
                  });
                }}
                className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-800"
              />
            </div>
          ))}

          <button
            type="button"
            onClick={() => {
              setHome({
                ...home,
                faq: {
                  ...home.faq,
                  items: [
                    ...home.faq.items,
                    {
                      question: "How long should I use cervical traction per day?",
                      answer:
                        "Doctors typically recommend starting with 10–15 minutes once or twice daily.",
                      order: home.faq.items.length + 1,
                    },
                  ],
                },
              });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Q&A Item</span>
          </button>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* 8. INSTAGRAM REELS (EDITS reels_config)                               */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Instagram className="h-4 w-4 text-pink-600" />
              <span>Instagram Reels Video Showcase</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Curate real customer demonstrations, PT exercises, and viral reels on your storefront.
            </p>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <span className="text-xs font-semibold text-slate-700">Enabled:</span>
            <input
              type="checkbox"
              checked={reels.enabled}
              onChange={(e) =>
                setReels({ ...reels, enabled: e.target.checked })
              }
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Section Title
            </label>
            <input
              type="text"
              value={reels.section_title}
              onChange={(e) =>
                setReels({ ...reels, section_title: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Section Subtitle
            </label>
            <input
              type="text"
              value={reels.section_subtitle}
              onChange={(e) =>
                setReels({ ...reels, section_subtitle: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
        </div>

        {/* Reels List */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              Reels Items ({reels.items.length})
            </span>
            <button
              type="button"
              onClick={() => {
                const newReel: ReelItem = {
                  id: `reel-${Date.now()}`,
                  title: "160 GSM Dotted Journal Pen Test",
                  thumbnail_url:
                    "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&h=1067&q=80",
                  video_url: "https://instagram.com",
                  creator_name: "Aarav Mehta",
                  creator_handle: "@journalwithaarav",
                  creator_role: "Bullet Journal Artist",
                  creator_avatar_url: "",
                  views_count: "",
                  likes_count: "",
                  caption: "Putting our 160 GSM dotted journal to the ultimate fountain pen & watercolor test!",
                  product_link: "/products",
                  product_name: "A5 Dotted Journal — 160 GSM",
                  product_price: "₹349",
                  enabled: true,
                  order: reels.items.length + 1,
                };
                setReels({ ...reels, items: [...reels.items, newReel] });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition"
            >
              <Plus className="h-3 w-3" />
              <span>Add Reel Item</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reels.items.map((reel, rIdx) => (
              <div
                key={reel.id || rIdx}
                className={cn(
                  "p-4 rounded-xl border bg-slate-50/70 space-y-3 relative transition",
                  reel.enabled ? "border-slate-200" : "border-slate-200 opacity-60"
                )}
              >
                <div className="flex gap-3">
                  {/* Thumbnail */}
                  <div className="relative w-20 aspect-[9/16] rounded-lg overflow-hidden bg-slate-900 shrink-0 border border-slate-300">
                    {reel.thumbnail_url ? (
                      <img
                        src={reel.thumbnail_url}
                        alt={reel.creator_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-500">
                        <Film className="h-6 w-6" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                      <Play className="h-4 w-4 fill-white text-white drop-shadow" />
                    </div>
                  </div>

                  <div className="flex-1 space-y-2 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <label className="relative cursor-pointer group shrink-0" title="Upload creator avatar">
                          {reel.creator_avatar_url ? (
                            <img
                              src={reel.creator_avatar_url}
                              alt={reel.creator_name}
                              className="w-7 h-7 rounded-full object-cover border border-slate-300 group-hover:opacity-75 transition"
                            />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center text-[10px] font-bold border border-slate-300 group-hover:opacity-75 transition">
                              {(reel.creator_name || "CR").slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleFileUpload(e, "reel_avatar", reel.id)}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setMediaPickerTarget({
                              type: "reel_avatar",
                              id: reel.id,
                            })
                          }
                          className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer shrink-0"
                          title="Pick creator avatar from Media Library"
                        >
                          <ImageIcon className="h-2.5 w-2.5" />
                          <span>Avatar</span>
                        </button>
                        <input
                          type="text"
                          placeholder="Creator Name"
                          value={reel.creator_name}
                          onChange={(e) => {
                            const updated = [...reels.items];
                            updated[rIdx].creator_name = e.target.value;
                            setReels({ ...reels, items: updated });
                          }}
                          className="rounded border border-slate-200 bg-white px-2 py-0.5 text-xs font-bold text-slate-900 flex-1 min-w-0"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const updated = reels.items.filter((_, i) => i !== rIdx);
                          setReels({ ...reels, items: updated });
                        }}
                        className="text-slate-400 hover:text-rose-600 shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Handle (@creator)"
                        value={reel.creator_handle}
                        onChange={(e) => {
                          const updated = [...reels.items];
                          updated[rIdx].creator_handle = e.target.value;
                          setReels({ ...reels, items: updated });
                        }}
                        className="w-full rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-pink-600 font-semibold"
                      />
                      <input
                        type="text"
                        placeholder="Role (e.g. Desk Curator)"
                        value={reel.creator_role || ""}
                        onChange={(e) => {
                          const updated = [...reels.items];
                          updated[rIdx].creator_role = e.target.value;
                          setReels({ ...reels, items: updated });
                        }}
                        className="w-full rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-600"
                      />
                    </div>

                    <input
                      type="text"
                      placeholder="Reel Heading / Title"
                      value={reel.title || ""}
                      onChange={(e) => {
                        const updated = [...reels.items];
                        updated[rIdx].title = e.target.value;
                        setReels({ ...reels, items: updated });
                      }}
                      className="w-full rounded border border-slate-200 bg-white px-2 py-0.5 text-xs font-semibold text-slate-900"
                    />

                    <input
                      type="text"
                      placeholder="Caption / Description"
                      value={reel.caption}
                      onChange={(e) => {
                        const updated = [...reels.items];
                        updated[rIdx].caption = e.target.value;
                        setReels({ ...reels, items: updated });
                      }}
                      className="w-full rounded border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-700"
                    />

                    <div className="grid grid-cols-3 gap-2 text-[11px]">
                      <input
                        type="text"
                        placeholder="Product Name"
                        value={reel.product_name || ""}
                        onChange={(e) => {
                          const updated = [...reels.items];
                          updated[rIdx].product_name = e.target.value;
                          setReels({ ...reels, items: updated });
                        }}
                        className="col-span-2 rounded border border-slate-200 bg-white px-2 py-0.5 text-slate-700"
                      />
                      <input
                        type="text"
                        placeholder="Price (₹349)"
                        value={reel.product_price || ""}
                        onChange={(e) => {
                          const updated = [...reels.items];
                          updated[rIdx].product_price = e.target.value;
                          setReels({ ...reels, items: updated });
                        }}
                        className="rounded border border-slate-200 bg-white px-2 py-0.5 font-semibold text-emerald-700"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <input
                        type="text"
                        placeholder="Product Link (/products)"
                        value={reel.product_link || ""}
                        onChange={(e) => {
                          const updated = [...reels.items];
                          updated[rIdx].product_link = e.target.value;
                          setReels({ ...reels, items: updated });
                        }}
                        className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-slate-600"
                      />
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          placeholder="https://www.instagram.com/reel/... or MP4"
                          value={reel.video_url || ""}
                          onChange={(e) => {
                            const updated = [...reels.items];
                            updated[rIdx].video_url = e.target.value;
                            setReels({ ...reels, items: updated });
                          }}
                          onPaste={(e) => {
                            const pasted = e.clipboardData.getData("text").trim();
                            if (extractInstagramShortcode(pasted)) {
                              setTimeout(() => {
                                handleFetchInstagramReel(reel.id, pasted);
                              }, 50);
                            }
                          }}
                          className="flex-1 min-w-0 rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-slate-600"
                          title="Paste an official Instagram Reel URL (instagram.com/reel/...) to auto-fetch info"
                        />
                        <button
                          type="button"
                          disabled={fetchingReelId === reel.id}
                          onClick={() =>
                            handleFetchInstagramReel(reel.id, reel.video_url || "")
                          }
                          className="inline-flex items-center gap-1 rounded bg-pink-50 border border-pink-200 px-2 py-0.5 text-[10px] font-bold text-pink-700 hover:bg-pink-100 transition cursor-pointer shrink-0 disabled:opacity-50"
                          title="Fetch title, caption, creator & thumbnail from Instagram URL"
                        >
                          {fetchingReelId === reel.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Instagram className="h-3 w-3" />
                          )}
                          <span>Fetch</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
                          Views
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 184K"
                          value={reel.views_count}
                          onChange={(e) => {
                            const updated = [...reels.items];
                            updated[rIdx].views_count = e.target.value;
                            setReels({ ...reels, items: updated });
                          }}
                          className="w-full rounded border border-slate-200 bg-white px-2 py-0.5"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
                          Likes
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 12K"
                          value={reel.likes_count}
                          onChange={(e) => {
                            const updated = [...reels.items];
                            updated[rIdx].likes_count = e.target.value;
                            setReels({ ...reels, items: updated });
                          }}
                          className="w-full rounded border border-slate-200 bg-white px-2 py-0.5"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs">
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 cursor-pointer">
                      <Upload className="h-3 w-3" />
                      <span>Upload Thumb</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileUpload(e, "reel", reel.id)}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setMediaPickerTarget({ type: "reel_thumb", id: reel.id })
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                      title="Select reel thumbnail from Media Library"
                    >
                      <ImageIcon className="h-3 w-3" />
                      <span>Pick Thumb</span>
                    </button>
                  </div>

                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reel.enabled}
                      onChange={(e) => {
                        const updated = [...reels.items];
                        updated[rIdx].enabled = e.target.checked;
                        setReels({ ...reels, items: updated });
                      }}
                      className="rounded border-slate-300 text-emerald-600"
                    />
                    Visible
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Existing Media Library Picker for Testimonial Avatars & Reels */}
      <ImageSelectionModal
        isOpen={Boolean(mediaPickerTarget)}
        onClose={() => setMediaPickerTarget(null)}
        maxSelectable={1}
        subtitle={
          mediaPickerTarget?.type === "reel_thumb"
            ? "Select a reel thumbnail from your existing media library."
            : "Select an avatar from your existing media library."
        }
        onSelectImages={(imgs) => {
          const pickedUrl = imgs[0]?.url;
          if (pickedUrl && mediaPickerTarget) {
            if (mediaPickerTarget.type === "testimonial_avatar") {
              setHome((prev) => ({
                ...prev,
                testimonials: {
                  ...prev.testimonials,
                  items: prev.testimonials.items.map((item) =>
                    item.id === mediaPickerTarget.id
                      ? { ...item, avatar_url: pickedUrl }
                      : item
                  ),
                },
              }));
              toast.success("Reviewer avatar selected from library!");
            } else if (mediaPickerTarget.type === "reel_thumb") {
              setReels((prev) => ({
                ...prev,
                items: prev.items.map((r) =>
                  r.id === mediaPickerTarget.id
                    ? { ...r, thumbnail_url: pickedUrl }
                    : r
                ),
              }));
              toast.success("Reel thumbnail selected from library!");
            } else if (mediaPickerTarget.type === "reel_avatar") {
              setReels((prev) => ({
                ...prev,
                items: prev.items.map((r) =>
                  r.id === mediaPickerTarget.id
                    ? { ...r, creator_avatar_url: pickedUrl }
                    : r
                ),
              }));
              toast.success("Creator avatar selected from library!");
            }
          }
          setMediaPickerTarget(null);
        }}
      />
    </div>
  );
}

export default HomepageHeroTab;

