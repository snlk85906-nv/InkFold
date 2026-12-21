import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { queryKeys } from "@/config/queryKeys";
import { DEFAULT_ITEMS_PER_PAGE } from "@/config/constants";
import { calculateDiscount, isUUID } from "@/lib/utils";
import { escapeLikePattern, sanitizePostgrestSearchTerm } from "@/utils/security";
import { resolveProductHighlights } from "@/utils/productHighlights";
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
/**
 * Normalizes a raw Supabase product row + joined tables into a lightweight ProductListItem.
 */
function mapToProductListItem(
  raw: any,
  categoryMap?: Record<string, any>,
  imagesMap?: Record<string, any[]>,
  bundlesMap?: Record<string, BundleConfig[]>,
  reviewStatsMap?: Record<string, { avgRating: number; reviewCount: number }>
): ProductListItem {
  const images = (raw.product_images || raw.images || imagesMap?.[raw.id] || []) as ProductImage[];
  const sortedImages = [...images].sort((a, b) => {
    if (a.is_primary) return -1;
    if (b.is_primary) return 1;
    return (a.sort_order || 0) - (b.sort_order || 0);
  });

  const category =
    raw.categories ||
    raw.category ||
    (raw.category_id && categoryMap?.[raw.category_id]) ||
    null;

  const fallbackProduct = FALLBACK_CATALOG_PRODUCTS.find(
    (p) => p.slug === raw.slug || p.id === raw.id
  );

  const primaryImage =
    sortedImages[0]?.url ||
    raw.primary_image ||
    raw.image_url ||
    (Array.isArray(raw.images) && typeof raw.images[0] === "string" ? raw.images[0] : null) ||
    fallbackProduct?.primary_image ||
    "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&q=80";

  const secondaryImage =
    sortedImages[1]?.url ||
    raw.secondary_image ||
    (Array.isArray(raw.images) && typeof raw.images[1] === "string" ? raw.images[1] : null) ||
    fallbackProduct?.secondary_image ||
    null;

  const variants = raw.product_variants || raw.variants || [];
  const bundles = ((raw.bundle_configs || raw.bundles || bundlesMap?.[raw.id] || []) as BundleConfig[])
    .filter((b) => b.is_active !== false)
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

  const singleUnitBundle = bundles.find((b) => Number(b.quantity) === 1);
  const effectiveBasePrice =
    singleUnitBundle && Number(singleUnitBundle.price) > 0
      ? Number(singleUnitBundle.price)
      : Number(raw.base_price || raw.price || 0);
  const effectiveCompareAt =
    singleUnitBundle?.compare_at_price && Number(singleUnitBundle.compare_at_price) > 0
      ? Number(singleUnitBundle.compare_at_price)
      : raw.compare_at_price
      ? Number(raw.compare_at_price)
      : null;

  const discount = calculateDiscount(
    effectiveCompareAt || 0,
    effectiveBasePrice
  );

  return {
    id: raw.id,
    name: raw.name || "Stationery Product",
    slug: raw.slug || raw.id,
    short_description:
      raw.short_description ||
      (raw.description ? raw.description.replace(/<[^>]*>/g, "").slice(0, 160) : null),
    base_price: effectiveBasePrice,
    compare_at_price: effectiveCompareAt,
    discount_percentage: discount,
    primary_image: primaryImage,
    secondary_image: secondaryImage,
    category_id: raw.category_id || category?.id || null,
    category_name: category?.name || null,
    category_slug: category?.slug || null,
    stock_quantity: Number(raw.stock_quantity ?? 10),
    is_in_stock: Number(raw.stock_quantity ?? 10) > 0,
    is_featured: Boolean(raw.is_featured),
    sales_count: Number(raw.sales_count || 0),
    avg_rating: reviewStatsMap ? (reviewStatsMap[raw.id]?.avgRating ?? 0) : Number(raw.avg_rating || 0),
    review_count: reviewStatsMap ? (reviewStatsMap[raw.id]?.reviewCount ?? 0) : Number(raw.review_count || 0),
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    has_variants: variants.length > 0,
    created_at: raw.created_at || new Date().toISOString(),
  };
}

