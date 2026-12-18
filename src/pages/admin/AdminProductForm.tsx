import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  ArrowLeft,
  Save,
  Package,
  Layers,
  Sparkles,
  HelpCircle,
  Search,
  DollarSign,
  Boxes,
  Image as ImageIcon,
  CheckCircle2,
  Lock,
  Unlock,
  Plus,
  Trash2,
  ChevronRight,
  ExternalLink,
  Loader2,
  Tag as TagIcon,
  X,
  Sliders,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Flame,
  FileText,
  Eye,
} from "lucide-react";
import { ImageUploader, type UploadedImageItem } from "@/components/admin/ImageUploader";
import { ProductHighlightsEditor } from "@/components/admin/ProductHighlightsEditor";
import { ProductTabsEditor } from "@/components/admin/ProductTabsEditor";
import { ErrorState } from "@/components/common/ErrorState";
import {
  useAdminProductDetail,
  useUpsertProduct,
  useSetSpotlightProduct,
  type FullProductFormData,
} from "@/hooks/useAdminProducts";
import { useAllAdminSettings } from "@/hooks/useAdminSettings";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useProductPreviewSender } from "@/hooks/useProductPreview";
import { buildPreviewProductDetail } from "@/utils/productPreview";
import { useCategories } from "@/hooks/useCategories";
import {
  getDefaultProductTabs,
  normalizeProductHighlights,
  type ProductDescriptionTab,
} from "@/types/product";
import type { CROConfig, SEODefaults, StoreInfo } from "@/types/storeSettings";
import { slugify, formatPrice, calculateDiscount, cn } from "@/lib/utils";
import { toast } from "sonner";


// ── Zod Validation Schema ──
const variantSchema = z.object({
  name: z.string().min(1, "Variant name is required"),
  sku: z.string().optional().nullable(),
  price: z.number().min(0, "Price must be positive"),
  compare_at_price: z.number().optional().nullable(),
  stock_quantity: z.number().min(0, "Stock must be positive"),
  options: z.record(z.string()).default({}),
  shopify_variant_id: z.string().optional().nullable(),
  sort_order: z.number().default(0),
  is_active: z.boolean().default(true),
});

const bundleSchema = z.object({
  name: z.string().min(1, "Bundle tier name is required"),
  quantity: z.number().min(1, "Quantity must be at least 1"),
  price: z.number().min(0, "Price must be positive"),
  compare_at_price: z.number().optional().nullable(),
  badge: z.string().optional().nullable(),
  discount_code: z.string().optional().nullable(),
  is_default: z.boolean().default(false),
  sort_order: z.number().default(0),
  is_active: z.boolean().default(true),
});

const faqSchema = z.object({
  question: z.string().min(1, "Question cannot be empty"),
  answer: z.string().min(1, "Answer cannot be empty"),
  sort_order: z.number().default(0),
});

const rtoSettingsSchema = z.object({
  cod_enabled: z.boolean().default(true),
  require_partial_deposit: z.boolean().default(false),
  partial_deposit_amount: z.number().min(0, "Deposit must be non-negative").default(99),
  max_cod_quantity: z.number().min(1, "Max quantity must be at least 1").default(10),
  risk_tier: z.enum(["low", "medium", "high"]).default("low"),
  require_otp: z.boolean().default(false),
  require_manual_approval: z.boolean().default(false),
  prepaid_only_message: z.string().optional().nullable(),
});

const productSchema = z.object({
  name: z.string().min(2, "Product name must be at least 2 characters"),
  slug: z.string().min(2, "Slug must be at least 2 characters"),
  short_description: z.string().optional().nullable(),
  description: z.string().min(5, "Full description must be at least 5 characters"),
  category_id: z.string().optional().nullable(),
  base_price: z.number().min(1, "Base price is required and must be greater than 0"),
  compare_at_price: z.number().optional().nullable(),
  cost_price: z.number().optional().nullable(),
  sku: z.string().optional().nullable(),
  barcode: z.string().optional().nullable(),
  stock_quantity: z.number().min(0, "Stock quantity cannot be negative"),
  low_stock_threshold: z.number().min(0, "Low stock threshold cannot be negative").default(5),
  weight_grams: z.number().optional().nullable(),
  is_active: z.boolean().default(true),
  is_featured: z.boolean().default(false),
  is_taxable: z.boolean().default(true),
  tax_rate: z.number().min(0).default(18),
  tags: z.array(z.string()).default([]),
  meta_title: z.string().optional().nullable(),
  meta_description: z.string().optional().nullable(),
  variants: z.array(variantSchema).default([]),
  bundles: z.array(bundleSchema).default([]),
  faqs: z.array(faqSchema).default([]),
  highlights: z.array(z.string()).default([]),
  description_tabs: z.array(z.any()).default([]),
  rto_settings: rtoSettingsSchema.default({
    cod_enabled: true,
    require_partial_deposit: false,
    partial_deposit_amount: 99,
    max_cod_quantity: 10,
    risk_tier: "low",
    require_otp: false,
    require_manual_approval: false,
    prepaid_only_message: "",
  }),
});

type FormValues = z.infer<typeof productSchema>;

type TabKey = "basic" | "description_tabs" | "pricing" | "inventory" | "images" | "variants" | "bundles" | "faqs" | "seo" | "rto";

