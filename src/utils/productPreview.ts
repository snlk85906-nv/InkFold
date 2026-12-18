import type { UploadedImageItem } from "@/components/admin/ImageUploader";
import { calculateDiscount } from "@/lib/utils";
import {
  getDefaultProductTabs,
  normalizeProductHighlights,
  type ProductDescriptionTab,
  type ProductDetail,
} from "@/types/product";
import type {
  BundleConfig,
  Category,
  ProductFaq,
  ProductImage,
  ProductVariant,
} from "@/types/database";

export const PREVIEW_STORAGE_PREFIX = "netrava_product_preview_";
export const PREVIEW_CHANNEL_PREFIX = "netrava_product_preview_channel_";
export const PREVIEW_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

export interface ProductPreviewFormInput {
  name?: string;
  slug?: string;
  short_description?: string | null;
  description?: string;
  category_id?: string | null;
  base_price?: number;
  compare_at_price?: number | null;
  cost_price?: number | null;
  sku?: string | null;
  barcode?: string | null;
  stock_quantity?: number;
  low_stock_threshold?: number;
  weight_grams?: number | null;
  is_active?: boolean;
  is_featured?: boolean;
  is_taxable?: boolean;
  tax_rate?: number;
  tags?: string[];
  meta_title?: string | null;
  meta_description?: string | null;
  variants?: Array<{
    name: string;
    sku?: string | null;
    price: number;
    compare_at_price?: number | null;
    stock_quantity: number;
    options?: Record<string, string>;
    shopify_variant_id?: string | null;
    sort_order?: number;
    is_active?: boolean;
  }>;
  bundles?: Array<{
    name: string;
    quantity: number;
    price: number;
    compare_at_price?: number | null;
    badge?: string | null;
    discount_code?: string | null;
    is_default?: boolean;
    sort_order?: number;
    is_active?: boolean;
  }>;
  faqs?: Array<{
    question: string;
    answer: string;
    sort_order?: number;
  }>;
  description_tabs?: ProductDescriptionTab[];
  highlights?: string[];
}

export interface ProductPreviewPayload {
  previewId: string;
  mode: "create" | "edit";
  updatedAt: number;
  product: ProductDetail;
}

export type PreviewChannelMessage =
  | { type: "PREVIEW_READY"; previewId: string }
  | { type: "PREVIEW_SYNC"; previewId: string; payload: ProductPreviewPayload }
  | { type: "EDITOR_CLOSED"; previewId: string };

export function getPreviewChannelName(previewId: string): string {
  return `${PREVIEW_CHANNEL_PREFIX}${previewId}`;
}

export function getPreviewStorageKey(previewId: string): string {
  return `${PREVIEW_STORAGE_PREFIX}${previewId}`;
}

export function writePreviewSnapshot(
  previewId: string,
  payload: ProductPreviewPayload
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      getPreviewStorageKey(previewId),
      JSON.stringify(payload)
    );
  } catch (err) {
    console.warn("[productPreview] Failed to write snapshot:", err);
  }
}

