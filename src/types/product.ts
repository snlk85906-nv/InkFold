import type {
  Product,
  ProductVariant,
  ProductImage,
  BundleConfig,
  Category,
  ProductFaq,
  Review,
} from "./database";

/**
 * Full Product entity with all related database entities populated.
 */
export interface ProductWithRelations extends Product {
  category: Category | null;
  variants: ProductVariant[];
  images: ProductImage[];
  bundles: BundleConfig[];
  faqs?: ProductFaq[];
}

/**
 * Compact, denormalized product summary for Product Listing Pages (PLP),
 * search dropdowns, recommendation carousels, and grid views.
 */
export interface ProductListItem {
  id: string;
  name: string;
  slug: string;
  short_description: string | null;
  base_price: number;
  compare_at_price: number | null;
  discount_percentage: number;
  primary_image: string;
  secondary_image: string | null;
  category_id: string | null;
  category_name: string | null;
  category_slug: string | null;
  stock_quantity: number;
  is_in_stock: boolean;
  is_featured: boolean;
  sales_count: number;
  avg_rating: number;
  review_count: number;
  tags: string[];
  has_variants: boolean;
  created_at: string;
}

/**
 * Rating distribution summary for PDP review breakdown widget.
 */
export interface RatingBreakdown {
  avgRating: number;
  totalReviews: number;
  starCounts: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
  starPercentages: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
}

/**
 * Complete Product Detail representation for Product Detail Page (PDP).
 */
export interface ProductDetail extends ProductWithRelations {
  primary_image: string;
  gallery_images: string[];
  discount_percentage: number;
  rating_breakdown: RatingBreakdown;
  recent_reviews: Review[];
  related_products?: ProductListItem[];
}

/**
 * Active filter state for Product Listing Pages & Search.
 */
export interface ProductFilterState {
  categorySlug?: string;
  categoryId?: string;
  categories?: string[];
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStockOnly?: boolean;
  onSale?: boolean;
  tags?: string[];
  search?: string;
  page?: number;
  limit?: number;
  sort?: ProductSortOption;
}

/**
 * Product sorting criteria.
 */
export type ProductSortOption =
  | "featured"
  | "price_asc"
  | "price_desc"
  | "rating_desc"
  | "newest"
  | "best_selling";

/**
 * State for currently selected product variant on PDP.
 */
export interface SelectedVariantState {
  variant: ProductVariant | null;
  selectedOptions: Record<string, string>;
  effectivePrice: number;
  effectiveCompareAtPrice: number | null;
  isAvailable: boolean;
}

/**
 * State for currently selected bundle deal on PDP.
 */
export interface SelectedBundleState {
  bundle: BundleConfig | null;
  quantity: number;
  effectivePrice: number;
  effectiveCompareAtPrice: number | null;
  discountPercentage: number;
}

// ─── Customizable Product Highlights (Buy Box Bullets) ────────

/**
 * Normalizes raw highlights (JSONB array, stringified JSON array, or nullish)
 * into a clean list of non-empty trimmed highlight strings.
 */
export function normalizeProductHighlights(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => (typeof item === "string" ? item.trim() : ""))
      .filter(Boolean);
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed
            .map((item) => (typeof item === "string" ? item.trim() : ""))
            .filter(Boolean);
        }
      } catch {
        // fallback to newline-delimited parsing below
      }
    }
    return trimmed
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }
  return [];
}

// ─── Customizable Product Description Tabs ───────────────────

export type TabContentType =
  | "rich_layout"
  | "specs_table"
  | "feature_cards"
  | "callout_box"
  | "custom_html";

export interface TabSpecItem {
  label: string;
  value: string;
}

export interface TabFeatureCard {
  icon?: string; // e.g. "truck" | "package" | "shield" | "check" | "sparkles" | "star" | "clock" | "heart"
  title: string;
  description: string;
}

export interface TabSideCard {
  badge?: string;
  title: string;
  description: string;
  icon?: string;
}