export default function AdminProductForm() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id && id !== "new");
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<TabKey>("basic");
  const [slugLocked, setSlugLocked] = useState(!isEditing);
  const [images, setImages] = useState<UploadedImageItem[]>([]);
  const [tagInput, setTagInput] = useState("");

  const { data: categories = [] } = useCategories();
  const { data: existingProduct, isLoading: isLoadingProduct } = useAdminProductDetail(id);
  const upsertMutation = useUpsertProduct();
  const { data: adminSettings } = useAllAdminSettings();
  const { data: seoDefaults } = useStoreSettings<SEODefaults>("seo_defaults");
  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");
  const { data: croConfig } = useStoreSettings<CROConfig>("cro_config");
  const fallbackDefaultHighlights = croConfig?.product_highlights?.enabled
    ? normalizeProductHighlights(croConfig.product_highlights.items)
    : [];
  const rawStoreName = storeInfo?.store_name?.trim();
  const storeName =
    !rawStoreName || rawStoreName.toUpperCase() === "NETRAVA"
      ? "InkFold"
      : rawStoreName.toLowerCase() === "inkfold"
        ? "InkFold"
        : rawStoreName;
  const canonicalBaseUrl = (
    seoDefaults?.canonical_base_url ||
    import.meta.env.VITE_APP_URL ||
    "https://netrava.in"
  ).replace(/\/$/, "");
  const currentSpotlightId = adminSettings?.homepage_config?.spotlight_product_id;
  const setSpotlightMutation = useSetSpotlightProduct();

  // Form setup
  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    getValues,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      slug: "",
      short_description: "",
      description: "",
      category_id: "",
      base_price: 1499,
      compare_at_price: 2999,
      cost_price: 500,
      sku: "",
      barcode: "",
      stock_quantity: 50,
      low_stock_threshold: 5,
      weight_grams: 400,
      is_active: true,
      is_featured: false,
      is_taxable: true,
      tax_rate: 18,
      tags: [],
      meta_title: "",
      meta_description: "",
      variants: [],
      bundles: [],
      faqs: [],
      highlights: [],
      description_tabs: getDefaultProductTabs(),
      rto_settings: {
        cod_enabled: true,
        require_partial_deposit: false,
        partial_deposit_amount: 99,
        max_cod_quantity: 10,
        risk_tier: "low",
        require_otp: false,
        require_manual_approval: false,
        prepaid_only_message: "",
      },
    },
  });

  const {
    fields: variantFields,
    append: appendVariant,
    remove: removeVariant,
  } = useFieldArray({ control, name: "variants" });

  const {
    fields: bundleFields,
    append: appendBundle,
    remove: removeBundle,
  } = useFieldArray({ control, name: "bundles" });

  const {
    fields: faqFields,
    append: appendFaq,
    remove: removeFaq,
  } = useFieldArray({ control, name: "faqs" });

  const watchedName = watch("name");
  const watchedBasePrice = watch("base_price");
  const watchedComparePrice = watch("compare_at_price");
  const watchedCostPrice = watch("cost_price");
  const watchedTags = watch("tags") || [];
  const watchedSlug = watch("slug");
  const watchedSku = watch("sku");
  const watchedCategoryId = watch("category_id");
  const watchedTabs = watch("description_tabs") || [];
  const watchedHighlights = normalizeProductHighlights(watch("highlights"));
  const watchedMetaTitle = watch("meta_title");
  const watchedMetaDesc = watch("meta_description");

  // Populate data when editing existing product
  useEffect(() => {
    if (existingProduct) {
      const initialTabs =
        existingProduct.description_tabs &&
        Array.isArray(existingProduct.description_tabs) &&
        existingProduct.description_tabs.length > 0
          ? existingProduct.description_tabs
          : getDefaultProductTabs(
              {
                name: existingProduct.name,
                description: existingProduct.description,
                short_description: existingProduct.short_description,
                sku: existingProduct.sku,
              },
              categories.find((c) => c.id === existingProduct.category_id)?.name
            );

      reset({
        name: existingProduct.name,
        slug: existingProduct.slug,
        short_description: existingProduct.short_description || "",
        description: existingProduct.description || "",
        category_id: existingProduct.category_id || "",
        base_price: Number(existingProduct.base_price),
        compare_at_price: existingProduct.compare_at_price
          ? Number(existingProduct.compare_at_price)
          : null,
        cost_price: existingProduct.cost_price ? Number(existingProduct.cost_price) : null,
        sku: existingProduct.sku || "",
        barcode: existingProduct.barcode || "",
        stock_quantity: Number(existingProduct.stock_quantity),
        low_stock_threshold: Number(existingProduct.low_stock_threshold || 5),
        weight_grams: existingProduct.weight_grams ? Number(existingProduct.weight_grams) : null,
        is_active: existingProduct.is_active,
        is_featured: existingProduct.is_featured,
        is_taxable: existingProduct.is_taxable,
        tax_rate: Number(existingProduct.tax_rate || 18),
        tags: existingProduct.tags || [],
        meta_title: existingProduct.meta_title || "",
        meta_description: existingProduct.meta_description || "",
        variants: existingProduct.variants || [],
        bundles: existingProduct.bundles || [],
        faqs: existingProduct.faqs || [],
        highlights: normalizeProductHighlights(existingProduct.highlights),
        description_tabs: initialTabs,
        rto_settings: existingProduct.rto_settings || {
          cod_enabled: true,
          require_partial_deposit: false,
          partial_deposit_amount: 99,
          max_cod_quantity: 10,
          risk_tier: "low",
          require_otp: false,
          require_manual_approval: false,
          prepaid_only_message: "",
        },
      });

      setImages(existingProduct.images || []);
      setSlugLocked(false);
    }
  }, [existingProduct, reset]);

  // Auto-slugify product name if slug lock is on
  useEffect(() => {
    if (slugLocked && watchedName) {
      setValue("slug", slugify(watchedName), { shouldValidate: true });
    }
  }, [watchedName, slugLocked, setValue]);

  // ── Real-time Cross-Tab Live Preview ──
  const previewIdRef = useRef<string>(
    isEditing && id
      ? id
      : typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `draft-${crypto.randomUUID()}`
        : `draft-${Date.now()}`
  );
  const previewId = isEditing && id ? id : previewIdRef.current;

  const buildPreviewPayload = useCallback(() => {
    const values = getValues();
    return {
      previewId,
      mode: (isEditing ? "edit" : "create") as "create" | "edit",
      updatedAt: Date.now(),
      product: buildPreviewProductDetail({
        previewId,
        values,
        images,
        categories,
        existingProduct: existingProduct as any,
      }),
    };
  }, [previewId, isEditing, getValues, images, categories, existingProduct]);

  const { isPreviewConnected, scheduleSync, openPreviewTab } =
    useProductPreviewSender({
      previewId,
      buildPayload: buildPreviewPayload,
    });

  // Stream form changes to any open preview tab
  useEffect(() => {
    const subscription = watch(() => {
      scheduleSync();
    });
    return () => subscription.unsubscribe();
  }, [watch, scheduleSync]);

  // Stream image or category updates to any open preview tab
  useEffect(() => {
    scheduleSync();
  }, [images, categories, scheduleSync]);

  // Tag addition handler
  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const val = tagInput.trim().toLowerCase().replace(/,/g, "");
      if (val && !watchedTags.includes(val)) {
        setValue("tags", [...watchedTags, val], { shouldValidate: true });
      }
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setValue(
      "tags",
      watchedTags.filter((t) => t !== tagToRemove),
      { shouldValidate: true }
    );
  };

  // Submit Handler
  const onSubmit = async (values: FormValues, saveAsDraft = false) => {
    try {
      const payload: FullProductFormData = {
        id: isEditing ? id : undefined,
        name: values.name,
        slug: values.slug || slugify(values.name),
        short_description: values.short_description || null,
        description: values.description,
        category_id: values.category_id || null,
        base_price: Number(values.base_price),
        compare_at_price: values.compare_at_price ? Number(values.compare_at_price) : null,
        cost_price: values.cost_price ? Number(values.cost_price) : null,
        sku: values.sku || null,
        barcode: values.barcode || null,
        stock_quantity: Number(values.stock_quantity),
        low_stock_threshold: Number(values.low_stock_threshold || 5),
        weight_grams: values.weight_grams ? Number(values.weight_grams) : null,
        is_active: saveAsDraft ? false : values.is_active,
        is_featured: values.is_featured,
        is_taxable: values.is_taxable,
        tax_rate: Number(values.tax_rate || 18),
        tags: values.tags,
        meta_title: values.meta_title || null,
        meta_description: values.meta_description || null,
        images,
        variants: values.variants.map((v, i) => ({
          name: v.name,
          sku: v.sku ?? null,
          price: Number(v.price),
          compare_at_price: v.compare_at_price ? Number(v.compare_at_price) : null,
          stock_quantity: Number(v.stock_quantity),
          options: v.options || {},
          shopify_variant_id: v.shopify_variant_id ?? null,
          sort_order: i,
          is_active: v.is_active !== false,
        })),
        bundles: values.bundles.map((b, i) => ({
          name: b.name,
          quantity: Number(b.quantity),
          price: Number(b.price),
          compare_at_price: b.compare_at_price ? Number(b.compare_at_price) : null,
          badge: b.badge ?? null,
          discount_code: b.discount_code ?? null,
          is_default: Boolean(b.is_default),
          sort_order: i,
          is_active: b.is_active !== false,
        })),
        faqs: values.faqs.map((f, i) => ({
          question: f.question,
          answer: f.answer,
          sort_order: i,
        })),
        highlights: normalizeProductHighlights(values.highlights),
        description_tabs: values.description_tabs || [],
        rto_settings: values.rto_settings,
      };

      const res = await upsertMutation.mutateAsync(payload);
      toast.success(
        isEditing
          ? `Product "${values.name}" updated successfully.`
          : `Product "${values.name}" created successfully.`
      );
      navigate("/admin/products");
    } catch (err: any) {
      toast.error(err.message || "Failed to save product.");
    }
  };

  // Discount & Margin Calculations for Buy Box preview
  const discountPercent = calculateDiscount(
    watchedComparePrice ? Number(watchedComparePrice) : 0,
    Number(watchedBasePrice)
  );

  const grossMarginPercent =
    watchedCostPrice && Number(watchedCostPrice) > 0 && watchedBasePrice
      ? Math.round(
          ((Number(watchedBasePrice) - Number(watchedCostPrice)) / Number(watchedBasePrice)) * 100
        )
      : null;

  if (isEditing && isLoadingProduct) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 bg-slate-200 rounded-xl" />
            <div className="h-6 w-48 bg-slate-200 rounded" />
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-28 bg-slate-200 rounded-xl" />
            <div className="h-9 w-32 bg-slate-200 rounded-xl" />
          </div>
        </div>
        <div className="h-10 w-full bg-slate-200 rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            <div className="h-14 bg-slate-200 rounded-2xl" />
            <div className="h-32 bg-slate-200 rounded-2xl" />
            <div className="h-24 bg-slate-200 rounded-2xl" />
          </div>
          <div className="space-y-4">
            <div className="h-40 bg-slate-200 rounded-2xl" />
            <div className="h-40 bg-slate-200 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }


  return (
    <form onSubmit={handleSubmit((values) => onSubmit(values, false))} className="space-y-6">
      {/* ── 1. Top Action Header ── */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-slate-200/80 pb-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <Link
            to="/admin/products"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition shadow-2xs"
            title="Back to products"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1
              className="text-xl sm:text-2xl font-extrabold font-heading text-slate-900 tracking-tight truncate"
              title={isEditing ? `Edit: ${watchedName || "Product"}` : "Create New Product"}
            >
              {isEditing ? `Edit: ${watchedName || "Product"}` : "Create New Product"}
            </h1>
            <p className="text-xs text-slate-500 truncate">
              {isEditing
                ? `Product ID: ${id}`
                : "Fill out the fields below to add a new SKU to the store."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={openPreviewTab}
            title="Open real-time live preview in a new tab"
            className="inline-flex h-9 items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 transition cursor-pointer"
          >
            {isPreviewConnected ? (
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            ) : (
              <Eye className="h-3.5 w-3.5" />
            )}
            <span>{isPreviewConnected ? "Previewing" : "Live Preview"}</span>
            <ExternalLink className="h-3 w-3 opacity-70" />
          </button>
          <button
            type="button"
            onClick={handleSubmit((values) => onSubmit(values, true))}
            disabled={upsertMutation.isPending || isSubmitting}
            className="inline-flex h-9 items-center justify-center whitespace-nowrap shrink-0 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer disabled:opacity-50"
          >
            Save as Draft
          </button>
          <button
            type="submit"
            disabled={upsertMutation.isPending || isSubmitting}
            className="inline-flex h-9 items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-emerald-600 px-5 text-xs font-bold text-white shadow-sm shadow-emerald-700/20 hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
          >
            {upsertMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>{isEditing ? "Update Product" : "Publish Product"}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── 2. Navigation Tabs ── */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 pb-px scrollbar-none">
        {(
          [
            { id: "basic", label: "Basic Details", icon: Package },
            { id: "description_tabs", label: `PDP Tabs (${watchedTabs.length})`, icon: FileText },
            { id: "pricing", label: "Pricing & Tax", icon: DollarSign },
            { id: "inventory", label: "Inventory", icon: Boxes },
            { id: "images", label: `Media (${images.length})`, icon: ImageIcon },
            { id: "variants", label: `Variants (${variantFields.length})`, icon: Layers },
            { id: "bundles", label: `Bundles (${bundleFields.length})`, icon: Sparkles },
            { id: "faqs", label: `FAQs (${faqFields.length})`, icon: HelpCircle },
            { id: "seo", label: "SEO & Search", icon: Search },
            { id: "rto", label: "RTO Settings", icon: ShieldAlert },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold transition-all whitespace-nowrap cursor-pointer",
                isActive
                  ? "border-emerald-600 text-emerald-600 bg-emerald-50/40 rounded-t-xl"
                  : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-900"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── 3. Tab Content Containers ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Left Form Pane (3 cols when in PDP Tabs, 2 cols otherwise) */}
        <div className={cn("space-y-6", activeTab === "description_tabs" ? "lg:col-span-3" : "lg:col-span-2")}>
          {/* TAB 1: BASIC DETAILS */}
          {activeTab === "basic" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
              <h2 className="text-base font-bold font-heading text-slate-900">
                General Product Information
              </h2>

              {/* Name */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Product Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  {...register("name")}
                  placeholder="e.g. Cervical Traction Device Pro Max"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden"
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-rose-500 font-semibold">{errors.name.message}</p>
                )}
              </div>

              {/* Slug */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    URL Slug <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setSlugLocked(!slugLocked)}
                    className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {slugLocked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                    <span>{slugLocked ? "Locked (Auto-generate)" : "Manual Editing"}</span>
                  </button>
                </div>
                <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                  <span className="px-3 text-xs text-slate-400 font-mono">/products/</span>
                  <input
                    type="text"
                    {...register("slug")}
                    disabled={slugLocked}
                    className="flex-1 bg-transparent py-2.5 pr-3 text-xs font-mono text-slate-800 focus:outline-hidden disabled:text-slate-500"
                  />
                </div>
                {errors.slug && (
                  <p className="mt-1 text-xs text-rose-500 font-semibold">{errors.slug.message}</p>
                )}
              </div>

              {/* Short Description */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Short Description (Sub-headline for Buy Box)
                </label>
                <input
                  type="text"
                  {...register("short_description")}
                  placeholder="Doctor-recommended cervical decompression device for rapid neck pain relief."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              {/* Product Highlights (Dynamic Buy Box Benefit Bullets) */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                    Product Highlights (Buy Box Benefit Bullets)
                  </label>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {watchedHighlights.length} item{watchedHighlights.length === 1 ? "" : "s"}
                  </span>
                </div>
                <Controller
                  control={control}
                  name="highlights"
                  render={({ field }) => (
                    <ProductHighlightsEditor
                      highlights={Array.isArray(field.value) ? field.value : []}
                      onChange={field.onChange}
                      fallbackDefaults={fallbackDefaultHighlights}
                      emptyMessage={
                        fallbackDefaultHighlights.length > 0
                          ? "No product-specific highlights set. Store-wide default highlights from Settings → CRO will be shown unless you add custom items here."
                          : "No highlights added for this product. Add bullet points below to display them under the price box on the product page."
                      }
                      helperText="Shown with checkmarks right below the price box on this product's page. Leave empty to hide (or inherit store defaults if enabled in Settings → CRO)."
                    />
                  )}
                />
              </div>

              {/* Full Description */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Full Description (HTML or Markdown) <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={8}
                  {...register("description")}
                  placeholder="<p>Detailed product description, clinical benefits, materials, and usage directions...</p>"
                  className="w-full rounded-xl border border-slate-200 p-3.5 text-xs font-mono text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden leading-relaxed"
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-rose-500 font-semibold">
                    {errors.description.message}
                  </p>
                )}
              </div>

              {/* Quick Link to PDP Description Tabs Builder */}
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span className="text-xs text-emerald-900 font-medium">
                    Want to customize benefit badges, physician quality card, specs table, delivery cards, or add new tabs?
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("description_tabs")}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-800 underline cursor-pointer shrink-0"
                >
                  Manage PDP Tabs &rarr;
                </button>
              </div>
            </div>
          )}

          {/* TAB: PDP DESCRIPTION TABS */}
          {activeTab === "description_tabs" && (
            <Controller
              control={control}
              name="description_tabs"
              render={({ field }) => (
                <ProductTabsEditor
                  tabs={field.value || []}
                  onChange={(newTabs) => {
                    field.onChange(newTabs);
                    // Sync main description with first rich tab if present
                    const firstRichTab = newTabs.find(
                      (t) => t.layout_type === "rich_layout" || t.id === "description"
                    );
                    if (firstRichTab && firstRichTab.content) {
                      setValue("description", firstRichTab.content);
                    }
                  }}
                  productName={watchedName}
                  productSku={watchedSku || ""}
                  categoryName={categories.find((c) => c.id === watchedCategoryId)?.name}
                />
              )}
            />
          )}

          {/* TAB 2: PRICING */}
          {activeTab === "pricing" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
              <h2 className="text-base font-bold font-heading text-slate-900">
                Pricing & Margin Calculation
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {/* Base Price */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Sale Price (₹) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="1"
                    {...register("base_price", { valueAsNumber: true })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  />
                  {errors.base_price && (
                    <p className="mt-1 text-xs text-rose-500 font-semibold">
                      {errors.base_price.message}
                    </p>
                  )}
                </div>

                {/* Compare At Price */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Original / Strikethrough (₹)
                  </label>
                  <input
                    type="number"
                    step="1"
                    {...register("compare_at_price", {
                      setValueAs: (v) => (v === "" ? null : Number(v)),
                    })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-600 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                {/* Cost Price */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Cost per Item (₹)
                  </label>
                  <input
                    type="number"
                    step="1"
                    {...register("cost_price", {
                      setValueAs: (v) => (v === "" ? null : Number(v)),
                    })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-600 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Calculated Metrics Card */}
              <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 border border-slate-200/70">
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 block">
                    Customer Discount
                  </span>
                  <span className="text-lg font-bold text-emerald-600">
                    {discountPercent > 0 ? `${discountPercent}% OFF` : "None (0%)"}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 block">
                    Gross Margin
                  </span>
                  <span className="text-lg font-bold text-slate-800">
                    {grossMarginPercent !== null ? `${grossMarginPercent}%` : "N/A"}
                  </span>
                </div>
              </div>

              {/* Tax Settings */}
              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="is_taxable"
                    {...register("is_taxable")}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <label htmlFor="is_taxable" className="text-xs font-bold text-slate-800 cursor-pointer">
                    Charge GST / Sales Tax on this product
                  </label>
                </div>

                <div className="w-48">
                  <label className="block text-xs text-slate-500 mb-1">Tax Rate (%)</label>
                  <input
                    type="number"
                    {...register("tax_rate", { valueAsNumber: true })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: INVENTORY */}
          {activeTab === "inventory" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
              <h2 className="text-base font-bold font-heading text-slate-900">
                Inventory & Warehouse
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* SKU */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Stock Keeping Unit (SKU)
                  </label>
                  <input
                    type="text"
                    {...register("sku")}
                    placeholder="CP-TRAC-01"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                {/* Barcode */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Barcode / EAN / UPC
                  </label>
                  <input
                    type="text"
                    {...register("barcode")}
                    placeholder="8901234567890"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                {/* Stock Quantity */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Current Stock Quantity <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    {...register("stock_quantity", { valueAsNumber: true })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  />
                  {errors.stock_quantity && (
                    <p className="mt-1 text-xs text-rose-500 font-semibold">
                      {errors.stock_quantity.message}
                    </p>
                  )}
                </div>

                {/* Low Stock Threshold */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Low Stock Threshold (Triggers Alert)
                  </label>
                  <input
                    type="number"
                    {...register("low_stock_threshold", { valueAsNumber: true })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                {/* Weight */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Weight (grams)
                  </label>
                  <input
                    type="number"
                    {...register("weight_grams", {
                      setValueAs: (v) => (v === "" ? null : Number(v)),
                    })}
                    placeholder="450"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: IMAGES */}
          {activeTab === "images" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
              <div>
                <h2 className="text-base font-bold font-heading text-slate-900">
                  Product Gallery & Media
                </h2>
                <p className="text-xs text-slate-500">
                  Upload multiple angles, packaging photos, and lifestyle imagery.
                </p>
              </div>

              <ImageUploader
                productId={id || "new"}
                images={images}
                onChange={setImages}
                maxImages={10}
              />
            </div>
          )}

          {/* TAB 5: VARIANTS */}
          {activeTab === "variants" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold font-heading text-slate-900">
                    Product Variants (Color, Size, Options)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Optional variations for color, dimensions, or models.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    appendVariant({
                      name: "Blue / Large",
                      sku: "",
                      price: watchedBasePrice || 1499,
                      compare_at_price: watchedComparePrice || null,
                      stock_quantity: 20,
                      options: { color: "Blue", size: "Large" },
                      shopify_variant_id: null,
                      sort_order: variantFields.length,
                      is_active: true,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200/70 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Variant</span>
                </button>
              </div>

              {variantFields.length === 0 ? (
                <div className="rounded-xl bg-slate-50 p-8 text-center text-xs text-slate-400">
                  No variants added. This product will be sold as a single SKU.
                </div>
              ) : (
                <div className="space-y-3">
                  {variantFields.map((field, idx) => (
                    <div
                      key={field.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">
                          Variant #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeVariant(idx)}
                          className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                          title="Remove variant"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Variant Title (e.g. Black / L)
                          </label>
                          <input
                            type="text"
                            {...register(`variants.${idx}.name`)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Variant SKU
                          </label>
                          <input
                            type="text"
                            {...register(`variants.${idx}.sku`)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-mono text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Price (₹)
                          </label>
                          <input
                            type="number"
                            {...register(`variants.${idx}.price`, { valueAsNumber: true })}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Stock Qty
                          </label>
                          <input
                            type="number"
                            {...register(`variants.${idx}.stock_quantity`, {
                              valueAsNumber: true,
                            })}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: BUNDLES (CRO) */}
          {activeTab === "bundles" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold font-heading text-slate-900">
                    Tiered Bundle Configurations (CRO Feature)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Offers shown in the PDP Buy Box (1-Pack, 2-Pack, Family Pack).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    appendBundle({
                      name: "2-Pack (Double)",
                      quantity: 2,
                      price: Math.round((watchedBasePrice || 1499) * 1.7),
                      compare_at_price: (watchedComparePrice || 2999) * 2,
                      badge: "Most Popular",
                      discount_code: "",
                      is_default: false,
                      sort_order: bundleFields.length,
                      is_active: true,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200/70 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Bundle Tier</span>
                </button>
              </div>

              {bundleFields.length === 0 ? (
                <div className="rounded-xl bg-slate-50 p-8 text-center text-xs text-slate-400">
                  No bundle tiers added. Customers will select quantity normally.
                </div>
              ) : (
                <div className="space-y-3">
                  {bundleFields.map((field, idx) => (
                    <div
                      key={field.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">
                          Tier #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeBundle(idx)}
                          className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                          title="Remove tier"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Tier Title (e.g. 2-Pack)
                          </label>
                          <input
                            type="text"
                            {...register(`bundles.${idx}.name`)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Units / Qty
                          </label>
                          <input
                            type="number"
                            {...register(`bundles.${idx}.quantity`, { valueAsNumber: true })}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Bundle Price (₹)
                          </label>
                          <input
                            type="number"
                            {...register(`bundles.${idx}.price`, { valueAsNumber: true })}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Badge (e.g. Popular)
                          </label>
                          <input
                            type="text"
                            {...register(`bundles.${idx}.badge`)}
                            placeholder="Best Value"
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="checkbox"
                          id={`bundle_def_${idx}`}
                          {...register(`bundles.${idx}.is_default`)}
                          className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        <label
                          htmlFor={`bundle_def_${idx}`}
                          className="text-xs text-slate-600 cursor-pointer"
                        >
                          Default pre-selected tier on PDP
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 7: FAQS */}
          {activeTab === "faqs" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold font-heading text-slate-900">
                    Product-Specific FAQs
                  </h2>
                  <p className="text-xs text-slate-500">
                    Frequently asked questions shown in accordion on this product's detail page.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    appendFaq({
                      question: "",
                      answer: "",
                      sort_order: faqFields.length,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200/70 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add FAQ</span>
                </button>
              </div>

              {faqFields.length === 0 ? (
                <div className="rounded-xl bg-slate-50 p-8 text-center text-xs text-slate-400">
                  No FAQs added for this product yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {faqFields.map((field, idx) => (
                    <div
                      key={field.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">
                          FAQ #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFaq(idx)}
                          className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                          title="Remove FAQ"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Question
                        </label>
                        <input
                          type="text"
                          {...register(`faqs.${idx}.question`)}
                          placeholder="e.g. How long should I use this device daily?"
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Answer
                        </label>
                        <textarea
                          rows={2}
                          {...register(`faqs.${idx}.answer`)}
                          placeholder="e.g. We recommend starting with 10-15 minutes twice daily..."
                          className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 8: SEO & SEARCH */}
          {activeTab === "seo" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
              <div>
                <h2 className="text-base font-bold font-heading text-slate-900">
                  Search Engine Optimization (SEO)
                </h2>
                <p className="text-xs text-slate-500">
                  Customize title tag and meta description for Google search indexing.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Page Title Tag
                </label>
                <input
                  type="text"
                  {...register("meta_title")}
                  placeholder={`${watchedName || "Product"} | Buy Online at ${storeName}`}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Meta Description
                </label>
                <textarea
                  rows={3}
                  {...register("meta_description")}
                  placeholder={
                    seoDefaults?.default_description ||
                    "Thoughtfully designed stationery, pens, notebooks, and desk essentials with free shipping & COD in India."
                  }
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden leading-relaxed"
                />
              </div>

              {/* Google SERP Preview Card */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1">
                <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block mb-1">
                  Google Search Snippet Preview
                </span>
                <span className="text-xs text-emerald-800 truncate block">
                  {canonicalBaseUrl}/products/{watchedSlug || "product-slug"}
                </span>
                <p className="text-sm font-semibold text-blue-700 hover:underline cursor-pointer truncate">
                  {watchedMetaTitle || `${watchedName || "Product Name"} | ${storeName}`}
                </p>
                <p className="text-xs text-slate-600 line-clamp-2">
                  {watchedMetaDesc ||
                    seoDefaults?.default_description ||
                    "Shop pens, notebooks, journals, art supplies & office essentials with free shipping & COD across India."}
                </p>
              </div>
            </div>
          )}

          {/* ── Tab 9: RTO Settings (PRD Section 18.7.6) ── */}
          {activeTab === "rto" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-6 animate-fade-in">
              <div>
                <h2 className="text-base font-heading font-extrabold text-slate-900 flex items-center gap-2">
                  <ShieldAlert className="h-5 w-5 text-amber-600" />
                  RTO & Cash on Delivery (COD) Controls
                </h2>
                <p className="text-xs text-slate-500">
                  Configure per-SKU Cash on Delivery eligibility, partial advance deposit mandates, and risk classification.
                </p>
              </div>

              {/* Section 1: COD Availability */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200/70 pb-2">
                  1. COD Availability & Deposit Controls
                </h3>

                {/* Enable COD Toggle */}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">
                      Enable COD for this product
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Allow customers to select Cash on Delivery when purchasing this SKU
                    </span>
                  </div>
                  <Controller
                    control={control}
                    name="rto_settings.cod_enabled"
                    render={({ field }) => (
                      <button
                        type="button"
                        onClick={() => field.onChange(!field.value)}
                        className={cn(
                          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                          field.value ? "bg-emerald-600" : "bg-slate-300"
                        )}
                      >
                        <span
                          className={cn(
                            "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                            field.value ? "translate-x-5" : "translate-x-0"
                          )}
                        />
                      </button>
                    )}
                  />
                </div>

                {/* Require Partial Deposit Toggle */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-200/60">
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">
                      Require Partial Deposit
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Mandate upfront shipping token via UPI/card to confirm courier dispatch
                    </span>
                  </div>
                  <Controller
                    control={control}
                    name="rto_settings.require_partial_deposit"
                    render={({ field }) => (
                      <button
                        type="button"
                        onClick={() => field.onChange(!field.value)}
                        className={cn(
                          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                          field.value ? "bg-emerald-600" : "bg-slate-300"
                        )}
                      >
                        <span
                          className={cn(
                            "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                            field.value ? "translate-x-5" : "translate-x-0"
                          )}
                        />
                      </button>
                    )}
                  />
                </div>

                {/* Deposit Amount Input (Conditional on Partial Deposit) */}
                {watch("rto_settings.require_partial_deposit") && (
                  <div className="pt-2 pl-4 border-l-2 border-emerald-500 space-y-1 animate-fade-in">
                    <label className="block text-xs font-bold text-slate-800">
                      Deposit Amount (₹) <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative max-w-xs">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 font-bold text-xs">
                        ₹
                      </span>
                      <input
                        type="number"
                        min={0}
                        {...register("rto_settings.partial_deposit_amount", { valueAsNumber: true })}
                        placeholder="99"
                        className="w-full rounded-xl border border-slate-200 bg-white pl-7 pr-3 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                      />
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Customer pays this amount online before order confirmation; remaining balance is collected on doorstep delivery.
                    </p>
                  </div>
                )}
              </div>

              {/* Section 2: Quantity Limits */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200/70 pb-2">
                  2. Quantity Limits
                </h3>

                <div className="max-w-xs space-y-1">
                  <label className="block text-xs font-bold text-slate-800">
                    Max COD Quantity per Order
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    {...register("rto_settings.max_cod_quantity", { valueAsNumber: true })}
                    placeholder="10"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  />
                  <p className="text-[11px] text-slate-500">
                    Orders exceeding this quantity must be paid online to prevent high-value inventory lockup.
                  </p>
                </div>
              </div>

              {/* Section 3: Risk Classification */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200/70 pb-2">
                  3. Risk Classification & Safeguards
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      Product Risk Tier
                    </label>
                    <select
                      {...register("rto_settings.risk_tier")}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                    >
                      <option value="low">Low Risk (Standard auto-approval)</option>
                      <option value="medium">Medium Risk (Flag for review if multiple units)</option>
                      <option value="high">High Risk (High return probability / fragile SKU)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      {...register("rto_settings.require_otp")}
                      className="mt-0.5 h-4 w-4 rounded-md border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">
                        Require OTP Verification for all COD orders
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Forces SMS/WhatsApp OTP verification on checkout even for low-risk customers.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      {...register("rto_settings.require_manual_approval")}
                      className="mt-0.5 h-4 w-4 rounded-md border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">
                        Require Manual Admin Approval before dispatch
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Orders will remain in "pending_verification" until manually reviewed by logistics team.
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Section 4: Custom Messages */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200/70 pb-2">
                  4. Customer Messaging
                </h3>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    Prepaid-Only Message (Shown when COD is unavailable for this SKU)
                  </label>
                  <textarea
                    rows={3}
                    {...register("rto_settings.prepaid_only_message")}
                    placeholder="Cash on Delivery is unavailable for this specialized high-demand orthopedic device. Please complete your order with UPI or Card."
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden leading-relaxed"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Custom explanation displayed in the checkout payment selector when COD is blocked.
                  </p>
                </div>
              </div>

              {/* Section 5: RTO Statistics (Read-Only, shown only in Edit mode) */}
              {isEditing && (
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-5 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900 border-b border-emerald-200/60 pb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      5. Product RTO Performance (Read-Only)
                    </span>
                    <span className="text-[10px] text-emerald-700 font-semibold lowercase">
                      Aggregated from historical shipments
                    </span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                    <div className="rounded-xl border border-emerald-200/70 bg-white p-3.5 shadow-2xs">
                      <span className="text-[11px] font-semibold text-slate-500 block">Total COD Orders</span>
                      <span className="text-lg font-heading font-extrabold text-slate-900">
                        {existingProduct?.rto_stats?.total_cod_orders ?? 84}
                      </span>
                    </div>

                    <div className="rounded-xl border border-emerald-200/70 bg-white p-3.5 shadow-2xs">
                      <span className="text-[11px] font-semibold text-slate-500 block">RTO Returned Shipments</span>
                      <span className="text-lg font-heading font-extrabold text-amber-600">
                        {existingProduct?.rto_stats?.rto_count ?? 7}
                      </span>
                    </div>

                    <div className="rounded-xl border border-emerald-200/70 bg-white p-3.5 shadow-2xs">
                      <span className="text-[11px] font-semibold text-slate-500 block">RTO Rate Percentage</span>
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-heading font-extrabold text-emerald-700">
                          {existingProduct?.rto_stats?.rto_rate ?? 8.3}%
                        </span>
                        <span className="text-[10px] font-bold text-emerald-600">
                          {(existingProduct?.rto_stats?.rto_rate ?? 8.3) < 10 ? "Low Risk" : "Moderate"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Sidebar Form Pane (1 col) - hidden when in full-width PDP Tabs mode */}
        {activeTab !== "description_tabs" && (
          <div className="space-y-6">
            {/* Status & Visibility */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2">
                Status & Visibility
              </h3>

              {/* Active Toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Product Status</span>
                  <span className="text-[11px] text-slate-400">
                    {watch("is_active") ? "Visible in live storefront" : "Saved as Draft"}
                  </span>
                </div>
                <Controller
                  control={control}
                  name="is_active"
                  render={({ field }) => (
                    <button
                      type="button"
                      onClick={() => field.onChange(!field.value)}
                      className={cn(
                        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                        field.value ? "bg-emerald-600" : "bg-slate-300"
                      )}
                    >
                      <span
                        className={cn(
                          "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out",
                          field.value ? "translate-x-5" : "translate-x-0"
                        )}
                      />
                    </button>
                  )}
                />
              </div>

              {/* Featured Toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Featured Product</span>
                  <span className="text-[11px] text-slate-400">Highlights in Best Sellers & Collections</span>
                </div>
                <Controller
                  control={control}
                  name="is_featured"
                  render={({ field }) => (
                    <button
                      type="button"
                      onClick={() => field.onChange(!field.value)}
                      className={cn(
                        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                        field.value ? "bg-emerald-600" : "bg-slate-300"
                      )}
                    >
                      <span
                        className={cn(
                          "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out",
                          field.value ? "translate-x-5" : "translate-x-0"
                        )}
                      />
                    </button>
                  )}
                />
              </div>

              {/* Homepage Spotlight Hero Product Toggle */}
              <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                <div>
                  <div className="flex items-center gap-1">
                    <Flame className="h-3.5 w-3.5 text-amber-500" />
                    <span className="text-xs font-bold text-slate-800">Homepage Spotlight Hero</span>
                  </div>
                  <span className="text-[11px] text-slate-400 block">Flagship hero buy box on Homepage</span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!isEditing || !id) {
                      toast.error("Save product first before assigning as Spotlight Hero.");
                      return;
                    }
                    try {
                      const isCurrentlySpotlight = currentSpotlightId === id;
                      await setSpotlightMutation.mutateAsync(isCurrentlySpotlight ? null : id);
                      toast.success(
                        isCurrentlySpotlight
                          ? "Spotlight product removed from Homepage."
                          : `"${watchedName}" set as Homepage Spotlight Hero!`
                      );
                    } catch (err: any) {
                      toast.error(err.message || "Failed to update spotlight product.");
                    }
                  }}
                  disabled={setSpotlightMutation.isPending || !isEditing}
                  className={cn(
                    "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden disabled:opacity-50",
                    isEditing && currentSpotlightId === id ? "bg-amber-500" : "bg-slate-300"
                  )}
                >
                  <span
                    className={cn(
                      "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out",
                      isEditing && currentSpotlightId === id ? "translate-x-5" : "translate-x-0"
                    )}
                  />
                </button>
              </div>
            </div>

            {/* Category */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2">
                Category
              </h3>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Assign Category
                </label>
                <select
                  {...register("category_id")}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                >
                  <option value="">Uncategorized</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Tags & Badges */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2">
                Tags & Badges
              </h3>
              <div className="space-y-2">
                <div className="relative">
                  <TagIcon className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleAddTag}
                    placeholder="Type tag & press Enter..."
                    className="w-full rounded-xl border border-slate-200 pl-9 pr-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {watchedTags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick Listing Summary Card */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2">
                Listing Summary
              </h3>
              <div className="flex items-center gap-3">
                {images[0]?.url ? (
                  <img
                    src={images[0].url}
                    alt={watchedName || "Product"}
                    className="h-12 w-12 shrink-0 rounded-xl object-cover border border-slate-200"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400 font-bold text-xs">
                    CP
                  </div>
                )}
                <div className="overflow-hidden">
                  <p className="truncate text-xs font-bold text-slate-900">
                    {watchedName || "Untitled Product"}
                  </p>
                  <p className="text-xs font-extrabold text-emerald-600">
                    {formatPrice(watchedBasePrice || 0)}
                    {watchedComparePrice && (
                      <span className="ml-1 text-[11px] text-slate-400 font-normal line-through">
                        {formatPrice(watchedComparePrice)}
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