export function readPreviewSnapshot(
  previewId: string
): ProductPreviewPayload | null {
  if (typeof window === "undefined" || !previewId) return null;
  try {
    const raw = window.localStorage.getItem(getPreviewStorageKey(previewId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ProductPreviewPayload;
    if (!parsed || !parsed.product || typeof parsed.updatedAt !== "number") {
      return null;
    }
    if (Date.now() - parsed.updatedAt > PREVIEW_TTL_MS) {
      window.localStorage.removeItem(getPreviewStorageKey(previewId));
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearPreviewSnapshot(previewId: string): void {
  if (typeof window === "undefined" || !previewId) return;
  try {
    window.localStorage.removeItem(getPreviewStorageKey(previewId));
  } catch {
    // ignore storage errors
  }
}

const FALLBACK_PREVIEW_IMAGE =
  "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&q=80";

/**
 * Converts live AdminProductForm state into a storefront-ready ProductDetail
 * object for real-time cross-tab previewing.
 */
export function buildPreviewProductDetail(params: {
  previewId: string;
  values: ProductPreviewFormInput;
  images: UploadedImageItem[];
  categories: Category[];
  existingProduct?: ProductDetail | null;
}): ProductDetail {
  const { previewId, values, images, categories, existingProduct } = params;
  const now = new Date().toISOString();
  const productId = existingProduct?.id || `preview-${previewId}`;

  const name = values.name?.trim() || "Untitled Product";
  const slug = values.slug?.trim() || "preview-product";
  const basePrice = Number(values.base_price) || 0;
  const compareAtPrice =
    values.compare_at_price != null && Number(values.compare_at_price) > 0
      ? Number(values.compare_at_price)
      : null;

  const sortedImages = [...images].sort((a, b) => {
    if (a.is_primary && !b.is_primary) return -1;
    if (!a.is_primary && b.is_primary) return 1;
    return (a.sort_order ?? 0) - (b.sort_order ?? 0);
  });

  const mappedImages: ProductImage[] = sortedImages.map((img, idx) => ({
    id: img.id || `preview-img-${idx}`,
    product_id: productId,
    url: img.url,
    alt_text: img.alt_text || name,
    sort_order: img.sort_order ?? idx,
    is_primary: Boolean(img.is_primary || idx === 0),
    created_at: now,
  }));

  const galleryImages =
    mappedImages.length > 0
      ? mappedImages.map((img) => img.url)
      : [FALLBACK_PREVIEW_IMAGE];
  const primaryImage = galleryImages[0] || FALLBACK_PREVIEW_IMAGE;

  const category =
    categories.find((c) => c.id === values.category_id) ||
    existingProduct?.category ||
    null;

  const variants: ProductVariant[] = (values.variants || [])
    .filter((v) => v && v.is_active !== false)
    .map((v, idx) => ({
      id: `preview-variant-${idx}`,
      product_id: productId,
      name: v.name || `Option ${idx + 1}`,
      sku: v.sku || null,
      price: Number(v.price) || basePrice,
      compare_at_price:
        v.compare_at_price != null ? Number(v.compare_at_price) : null,
      stock_quantity: Number(v.stock_quantity ?? 0),
      options: v.options || {},
      shopify_variant_id: v.shopify_variant_id || null,
      sort_order: v.sort_order ?? idx,
      is_active: v.is_active !== false,
      created_at: now,
    }));

  const bundles: BundleConfig[] = (values.bundles || [])
    .filter((b) => b && b.is_active !== false)
    .map((b, idx) => ({
      id: `preview-bundle-${idx}`,
      product_id: productId,
      name: b.name || `Pack ${idx + 1}`,
      quantity: Math.max(1, Number(b.quantity) || 1),
      price: Number(b.price) || basePrice,
      compare_at_price:
        b.compare_at_price != null ? Number(b.compare_at_price) : null,
      badge: b.badge || null,
      discount_code: b.discount_code || null,
      is_default: Boolean(b.is_default),
      sort_order: b.sort_order ?? idx,
      is_active: b.is_active !== false,
      created_at: now,
    }));

  const faqs: ProductFaq[] = (values.faqs || [])
    .filter((f) => f && (f.question?.trim() || f.answer?.trim()))
    .map((f, idx) => ({
      id: `preview-faq-${idx}`,
      product_id: productId,
      question: f.question || "",
      answer: f.answer || "",
      sort_order: f.sort_order ?? idx,
      created_at: now,
    }));

  const descriptionTabs =
    values.description_tabs && values.description_tabs.length > 0
      ? values.description_tabs
      : getDefaultProductTabs(
          {
            name,
            description: values.description || "",
            short_description: values.short_description || null,
            sku: values.sku || null,
          },
          category?.name
        );

  const defaultRatingBreakdown = {
    avgRating: 0,
    totalReviews: 0,
    starCounts: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    starPercentages: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  };

  return {
    id: productId,
    name,
    slug,
    short_description: values.short_description || null,
    description: values.description || "",
    category_id: values.category_id || null,
    base_price: basePrice,
    compare_at_price: compareAtPrice,
    cost_price: values.cost_price ?? null,
    sku: values.sku || null,
    barcode: values.barcode || null,
    stock_quantity: Number(values.stock_quantity ?? 0),
    low_stock_threshold: Number(values.low_stock_threshold ?? 5),
    weight_grams: values.weight_grams ?? null,
    is_active: values.is_active !== false,
    is_featured: Boolean(values.is_featured),
    is_taxable: values.is_taxable !== false,
    tax_rate: Number(values.tax_rate ?? 18),
    tags: values.tags || [],
    meta_title: values.meta_title || null,
    meta_description: values.meta_description || null,
    shopify_product_id: null,
    sales_count: existingProduct?.sales_count ?? 0,
    avg_rating: existingProduct?.avg_rating ?? 0,
    review_count: existingProduct?.review_count ?? 0,
    description_tabs: descriptionTabs,
    highlights: normalizeProductHighlights(values.highlights),
    created_at: existingProduct?.created_at || now,
    updated_at: now,
    category,
    variants,
    images: mappedImages,
    bundles,
    faqs,
    primary_image: primaryImage,
    gallery_images: galleryImages,
    discount_percentage: calculateDiscount(compareAtPrice || 0, basePrice),
    rating_breakdown: existingProduct?.rating_breakdown || defaultRatingBreakdown,
    recent_reviews: existingProduct?.recent_reviews || [],
  };
}
