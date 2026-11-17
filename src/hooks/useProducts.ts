import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { queryKeys } from "@/config/queryKeys";
import { DEFAULT_ITEMS_PER_PAGE } from "@/config/constants";
import { calculateDiscount, isUUID } from "@/lib/utils";
import {
  type ProductListItem,
  type ProductDetail,
  type ProductFilterState,
  type ProductSortOption,
  type RatingBreakdown,
  getDefaultProductTabs,
} from "@/types/product";
import type {
  Product,
  ProductVariant,
  ProductImage,
  BundleConfig,
  ProductFaq,
  Category,
  Review,
} from "@/types/database";

export interface PaginatedProductsResult {
  products: ProductListItem[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
}

interface RawProductJoin extends Product {
  categories?: Category | null;
  product_images?: ProductImage[];
  product_variants?: ProductVariant[];
}

interface RawProductDetailJoin extends Product {
  category?: Category | null;
  variants?: ProductVariant[];
  images?: ProductImage[];
  bundles?: BundleConfig[];
  faqs?: ProductFaq[];
}

/**
 * Normalizes a raw Supabase product row + joined tables into a lightweight ProductListItem.
 */
function mapToProductListItem(raw: RawProductJoin): ProductListItem {
  const images = (raw.product_images || (raw as any).images || []) as ProductImage[];
  const sortedImages = [...images].sort((a, b) => {
    if (a.is_primary) return -1;
    if (b.is_primary) return 1;
    return a.sort_order - b.sort_order;
  });

  const fallbackProduct = FALLBACK_CATALOG_PRODUCTS.find((p) => p.slug === raw.slug || p.id === raw.id);
  const primaryImage =
    sortedImages[0]?.url ||
    fallbackProduct?.primary_image ||
    "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158";
  const secondaryImage = sortedImages[1]?.url || fallbackProduct?.secondary_image || null;

  const category = raw.categories || null;
  const variants = raw.product_variants || [];

  const discount = calculateDiscount(
    raw.compare_at_price ? Number(raw.compare_at_price) : 0,
    Number(raw.base_price)
  );

  return {
    id: raw.id,
    name: raw.name,
    slug: raw.slug,
    short_description: raw.short_description,
    base_price: Number(raw.base_price),
    compare_at_price: raw.compare_at_price ? Number(raw.compare_at_price) : null,
    discount_percentage: discount,
    primary_image: primaryImage,
    secondary_image: secondaryImage,
    category_id: raw.category_id,
    category_name: category?.name || null,
    category_slug: category?.slug || null,
    stock_quantity: Number(raw.stock_quantity || 0),
    is_in_stock: Number(raw.stock_quantity || 0) > 0,
    is_featured: Boolean(raw.is_featured),
    sales_count: Number(raw.sales_count || 0),
    avg_rating: Number(raw.avg_rating || 0),
    review_count: Number(raw.review_count || 0),
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    has_variants: variants.length > 0,
    created_at: raw.created_at,
  };
}

/**
 * Hook to fetch paginated products with dynamic filtering and sorting for PLP.
 */
export function useProducts(
  filters?: ProductFilterState,
  page = 1,
  sort: ProductSortOption = "featured",
  limit = DEFAULT_ITEMS_PER_PAGE
) {
  return useQuery({
    queryKey: queryKeys.products.list(filters, page, sort),
    queryFn: async (): Promise<PaginatedProductsResult> => {
      try {
        let query = supabase
          .from("products")
          .select(
            `
            id, name, slug, short_description, base_price, compare_at_price, category_id, stock_quantity, is_featured, sales_count, avg_rating, review_count, tags, is_active, created_at,
            categories ( id, name, slug ),
            product_images ( id, url, sort_order, is_primary ),
            product_variants ( id )
          `,
            { count: "exact" }
          )
          .eq("is_active", true);

        // Category filter (by direct categoryId, categorySlug, or categories array)
        if (filters?.categoryId) {
          if (isUUID(filters.categoryId)) {
            query = query.eq("category_id", filters.categoryId);
          } else {
            // Slug was passed as categoryId
            const { data: categoryData } = await supabase
              .from("categories")
              .select("id")
              .eq("slug", filters.categoryId)
              .maybeSingle();

            const catId = (categoryData as { id: string } | null)?.id;
            if (catId && isUUID(catId)) {
              query = query.eq("category_id", catId);
            }
          }
        } else if (filters?.categorySlug) {
          const { data: categoryData } = await supabase
            .from("categories")
            .select("id")
            .eq("slug", filters.categorySlug)
            .maybeSingle();

          const catId = (categoryData as { id: string } | null)?.id;
          if (catId && isUUID(catId)) {
            query = query.eq("category_id", catId);
          }
        } else if (filters?.categories && filters.categories.length > 0) {
          // Multi-category slugs filter
          const { data: catRows } = await supabase
            .from("categories")
            .select("id")
            .in("slug", filters.categories);

          const catIds = (catRows || [])
            .map((c: { id: string }) => c.id)
            .filter((id: string) => isUUID(id));
          if (catIds.length > 0) {
            query = query.in("category_id", catIds);
          }
        }

      // Price range filters
      if (filters?.minPrice !== undefined && filters.minPrice > 0) {
        query = query.gte("base_price", filters.minPrice);
      }
      if (filters?.maxPrice !== undefined && filters.maxPrice > 0) {
        query = query.lte("base_price", filters.maxPrice);
      }

      // In stock filter
      if (filters?.inStockOnly) {
        query = query.gt("stock_quantity", 0);
      }

      // On Sale filter
      if (filters?.onSale) {
        query = query.not("compare_at_price", "is", null).gt("compare_at_price", 0);
      }

      // Rating filter
      if (filters?.minRating !== undefined && filters.minRating > 0) {
        query = query.gte("avg_rating", filters.minRating);
      }

      // Tags filter
      if (filters?.tags && filters.tags.length > 0) {
        query = query.contains("tags", filters.tags);
      }

      // Search keyword filter
      if (filters?.search && filters.search.trim()) {
        query = query.ilike("name", `%${filters.search.trim()}%`);
      }

      // Sorting
      switch (sort) {
        case "price_asc":
          query = query.order("base_price", { ascending: true });
          break;
        case "price_desc":
          query = query.order("base_price", { ascending: false });
          break;
        case "rating_desc":
          query = query.order("avg_rating", { ascending: false });
          break;
        case "newest":
          query = query.order("created_at", { ascending: false });
          break;
        case "best_selling":
          query = query.order("sales_count", { ascending: false });
          break;
        case "featured":
        default:
          query = query
            .order("is_featured", { ascending: false })
            .order("sales_count", { ascending: false });
          break;
      }

      // Pagination
      const from = (page - 1) * limit;
      const to = from + limit - 1;
      query = query.range(from, to);

      const { data, count, error } = await query;

      if (error) {
        console.warn("[useProducts] Database query error, using offline fallback:", error);
        return searchFallbackCatalog("", filters, page, sort, limit);
      }

      const totalCount = count || 0;
      const totalPages = Math.ceil(totalCount / limit);
      const rawProducts = (data || []) as unknown as RawProductJoin[];
      const products = rawProducts.map(mapToProductListItem);

      return {
        products,
        totalCount,
        totalPages,
        currentPage: page,
      };
    } catch (err) {
      console.warn("[useProducts] Database query failed, falling back to mock catalog:", err);
      return searchFallbackCatalog("", filters, page, sort, limit);
    }
  },
  staleTime: 1000 * 60 * 2, // 2 minutes
});
}

/**
 * Hook to fetch a single comprehensive product for PDP by its slug.
 */
export function useProduct(slug: string | undefined) {
  return useQuery({
    queryKey: queryKeys.products.detail(slug || ""),
    enabled: Boolean(slug),
    queryFn: async (): Promise<ProductDetail | null> => {
      if (!slug) return null;

      try {
        const { data, error: productError } = await supabase
          .from("products")
          .select(
            `
            *,
            category:categories ( * ),
            variants:product_variants ( * ),
            images:product_images ( * ),
            bundles:bundle_configs ( * ),
            faqs:product_faqs ( * )
          `
          )
          .eq("slug", slug)
          .eq("is_active", true)
          .maybeSingle();

        if (productError || !data) {
          return null;
        }

        const rawProduct = data as unknown as RawProductDetailJoin;

        // Sort relations
        const images = (((rawProduct.images || (rawProduct as any).product_images || []) as ProductImage[])).sort(
          (a, b) => (a.is_primary ? -1 : b.is_primary ? 1 : a.sort_order - b.sort_order)
        );
        const variants = ((rawProduct.variants || []) as ProductVariant[])
          .filter((v) => v.is_active)
          .sort((a, b) => a.sort_order - b.sort_order);
        const bundles = ((rawProduct.bundles || []) as BundleConfig[])
          .filter((b) => b.is_active)
          .sort((a, b) => a.sort_order - b.sort_order);
        const faqs = ((rawProduct.faqs || []) as ProductFaq[]).sort(
          (a, b) => a.sort_order - b.sort_order
        );

        // Fetch recent reviews only if product id is a valid UUID
        let recentReviews: Review[] = [];
        let ratingRows: { rating: number }[] = [];

        if (isUUID(rawProduct.id)) {
          const { data: revs } = await supabase
            .from("reviews")
            .select("*")
            .eq("product_id", rawProduct.id)
            .eq("is_approved", true)
            .order("created_at", { ascending: false })
            .limit(10);

          if (revs) recentReviews = revs as unknown as Review[];

          // Calculate rating breakdown
          const { data: allRatings } = await supabase
            .from("reviews")
            .select("rating")
            .eq("product_id", rawProduct.id)
            .eq("is_approved", true);

          if (allRatings) ratingRows = allRatings as unknown as { rating: number }[];
        }

        const starCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        let ratingSum = 0;
        const totalReviews = ratingRows.length;

        ratingRows.forEach((r) => {
          const rating = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0))) as 1 | 2 | 3 | 4 | 5;
          starCounts[rating] = (starCounts[rating] || 0) + 1;
          ratingSum += Number(r.rating);
        });

        const ratingBreakdown: RatingBreakdown = {
          avgRating: totalReviews > 0 ? Number((ratingSum / totalReviews).toFixed(1)) : Number(rawProduct.avg_rating || 0),
          totalReviews,
          starCounts,
          starPercentages: {
            5: totalReviews > 0 ? Math.round((starCounts[5] / totalReviews) * 100) : 0,
            4: totalReviews > 0 ? Math.round((starCounts[4] / totalReviews) * 100) : 0,
            3: totalReviews > 0 ? Math.round((starCounts[3] / totalReviews) * 100) : 0,
            2: totalReviews > 0 ? Math.round((starCounts[2] / totalReviews) * 100) : 0,
            1: totalReviews > 0 ? Math.round((starCounts[1] / totalReviews) * 100) : 0,
          },
        };

        const fallbackProduct = FALLBACK_CATALOG_PRODUCTS.find((p) => p.slug === rawProduct.slug || p.id === rawProduct.id);
        const primaryImage =
          images[0]?.url ||
          fallbackProduct?.primary_image ||
          "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158";
        const galleryImages = images.length > 0
          ? images.map((img) => img.url)
          : fallbackProduct
          ? [fallbackProduct.primary_image, fallbackProduct.secondary_image].filter(Boolean) as string[]
          : [primaryImage];

        const discount = calculateDiscount(
          rawProduct.compare_at_price ? Number(rawProduct.compare_at_price) : 0,
          Number(rawProduct.base_price)
        );

        const descTabs =
          rawProduct.description_tabs &&
          Array.isArray(rawProduct.description_tabs) &&
          rawProduct.description_tabs.length > 0
            ? rawProduct.description_tabs
            : getDefaultProductTabs(
                {
                  name: rawProduct.name,
                  description: rawProduct.description,
                  short_description: rawProduct.short_description,
                  sku: rawProduct.sku,
                },
                rawProduct.category?.name
              );

        const productDetail: ProductDetail = {
          ...(rawProduct as Product),
          category: rawProduct.category || null,
          variants,
          images,
          bundles,
          faqs,
          description_tabs: descTabs,
          primary_image: primaryImage,
          gallery_images: galleryImages.length > 0 ? galleryImages : [primaryImage],
          discount_percentage: discount,
          rating_breakdown: ratingBreakdown,
          recent_reviews: recentReviews,
        };

        return productDetail;
      } catch (err) {
        console.warn("[useProduct] Fetch failed:", err);
        return null;
      }
    },
    enabled: Boolean(slug),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Hook to fetch top featured products for Homepage carousel / best-sellers.
 */
export function useFeaturedProducts(limit = 8) {
  return useQuery({
    queryKey: queryKeys.products.featured(limit),
    queryFn: async (): Promise<ProductListItem[]> => {
      try {
        const { data, error } = await supabase
          .from("products")
          .select(
            `
            id, name, slug, short_description, base_price, compare_at_price, category_id, stock_quantity, is_featured, sales_count, avg_rating, review_count, tags, is_active, created_at,
            categories ( id, name, slug ),
            product_images ( id, url, sort_order, is_primary ),
            product_variants ( id )
          `
          )
          .eq("is_active", true)
          .eq("is_featured", true)
          .order("sales_count", { ascending: false })
          .limit(limit);

        if (error) {
          console.warn("[useFeaturedProducts] Supabase error, using fallback catalog:", error);
          return FALLBACK_CATALOG_PRODUCTS.filter((p) => p.is_featured).slice(0, limit);
        }

        const rawProducts = (data || []) as unknown as RawProductJoin[];
        return rawProducts.map(mapToProductListItem);
      } catch {
        return FALLBACK_CATALOG_PRODUCTS.filter((p) => p.is_featured).slice(0, limit);
      }
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 15,
  });
}

/**
 * Hook to fetch new arrival products sorted by created_at desc.
 */
export function useNewArrivals(limit = 8) {
  return useQuery({
    queryKey: queryKeys.products.newArrivals(limit),
    queryFn: async (): Promise<ProductListItem[]> => {
      try {
        const { data, error } = await supabase
          .from("products")
          .select(
            `
            id, name, slug, short_description, base_price, compare_at_price, category_id, stock_quantity, is_featured, sales_count, avg_rating, review_count, tags, is_active, created_at,
            categories ( id, name, slug ),
            product_images ( id, url, sort_order, is_primary ),
            product_variants ( id )
          `
          )
          .eq("is_active", true)
          .order("created_at", { ascending: false })
          .limit(limit);

        if (error) {
          console.warn("[useNewArrivals] Supabase error, using fallback catalog:", error);
          return FALLBACK_CATALOG_PRODUCTS.slice(0, limit);
        }

        const rawProducts = (data || []) as unknown as RawProductJoin[];
        return rawProducts.map(mapToProductListItem);
      } catch {
        return FALLBACK_CATALOG_PRODUCTS.slice(0, limit);
      }
    },
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Hook to fetch a single comprehensive product for PDP or Spotlight by its ID.
 */
export function useProductById(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.products.detailById(id || ""),
    queryFn: async (): Promise<ProductDetail | null> => {
      if (!id) return null;

      try {
        let query = supabase
          .from("products")
          .select(
            `
            *,
            category:categories ( * ),
            variants:product_variants ( * ),
            images:product_images ( * ),
            bundles:bundle_configs ( * ),
            faqs:product_faqs ( * )
          `
          )
          .eq("is_active", true);

        if (isUUID(id)) {
          query = query.eq("id", id);
        } else {
          query = query.eq("slug", id);
        }

        const { data, error: productError } = await query.maybeSingle();

        if (productError || !data) {
          return null;
        }

        const rawProduct = data as unknown as RawProductDetailJoin;

        const images = ((rawProduct.images || []) as ProductImage[]).sort(
          (a, b) => (a.is_primary ? -1 : b.is_primary ? 1 : a.sort_order - b.sort_order)
        );
        const variants = ((rawProduct.variants || []) as ProductVariant[])
          .filter((v) => v.is_active)
          .sort((a, b) => a.sort_order - b.sort_order);
        const bundles = ((rawProduct.bundles || []) as BundleConfig[])
          .filter((b) => b.is_active)
          .sort((a, b) => a.sort_order - b.sort_order);
        const faqs = ((rawProduct.faqs || []) as ProductFaq[]).sort(
          (a, b) => a.sort_order - b.sort_order
        );

        let recentReviews: Review[] = [];
        let ratingRows: { rating: number }[] = [];

        if (isUUID(rawProduct.id)) {
          const { data: revs } = await supabase
            .from("reviews")
            .select("*")
            .eq("product_id", rawProduct.id)
            .eq("is_approved", true)
            .order("created_at", { ascending: false })
            .limit(10);

          if (revs) recentReviews = revs as unknown as Review[];

          const { data: allRatings } = await supabase
            .from("reviews")
            .select("rating")
            .eq("product_id", rawProduct.id)
            .eq("is_approved", true);

          if (allRatings) ratingRows = allRatings as unknown as { rating: number }[];
        }

        const starCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        let ratingSum = 0;
        const totalReviews = ratingRows.length;

        ratingRows.forEach((r) => {
          const rating = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0))) as 1 | 2 | 3 | 4 | 5;
          starCounts[rating] = (starCounts[rating] || 0) + 1;
          ratingSum += Number(r.rating);
        });

        const ratingBreakdown: RatingBreakdown = {
          avgRating: totalReviews > 0 ? Number((ratingSum / totalReviews).toFixed(1)) : Number(rawProduct.avg_rating || 0),
          totalReviews,
          starCounts,
          starPercentages: {
            5: totalReviews > 0 ? Math.round((starCounts[5] / totalReviews) * 100) : 0,
            4: totalReviews > 0 ? Math.round((starCounts[4] / totalReviews) * 100) : 0,
            3: totalReviews > 0 ? Math.round((starCounts[3] / totalReviews) * 100) : 0,
            2: totalReviews > 0 ? Math.round((starCounts[2] / totalReviews) * 100) : 0,
            1: totalReviews > 0 ? Math.round((starCounts[1] / totalReviews) * 100) : 0,
          },
        };

        const fallbackProduct = FALLBACK_CATALOG_PRODUCTS.find((p) => p.slug === rawProduct.slug || p.id === rawProduct.id);
        const primaryImage =
          images[0]?.url ||
          fallbackProduct?.primary_image ||
          "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158";
        const galleryImages = images.length > 0
          ? images.map((img) => img.url)
          : fallbackProduct
          ? [fallbackProduct.primary_image, fallbackProduct.secondary_image].filter(Boolean) as string[]
          : [primaryImage];

        const discount = calculateDiscount(
          rawProduct.compare_at_price ? Number(rawProduct.compare_at_price) : 0,
          Number(rawProduct.base_price)
        );

        const descTabs =
          rawProduct.description_tabs &&
          Array.isArray(rawProduct.description_tabs) &&
          rawProduct.description_tabs.length > 0
            ? rawProduct.description_tabs
            : getDefaultProductTabs(
                {
                  name: rawProduct.name,
                  description: rawProduct.description,
                  short_description: rawProduct.short_description,
                  sku: rawProduct.sku,
                },
                rawProduct.category?.name
              );

        const productDetail: ProductDetail = {
          ...(rawProduct as Product),
          category: rawProduct.category || null,
          variants,
          images,
          bundles,
          faqs,
          description_tabs: descTabs,
          primary_image: primaryImage,
          gallery_images: galleryImages.length > 0 ? galleryImages : [primaryImage],
          discount_percentage: discount,
          rating_breakdown: ratingBreakdown,
          recent_reviews: recentReviews,
        };

        return productDetail;
      } catch (err) {
        console.warn("[useProductById] Fetch failed:", err);
        return null;
      }
    },
    enabled: Boolean(id),
    staleTime: 1000 * 60 * 5,
  });
}

