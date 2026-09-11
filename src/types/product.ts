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
      title: "Description & Benefits",
      layout_type: "rich_layout",
      heading: "Why Physicians Recommend This Solution",
      content:
        product?.description ||
        product?.short_description ||
        "The ThermaRoll™ Heated Neck Roller combines 42°C constant thermal therapy with bi-directional shiatsu kneading nodes for fast relief of tight trapezius muscles.",
      badge_items: [
        "Expands Intervertebral Discs",
        "Alleviates Pinched Nerves",
        "Restores Natural Spine Curve",
        "Releases Shoulder Knots",
      ],
      side_card: {
        title: "Physician Quality Tested",
        description:
          "Clinically tested for biocompatibility, cervical safety standards, and progressive spinal decompression efficacy.",
        icon: "shield",
      },
      is_active: true,
      sort_order: 0,
    },
    {
      id: "specifications",
      title: "Technical Specs",
      layout_type: "specs_table",
      specs_items: [
        { label: "SKU Model", value: product?.sku || "CP-ROLL-06" },
        {
          label: "Material Composition",
          value: "Hypoallergenic Medical-Grade Velour & Memory Latex",
        },
        { label: "Recommended Usage", value: "10–15 minutes, 1–2 times daily" },
        { label: "Category", value: categoryName || "Massage & Recovery" },
        {
          label: "Warranty",
          value: "1-Year Full Manufacturer Replacement Guarantee",
        },
        {
          label: "In the Box",
          value: "1x Device, User Manual, Quick-Start Posture Chart",
        },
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
          title: "Express Transit",
          description: "2 to 4 business days delivery anywhere across India.",
        },
        {
          icon: "package",
          title: "Same-Day Dispatch",
          description: "Orders placed before 2 PM IST ship the same day.",
        },
        {
          icon: "shield",
          title: "Live SMS Tracking",
          description: "Real-time WhatsApp and SMS tracking updates provided.",
        },
      ],
      content:
        "We partner with Bluedart, Delhivery, and Xpressbees to ensure safe, tamper-proof doorstep delivery. Free shipping is automatically applied on all orders above ₹999.",
      is_active: true,
      sort_order: 2,
    },
    {
      id: "returns",
      title: "30-Day Risk-Free Trial",
      layout_type: "callout_box",
      side_card: {
        title: "100% Risk-Free 30-Day In-Home Trial",
        description:
          "We are confident you will experience profound neck comfort. Try your product for a full 30 days. If you're not completely pain-free and delighted, contact our support team for an effortless return and 100% refund.",
        icon: "rotate-ccw",
      },
      is_active: true,
      sort_order: 3,
    },
  ];
}