export interface ProductDescriptionTab {
  id: string; // unique identifier (e.g. "desc-benefits", "tech-specs", or uuid)
  title: string; // e.g. "Description & Benefits", "Technical Specs", "Shipping & Delivery"
  layout_type: TabContentType;
  heading?: string; // Subheading e.g. "Why Physicians Recommend This Solution"
  content?: string; // HTML / Rich Text body
  badge_items?: string[]; // e.g. ["Expands Intervertebral Discs", "Alleviates Pinched Nerves", ...]
  side_card?: TabSideCard; // Side card for physician testing or trial
  specs_items?: TabSpecItem[]; // Key-Value specifications
  feature_cards?: TabFeatureCard[]; // Highlight delivery / feature cards
  is_active: boolean; // Toggle visibility on PDP
  sort_order: number;
}

/**
 * Generate standard default 4 tabs for any product when custom tabs are not yet configured.
 */
export function getDefaultProductTabs(
  product?: {
    name?: string;
    description?: string;
    short_description?: string | null;
    sku?: string | null;
  } | null,
  categoryName?: string | null
): ProductDescriptionTab[] {
  return [
    {
      id: "description",
      title: "Description & Craft",
      layout_type: "rich_layout",
      heading: "Designed for Everyday Making & Writing",
      content:
        product?.description ||
        product?.short_description ||
        "Crafted with archival materials and meticulous attention to detail. Designed to elevate your daily desk ritual with smooth ink delivery and zero bleed-through paper.",
      badge_items: [
        "Zero Bleed-Through Bamboo Paper",
        "Archival-Grade Fade-Proof Ink",
        "180° Flat Lay Ergonomic Binding",
        "100% Recyclable Eco Packaging",
      ],
      side_card: {
        title: "Artisan Quality Guaranteed",
        description:
          "Tested with a wide spectrum of fountain pen inks, rollerballs, and watercolor washes to guarantee zero feathering or ghosting.",
        icon: "sparkles",
      },
      is_active: true,
      sort_order: 0,
    },
    {
      id: "specifications",
      title: "Specifications",
      layout_type: "specs_table",
      specs_items: [
        { label: "Paper Weight (GSM)", value: "160 GSM" },
        { label: "Paper Size / Format", value: "A5 (148 × 210 mm)" },
        { label: "Ruling Style", value: "5mm Dot Grid" },
        { label: "Binding", value: "Thread-bound Lay-Flat" },
        { label: "Page Count", value: "160 Pages (80 Sheets)" },
        { label: "Category", value: categoryName || "Notebooks & Journals" },
        { label: "SKU", value: product?.sku || "INK-NB-A5-01" },
        { label: "Country of Origin", value: "India" },
      ],
      is_active: true,
      sort_order: 1,
    },
    {
      id: "shipping",
      title: "Shipping & Delivery",
      layout_type: "feature_cards",
      feature_cards: [
        {
          icon: "truck",
          title: "Free Express Shipping",
          description: "Complimentary shipping across India on all orders above ₹499.",
        },
        {
          icon: "package",
          title: "Same-Day Dispatch",
          description: "Orders placed before 2 PM IST ship the same business day in plastic-free packaging.",
        },
        {
          icon: "shield",
          title: "Live Order Tracking",
          description: "Real-time WhatsApp & SMS tracking notifications from dispatch to doorstep.",
        },
      ],
      content:
        "We partner with reputable couriers (Bluedart, Delhivery, Xpressbees) to ensure your stationery arrives in pristine condition. Plastic-free protective packaging ensures zero corner bumps.",
      is_active: true,
      sort_order: 2,
    },
    {
      id: "returns",
      title: "7-Day Easy Returns",
      layout_type: "callout_box",
      side_card: {
        title: "Hassle-Free 7-Day Returns",
        description:
          "Not entirely in love with your stationery? Return any unused items in their original packaging within 7 days for a full replacement or refund.",
        icon: "rotate-ccw",
      },
      is_active: true,
      sort_order: 3,
    },
  ];
}
