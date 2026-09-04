/**
 * Application-wide Constants & Configurations
 * Cervical Pro v2.0 Multi-Product D2C E-Commerce Platform
 */

export const APP_NAME = "Cervical Pro";
export const APP_SHORT_NAME = "CervicalPro";
export const APP_TAGLINE = "Multi-Product D2C Orthopedic Wellness Platform";
export const APP_DESCRIPTION =
  "Relieve neck pain, restore posture, and live comfortably with clinically engineered cervical and orthopedic wellness solutions.";
export const APP_URL = import.meta.env.VITE_APP_URL || "https://cervicalpro.com";

// Currency & Locale
export const CURRENCY = {
  symbol: "₹",
  code: "INR",
  name: "Indian Rupee",
  locale: "en-IN",
} as const;

// Pagination
export const ITEMS_PER_PAGE = 12;
export const ADMIN_ITEMS_PER_PAGE = 20;
export const REVIEWS_PER_PAGE = 6;
export const SEARCH_RESULTS_PER_PAGE = 12;

// Local Storage Keys
export const STORAGE_KEYS = {
  CART: "cervicalpro_cart_v2",
  AUTH: "cervicalpro_auth_v2",
  WISHLIST: "cervicalpro_wishlist",
  RECENTLY_VIEWED: "cervicalpro_recently_viewed",
  SEARCH_HISTORY: "cervicalpro_search_history",
  ANNOUNCEMENT_DISMISSED: "cervicalpro_announcement_dismissed",
  THEME_MODE: "cervicalpro_theme_mode",
  COUNTDOWN_TIMER_END: "cervicalpro_countdown_timer_end",
  EXIT_INTENT_SHOWN: "cervicalpro_exit_intent_shown",
} as const;

// Product Sorting Options
export const SORT_OPTIONS = [
  { label: "Featured", value: "featured" },
  { label: "Price: Low to High", value: "price_asc" },
  { label: "Price: High to Low", value: "price_desc" },
  { label: "Highest Rated", value: "rating_desc" },
  { label: "Newest Arrivals", value: "newest" },
  { label: "Best Selling", value: "best_selling" },
] as const;

export type SortOptionValue = (typeof SORT_OPTIONS)[number]["value"];

// Order & Payment Lifecycle Statuses
export const ORDER_STATUS = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  PROCESSING: "processing",
  SHIPPED: "shipped",
  OUT_FOR_DELIVERY: "out_for_delivery",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
  REFUNDED: "refunded",
} as const;

export type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS];

export const PAYMENT_STATUS = {
  PENDING: "pending",
  PAID: "paid",
  FAILED: "failed",
  REFUNDED: "refunded",
  PARTIALLY_REFUNDED: "partially_refunded",
} as const;

export type PaymentStatus = (typeof PAYMENT_STATUS)[keyof typeof PAYMENT_STATUS];

export const PAYMENT_METHOD = {
  RAZORPAY: "razorpay",
  STRIPE: "stripe",
  CASHFREE: "cashfree",
  COD: "cod",
} as const;

export type PaymentMethod = (typeof PAYMENT_METHOD)[keyof typeof PAYMENT_METHOD];

// User Roles & Access Control
export const USER_ROLES = {
  CUSTOMER: "customer",
  ADMIN: "admin",
  MANAGER: "manager",
  SUPPORT: "support",
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

// Conversion Rate Optimization (CRO) Configuration
export const CRO_CONFIG = {
  COUNTDOWN_TIMER_MINUTES: 15,
  FREE_SHIPPING_THRESHOLD: 999,
  LOW_STOCK_THRESHOLD: 8,
  LIVE_VIEWER_MIN: 14,
  LIVE_VIEWER_MAX: 48,
  RECENT_PURCHASE_INTERVAL_MS: 12000,
  CART_RESERVATION_MINUTES: 10,
} as const;

// Customer Support & Contact Info
export const SUPPORT_INFO = {
  email: "support@cervicalpro.com",
  phone: "+91 98765 43210",
  whatsapp: "+91 98765 43210",
  whatsappUrl: "https://wa.me/919876543210",
  hours: "Mon - Sat: 9:00 AM - 7:00 PM IST",
  address: "Netrava Wellness Labs Pvt. Ltd., Mumbai, Maharashtra 400001, India",
} as const;

// Social Media Links
export const SOCIAL_LINKS = {
  instagram: "https://instagram.com/cervicalpro",
  facebook: "https://facebook.com/cervicalpro",
  youtube: "https://youtube.com/@cervicalpro",
  twitter: "https://twitter.com/cervicalpro",
} as const;

// Global Route Paths
export const ROUTES = {
  HOME: "/",
  PRODUCTS: "/products",
  PRODUCT_DETAIL: (slug: string) => `/products/${slug}`,
  CATEGORY: (slug: string) => `/category/${slug}`,
  SEARCH: "/search",
  CART: "/cart",
  CHECKOUT: "/checkout",
  ORDER_CONFIRMATION: "/order-confirmation",
  TRACK_ORDER: "/track",
  ABOUT: "/about",
  CONTACT: "/contact",
  FAQ: "/faq",
  SHIPPING_POLICY: "/shipping-policy",
  REFUND_POLICY: "/refund-policy",
  PRIVACY_POLICY: "/privacy-policy",
  TERMS: "/terms",

  // Auth Routes
  AUTH: {
    LOGIN: "/auth/login",
    REGISTER: "/auth/register",
    FORGOT_PASSWORD: "/auth/forgot-password",
    RESET_PASSWORD: "/auth/reset-password",
  },

  // Account Routes
  ACCOUNT: {
    ROOT: "/account",
    ORDERS: "/account/orders",
    ORDER_DETAIL: (id: string) => `/account/orders/${id}`,
    ADDRESSES: "/account/addresses",
    PROFILE: "/account/profile",
    WISHLIST: "/account/wishlist",
  },

  // Admin Routes
  ADMIN: {
    ROOT: "/admin",
    DASHBOARD: "/admin/dashboard",
    PRODUCTS: "/admin/products",
    PRODUCT_NEW: "/admin/products/new",
    PRODUCT_EDIT: (id: string) => `/admin/products/${id}/edit`,
    CATEGORIES: "/admin/categories",
    ORDERS: "/admin/orders",
    ORDER_DETAIL: (id: string) => `/admin/orders/${id}`,
    CUSTOMERS: "/admin/customers",
    CUSTOMER_DETAIL: (id: string) => `/admin/customers/${id}`,
    REVIEWS: "/admin/reviews",
    COUPONS: "/admin/coupons",
    PAGES: "/admin/pages",
    SETTINGS: "/admin/settings",
  },
} as const;