export const FALLBACK_CATALOG_PRODUCTS: ProductListItem[] = [
  {
    id: "10000000-0000-0000-0000-000000000001",
    name: "CervicalPro™ Smart Neck Traction Device",
    slug: "cervicalpro-traction-device",
    short_description: "Doctor-certified three-way cervical spine decompression for instant relief.",
    base_price: 1499,
    compare_at_price: 3999,
    discount_percentage: 62,
    primary_image: "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158",
    secondary_image: "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow2.jpg?v=1770526159",
    category_id: "00000000-0000-0000-0000-000000000001",
    category_name: "Cervical Devices",
    category_slug: "cervical-devices",
    stock_quantity: 48,
    is_in_stock: true,
    is_featured: true,
    sales_count: 5240,
    avg_rating: 4.9,
    review_count: 1420,
    tags: ["bestseller", "traction", "doctor-choice", "neck", "pain-relief"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(),
  },
  {
    id: "10000000-0000-0000-0000-000000000002",
    name: "SpineAlign™ Ergonomic Memory Foam Lumbar Support",
    slug: "spinealign-lumbar-support",
    short_description: "Anatomical lumbar curve cushion engineered for all-day office comfort.",
    base_price: 1299,
    compare_at_price: 2499,
    discount_percentage: 48,
    primary_image: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&q=80",
    secondary_image: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600&q=80",
    category_id: "00000000-0000-0000-0000-000000000002",
    category_name: "Lumbar Support",
    category_slug: "lumbar-support",
    stock_quantity: 32,
    is_in_stock: true,
    is_featured: true,
    sales_count: 3180,
    avg_rating: 4.8,
    review_count: 890,
    tags: ["lumbar", "ergonomic", "office", "back-support"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12).toISOString(),
  },
  {
    id: "10000000-0000-0000-0000-000000000003",
    name: "DeepRelief™ Percussion Muscle Massage Gun",
    slug: "deeprelief-massage-gun",
    short_description: "High-torque brushless motor delivering deep tissue relief in 6 speed levels.",
    base_price: 2499,
    compare_at_price: 4999,
    discount_percentage: 50,
    primary_image: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?w=600&q=80",
    secondary_image: null,
    category_id: "00000000-0000-0000-0000-000000000003",
    category_name: "Massage & Recovery",
    category_slug: "massage-tools",
    stock_quantity: 19,
    is_in_stock: true,
    is_featured: true,
    sales_count: 2490,
    avg_rating: 4.9,
    review_count: 640,
    tags: ["massage", "recovery", "bestseller", "percussion"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 15).toISOString(),
  },
  {
    id: "10000000-0000-0000-0000-000000000004",
    name: "TheraCurve™ Orthopedic Cervical Contour Pillow",
    slug: "theracurve-orthopedic-pillow",
    short_description: "Cooling gel memory foam pillow for optimal spinal alignment during sleep.",
    base_price: 1899,
    compare_at_price: 3499,
    discount_percentage: 45,
    primary_image: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600&q=80",
    secondary_image: null,
    category_id: "00000000-0000-0000-0000-000000000004",
    category_name: "Ergonomic Pillows",
    category_slug: "ergonomic-pillows",
    stock_quantity: 26,
    is_in_stock: true,
    is_featured: true,
    sales_count: 4120,
    avg_rating: 4.9,
    review_count: 910,
    tags: ["pillow", "sleep", "cervical", "contour", "memory-foam"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 18).toISOString(),
  },
  {
    id: "10000000-0000-0000-0000-000000000005",
    name: "PosturePro™ Clavicle Support & Posture Corrector",
    slug: "posturepro-posture-corrector",
    short_description: "Breathable, adjustable upper back brace for slouch prevention.",
    base_price: 999,
    compare_at_price: 1999,
    discount_percentage: 50,
    primary_image: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600&q=80",
    secondary_image: null,
    category_id: "00000000-0000-0000-0000-000000000005",
    category_name: "Posture Correctors",
    category_slug: "posture-correctors",
    stock_quantity: 55,
    is_in_stock: true,
    is_featured: true,
    sales_count: 3890,
    avg_rating: 4.7,
    review_count: 520,
    tags: ["posture", "brace", "clavicle", "slouching"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 20).toISOString(),
  },
  {
    id: "10000000-0000-0000-0000-000000000006",
    name: "ThermaRoll™ Heated Vibrating Neck Roller",
    slug: "thermaroll-heated-neck-roller",
    short_description: "Infrared heat combined with dual rotating acupressure rollers.",
    base_price: 2199,
    compare_at_price: 3999,
    discount_percentage: 45,
    primary_image: "https://images.unsplash.com/photo-1518611012118-696072aa579a?w=600&q=80",
    secondary_image: null,
    category_id: "00000000-0000-0000-0000-000000000003",
    category_name: "Massage & Recovery",
    category_slug: "massage-tools",
    stock_quantity: 14,
    is_in_stock: true,
    is_featured: false,
    sales_count: 1240,
    avg_rating: 4.8,
    review_count: 310,
    tags: ["roller", "heat", "acupressure", "neck"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
  },
  {
    id: "10000000-0000-0000-0000-000000000007",
    name: "InflataCare™ 3-Tube Inflatable Neck Decompression Collar",
    slug: "inflatacare-cervical-collar",
    short_description: "Portable pneumatic cervical air traction stretcher for fast pinch-nerve release.",
    base_price: 1199,
    compare_at_price: 2299,
    discount_percentage: 48,
    primary_image: "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow2.jpg?v=1770526159",
    secondary_image: null,
    category_id: "00000000-0000-0000-0000-000000000001",
    category_name: "Cervical Devices",
    category_slug: "cervical-devices",
    stock_quantity: 42,
    is_in_stock: true,
    is_featured: false,
    sales_count: 1890,
    avg_rating: 4.8,
    review_count: 420,
    tags: ["traction", "inflatable", "cervical", "travel"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 8).toISOString(),
  },
  {
    id: "10000000-0000-0000-0000-000000000008",
    name: "LumbarCare™ Air Traction Lower Back Belt",
    slug: "lumbarcare-traction-belt",
    short_description: "Clinical-grade expandable lumbar traction belt providing spinal decompression.",
    base_price: 2899,
    compare_at_price: 4999,
    discount_percentage: 42,
    primary_image: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&q=80",
    secondary_image: null,
    category_id: "00000000-0000-0000-0000-000000000002",
    category_name: "Lumbar Support",
    category_slug: "lumbar-support",
    stock_quantity: 30,
    is_in_stock: true,
    is_featured: false,
    sales_count: 220,
    avg_rating: 4.8,
    review_count: 62,
    tags: ["new", "infrared", "lumbar", "belt", "traction"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
  },
  {
    id: "10000000-0000-0000-0000-000000000009",
    name: "ZeroGravity™ Wedge Leg Elevation & Footrest",
    slug: "zerogravity-footrest-wedge",
    short_description: "High-density anatomical wedge pillow designed to improve venous circulation and relieve lower spinal strain.",
    base_price: 1699,
    compare_at_price: 3299,
    discount_percentage: 48,
    primary_image: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600&q=80",
    secondary_image: null,
    category_id: "00000000-0000-0000-0000-000000000002",
    category_name: "Lumbar Support",
    category_slug: "lumbar-support",
    stock_quantity: 38,
    is_in_stock: true,
    is_featured: true,
    sales_count: 1450,
    avg_rating: 4.9,
    review_count: 280,
    tags: ["wedge", "elevation", "circulation", "recovery", "footrest"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
  },
];


/**
 * Filters and sorts fallback products in memory for instant responsiveness
 */
function searchFallbackCatalog(
  queryText: string,
  filters?: ProductFilterState,
  page = 1,
  sort: ProductSortOption = "featured",
  limit = DEFAULT_ITEMS_PER_PAGE
): PaginatedProductsResult {
  const queryLower = queryText.trim().toLowerCase();
  const queryTokens = queryLower.split(/\s+/).filter(Boolean);

  let filtered = FALLBACK_CATALOG_PRODUCTS.filter((item) => {
    // Search keyword matching
    if (queryTokens.length > 0) {
      const matchName = queryTokens.some((t) => item.name.toLowerCase().includes(t));
      const matchDesc = item.short_description
        ? queryTokens.some((t) => item.short_description!.toLowerCase().includes(t))
        : false;
      const matchTags = item.tags.some((tag) =>
        queryTokens.some((t) => tag.toLowerCase().includes(t))
      );
      const matchCategory = item.category_name
        ? queryTokens.some((t) => item.category_name!.toLowerCase().includes(t))
        : false;

      if (!matchName && !matchDesc && !matchTags && !matchCategory) {
        return false;
      }
    }

    // Category filter
    if (filters?.categories && filters.categories.length > 0) {
      if (!item.category_slug || !filters.categories.includes(item.category_slug)) {
        return false;
      }
    } else if (filters?.categorySlug) {
      if (item.category_slug !== filters.categorySlug) {
        return false;
      }
    }

    // Price range filters
    if (filters?.minPrice !== undefined && filters.minPrice > 0) {
      if (item.base_price < filters.minPrice) return false;
    }
    if (filters?.maxPrice !== undefined && filters.maxPrice > 0) {
      if (item.base_price > filters.maxPrice) return false;
    }

    // In-stock filter
    if (filters?.inStockOnly && !item.is_in_stock) {
      return false;
    }

    // On Sale filter
    if (filters?.onSale && (!item.compare_at_price || item.compare_at_price <= item.base_price)) {
      return false;
    }

    // Rating filter
    if (filters?.minRating !== undefined && filters.minRating > 0) {
      if (item.avg_rating < filters.minRating) return false;
    }

    // Tags filter
    if (filters?.tags && filters.tags.length > 0) {
      const hasAnyTag = filters.tags.some((t) => item.tags.includes(t));
      if (!hasAnyTag) return false;
    }

    return true;
  });

  // Sorting
  filtered.sort((a, b) => {
    switch (sort) {
      case "price_asc":
        return a.base_price - b.base_price;
      case "price_desc":
        return b.base_price - a.base_price;
      case "rating_desc":
        return b.avg_rating - a.avg_rating;
      case "newest":
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      case "best_selling":
        return b.sales_count - a.sales_count;
      case "featured":
      default:
        if (a.is_featured && !b.is_featured) return -1;
        if (!a.is_featured && b.is_featured) return 1;
        return b.sales_count - a.sales_count;
    }
  });

  const totalCount = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const from = (page - 1) * limit;
  const products = filtered.slice(from, from + limit);

  return {
    products,
    totalCount,
    totalPages,
    currentPage: page,
  };
}

/**
 * Hook to perform full-text and keyword search across active products.
 * Returns paginated search results with total count, full filter, sort, and fallback support.
 */
export function useSearchProducts(
  queryText: string,
  filters?: ProductFilterState,
  page = 1,
  sort: ProductSortOption = "featured",
  limit = DEFAULT_ITEMS_PER_PAGE
) {
  return useQuery({
    queryKey: queryKeys.products.search(queryText, filters, page, sort, limit),
    queryFn: async (): Promise<PaginatedProductsResult> => {
      const trimmed = queryText.trim();
      if (!trimmed && !filters?.categories?.length && !filters?.categorySlug) {
        return {
          products: [],
          totalCount: 0,
          totalPages: 1,
          currentPage: 1,
        };
      }

      try {
        let query = supabase
          .from("products")
          .select(
            `
            *,
            categories ( id, name, slug ),
            product_images ( id, url, sort_order, is_primary ),
            product_variants ( id )
          `,
            { count: "exact" }
          )
          .eq("is_active", true);

        // Keyword filter
        if (trimmed) {
          query = query.or(
            `name.ilike.%${trimmed}%,short_description.ilike.%${trimmed}%`
          );
        }

        // Category filter
        if (filters?.categoryId) {
          if (isUUID(filters.categoryId)) {
            query = query.eq("category_id", filters.categoryId);
          } else {
            const { data: catData } = await supabase
              .from("categories")
              .select("id")
              .eq("slug", filters.categoryId)
              .maybeSingle();

            const catId = (catData as { id: string } | null)?.id;
            if (catId && isUUID(catId)) {
              query = query.eq("category_id", catId);
            }
          }
        } else if (filters?.categorySlug) {
          const { data: catData } = await supabase
            .from("categories")
            .select("id")
            .eq("slug", filters.categorySlug)
            .maybeSingle();

          const catId = (catData as { id: string } | null)?.id;
          if (catId && isUUID(catId)) {
            query = query.eq("category_id", catId);
          }
        } else if (filters?.categories && filters.categories.length > 0) {
          const { data: catRows } = await supabase
            .from("categories")
            .select("id")
            .in("slug", filters.categories);

          const catIds = (catRows || [])
            .map((c: { id: string }) => c.id)
            .filter((id: string) => isUUID(id));
          if (catIds.length > 0) {
            query = query.in("category_id", catIds);
          }
        }

        // Price range
        if (filters?.minPrice !== undefined && filters.minPrice > 0) {
          query = query.gte("base_price", filters.minPrice);
        }
        if (filters?.maxPrice !== undefined && filters.maxPrice > 0) {
          query = query.lte("base_price", filters.maxPrice);
        }

        // In-stock
        if (filters?.inStockOnly) {
          query = query.gt("stock_quantity", 0);
        }

        // On Sale
        if (filters?.onSale) {
          query = query.not("compare_at_price", "is", null).gt("compare_at_price", 0);
        }

        // Rating
        if (filters?.minRating !== undefined && filters.minRating > 0) {
          query = query.gte("avg_rating", filters.minRating);
        }

        // Tags
        if (filters?.tags && filters.tags.length > 0) {
          query = query.contains("tags", filters.tags);
        }

        // Sorting
        switch (sort) {
          case "price_asc":
            query = query.order("base_price", { ascending: true });
            break;
          case "price_desc":
            query = query.order("base_price", { ascending: false });
            break;
          case "rating_desc":
            query = query.order("avg_rating", { ascending: false });
            break;
          case "newest":
            query = query.order("created_at", { ascending: false });
            break;
          case "best_selling":
            query = query.order("sales_count", { ascending: false });
            break;
          case "featured":
          default:
            query = query
              .order("is_featured", { ascending: false })
              .order("sales_count", { ascending: false });
            break;
        }

        // Pagination
        const from = (page - 1) * limit;
        const to = from + limit - 1;
        query = query.range(from, to);

        const { data, count, error } = await query;

        if (error) {
          console.warn("[useSearchProducts] Supabase search error, falling back to mock catalog:", error.message);
          return searchFallbackCatalog(queryText, filters, page, sort, limit);
        }

        const totalCount = count ?? 0;
        const totalPages = Math.max(1, Math.ceil(totalCount / limit));
        const rawProducts = (data || []) as unknown as RawProductJoin[];
        const products = rawProducts.map(mapToProductListItem);

        if (products.length === 0 && totalCount === 0) {
          // If Supabase returned 0 because DB isn't seeded yet, check fallback catalog
          const fallbackResult = searchFallbackCatalog(queryText, filters, page, sort, limit);
          return fallbackResult;
        }

        return {
          products,
          totalCount,
          totalPages,
          currentPage: page,
        };
      } catch (err) {
        console.warn("[useSearchProducts] Fetch exception, falling back to mock catalog:", err);
        return searchFallbackCatalog(queryText, filters, page, sort, limit);
      }
    },
    enabled: Boolean(queryText.trim() || filters?.categories?.length || filters?.categorySlug),
    staleTime: 1000 * 60,
  });
}


