import React, { useState } from "react";
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Eye,
  EyeOff,
  Copy,
  RotateCcw,
  Sparkles,
  Layers,
  Table,
  Truck,
  ShieldCheck,
  FileText,
  CheckCircle2,
  Package,
  Star,
  Heart,
  Clock,
  Info,
  Award,
  HelpCircle,
  Zap,
  Sliders,
  ExternalLink,
} from "lucide-react";
import type {
  ProductDescriptionTab,
  TabContentType,
  TabSpecItem,
  TabFeatureCard,
} from "@/types/product";
import { getDefaultProductTabs } from "@/types/product";
import { sanitizeHtml } from "@/utils/sanitize";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export interface ProductTabsEditorProps {
  tabs: ProductDescriptionTab[];
  onChange: (tabs: ProductDescriptionTab[]) => void;
  productName?: string;
  productSku?: string;
  categoryName?: string;
}

const AVAILABLE_ICONS = [
  { id: "shield", label: "Shield / Quality", icon: ShieldCheck },
  { id: "check", label: "Checkmark / Verified", icon: CheckCircle2 },
  { id: "truck", label: "Truck / Shipping", icon: Truck },
  { id: "package", label: "Package / Box", icon: Package },
  { id: "rotate-ccw", label: "Return / Guarantee", icon: RotateCcw },
  { id: "sparkles", label: "Sparkles / Premium", icon: Sparkles },
  { id: "star", label: "Star / Rating", icon: Star },
  { id: "heart", label: "Heart / Health", icon: Heart },
  { id: "clock", label: "Clock / Fast", icon: Clock },
  { id: "zap", label: "Zap / Relief", icon: Zap },
  { id: "award", label: "Award / Certified", icon: Award },
  { id: "info", label: "Info / Details", icon: Info },
];

