import type { ProductFilterState, ProductSortOption } from "@/types/product";
import type { OrderFilterParams } from "@/types/order";

/**
 * Centralized TanStack Query Key Factory
 * Provides type-safe, consistent query keys for caching and invalidation across the app.
 */
export const queryKeys = {
  products: {
    all: ["products"] as const,
    lists: () => [...queryKeys.products.all, "list"] as const,
    list: (filters?: ProductFilterState, page?: number, sort?: ProductSortOption) =>
      [...queryKeys.products.lists(), { filters, page, sort }] as const,
    details: () => [...queryKeys.products.all, "detail"] as const,
    detail: (slug: string) => [...queryKeys.products.details(), slug] as const,
    detailById: (id: string) => [...queryKeys.products.details(), "id", id] as const,
    featured: (limit?: number) => [...queryKeys.products.all, "featured", { limit }] as const,
    newArrivals: (limit?: number) => [...queryKeys.products.all, "new-arrivals", { limit }] as const,
    search: (
      query: string,
      filters?: ProductFilterState,
      page?: number,
      sort?: ProductSortOption,
      limit?: number
    ) =>
      [...queryKeys.products.all, "search", { query, filters, page, sort, limit }] as const,
    spotlight: () => [...queryKeys.products.all, "spotlight"] as const,
    related: (productId: string, categoryId?: string | null) =>
      [...queryKeys.products.all, "related", productId, { categoryId }] as const,
    adminList: (params?: Record<string, unknown>) =>
      [...queryKeys.products.all, "admin", params] as const,
  },

  categories: {
    all: ["categories"] as const,
    lists: () => [...queryKeys.categories.all, "list"] as const,
    list: () => [...queryKeys.categories.lists()] as const,
    tree: () => [...queryKeys.categories.all, "tree"] as const,
    details: () => [...queryKeys.categories.all, "detail"] as const,
    detail: (slug: string) => [...queryKeys.categories.details(), slug] as const,
  },

  orders: {
    all: ["orders"] as const,
    lists: () => [...queryKeys.orders.all, "list"] as const,
    list: (userId?: string | null, params?: OrderFilterParams) =>
      [...queryKeys.orders.lists(), { userId, params }] as const,
    details: () => [...queryKeys.orders.all, "detail"] as const,
    detail: (idOrNumber: string) => [...queryKeys.orders.details(), idOrNumber] as const,
    track: (orderNumber: string, emailOrPhone: string) =>
      [...queryKeys.orders.all, "track", { orderNumber, emailOrPhone }] as const,
  },

  reviews: {
    all: ["reviews"] as const,
    byProduct: (productId: string, page?: number, rating?: number) =>
      [...queryKeys.reviews.all, "product", productId, { page, rating }] as const,
    byUser: (userId: string) => [...queryKeys.reviews.all, "user", userId] as const,
    breakdown: (productId: string) => [...queryKeys.reviews.all, "breakdown", productId] as const,
  },

  cart: {
    all: ["cart"] as const,
    userCart: (userId: string) => [...queryKeys.cart.all, "user", userId] as const,
  },

  storeSettings: {
    all: ["storeSettings"] as const,
    key: (key: string) => [...queryKeys.storeSettings.all, key] as const,
    integrations: () => [...queryKeys.storeSettings.all, "integrations"] as const,
  },

  pageContent: {
    all: ["pageContent"] as const,
    detail: (slug: string) => [...queryKeys.pageContent.all, slug] as const,
  },

  wishlist: {
    all: ["wishlist"] as const,
    userWishlist: (userId: string) => [...queryKeys.wishlist.all, "user", userId] as const,
  },

  coupons: {
    all: ["coupons"] as const,
    code: (code: string) => [...queryKeys.coupons.all, "code", code] as const,
    active: () => [...queryKeys.coupons.all, "active"] as const,
  },

  profile: {
    all: ["profile"] as const,
    user: (userId: string) => [...queryKeys.profile.all, userId] as const,
    addresses: (userId: string) => [...queryKeys.profile.all, "addresses", userId] as const,
  },

  printTemplates: {
    all: ["printTemplates"] as const,
    list: (type?: string, activeOnly?: boolean) =>
      [...queryKeys.printTemplates.all, "list", { type, activeOnly }] as const,
  },
} as const;