/**
 * Shared helper to fetch auxiliary categories, images, and bundle_configs for product lists.
 */
async function fetchAuxiliaryProductMaps(data: any[]): Promise<{
  catMap: Record<string, any>;
  imgMap: Record<string, any[]>;
  bundlesMap: Record<string, BundleConfig[]>;
  reviewStatsMap: Record<string, { avgRating: number; reviewCount: number }>;
}> {
  const catMap: Record<string, any> = {};
  const imgMap: Record<string, any[]> = {};
  const bundlesMap: Record<string, BundleConfig[]> = {};
  const reviewStatsMap: Record<string, { avgRating: number; reviewCount: number }> = {};

  try {
    const { data: cats } = await supabase.from("categories").select("id, name, slug");
    if (cats) cats.forEach((c: any) => { catMap[c.id] = c; });

    const productIds = (data || []).map((p) => p.id).filter(Boolean);
    if (productIds.length > 0) {
      const [imgsRes, bundlesRes, reviewsRes] = await Promise.all([
        supabase
          .from("product_images")
          .select("product_id, url, sort_order, is_primary")
          .in("product_id", productIds),
        supabase
          .from("bundle_configs")
          .select("id, product_id, name, quantity, price, compare_at_price, badge, is_default, is_active, sort_order")
          .in("product_id", productIds)
          .or("is_active.eq.true,is_active.is.null")
          .order("sort_order", { ascending: true }),
        supabase
          .from("reviews")
          .select("product_id, rating")
          .in("product_id", productIds)
          .eq("is_approved", true),
      ]);

      if (imgsRes.data) {
        imgsRes.data.forEach((img: any) => {
          if (!imgMap[img.product_id]) imgMap[img.product_id] = [];
          imgMap[img.product_id].push(img);
        });
      }

      if (bundlesRes.data) {
        bundlesRes.data.forEach((b: any) => {
          if (!bundlesMap[b.product_id]) bundlesMap[b.product_id] = [];
          bundlesMap[b.product_id].push(b as BundleConfig);
        });
      }

      if (reviewsRes.data) {
        const accum: Record<string, { sum: number; count: number }> = {};
        reviewsRes.data.forEach((r: any) => {
          if (!r.product_id) return;
          if (!accum[r.product_id]) accum[r.product_id] = { sum: 0, count: 0 };
          accum[r.product_id].sum += Number(r.rating) || 0;
          accum[r.product_id].count += 1;
        });
        Object.entries(accum).forEach(([pid, stats]) => {
          reviewStatsMap[pid] = {
            avgRating: stats.count > 0 ? Number((stats.sum / stats.count).toFixed(1)) : 0,
            reviewCount: stats.count,
          };
        });
      }
    }
  } catch (auxErr) {
    console.warn("[useProducts] Auxiliary fetch notice:", auxErr);
  }

  return { catMap, imgMap, bundlesMap, reviewStatsMap };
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
          .or("is_active.eq.true,is_active.is.null");

        // Category filter (by direct categoryId, categorySlug, or categories array)
        if (filters?.categoryId) {
          if (isUUID(filters.categoryId)) {
            query = query.eq("category_id", filters.categoryId);
          } else {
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
          query = query.ilike("name", `%${escapeLikePattern(filters.search.trim())}%`);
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

        let { data, count, error } = await query;

        // If rich join failed (e.g. relationship cache error), fallback to direct table select
        if (error || !data) {
          console.warn("[useProducts] Rich query error, retrying plain select:", error?.message);
          let plainQuery = supabase
            .from("products")
            .select("*", { count: "exact" })
            .or("is_active.eq.true,is_active.is.null");

          if (filters?.search && filters.search.trim()) {
            plainQuery = plainQuery.ilike("name", `%${escapeLikePattern(filters.search.trim())}%`);
          }

          plainQuery = plainQuery.order("created_at", { ascending: false }).range(from, to);
          const plainRes = await plainQuery;

          if (!plainRes.error && plainRes.data) {
            data = plainRes.data as any;
            count = plainRes.count;
            error = null;
          }
        }

        // If both rich and plain queries failed, throw so React Query can retry and surface ErrorState
        if (error) {
          throw new Error(error.message || "Failed to load products");
        }

        // Empty catalog (no error)
        if (!data || data.length === 0) {
          return { products: [], totalCount: 0, totalPages: 0, currentPage: page };
        }

        // Extra safeguard against any draft rows
        const activeRows = (data as any[]).filter((p) => p.is_active !== false);
        if (activeRows.length === 0) {
          return { products: [], totalCount: 0, totalPages: 0, currentPage: page };
        }

        // Fetch auxiliary categories, images, bundle_configs & live review stats
        const { catMap, imgMap, bundlesMap, reviewStatsMap } = await fetchAuxiliaryProductMaps(activeRows);

        const totalCount = count || activeRows.length;
        const totalPages = Math.ceil(totalCount / limit);
        const rawProducts = activeRows as unknown as RawProductJoin[];
        const products = rawProducts.map((p) => mapToProductListItem(p, catMap, imgMap, bundlesMap, reviewStatsMap));

        return {
          products,
          totalCount,
          totalPages,
          currentPage: page,
        };
      } catch (err) {
        console.warn("[useProducts] Database query failed:", err);
        throw err instanceof Error ? err : new Error("Failed to load products");
      }
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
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
        let { data, error: productError } = await supabase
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
          .or("is_active.eq.true,is_active.is.null")
          .maybeSingle();

        if (productError) {
          const plainRes = await supabase
            .from("products")
            .select("*")
            .eq("slug", slug)
            .or("is_active.eq.true,is_active.is.null")
            .maybeSingle();

          if (!plainRes.error && plainRes.data) {
            data = plainRes.data as any;
            productError = null;
          }
        }

        if (productError || !data || (data as any).is_active === false) {
          return null;
        }

        const rawProduct = data as unknown as RawProductDetailJoin;

        // Fetch auxiliary images if missing
        let images = (((rawProduct.images || (rawProduct as any).product_images || []) as ProductImage[])).sort(
          (a, b) => (a.is_primary ? -1 : b.is_primary ? 1 : (a.sort_order || 0) - (b.sort_order || 0))
        );
        if (images.length === 0 && isUUID(rawProduct.id)) {
          try {
            const { data: dbImgs } = await supabase
              .from("product_images")
              .select("*")
              .eq("product_id", rawProduct.id);
            if (dbImgs && dbImgs.length > 0) {
              images = dbImgs as ProductImage[];
            }
          } catch {}
        }

        // Fetch category if missing
        let category = rawProduct.category;
        if (!category && rawProduct.category_id && isUUID(rawProduct.category_id)) {
          try {
            const { data: catData } = await supabase
              .from("categories")
              .select("*")
              .eq("id", rawProduct.category_id)
              .maybeSingle();
            if (catData) category = catData as any;
          } catch {}
        }

        let variants = ((rawProduct.variants || []) as ProductVariant[])
          .filter((v) => v.is_active !== false)
          .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

        if (variants.length === 0 && isUUID(rawProduct.id)) {
          try {
            const { data: dbVars } = await supabase
              .from("product_variants")
              .select("*")
              .eq("product_id", rawProduct.id)
              .or("is_active.eq.true,is_active.is.null")
              .order("sort_order", { ascending: true });
            if (dbVars && dbVars.length > 0) {
              variants = dbVars as ProductVariant[];
            }
          } catch {}
        }

        let bundles = ((rawProduct.bundles || []) as BundleConfig[])
          .filter((b) => b.is_active !== false)
          .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

        if (bundles.length === 0 && isUUID(rawProduct.id)) {
          try {
            const { data: dbBundles } = await supabase
              .from("bundle_configs")
              .select("*")
              .eq("product_id", rawProduct.id)
              .or("is_active.eq.true,is_active.is.null")
              .order("sort_order", { ascending: true });
            if (dbBundles && dbBundles.length > 0) {
              bundles = dbBundles as BundleConfig[];
            }
          } catch {}
        }
        const faqs = ((rawProduct.faqs || []) as ProductFaq[]).sort(
          (a, b) => (a.sort_order || 0) - (b.sort_order || 0)
        );

        // Fetch recent reviews only if product id is a valid UUID
        let recentReviews: Review[] = [];
        let ratingRows: { rating: number }[] = [];

        if (isUUID(rawProduct.id)) {
          try {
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
          } catch {}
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
        const rawAny = rawProduct as any;
        const primaryImage =
          images[0]?.url ||
          rawAny.primary_image ||
          rawAny.image_url ||
          (Array.isArray(rawAny.images) && typeof rawAny.images[0] === "string" ? rawAny.images[0] : null) ||
          fallbackProduct?.primary_image ||
          "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&q=80";

        const galleryImages = images.length > 0
          ? images.map((img) => img.url)
          : Array.isArray(rawAny.images) && rawAny.images.length > 0
          ? rawAny.images.map((img: any) => typeof img === "string" ? img : img.url).filter(Boolean)
          : fallbackProduct
          ? [fallbackProduct.primary_image, fallbackProduct.secondary_image].filter(Boolean) as string[]
          : [primaryImage];

        const discount = calculateDiscount(
          rawProduct.compare_at_price ? Number(rawProduct.compare_at_price) : 0,
          Number(rawProduct.base_price || rawAny.price || 0)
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
                category?.name
              );

        const resolvedHighlights = await resolveProductHighlights(rawProduct as any);

        const productDetail: ProductDetail = {
          ...(rawProduct as Product),
          category: category || null,
          variants,
          images,
          bundles,
          faqs,
          description_tabs: descTabs,
          highlights: resolvedHighlights,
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
    staleTime: 0, // Always consider fresh on tab switch
    refetchOnWindowFocus: true,
  });
}

/**
 * Hook to fetch top featured products for Homepage carousel / best-sellers.
 */
export function useFeaturedProducts(limit = 12) {
  return useQuery({
    queryKey: queryKeys.products.featured(limit),
    queryFn: async (): Promise<ProductListItem[]> => {
      try {
        let { data, error } = await supabase
          .from("products")
          .select(
            `
            id, name, slug, short_description, description, base_price, compare_at_price, category_id, stock_quantity, is_featured, sales_count, avg_rating, review_count, tags, is_active, created_at,
            categories ( id, name, slug ),
            product_images ( id, url, sort_order, is_primary ),
            product_variants ( id )
          `
          )
          .or("is_active.eq.true,is_active.is.null")
          .order("is_featured", { ascending: false })
          .order("sales_count", { ascending: false })
          .limit(limit);

        if (error || !data) {
          const plainRes = await supabase
            .from("products")
            .select("*")
            .or("is_active.eq.true,is_active.is.null")
            .order("created_at", { ascending: false })
            .limit(limit);

          if (!plainRes.error && plainRes.data && plainRes.data.length > 0) {
            data = plainRes.data as any;
            error = null;
          }
        }

        if (error || !data || data.length === 0) {
          return [];
        }

        const activeRows = (data as any[]).filter((p) => p.is_active !== false);
        if (activeRows.length === 0) {
          return [];
        }

        const { catMap, imgMap, bundlesMap, reviewStatsMap } = await fetchAuxiliaryProductMaps(activeRows);

        const rawProducts = activeRows as unknown as RawProductJoin[];
        return rawProducts.map((p) => mapToProductListItem(p, catMap, imgMap, bundlesMap, reviewStatsMap));
      } catch {
        return [];
      }
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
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
        let { data, error } = await supabase
          .from("products")
          .select(
            `
            id, name, slug, short_description, description, base_price, compare_at_price, category_id, stock_quantity, is_featured, sales_count, avg_rating, review_count, tags, is_active, created_at,
            categories ( id, name, slug ),
            product_images ( id, url, sort_order, is_primary ),
            product_variants ( id )
          `
          )
          .or("is_active.eq.true,is_active.is.null")
          .order("created_at", { ascending: false })
          .limit(limit);

        if (error || !data) {
          const plainRes = await supabase
            .from("products")
            .select("*")
            .or("is_active.eq.true,is_active.is.null")
            .order("created_at", { ascending: false })
            .limit(limit);

          if (!plainRes.error && plainRes.data && plainRes.data.length > 0) {
            data = plainRes.data as any;
            error = null;
          }
        }

        if (error || !data || data.length === 0) {
          return [];
        }

        const activeRows = (data as any[]).filter((p) => p.is_active !== false);
        if (activeRows.length === 0) {
          return [];
        }

        const { catMap: newCatMap, imgMap: newImgMap, bundlesMap: newBundlesMap, reviewStatsMap: newReviewStatsMap } = await fetchAuxiliaryProductMaps(activeRows);

        const rawProducts = activeRows as unknown as RawProductJoin[];
        return rawProducts.map((p) => mapToProductListItem(p, newCatMap, newImgMap, newBundlesMap, newReviewStatsMap));
      } catch {
        return [];
      }
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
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
          .or("is_active.eq.true,is_active.is.null");

        if (isUUID(id)) {
          query = query.eq("id", id);
        } else {
          query = query.eq("slug", id);
        }

        let { data, error: productError } = await query.maybeSingle();

        if (productError) {
          let plainQuery = supabase
            .from("products")
            .select("*")
            .or("is_active.eq.true,is_active.is.null");
          if (isUUID(id)) {
            plainQuery = plainQuery.eq("id", id);
          } else {
            plainQuery = plainQuery.eq("slug", id);
          }
          const plainRes = await plainQuery.maybeSingle();
          if (!plainRes.error && plainRes.data) {
            data = plainRes.data as any;
            productError = null;
          }
        }

        if (productError || !data || (data as any).is_active === false) {
          return null;
        }

        const rawProduct = data as unknown as RawProductDetailJoin;

        let images = (((rawProduct.images || (rawProduct as any).product_images || []) as ProductImage[])).sort(
          (a, b) => (a.is_primary ? -1 : b.is_primary ? 1 : (a.sort_order || 0) - (b.sort_order || 0))
        );
        if (images.length === 0 && isUUID(rawProduct.id)) {
          try {
            const { data: dbImgs } = await supabase
              .from("product_images")
              .select("*")
              .eq("product_id", rawProduct.id);
            if (dbImgs && dbImgs.length > 0) {
              images = dbImgs as ProductImage[];
            }
          } catch {}
        }

        let category = rawProduct.category;
        if (!category && rawProduct.category_id && isUUID(rawProduct.category_id)) {
          try {
            const { data: catData } = await supabase
              .from("categories")
              .select("*")
              .eq("id", rawProduct.category_id)
              .maybeSingle();
            if (catData) category = catData as any;
          } catch {}
        }

        let variants = ((rawProduct.variants || []) as ProductVariant[])
          .filter((v) => v.is_active !== false)
          .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

        if (variants.length === 0 && isUUID(rawProduct.id)) {
          try {
            const { data: dbVars } = await supabase
              .from("product_variants")
              .select("*")
              .eq("product_id", rawProduct.id)
              .or("is_active.eq.true,is_active.is.null")
              .order("sort_order", { ascending: true });
            if (dbVars && dbVars.length > 0) {
              variants = dbVars as ProductVariant[];
            }
          } catch {}
        }

        let bundles = ((rawProduct.bundles || []) as BundleConfig[])
          .filter((b) => b.is_active !== false)
          .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

        if (bundles.length === 0 && isUUID(rawProduct.id)) {
          try {
            const { data: dbBundles } = await supabase
              .from("bundle_configs")
              .select("*")
              .eq("product_id", rawProduct.id)
              .or("is_active.eq.true,is_active.is.null")
              .order("sort_order", { ascending: true });
            if (dbBundles && dbBundles.length > 0) {
              bundles = dbBundles as BundleConfig[];
            }
          } catch {}
        }
        const faqs = ((rawProduct.faqs || []) as ProductFaq[]).sort(
          (a, b) => (a.sort_order || 0) - (b.sort_order || 0)
        );

        let recentReviews: Review[] = [];
        let ratingRows: { rating: number }[] = [];

        if (isUUID(rawProduct.id)) {
          try {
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
          } catch {}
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
        const rawAny = rawProduct as any;
        const primaryImage =
          images[0]?.url ||
          rawAny.primary_image ||
          rawAny.image_url ||
          (Array.isArray(rawAny.images) && typeof rawAny.images[0] === "string" ? rawAny.images[0] : null) ||
          fallbackProduct?.primary_image ||
          "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&q=80";
        const galleryImages = images.length > 0
          ? images.map((img) => img.url)
          : Array.isArray(rawAny.images) && rawAny.images.length > 0
          ? rawAny.images.map((img: any) => typeof img === "string" ? img : img.url).filter(Boolean)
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

        const resolvedHighlights = await resolveProductHighlights(rawProduct as any);

        const productDetail: ProductDetail = {
          ...(rawProduct as Product),
          category: rawProduct.category || null,
          variants,
          images,
          bundles,
          faqs,
          description_tabs: descTabs,
          highlights: resolvedHighlights,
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
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
}

export const FALLBACK_CATALOG_PRODUCTS: ProductListItem[] = [];

/**
 * Converts a fallback catalog product into a comprehensive ProductDetail for PDP
 */
export function fallbackProductToDetail(p: ProductListItem): ProductDetail {
  const images: ProductImage[] = [
    {
      id: `img-${p.id}-1`,
      product_id: p.id,
      url: p.primary_image,
      alt_text: p.name,
      sort_order: 1,
      is_primary: true,
      created_at: p.created_at,
    },
  ];
  if (p.secondary_image) {
    images.push({
      id: `img-${p.id}-2`,
      product_id: p.id,
      url: p.secondary_image,
      alt_text: `${p.name} Alternate View`,
      sort_order: 2,
      is_primary: false,
      created_at: p.created_at,
    });
  }

  const category: Category = {
    id: p.category_id || "cat-default",
    name: p.category_name || "Stationery",
    slug: p.category_slug || "notebooks-journals",
    description: "Curated stationery essentials",
    image_url: p.primary_image,
    parent_id: null,
    sort_order: 1,
    is_active: true,
    meta_title: p.category_name || "Stationery",
    meta_description: "Curated stationery essentials",
    created_at: p.created_at,
    updated_at: p.created_at,
  };

  const variants: ProductVariant[] = [
    {
      id: `var-${p.id}-1`,
      product_id: p.id,
      name: "Standard Edition",
      sku: `${p.slug}-std`,
      price: p.base_price,
      compare_at_price: p.compare_at_price,
      stock_quantity: p.stock_quantity,
      options: { Ruling: "Dot Grid", Size: "A5" },
      shopify_variant_id: null,
      sort_order: 1,
      is_active: true,
      created_at: p.created_at,
    },
    {
      id: `var-${p.id}-2`,
      product_id: p.id,
      name: "Lined / Ruled",
      sku: `${p.slug}-ruled`,
      price: p.base_price,
      compare_at_price: p.compare_at_price,
      stock_quantity: p.stock_quantity,
      options: { Ruling: "Ruled", Size: "A5" },
      shopify_variant_id: null,
      sort_order: 2,
      is_active: true,
      created_at: p.created_at,
    },
  ];

  const bundles: BundleConfig[] = [
    {
      id: `bundle-${p.id}-1`,
      product_id: p.id,
      name: "Buy 2 Save 15%",
      quantity: 2,
      price: Math.round(p.base_price * 2 * 0.85),
      compare_at_price: (p.compare_at_price || p.base_price) * 2,
      badge: "Popular",
      discount_code: null,
      is_default: false,
      sort_order: 1,
      is_active: true,
      created_at: p.created_at,
    },
    {
      id: `bundle-${p.id}-2`,
      product_id: p.id,
      name: "Buy 3 Save 25%",
      quantity: 3,
      price: Math.round(p.base_price * 3 * 0.75),
      compare_at_price: (p.compare_at_price || p.base_price) * 3,
      badge: "Best Value",
      discount_code: null,
      is_default: false,
      sort_order: 2,
      is_active: true,
      created_at: p.created_at,
    },
  ];

  const descTabs = getDefaultProductTabs(
    {
      name: p.name,
      description: p.short_description || undefined,
      short_description: p.short_description,
      sku: `${p.slug}-01`,
    },
    p.category_name
  );

  const ratingBreakdown: RatingBreakdown = {
    avgRating: p.avg_rating,
    totalReviews: p.review_count,
    starCounts: {
      5: Math.round(p.review_count * 0.85),
      4: Math.round(p.review_count * 0.12),
      3: Math.round(p.review_count * 0.03),
      2: 0,
      1: 0,
    },
    starPercentages: { 5: 85, 4: 12, 3: 3, 2: 0, 1: 0 },
  };

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.short_description || p.name,
    short_description: p.short_description,
    base_price: p.base_price,
    compare_at_price: p.compare_at_price,
    cost_price: null,
    sku: `${p.slug}-01`,
    barcode: null,
    category_id: p.category_id,
    stock_quantity: p.stock_quantity,
    low_stock_threshold: 5,
    weight_grams: null,
    is_taxable: true,
    tax_rate: 18,
    shopify_product_id: null,
    is_active: true,
    is_featured: p.is_featured,
    sales_count: p.sales_count,
    avg_rating: p.avg_rating,
    review_count: p.review_count,
    tags: p.tags,
    meta_title: `${p.name} — Stationery & Tools`,
    meta_description: p.short_description || `Buy ${p.name} online with free shipping over ₹499 and easy returns.`,
    created_at: p.created_at,
    updated_at: p.created_at,
    category,
    variants,
    images,
    bundles,
    faqs: [],
    description_tabs: descTabs,
    highlights: [],
    primary_image: p.primary_image,
    gallery_images: [p.primary_image, ...(p.secondary_image ? [p.secondary_image] : [])],
    discount_percentage: p.discount_percentage,
    rating_breakdown: ratingBreakdown,
    recent_reviews: [],
  };
}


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
          .or("is_active.eq.true,is_active.is.null");

        // Keyword filter
        if (trimmed) {
          const safeTerm = sanitizePostgrestSearchTerm(trimmed);
          if (safeTerm) {
            query = query.or(
              `name.ilike.%${safeTerm}%,short_description.ilike.%${safeTerm}%`
            );
          }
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

        let { data, count, error } = await query;

        if (error || !data) {
          console.warn("[useSearchProducts] Rich search error, retrying plain query:", error?.message);
          let plainQuery = supabase
            .from("products")
            .select("*", { count: "exact" })
            .or("is_active.eq.true,is_active.is.null");
          if (trimmed) {
            const safeTerm = sanitizePostgrestSearchTerm(trimmed);
            if (safeTerm) {
              plainQuery = plainQuery.or(`name.ilike.%${safeTerm}%,short_description.ilike.%${safeTerm}%`);
            }
          }
          plainQuery = plainQuery.order("created_at", { ascending: false }).range(from, to);
          const plainRes = await plainQuery;
          if (!plainRes.error && plainRes.data) {
            data = plainRes.data as any;
            count = plainRes.count;
            error = null;
          }
        }

        if (error) {
          console.warn("[useSearchProducts] Supabase search error:", error.message);
          throw new Error(error.message || "Failed to search products");
        }

        const { catMap, imgMap, bundlesMap, reviewStatsMap } = await fetchAuxiliaryProductMaps(data || []);

        const totalCount = count ?? (data?.length || 0);
        const totalPages = Math.max(1, Math.ceil(totalCount / limit));
        const rawProducts = (data || []) as unknown as RawProductJoin[];
        const products = rawProducts.map((p) => mapToProductListItem(p, catMap, imgMap, bundlesMap, reviewStatsMap));

        return {
          products,
          totalCount,
          totalPages,
          currentPage: page,
        };
      } catch (err) {
        console.warn("[useSearchProducts] Fetch exception:", err);
        throw err instanceof Error ? err : new Error("Failed to search products");
      }
    },
    enabled: Boolean(queryText.trim() || filters?.categories?.length || filters?.categorySlug),
    staleTime: 1000 * 60,
  });
}


