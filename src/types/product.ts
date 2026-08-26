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