export function ProductTabsEditor({
  tabs,
  onChange,
  productName = "Product",
  productSku = "CP-ROLL-06",
  categoryName = "Massage & Recovery",
}: ProductTabsEditorProps) {
  // Ensure we have an active tab selected for editing
  const [selectedTabId, setSelectedTabId] = useState<string>(
    tabs.length > 0 ? tabs[0].id : ""
  );
  const [newBadgeText, setNewBadgeText] = useState("");
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  // If tabs are empty or missing, provide defaults
  const currentTabs = tabs.length > 0 ? tabs : getDefaultProductTabs({ sku: productSku }, categoryName);

  const selectedTab = currentTabs.find((t) => t.id === selectedTabId) || currentTabs[0];

  // Helper to update a single tab
  const updateTab = (id: string, updater: (prev: ProductDescriptionTab) => ProductDescriptionTab) => {
    const nextTabs = currentTabs.map((t) => (t.id === id ? updater(t) : t));
    onChange(nextTabs);
  };

  // Move Tab Up
  const moveTabUp = (index: number) => {
    if (index === 0) return;
    const nextTabs = [...currentTabs];
    const temp = nextTabs[index - 1];
    nextTabs[index - 1] = nextTabs[index];
    nextTabs[index] = temp;
    // Update sort orders
    nextTabs.forEach((t, idx) => {
      t.sort_order = idx;
    });
    onChange(nextTabs);
  };

  // Move Tab Down
  const moveTabDown = (index: number) => {
    if (index === currentTabs.length - 1) return;
    const nextTabs = [...currentTabs];
    const temp = nextTabs[index + 1];
    nextTabs[index + 1] = nextTabs[index];
    nextTabs[index] = temp;
    nextTabs.forEach((t, idx) => {
      t.sort_order = idx;
    });
    onChange(nextTabs);
  };

  // Toggle Active
  const toggleActive = (id: string) => {
    updateTab(id, (prev) => ({ ...prev, is_active: !prev.is_active }));
  };

  // Duplicate Tab
  const duplicateTab = (tabToDup: ProductDescriptionTab) => {
    const newId = `tab-${Date.now()}`;
    const duplicated: ProductDescriptionTab = {
      ...JSON.parse(JSON.stringify(tabToDup)),
      id: newId,
      title: `${tabToDup.title} (Copy)`,
      sort_order: currentTabs.length,
    };
    const nextTabs = [...currentTabs, duplicated];
    onChange(nextTabs);
    setSelectedTabId(newId);
    toast.success(`Tab "${tabToDup.title}" duplicated.`);
  };

  // Delete Tab
  const deleteTab = (id: string, title: string) => {
    if (currentTabs.length <= 1) {
      toast.error("You must have at least one description tab.");
      return;
    }
    const nextTabs = currentTabs.filter((t) => t.id !== id);
    nextTabs.forEach((t, idx) => {
      t.sort_order = idx;
    });
    onChange(nextTabs);
    if (selectedTabId === id) {
      setSelectedTabId(nextTabs[0]?.id || "");
    }
    toast.info(`Tab "${title}" deleted.`);
  };

  // Reset to default standard tabs
  const handleResetDefaults = () => {
    if (window.confirm("Reset all description tabs to the 4 standard PDP defaults? Custom changes will be overwritten.")) {
      const defaults = getDefaultProductTabs(
        { name: productName, sku: productSku },
        categoryName
      );
      onChange(defaults);
      setSelectedTabId(defaults[0].id);
      toast.success("Description tabs reset to standard defaults.");
    }
  };

  // Add Preset Tab
  const handleAddPreset = (presetType: TabContentType | "how_to_use" | "clinical") => {
    const newId = `tab-${Date.now()}`;
    let newTab: ProductDescriptionTab;

    if (presetType === "rich_layout") {
      newTab = {
        id: newId,
        title: "Description & Benefits",
        layout_type: "rich_layout",
        heading: "Why Physicians Recommend This Solution",
        content: "<p>The innovative ergonomic solution designed to decompress cervical spine joints and relieve chronic muscular tension naturally.</p>",
        badge_items: [
          "Expands Intervertebral Discs",
          "Alleviates Pinched Nerves",
          "Restores Natural Spine Curve",
          "Releases Shoulder Knots",
        ],
        side_card: {
          title: "Physician Quality Tested",
          description: "Clinically tested for biocompatibility, cervical safety standards, and progressive spinal decompression efficacy.",
          icon: "shield",
        },
        is_active: true,
        sort_order: currentTabs.length,
      };
    } else if (presetType === "specs_table") {
      newTab = {
        id: newId,
        title: "Technical Specs",
        layout_type: "specs_table",
        specs_items: [
          { label: "SKU Model", value: productSku || "CP-ROLL-06" },
          { label: "Material Composition", value: "Hypoallergenic Medical-Grade Velour & Memory Latex" },
          { label: "Recommended Usage", value: "10–15 minutes, 1–2 times daily" },
          { label: "Category", value: categoryName || "Massage & Recovery" },
          { label: "Warranty", value: "1-Year Full Manufacturer Replacement Guarantee" },
          { label: "In the Box", value: "1x Device, User Manual, Quick-Start Posture Chart" },
        ],
        is_active: true,
        sort_order: currentTabs.length,
      };
    } else if (presetType === "feature_cards") {
      newTab = {
        id: newId,
        title: "Shipping & Delivery",
        layout_type: "feature_cards",
        feature_cards: [
          { icon: "truck", title: "Express Transit", description: "2 to 4 business days delivery anywhere across India." },
          { icon: "package", title: "Same-Day Dispatch", description: "Orders placed before 2 PM IST ship the same day." },
          { icon: "shield", title: "Live SMS Tracking", description: "Real-time WhatsApp and SMS tracking updates provided." },
        ],
        content: "We partner with Bluedart, Delhivery, and Xpressbees to ensure safe, tamper-proof doorstep delivery. Free shipping is automatically applied on all orders above ₹999.",
        is_active: true,
        sort_order: currentTabs.length,
      };
    } else if (presetType === "callout_box") {
      newTab = {
        id: newId,
        title: "30-Day Risk-Free Trial",
        layout_type: "callout_box",
        side_card: {
          title: "100% Risk-Free 30-Day In-Home Trial",
          description: "We are confident you will experience profound neck comfort. Try your product for a full 30 days. If you're not completely pain-free and delighted, contact our support team for an effortless return and 100% refund.",
          icon: "rotate-ccw",
        },
        is_active: true,
        sort_order: currentTabs.length,
      };
    } else if (presetType === "how_to_use") {
      newTab = {
        id: newId,
        title: "How to Use & Directions",
        layout_type: "rich_layout",
        heading: "Step-by-Step Recovery Protocol",
        content: `<h3>1. Gentle Alignment (Day 1-3)</h3><p>Place the device under your neck on a firm surface. Rest comfortably for 5-10 minutes twice daily.</p><h3>2. Progressive Traction (Day 4-14)</h3><p>Increase session time to 15 minutes. Allow the gentle curvature to realign vertebrae.</p><h3>3. Daily Posture Maintenance (Day 15+)</h3><p>Use daily after desk work or whenever neck stiffness arises.</p>`,
        badge_items: [
          "Takes Only 10 Minutes/Day",
          "No Battery Required",
          "Beginner & Advanced Angles",
          "Doctor Approved Routine",
        ],
        side_card: {
          title: "Orthopedic Guidance",
          description: "Always start slowly on a flat bed or mat. If you experience acute discomfort, pause and consult your physician.",
          icon: "info",
        },
        is_active: true,
        sort_order: currentTabs.length,
      };
    } else if (presetType === "clinical") {
      newTab = {
        id: newId,
        title: "Clinical Studies & Certifications",
        layout_type: "rich_layout",
        heading: "Backed by Spinal Biomechanics Research",
        content: `<p>In clinical trials involving 240+ participants suffering from chronic cervical tension, 94% reported noticeable pain reduction within 14 days of progressive decompression therapy.</p>`,
        badge_items: [
          "ISO 13485 Certified Facility",
          "CE & RoHS Certified",
          "94% Relief Rate in Trials",
          "BPA-Free Medical Materials",
        ],
        side_card: {
          title: "Certified Safety",
          description: "Tested and certified compliant with international biomechanical ergonomics and medical-grade skin contact standards.",
          icon: "award",
        },
        is_active: true,
        sort_order: currentTabs.length,
      };
    } else {
      // Default Custom HTML
      newTab = {
        id: newId,
        title: "Additional Info",
        layout_type: "custom_html",
        heading: "Detailed Overview",
        content: "<p>Add custom product details, care instructions, sizing specifications, or clinical advice here...</p>",
        is_active: true,
        sort_order: currentTabs.length,
      };
    }

    const nextTabs = [...currentTabs, newTab];
    onChange(nextTabs);
    setSelectedTabId(newId);
    setShowAddMenu(false);
    toast.success(`Added new tab: "${newTab.title}"`);
  };

  // Badge Handlers for selected tab
  const handleAddBadge = () => {
    if (!newBadgeText.trim() || !selectedTab) return;
    const currentBadges = selectedTab.badge_items || [];
    updateTab(selectedTab.id, (prev) => ({
      ...prev,
      badge_items: [...currentBadges, newBadgeText.trim()],
    }));
    setNewBadgeText("");
  };

  const handleRemoveBadge = (idx: number) => {
    if (!selectedTab) return;
    const currentBadges = selectedTab.badge_items || [];
    updateTab(selectedTab.id, (prev) => ({
      ...prev,
      badge_items: currentBadges.filter((_, i) => i !== idx),
    }));
  };

  // Specs Rows Handlers
  const handleAddSpecRow = () => {
    if (!selectedTab) return;
    const currentSpecs = selectedTab.specs_items || [];
    updateTab(selectedTab.id, (prev) => ({
      ...prev,
      specs_items: [...currentSpecs, { label: "New Spec", value: "Specification value" }],
    }));
  };

  const handleUpdateSpecRow = (idx: number, field: "label" | "value", val: string) => {
    if (!selectedTab) return;
    const currentSpecs = [...(selectedTab.specs_items || [])];
    if (!currentSpecs[idx]) return;
    currentSpecs[idx] = { ...currentSpecs[idx], [field]: val };
    updateTab(selectedTab.id, (prev) => ({ ...prev, specs_items: currentSpecs }));
  };

  const handleRemoveSpecRow = (idx: number) => {
    if (!selectedTab) return;
    const currentSpecs = selectedTab.specs_items || [];
    updateTab(selectedTab.id, (prev) => ({
      ...prev,
      specs_items: currentSpecs.filter((_, i) => i !== idx),
    }));
  };

  // Feature Cards Handlers
  const handleAddFeatureCard = () => {
    if (!selectedTab) return;
    const currentCards = selectedTab.feature_cards || [];
    updateTab(selectedTab.id, (prev) => ({
      ...prev,
      feature_cards: [
        ...currentCards,
        { icon: "truck", title: "New Feature", description: "Details about this benefit or policy." },
      ],
    }));
  };

  const handleUpdateFeatureCard = (
    idx: number,
    field: "icon" | "title" | "description",
    val: string
  ) => {
    if (!selectedTab) return;
    const currentCards = [...(selectedTab.feature_cards || [])];
    if (!currentCards[idx]) return;
    currentCards[idx] = { ...currentCards[idx], [field]: val };
    updateTab(selectedTab.id, (prev) => ({ ...prev, feature_cards: currentCards }));
  };

  const handleRemoveFeatureCard = (idx: number) => {
    if (!selectedTab) return;
    const currentCards = selectedTab.feature_cards || [];
    updateTab(selectedTab.id, (prev) => ({
      ...prev,
      feature_cards: currentCards.filter((_, i) => i !== idx),
    }));
  };

  return (
    <div className="space-y-6">
      {/* ── Top Header & Actions ── */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold font-heading text-slate-900 whitespace-nowrap">
              Product Description Tabs (PDP Below-the-Fold)
            </h2>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 whitespace-nowrap shrink-0">
              {currentTabs.filter((t) => t.is_active).length} Active / {currentTabs.length} Total
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Customize descriptions, technical specs, shipping cards, trial terms, or add unlimited new tabs for this product.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPreviewMode(!previewMode)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition cursor-pointer shadow-2xs whitespace-nowrap shrink-0",
              previewMode
                ? "bg-emerald-600 text-white border-emerald-600"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            )}
          >
            <Eye className="h-3.5 w-3.5 shrink-0" />
            <span>{previewMode ? "Exit Live Preview" : "Live Preview"}</span>
          </button>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer shadow-2xs whitespace-nowrap shrink-0"
            title="Reset to 4 standard default tabs"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span>Reset Defaults</span>
          </button>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setShowAddMenu(!showAddMenu)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white transition cursor-pointer shadow-sm shadow-emerald-700/20 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span>Add Tab</span>
            </button>

            {/* Add Tab Preset Dropdown Menu */}
            {showAddMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowAddMenu(false)}
                />
                <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl z-50 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-3 py-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                    Choose Tab Preset / Template
                  </div>

                  <div className="py-1 space-y-1">
                    <button
                      type="button"
                      onClick={() => handleAddPreset("rich_layout")}
                      className="w-full flex items-start gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-slate-50 transition cursor-pointer"
                    >
                      <Sparkles className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-bold text-slate-800">Description & Benefits</div>
                        <div className="text-[11px] text-slate-500">Rich text + 4 badge pills + side quality card</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAddPreset("specs_table")}
                      className="w-full flex items-start gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-slate-50 transition cursor-pointer"
                    >
                      <Table className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-bold text-slate-800">Technical Specs Table</div>
                        <div className="text-[11px] text-slate-500">Structured key-value specifications</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAddPreset("feature_cards")}
                      className="w-full flex items-start gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-slate-50 transition cursor-pointer"
                    >
                      <Truck className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-bold text-slate-800">Shipping & Delivery</div>
                        <div className="text-[11px] text-slate-500">Grid of 3 transit/tracking cards + policy text</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAddPreset("callout_box")}
                      className="w-full flex items-start gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-slate-50 transition cursor-pointer"
                    >
                      <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-bold text-slate-800">Risk-Free Trial / Guarantee</div>
                        <div className="text-[11px] text-slate-500">Highlighted refund & satisfaction callout box</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAddPreset("how_to_use")}
                      className="w-full flex items-start gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-slate-50 transition cursor-pointer"
                    >
                      <Zap className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-bold text-slate-800">How to Use / Sizing Guide</div>
                        <div className="text-[11px] text-slate-500">Step-by-step usage protocol & instructions</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAddPreset("clinical")}
                      className="w-full flex items-start gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-slate-50 transition cursor-pointer"
                    >
                      <Award className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-bold text-slate-800">Clinical Studies & Certs</div>
                        <div className="text-[11px] text-slate-500">Medical backing, ISO, and lab proof</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAddPreset("custom_html")}
                      className="w-full flex items-start gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-slate-50 transition cursor-pointer border-t border-slate-100 pt-2"
                    >
                      <FileText className="h-4 w-4 text-slate-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-bold text-slate-800">Custom Rich Text Tab</div>
                        <div className="text-[11px] text-slate-500">Open custom HTML or Markdown content</div>
                      </div>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Main Tab Manager Body: Left List + Right Editor ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Tab List & Reordering (4 cols) */}
        <div className="lg:col-span-4 xl:col-span-4 space-y-3">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between mb-3 px-1">
              <span className="text-xs font-bold font-heading text-slate-800 uppercase tracking-wider">
                Tabs Order & Visibility
              </span>
              <span className="text-[11px] text-slate-400">
                Click tab to edit
              </span>
            </div>

            <div className="space-y-2.5">
              {currentTabs.map((tab, idx) => {
                const isSelected = selectedTab?.id === tab.id;
                return (
                  <div
                    key={tab.id}
                    onClick={() => setSelectedTabId(tab.id)}
                    className={cn(
                      "group relative flex flex-col gap-2 p-3 rounded-xl border transition cursor-pointer",
                      isSelected
                        ? "border-emerald-500 bg-emerald-50/60 shadow-2xs ring-1 ring-emerald-500/30"
                        : "border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/70",
                      !tab.is_active && "opacity-65 bg-slate-50/40"
                    )}
                  >
                    {/* Row 1: Index Number + Full Tab Title + Status Badge */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <span
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold mt-0.5",
                            isSelected
                              ? "bg-emerald-600 text-white"
                              : "bg-slate-100 text-slate-600"
                          )}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="text-xs font-bold text-slate-900 leading-snug block break-words">
                            {tab.title}
                          </span>
                        </div>
                      </div>

                      {!tab.is_active && (
                        <span className="shrink-0 px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-200 text-slate-600 uppercase tracking-wider">
                          Hidden
                        </span>
                      )}
                    </div>

                    {/* Row 2: Layout Type Pill + Action Controls */}
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                      <span className="text-[10px] font-medium text-slate-500 capitalize bg-slate-100/90 px-2 py-0.5 rounded-md truncate max-w-[130px]">
                        {tab.layout_type.replace("_", " ")}
                      </span>

                      {/* Quick Row Action Buttons */}
                      <div
                        className="flex items-center gap-0.5 shrink-0 bg-slate-50/80 p-0.5 rounded-lg border border-slate-200/60"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveTabUp(idx)}
                          className="p-1 text-slate-400 hover:text-slate-700 hover:bg-white rounded disabled:opacity-20 transition cursor-pointer"
                          title="Move Up"
                        >
                          <ChevronUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === currentTabs.length - 1}
                          onClick={() => moveTabDown(idx)}
                          className="p-1 text-slate-400 hover:text-slate-700 hover:bg-white rounded disabled:opacity-20 transition cursor-pointer"
                          title="Move Down"
                        >
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleActive(tab.id)}
                          className={cn(
                            "p-1 rounded hover:bg-white transition cursor-pointer",
                            tab.is_active
                              ? "text-emerald-600 hover:text-emerald-700"
                              : "text-slate-400 hover:text-slate-600"
                          )}
                          title={tab.is_active ? "Hide on Storefront" : "Show on Storefront"}
                        >
                          {tab.is_active ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateTab(tab)}
                          className="p-1 text-slate-400 hover:text-slate-700 hover:bg-white rounded transition cursor-pointer"
                          title="Duplicate Tab"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTab(tab.id, tab.title)}
                          className="p-1 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded transition cursor-pointer"
                          title="Delete Tab"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Tab Editor (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {selectedTab ? (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-6">
              {/* Tab Header Properties */}
              <div className="border-b border-slate-200/80 pb-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 font-bold text-xs">
                      #{currentTabs.findIndex((t) => t.id === selectedTab.id) + 1}
                    </span>
                    <h3 className="text-base font-bold font-heading text-slate-900">
                      Editing Tab: "{selectedTab.title}"
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedTab.is_active}
                        onChange={(e) =>
                          updateTab(selectedTab.id, (prev) => ({
                            ...prev,
                            is_active: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>Active on PDP</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Tab Title */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Tab Button Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={selectedTab.title}
                      onChange={(e) =>
                        updateTab(selectedTab.id, (prev) => ({
                          ...prev,
                          title: e.target.value,
                        }))
                      }
                      placeholder="e.g. Description & Benefits, Technical Specs..."
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden"
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Label displayed on the product tab navigation bar.
                    </span>
                  </div>

                  {/* Layout Type */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Display Layout Style
                    </label>
                    <select
                      value={selectedTab.layout_type}
                      onChange={(e) =>
                        updateTab(selectedTab.id, (prev) => ({
                          ...prev,
                          layout_type: e.target.value as TabContentType,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden bg-white"
                    >
                      <option value="rich_layout">Rich Layout (Content + Badges + Side Card)</option>
                      <option value="specs_table">Specifications Table (Key-Value Pairs)</option>
                      <option value="feature_cards">Feature / Shipping Cards (Grid + Note)</option>
                      <option value="callout_box">Guarantee / Return Callout Banner</option>
                      <option value="custom_html">Standard Rich Text / Custom HTML</option>
                    </select>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Controls visual formatting of this tab's content.
                    </span>
                  </div>
                </div>
              </div>

              {/* ── 1. RICH LAYOUT FIELDS (Description & Benefits / Clinical / How to Use) ── */}
              {(selectedTab.layout_type === "rich_layout" || selectedTab.layout_type === "custom_html") && (
                <div className="space-y-5">
                  {/* Tab Subheading */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Section Sub-heading
                    </label>
                    <input
                      type="text"
                      value={selectedTab.heading || ""}
                      onChange={(e) =>
                        updateTab(selectedTab.id, (prev) => ({
                          ...prev,
                          heading: e.target.value,
                        }))
                      }
                      placeholder="e.g. Why Physicians Recommend This Solution"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>

                  {/* Body Content / HTML */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Tab Body Description (HTML or Plain Text)
                    </label>
                    <textarea
                      rows={6}
                      value={selectedTab.content || ""}
                      onChange={(e) =>
                        updateTab(selectedTab.id, (prev) => ({
                          ...prev,
                          content: e.target.value,
                        }))
                      }
                      placeholder="<p>Detailed explanation of how this product works, benefits, ergonomic materials...</p>"
                      className="w-full rounded-xl border border-slate-200 p-3.5 text-xs font-mono text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden leading-relaxed"
                    />
                  </div>

                  {selectedTab.layout_type === "rich_layout" && (
                    <>
                      {/* Key Highlight Badges / Green Pills */}
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                        <label className="block text-xs font-bold text-slate-800">
                          Key Benefit Highlight Badges (Pills)
                        </label>
                        <p className="text-[11px] text-slate-500">
                          Add emerald checkmark badges displayed directly under the description.
                        </p>

                        {/* List of current badges */}
                        <div className="flex flex-wrap gap-2 pt-1">
                          {(selectedTab.badge_items || []).map((badge, idx) => (
                            <div
                              key={idx}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-100/80 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-900"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                              <span>{badge}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveBadge(idx)}
                                className="text-emerald-700 hover:text-rose-600 p-0.5 cursor-pointer ml-1"
                              >
                                &times;
                              </button>
                            </div>
                          ))}
                        </div>

                        {/* Add Badge Input */}
                        <div className="flex gap-2 pt-2">
                          <input
                            type="text"
                            value={newBadgeText}
                            onChange={(e) => setNewBadgeText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleAddBadge();
                              }
                            }}
                            placeholder="e.g. Expands Intervertebral Discs"
                            className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                          />
                          <button
                            type="button"
                            onClick={handleAddBadge}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 transition cursor-pointer"
                          >
                            Add Badge
                          </button>
                        </div>
                      </div>

                      {/* Side Quality / Physician Card */}
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                        <label className="block text-xs font-bold text-slate-800">
                          Side Highlight Card (e.g. Physician Quality Tested)
                        </label>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Card Title
                            </label>
                            <input
                              type="text"
                              value={selectedTab.side_card?.title || ""}
                              onChange={(e) =>
                                updateTab(selectedTab.id, (prev) => ({
                                  ...prev,
                                  side_card: {
                                    ...(prev.side_card || { description: "", icon: "shield" }),
                                    title: e.target.value,
                                  },
                                }))
                              }
                              placeholder="e.g. Physician Quality Tested"
                              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Card Icon
                            </label>
                            <select
                              value={selectedTab.side_card?.icon || "shield"}
                              onChange={(e) =>
                                updateTab(selectedTab.id, (prev) => ({
                                  ...prev,
                                  side_card: {
                                    ...(prev.side_card || { title: "", description: "" }),
                                    icon: e.target.value,
                                  },
                                }))
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                            >
                              {AVAILABLE_ICONS.map((ic) => (
                                <option key={ic.id} value={ic.id}>
                                  {ic.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Card Description
                          </label>
                          <textarea
                            rows={2}
                            value={selectedTab.side_card?.description || ""}
                            onChange={(e) =>
                              updateTab(selectedTab.id, (prev) => ({
                                ...prev,
                                side_card: {
                                  ...(prev.side_card || { title: "", icon: "shield" }),
                                  description: e.target.value,
                                },
                              }))
                            }
                            placeholder="e.g. Clinically tested for biocompatibility, cervical safety standards..."
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden leading-relaxed"
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* ── 2. SPECS TABLE FIELDS (Technical Specs) ── */}
              {selectedTab.layout_type === "specs_table" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">
                        Specifications Key-Value Rows
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Table shown on PDP. Add or edit rows like SKU, Materials, Warranty, Dimensions.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddSpecRow}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 border border-indigo-200 px-2.5 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 transition cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Row</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {(selectedTab.specs_items || []).map((spec, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50/60"
                      >
                        <input
                          type="text"
                          value={spec.label}
                          onChange={(e) => handleUpdateSpecRow(idx, "label", e.target.value)}
                          placeholder="Label (e.g. Material)"
                          className="w-1/3 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                        />
                        <input
                          type="text"
                          value={spec.value}
                          onChange={(e) => handleUpdateSpecRow(idx, "value", e.target.value)}
                          placeholder="Specification Value"
                          className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveSpecRow(idx)}
                          className="p-1.5 text-rose-500 hover:text-rose-700 transition cursor-pointer"
                          title="Remove Row"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ── 3. FEATURE CARDS (Shipping & Delivery) ── */}
              {selectedTab.layout_type === "feature_cards" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">
                        Feature / Delivery Highlights Grid
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Grid of cards with icons, titles, and transit descriptions.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddFeatureCard}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-50 border border-blue-200 px-2.5 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100 transition cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Card</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {(selectedTab.feature_cards || []).map((card, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-800">Card #{idx + 1}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveFeatureCard(idx)}
                            className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                            title="Remove Card"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Icon
                            </label>
                            <select
                              value={card.icon || "truck"}
                              onChange={(e) => handleUpdateFeatureCard(idx, "icon", e.target.value)}
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                            >
                              {AVAILABLE_ICONS.map((ic) => (
                                <option key={ic.id} value={ic.id}>
                                  {ic.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Card Title
                            </label>
                            <input
                              type="text"
                              value={card.title}
                              onChange={(e) => handleUpdateFeatureCard(idx, "title", e.target.value)}
                              placeholder="e.g. Express Transit"
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Card Description
                          </label>
                          <input
                            type="text"
                            value={card.description}
                            onChange={(e) => handleUpdateFeatureCard(idx, "description", e.target.value)}
                            placeholder="e.g. 2 to 4 business days delivery anywhere across India."
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Policy Footer text */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Footer Policy Note (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={selectedTab.content || ""}
                      onChange={(e) =>
                        updateTab(selectedTab.id, (prev) => ({
                          ...prev,
                          content: e.target.value,
                        }))
                      }
                      placeholder="e.g. We partner with Bluedart, Delhivery, and Xpressbees for safe delivery..."
                      className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </div>
              )}

              {/* ── 4. CALLOUT BOX (30-Day Risk-Free Trial) ── */}
              {selectedTab.layout_type === "callout_box" && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
                  <h4 className="text-xs font-bold text-emerald-900">
                    Guarantee / Risk-Free Trial Callout Box
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Callout Heading
                      </label>
                      <input
                        type="text"
                        value={selectedTab.side_card?.title || ""}
                        onChange={(e) =>
                          updateTab(selectedTab.id, (prev) => ({
                            ...prev,
                            side_card: {
                              ...(prev.side_card || { description: "", icon: "rotate-ccw" }),
                              title: e.target.value,
                            },
                          }))
                        }
                        placeholder="e.g. 100% Risk-Free 30-Day In-Home Trial"
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Icon
                      </label>
                      <select
                        value={selectedTab.side_card?.icon || "rotate-ccw"}
                        onChange={(e) =>
                          updateTab(selectedTab.id, (prev) => ({
                            ...prev,
                            side_card: {
                              ...(prev.side_card || { title: "", description: "" }),
                              icon: e.target.value,
                            },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                      >
                        {AVAILABLE_ICONS.map((ic) => (
                          <option key={ic.id} value={ic.id}>
                            {ic.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Callout Body Description
                    </label>
                    <textarea
                      rows={3}
                      value={selectedTab.side_card?.description || ""}
                      onChange={(e) =>
                        updateTab(selectedTab.id, (prev) => ({
                          ...prev,
                          side_card: {
                            ...(prev.side_card || { title: "", icon: "rotate-ccw" }),
                            description: e.target.value,
                          },
                        }))
                      }
                      placeholder="e.g. We are confident you will experience profound neck comfort. Try your product for a full 30 days..."
                      className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden leading-relaxed"
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-12 text-center text-slate-400">
              Select a tab on the left to edit its content and properties.
            </div>
          )}

          {/* ── Live PDP Tab Preview Section ── */}
          {previewMode && selectedTab && (
            <div className="rounded-2xl border-2 border-emerald-500/80 bg-white p-6 shadow-md space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                  <Eye className="h-4 w-4" />
                  <span>Storefront PDP Tab Preview</span>
                </div>
                <span className="text-[11px] text-slate-400">
                  Active Tab: <strong>{selectedTab.title}</strong>
                </span>
              </div>

              {/* Simulated PDP Layout Rendering */}
              <div className="pt-2">
                {selectedTab.layout_type === "rich_layout" && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-7 space-y-4">
                      {selectedTab.heading && (
                        <h3 className="font-heading text-lg font-bold text-slate-900">
                          {selectedTab.heading}
                        </h3>
                      )}
                      <div
                        className="prose prose-slate max-w-none text-slate-700 text-xs sm:text-sm leading-relaxed"
                        dangerouslySetInnerHTML={{
                          __html: sanitizeHtml(selectedTab.content || ""),
                        }}
                      />

                      {selectedTab.badge_items && selectedTab.badge_items.length > 0 && (
                        <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {selectedTab.badge_items.map((badge, i) => (
                            <div
                              key={i}
                              className="flex items-center gap-2 rounded-xl bg-emerald-50/60 p-2.5 border border-emerald-100 text-xs font-semibold text-emerald-900"
                            >
                              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                              <span>{badge}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {selectedTab.side_card && selectedTab.side_card.title && (
                      <div className="lg:col-span-5 rounded-2xl border border-slate-200 shadow-xs bg-slate-50 p-5 text-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 mx-auto mb-3">
                          <ShieldCheck className="h-7 w-7" />
                        </div>
                        <h4 className="font-heading text-base font-bold text-slate-900 mb-1">
                          {selectedTab.side_card.title}
                        </h4>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {selectedTab.side_card.description}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {selectedTab.layout_type === "specs_table" && (
                  <div className="w-full max-w-2xl overflow-x-auto rounded-2xl border border-slate-200 shadow-2xs">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <tbody className="divide-y divide-slate-200">
                        {(selectedTab.specs_items || []).map((spec, i) => (
                          <tr key={i} className={i % 2 === 0 ? "bg-slate-50/70" : "bg-white"}>
                            <td className="py-2.5 px-3 font-bold text-slate-900 w-1/3 min-w-[120px]">
                              {spec.label}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700">
                              {spec.value}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {selectedTab.layout_type === "feature_cards" && (
                  <div className="space-y-4 max-w-2xl">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {(selectedTab.feature_cards || []).map((card, i) => (
                        <div
                          key={i}
                          className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80"
                        >
                          <Truck className="h-5 w-5 text-emerald-600 mb-1.5" />
                          <div className="font-bold text-slate-900 text-xs sm:text-sm">
                            {card.title}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {card.description}
                          </div>
                        </div>
                      ))}
                    </div>
                    {selectedTab.content && (
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {selectedTab.content}
                      </p>
                    )}
                  </div>
                )}

                {selectedTab.layout_type === "callout_box" && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1.5 max-w-2xl">
                    <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                      <RotateCcw className="h-4 w-4 text-emerald-700 shrink-0" />
                      <span>{selectedTab.side_card?.title || "100% Risk-Free 30-Day In-Home Trial"}</span>
                    </div>
                    <p className="text-xs text-emerald-800 leading-relaxed">
                      {selectedTab.side_card?.description || "Experience profound comfort with our guarantee."}
                    </p>
                  </div>
                )}

                {selectedTab.layout_type === "custom_html" && (
                  <div className="space-y-3 max-w-2xl">
                    {selectedTab.heading && (
                      <h3 className="font-heading text-lg font-bold text-slate-900">
                        {selectedTab.heading}
                      </h3>
                    )}
                    <div
                      className="prose prose-slate max-w-none text-xs sm:text-sm text-slate-700 leading-relaxed"
                      dangerouslySetInnerHTML={{
                        __html: sanitizeHtml(selectedTab.content || ""),
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
