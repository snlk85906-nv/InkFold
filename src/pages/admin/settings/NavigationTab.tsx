import React, { useState, useEffect, useRef } from "react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useUpdateStoreSetting } from "@/hooks/useAdminSettings";
import type { NavigationConfig } from "@/types/storeSettings";
import { DEFAULT_NAVIGATION_CONFIG } from "@/config/defaultStoreSettings";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Compass,
  Plus,
  Trash2,
  Save,
  Loader2,
  MoveUp,
  MoveDown,
  Layout,
  Smartphone,
  ChevronDown,
  ChevronUp,
  Check,
  CreditCard,
  Mail,
  ExternalLink,
  Menu,
} from "lucide-react";

const AVAILABLE_PAYMENT_METHODS = [
  { id: "visa", label: "Visa" },
  { id: "mastercard", label: "Mastercard" },
  { id: "upi", label: "UPI (GPay / PhonePe / Paytm)" },
  { id: "cod", label: "Cash on Delivery (COD)" },
  { id: "rupay", label: "RuPay" },
  { id: "netbanking", label: "Net Banking" },
];

export function NavigationTab() {
  const { data: dbNav, isLoading } =
    useStoreSettings<NavigationConfig>("navigation_config");
  const updateSettingMutation = useUpdateStoreSetting();

  const [nav, setNav] = useState<NavigationConfig>(() => ({
    ...DEFAULT_NAVIGATION_CONFIG,
    ...(dbNav || {}),
    header: {
      ...DEFAULT_NAVIGATION_CONFIG.header,
      ...(dbNav?.header || {}),
      main_nav:
        dbNav?.header?.main_nav || DEFAULT_NAVIGATION_CONFIG.header.main_nav,
    },
    footer: {
      ...DEFAULT_NAVIGATION_CONFIG.footer,
      ...(dbNav?.footer || {}),
      columns:
        dbNav?.footer?.columns || DEFAULT_NAVIGATION_CONFIG.footer.columns,
      bottom_bar: {
        ...DEFAULT_NAVIGATION_CONFIG.footer.bottom_bar,
        ...(dbNav?.footer?.bottom_bar || {}),
        payment_methods:
          dbNav?.footer?.bottom_bar?.payment_methods ||
          DEFAULT_NAVIGATION_CONFIG.footer.bottom_bar.payment_methods,
      },
    },
    mobile_drawer: {
      ...DEFAULT_NAVIGATION_CONFIG.mobile_drawer,
      ...(dbNav?.mobile_drawer || {}),
      custom_links:
        dbNav?.mobile_drawer?.custom_links ||
        DEFAULT_NAVIGATION_CONFIG.mobile_drawer.custom_links,
    },
  }));

  const [isSaving, setIsSaving] = useState(false);
  const [expandedDropdown, setExpandedDropdown] = useState<string | null>(null);

  const prevNavRef = useRef<string | null>(null);
  useEffect(() => {
    if (dbNav) {
      const serialized = JSON.stringify(dbNav);
      if (prevNavRef.current !== serialized) {
        prevNavRef.current = serialized;
        setNav({
          ...DEFAULT_NAVIGATION_CONFIG,
          ...dbNav,
          header: {
            ...DEFAULT_NAVIGATION_CONFIG.header,
            ...(dbNav.header || {}),
            main_nav:
              dbNav.header?.main_nav ||
              DEFAULT_NAVIGATION_CONFIG.header.main_nav,
          },
          footer: {
            ...DEFAULT_NAVIGATION_CONFIG.footer,
            ...(dbNav.footer || {}),
            columns:
              dbNav.footer?.columns ||
              DEFAULT_NAVIGATION_CONFIG.footer.columns,
            bottom_bar: {
              ...DEFAULT_NAVIGATION_CONFIG.footer.bottom_bar,
              ...(dbNav.footer?.bottom_bar || {}),
              payment_methods:
                dbNav.footer?.bottom_bar?.payment_methods ||
                DEFAULT_NAVIGATION_CONFIG.footer.bottom_bar.payment_methods,
            },
          },
          mobile_drawer: {
            ...DEFAULT_NAVIGATION_CONFIG.mobile_drawer,
            ...(dbNav.mobile_drawer || {}),
            custom_links:
              dbNav.mobile_drawer?.custom_links ||
              DEFAULT_NAVIGATION_CONFIG.mobile_drawer.custom_links,
          },
        });
      }
    }
  }, [dbNav]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateSettingMutation.mutateAsync({
        key: "navigation_config",
        value: nav,
      });
      toast.success("Navigation & Layout settings saved successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save navigation settings");
    } finally {
      setIsSaving(false);
    }
  };

  // ── Header link operations ──
  const handleAddHeaderLink = () => {
    const newId = `nav-${Date.now()}`;
    setNav((prev) => ({
      ...prev,
      header: {
        ...prev.header,
        main_nav: [
          ...prev.header.main_nav,
          {
            id: newId,
            label: "New Page",
            link: "/products",
            type: "link",
            children: [],
            highlight: false,
            order: prev.header.main_nav.length + 1,
          },
        ],
      },
    }));
  };

  const handleRemoveHeaderLink = (index: number) => {
    setNav((prev) => ({
      ...prev,
      header: {
        ...prev.header,
        main_nav: prev.header.main_nav.filter((_, i) => i !== index),
      },
    }));
  };

  const handleMoveHeaderLink = (index: number, direction: "up" | "down") => {
    const links = [...nav.header.main_nav];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= links.length) return;

    const temp = links[index];
    links[index] = links[targetIndex];
    links[targetIndex] = temp;

    setNav((prev) => ({
      ...prev,
      header: {
        ...prev.header,
        main_nav: links,
      },
    }));
  };

  const handleAddChildLink = (parentIndex: number) => {
    setNav((prev) => {
      const links = [...prev.header.main_nav];
      const children = links[parentIndex].children || [];
      links[parentIndex] = {
        ...links[parentIndex],
        children: [
          ...children,
          {
            label: "Sub Item",
            link: "/category/neck-care",
            description: "Category description",
          },
        ],
      };
      return { ...prev, header: { ...prev.header, main_nav: links } };
    });
  };

  const handleRemoveChildLink = (parentIndex: number, childIndex: number) => {
    setNav((prev) => {
      const links = [...prev.header.main_nav];
      const children = (links[parentIndex].children || []).filter(
        (_, i) => i !== childIndex
      );
      links[parentIndex] = {
        ...links[parentIndex],
        children,
      };
      return { ...prev, header: { ...prev.header, main_nav: links } };
    });
  };

  // ── Footer column operations ──
  const handleAddFooterColumn = () => {
    setNav((prev) => ({
      ...prev,
      footer: {
        ...prev.footer,
        columns: [
          ...prev.footer.columns,
          {
            title: "New Column",
            links: [{ label: "Help Center", url: "/contact", is_external: false }],
          },
        ],
      },
    }));
  };

  const handleRemoveFooterColumn = (colIndex: number) => {
    setNav((prev) => ({
      ...prev,
      footer: {
        ...prev.footer,
        columns: prev.footer.columns.filter((_, i) => i !== colIndex),
      },
    }));
  };

  const handleAddFooterLink = (colIndex: number) => {
    setNav((prev) => {
      const updatedCols = [...prev.footer.columns];
      updatedCols[colIndex].links.push({
        label: "New Link",
        url: "/",
        is_external: false,
      });
      return {
        ...prev,
        footer: {
          ...prev.footer,
          columns: updatedCols,
        },
      };
    });
  };

  const handleRemoveFooterLink = (colIndex: number, linkIndex: number) => {
    setNav((prev) => {
      const updatedCols = [...prev.footer.columns];
      updatedCols[colIndex].links = updatedCols[colIndex].links.filter(
        (_, i) => i !== linkIndex
      );
      return {
        ...prev,
        footer: {
          ...prev.footer,
          columns: updatedCols,
        },
      };
    });
  };

  // Payment method toggle
  const togglePaymentMethod = (methodId: string) => {
    const current = nav.footer.bottom_bar.payment_methods || [];
    const updated = current.includes(methodId)
      ? current.filter((m) => m !== methodId)
      : [...current, methodId];
    setNav({
      ...nav,
      footer: {
        ...nav.footer,
        bottom_bar: {
          ...nav.footer.bottom_bar,
          payment_methods: updated,
        },
      },
    });
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="text-xs text-slate-500 font-medium">
          Loading navigation & layout settings...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* ── Page Header / Sticky Action Bar ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Compass className="h-5 w-5 text-emerald-600" />
            Navigation & Layout Configuration
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure header navigation menus, footer columns, payment methods,
            and mobile drawer behavior.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700 shadow-md transition disabled:opacity-50 cursor-pointer"
        >
          {isSaving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>Save Navigation</span>
        </button>
      </div>

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* 1. HEADER SETTINGS                                                     */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Layout className="h-4 w-4 text-emerald-600" />
            <span>Storefront Header Settings</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Header layout structure, scroll behavior, and quick action icon toggles.
          </p>
        </div>

        {/* Layout Selector */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
            Header Layout Style
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                id: "standard",
                label: "Standard",
                desc: "Logo on left, nav in center, actions on right",
              },
              {
                id: "centered",
                label: "Centered Logo",
                desc: "Logo centered, split links on left and right",
              },
              {
                id: "minimal",
                label: "Minimal Hamburger",
                desc: "Logo and search with compact drawer menu",
              },
            ].map((layout) => (
              <button
                key={layout.id}
                type="button"
                onClick={() =>
                  setNav({
                    ...nav,
                    header: { ...nav.header, layout: layout.id as any },
                  })
                }
                className={cn(
                  "p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between",
                  nav.header.layout === layout.id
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
                  {nav.header.layout === layout.id ? "✓ Active" : "Select"}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Header Behavior Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={nav.header.sticky}
              onChange={(e) =>
                setNav({
                  ...nav,
                  header: { ...nav.header, sticky: e.target.checked },
                })
              }
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            Sticky Header on Scroll
          </label>

          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={nav.header.transparent_on_hero}
              onChange={(e) =>
                setNav({
                  ...nav,
                  header: {
                    ...nav.header,
                    transparent_on_hero: e.target.checked,
                  },
                })
              }
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            Transparent Over Hero Banner
          </label>

          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={nav.header.show_search}
              onChange={(e) =>
                setNav({
                  ...nav,
                  header: { ...nav.header, show_search: e.target.checked },
                })
              }
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            Show Search Modal Trigger
          </label>

          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={nav.header.show_wishlist}
              onChange={(e) =>
                setNav({
                  ...nav,
                  header: { ...nav.header, show_wishlist: e.target.checked },
                })
              }
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            Show Wishlist Icon
          </label>

          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={nav.header.show_cart_count}
              onChange={(e) =>
                setNav({
                  ...nav,
                  header: { ...nav.header, show_cart_count: e.target.checked },
                })
              }
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            Show Live Cart Item Counter
          </label>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* 2. MAIN NAV LINKS (SORTABLE, DROPDOWN, HIGHLIGHT)                     */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Main Navigation Links ({nav.header.main_nav.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Add links, sub-menus, dropdowns, or highlight buttons in your main header.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddHeaderLink}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100 transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Menu Item
          </button>
        </div>

        <div className="space-y-3">
          {nav.header.main_nav.map((link, idx) => {
            const isDropdownExpanded = expandedDropdown === (link.id || String(idx));

            return (
              <div
                key={link.id || idx}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3 transition"
              >
                <div className="flex items-center gap-3">
                  {/* Reorder Buttons */}
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveHeaderLink(idx, "up")}
                      className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-30"
                    >
                      <MoveUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === nav.header.main_nav.length - 1}
                      onClick={() => handleMoveHeaderLink(idx, "down")}
                      className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-30"
                    >
                      <MoveDown className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 flex-1">
                    <input
                      type="text"
                      placeholder="Label"
                      value={link.label}
                      onChange={(e) => {
                        const links = [...nav.header.main_nav];
                        links[idx].label = e.target.value;
                        setNav({
                          ...nav,
                          header: { ...nav.header, main_nav: links },
                        });
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900"
                    />

                    <input
                      type="text"
                      placeholder="URL (/products)"
                      value={link.link}
                      onChange={(e) => {
                        const links = [...nav.header.main_nav];
                        links[idx].link = e.target.value;
                        setNav({
                          ...nav,
                          header: { ...nav.header, main_nav: links },
                        });
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono"
                    />

                    <select
                      value={link.type || "link"}
                      onChange={(e) => {
                        const links = [...nav.header.main_nav];
                        links[idx].type = e.target.value as any;
                        setNav({
                          ...nav,
                          header: { ...nav.header, main_nav: links },
                        });
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                    >
                      <option value="link">Standard Direct Link</option>
                      <option value="dropdown">Dropdown Menu</option>
                      <option value="megamenu">Mega Menu</option>
                    </select>

                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={link.highlight}
                        onChange={(e) => {
                          const links = [...nav.header.main_nav];
                          links[idx].highlight = e.target.checked;
                          setNav({
                            ...nav,
                            header: { ...nav.header, main_nav: links },
                          });
                        }}
                        className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>Highlight as Button</span>
                    </label>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {link.type !== "link" && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedDropdown(
                            isDropdownExpanded ? null : (link.id || String(idx))
                          )
                        }
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 transition"
                        title="Edit sub-items"
                      >
                        {isDropdownExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleRemoveHeaderLink(idx)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Dropdown Children Editor */}
                {link.type !== "link" && isDropdownExpanded && (
                  <div className="ml-8 p-3 rounded-xl border border-slate-200 bg-white space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-700">
                        Sub-Items for &quot;{link.label}&quot; ({(link.children || []).length})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAddChildLink(idx)}
                        className="text-[11px] font-bold text-emerald-700 hover:underline flex items-center gap-1"
                      >
                        <Plus className="h-3 w-3" />
                        Add Sub Item
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {(link.children || []).map((child, cIdx) => (
                        <div
                          key={cIdx}
                          className="flex items-center gap-2 p-1.5 rounded-lg bg-slate-50 border border-slate-200"
                        >
                          <input
                            type="text"
                            placeholder="Sub Item Label"
                            value={child.label}
                            onChange={(e) => {
                              const links = [...nav.header.main_nav];
                              const children = [...(links[idx].children || [])];
                              children[cIdx].label = e.target.value;
                              links[idx].children = children;
                              setNav({
                                ...nav,
                                header: { ...nav.header, main_nav: links },
                              });
                            }}
                            className="w-1/3 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold"
                          />
                          <input
                            type="text"
                            placeholder="URL Path"
                            value={child.link}
                            onChange={(e) => {
                              const links = [...nav.header.main_nav];
                              const children = [...(links[idx].children || [])];
                              children[cIdx].link = e.target.value;
                              links[idx].children = children;
                              setNav({
                                ...nav,
                                header: { ...nav.header, main_nav: links },
                              });
                            }}
                            className="flex-1 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveChildLink(idx, cIdx)}
                            className="p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* 3. FOOTER SETTINGS                                                     */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-6">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Layout className="h-4 w-4 text-emerald-600" />
            <span>Storefront Footer Settings</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Footer column layout, newsletter subscription block, and bottom bar copyright.
          </p>
        </div>

        {/* Footer Layout Selector */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
            Footer Columns Layout
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { id: "4-column", label: "4 Columns (Standard)", desc: "Brand intro + 3 categorized link columns" },
              { id: "3-column", label: "3 Columns", desc: "Evenly balanced 3 section link layout" },
              { id: "simple", label: "Simple Minimal", desc: "Compact single row footer" },
            ].map((layout) => (
              <button
                key={layout.id}
                type="button"
                onClick={() =>
                  setNav({
                    ...nav,
                    footer: { ...nav.footer, layout: layout.id as any },
                  })
                }
                className={cn(
                  "p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between",
                  nav.footer.layout === layout.id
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
                  {nav.footer.layout === layout.id ? "✓ Active" : "Select"}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Newsletter Subscription Block */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
            <div>
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Mail className="h-4 w-4 text-emerald-600" />
                Newsletter Subscription Box in Footer
              </span>
              <span className="text-[11px] text-slate-500">
                Collects email addresses directly into customer subscribers list.
              </span>
            </div>
            <input
              type="checkbox"
              checked={nav.footer.show_newsletter}
              onChange={(e) =>
                setNav({
                  ...nav,
                  footer: {
                    ...nav.footer,
                    show_newsletter: e.target.checked,
                  },
                })
              }
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
          </div>

          {nav.footer.show_newsletter && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-1">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={nav.footer.newsletter_title}
                  onChange={(e) =>
                    setNav({
                      ...nav,
                      footer: {
                        ...nav.footer,
                        newsletter_title: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Subtitle
                </label>
                <input
                  type="text"
                  value={nav.footer.newsletter_subtitle}
                  onChange={(e) =>
                    setNav({
                      ...nav,
                      footer: {
                        ...nav.footer,
                        newsletter_subtitle: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Input Placeholder
                </label>
                <input
                  type="text"
                  value={nav.footer.newsletter_placeholder}
                  onChange={(e) =>
                    setNav({
                      ...nav,
                      footer: {
                        ...nav.footer,
                        newsletter_placeholder: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Button Text
                </label>
                <input
                  type="text"
                  value={nav.footer.newsletter_button_text}
                  onChange={(e) =>
                    setNav({
                      ...nav,
                      footer: {
                        ...nav.footer,
                        newsletter_button_text: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-emerald-700"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation Columns Editor */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900">
              Footer Navigation Columns ({nav.footer.columns.length})
            </span>
            <button
              type="button"
              onClick={handleAddFooterColumn}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100 transition cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Footer Column
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {nav.footer.columns.map((col, cIdx) => (
              <div
                key={cIdx}
                className="rounded-xl border border-slate-200 p-4 bg-slate-50/50 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <input
                    type="text"
                    value={col.title}
                    onChange={(e) => {
                      const cols = [...nav.footer.columns];
                      cols[cIdx].title = e.target.value;
                      setNav({
                        ...nav,
                        footer: { ...nav.footer, columns: cols },
                      });
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-900 w-2/3"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveFooterColumn(cIdx)}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="space-y-2">
                  {col.links.map((link, lIdx) => (
                    <div key={lIdx} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        placeholder="Label"
                        value={link.label}
                        onChange={(e) => {
                          const cols = [...nav.footer.columns];
                          cols[cIdx].links[lIdx].label = e.target.value;
                          setNav({
                            ...nav,
                            footer: { ...nav.footer, columns: cols },
                          });
                        }}
                        className="w-1/2 rounded border border-slate-200 bg-white px-2 py-1 text-[11px]"
                      />
                      <input
                        type="text"
                        placeholder="URL"
                        value={link.url}
                        onChange={(e) => {
                          const cols = [...nav.footer.columns];
                          cols[cIdx].links[lIdx].url = e.target.value;
                          setNav({
                            ...nav,
                            footer: { ...nav.footer, columns: cols },
                          });
                        }}
                        className="flex-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveFooterLink(cIdx, lIdx)}
                        className="text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => handleAddFooterLink(cIdx)}
                    className="text-[11px] font-bold text-emerald-600 hover:underline flex items-center gap-1 pt-1"
                  >
                    <Plus className="h-3 w-3" />
                    Add Link
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Bar: Copyright & Payment Icons */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
          <span className="text-xs font-bold text-slate-900 block border-b border-slate-200 pb-2">
            Footer Bottom Bar & Payment Icons
          </span>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Copyright Text Template
            </label>
            <input
              type="text"
              value={nav.footer.bottom_bar.copyright_text}
              onChange={(e) =>
                setNav({
                  ...nav,
                  footer: {
                    ...nav.footer,
                    bottom_bar: {
                      ...nav.footer.bottom_bar,
                      copyright_text: e.target.value,
                    },
                  },
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-mono"
            />
            <span className="text-[10px] text-slate-500 mt-0.5 block">
              Supported tokens: &#123;year&#125;, &#123;store_name&#125;
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={nav.footer.bottom_bar.show_payment_icons}
                  onChange={(e) =>
                    setNav({
                      ...nav,
                      footer: {
                        ...nav.footer,
                        bottom_bar: {
                          ...nav.footer.bottom_bar,
                          show_payment_icons: e.target.checked,
                        },
                      },
                    })
                  }
                  className="rounded border-slate-300 text-emerald-600"
                />
                Show Payment Method Badges
              </label>
            </div>

            {nav.footer.bottom_bar.show_payment_icons && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
                {AVAILABLE_PAYMENT_METHODS.map((pm) => {
                  const isChecked = (
                    nav.footer.bottom_bar.payment_methods || []
                  ).includes(pm.id);

                  return (
                    <label
                      key={pm.id}
                      className={cn(
                        "flex items-center gap-2 p-2 rounded-lg border text-xs font-semibold cursor-pointer transition",
                        isChecked
                          ? "border-emerald-600 bg-emerald-50/70 text-emerald-900"
                          : "border-slate-200 bg-white text-slate-600"
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => togglePaymentMethod(pm.id)}
                        className="rounded border-slate-300 text-emerald-600"
                      />
                      <span>{pm.label}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* 4. MOBILE DRAWER SETTINGS                                              */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-emerald-600" />
            <span>Mobile Drawer Menu Navigation</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Customize which shortcuts and links show up inside the smartphone slide-out drawer.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={nav.mobile_drawer.show_search}
              onChange={(e) =>
                setNav({
                  ...nav,
                  mobile_drawer: {
                    ...nav.mobile_drawer,
                    show_search: e.target.checked,
                  },
                })
              }
              className="rounded border-slate-300 text-emerald-600"
            />
            Search Bar in Drawer
          </label>

          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={nav.mobile_drawer.show_account}
              onChange={(e) =>
                setNav({
                  ...nav,
                  mobile_drawer: {
                    ...nav.mobile_drawer,
                    show_account: e.target.checked,
                  },
                })
              }
              className="rounded border-slate-300 text-emerald-600"
            />
            Account / Login Link
          </label>

          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={nav.mobile_drawer.show_categories_expanded}
              onChange={(e) =>
                setNav({
                  ...nav,
                  mobile_drawer: {
                    ...nav.mobile_drawer,
                    show_categories_expanded: e.target.checked,
                  },
                })
              }
              className="rounded border-slate-300 text-emerald-600"
            />
            Categories Expanded by Default
          </label>
        </div>

        {/* Custom links in mobile drawer */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              Drawer Custom Links ({(nav.mobile_drawer.custom_links || []).length})
            </span>
            <button
              type="button"
              onClick={() => {
                setNav({
                  ...nav,
                  mobile_drawer: {
                    ...nav.mobile_drawer,
                    custom_links: [
                      ...(nav.mobile_drawer.custom_links || []),
                      {
                        label: "Track Order",
                        link: "/track",
                        icon: "truck",
                      },
                    ],
                  },
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition"
            >
              <Plus className="h-3 w-3" />
              <span>Add Drawer Link</span>
            </button>
          </div>

          <div className="space-y-2">
            {(nav.mobile_drawer.custom_links || []).map((link, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50"
              >
                <input
                  type="text"
                  placeholder="Label"
                  value={link.label}
                  onChange={(e) => {
                    const updated = [...(nav.mobile_drawer.custom_links || [])];
                    updated[idx].label = e.target.value;
                    setNav({
                      ...nav,
                      mobile_drawer: {
                        ...nav.mobile_drawer,
                        custom_links: updated,
                      },
                    });
                  }}
                  className="w-1/3 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold"
                />

                <input
                  type="text"
                  placeholder="URL Path (/track)"
                  value={link.link}
                  onChange={(e) => {
                    const updated = [...(nav.mobile_drawer.custom_links || [])];
                    updated[idx].link = e.target.value;
                    setNav({
                      ...nav,
                      mobile_drawer: {
                        ...nav.mobile_drawer,
                        custom_links: updated,
                      },
                    });
                  }}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-mono"
                />

                <button
                  type="button"
                  onClick={() => {
                    const updated = (
                      nav.mobile_drawer.custom_links || []
                    ).filter((_, i) => i !== idx);
                    setNav({
                      ...nav,
                      mobile_drawer: {
                        ...nav.mobile_drawer,
                        custom_links: updated,
                      },
                    });
                  }}
                  className="p-1 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default NavigationTab;
