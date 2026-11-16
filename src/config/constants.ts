/**
 * FALLBACK CONSTANTS
 * These are used ONLY when Supabase store_settings are unavailable.
 * All storefront content should be managed through the Admin Dashboard.
 * Do NOT add new hardcoded values here — add them to the seed.sql instead.
 */

// Application Branding & Metadata
export const DEFAULT_APP_NAME = "Cervical Pro";
export const DEFAULT_APP_SHORT_NAME = "CervicalPro";
export const DEFAULT_APP_TAGLINE = "Multi-Product D2C Orthopedic Wellness Platform";
export const DEFAULT_APP_DESCRIPTION =
  "Relieve neck pain, restore posture, and live comfortably with clinically engineered cervical and orthopedic wellness solutions.";
export const DEFAULT_APP_URL = import.meta.env.VITE_APP_URL || "https://cervicalpro.com";

// Currency & Locale
export const DEFAULT_CURRENCY = {
  symbol: "₹",
  code: "INR",
  name: "Indian Rupee",
  locale: "en-IN",
} as const;

// Pagination
export const DEFAULT_ITEMS_PER_PAGE = 12;
export const DEFAULT_ADMIN_ITEMS_PER_PAGE = 20;
export const DEFAULT_REVIEWS_PER_PAGE = 6;
export const DEFAULT_SEARCH_RESULTS_PER_PAGE = 12;

// Local Storage Keys
export const DEFAULT_STORAGE_KEYS = {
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
export const DEFAULT_SORT_OPTIONS = [
  { label: "Featured", value: "featured" },
  { label: "Price: Low to High", value: "price_asc" },
  { label: "Price: High to Low", value: "price_desc" },
  { label: "Highest Rated", value: "rating_desc" },
  { label: "Newest Arrivals", value: "newest" },
  { label: "Best Selling", value: "best_selling" },
] as const;

export type SortOptionValue = (typeof DEFAULT_SORT_OPTIONS)[number]["value"];

// Order & Payment Lifecycle Statuses
export const DEFAULT_ORDER_STATUS = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  PROCESSING: "processing",
  SHIPPED: "shipped",
  OUT_FOR_DELIVERY: "out_for_delivery",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
  REFUNDED: "refunded",
} as const;

export type OrderStatus = (typeof DEFAULT_ORDER_STATUS)[keyof typeof DEFAULT_ORDER_STATUS];

export const DEFAULT_PAYMENT_STATUS = {
  PENDING: "pending",
  PAID: "paid",
  FAILED: "failed",
  REFUNDED: "refunded",
  PARTIALLY_REFUNDED: "partially_refunded",
} as const;

export type PaymentStatus = (typeof DEFAULT_PAYMENT_STATUS)[keyof typeof DEFAULT_PAYMENT_STATUS];

export const DEFAULT_PAYMENT_METHOD = {
  RAZORPAY: "razorpay",
  STRIPE: "stripe",
  CASHFREE: "cashfree",
  COD: "cod",
} as const;

export type PaymentMethod = (typeof DEFAULT_PAYMENT_METHOD)[keyof typeof DEFAULT_PAYMENT_METHOD];

// User Roles & Access Control
export const DEFAULT_USER_ROLES = {
  CUSTOMER: "customer",
  ADMIN: "admin",
  MANAGER: "manager",
  SUPPORT: "support",
} as const;

export type UserRole = (typeof DEFAULT_USER_ROLES)[keyof typeof DEFAULT_USER_ROLES];

// Conversion Rate Optimization (CRO) Configuration
export const DEFAULT_CRO_CONFIG = {
  COUNTDOWN_TIMER_MINUTES: 15,
  FREE_SHIPPING_THRESHOLD: 999,
  LOW_STOCK_THRESHOLD: 8,
  LIVE_VIEWER_MIN: 14,
  LIVE_VIEWER_MAX: 48,
  RECENT_PURCHASE_INTERVAL_MS: 12000,
  CART_RESERVATION_MINUTES: 10,
} as const;

// Customer Support & Contact Info
export const DEFAULT_SUPPORT_INFO = {
  email: "support@cervicalpro.com",
  phone: "+91 98765 43210",
  whatsapp: "+91 98765 43210",
  whatsappUrl: "https://wa.me/919876543210",
  hours: "Mon - Sat: 9:00 AM - 7:00 PM IST",
  address: "Netrava Wellness Labs Pvt. Ltd., Mumbai, Maharashtra 400001, India",
} as const;

// Social Media Links
export const DEFAULT_SOCIAL_LINKS = {
  instagram: "https://instagram.com/cervicalpro",
  facebook: "https://facebook.com/cervicalpro",
  youtube: "https://youtube.com/@cervicalpro",
  twitter: "https://twitter.com/cervicalpro",
} as const;

// Navigation Links Fallback
export const DEFAULT_NAV_LINKS = [
  { id: "home", label: "Home", link: "/", type: "link" as const, children: [], highlight: false, order: 1 },
  { id: "shop", label: "Shop All", link: "/products", type: "link" as const, children: [], highlight: false, order: 2 },
  { id: "categories", label: "Categories", link: "/products", type: "megamenu" as const, children: [], highlight: false, order: 3 },
  { id: "about", label: "About Us", link: "/about", type: "link" as const, children: [], highlight: false, order: 4 },
  { id: "contact", label: "Contact", link: "/contact", type: "link" as const, children: [], highlight: false, order: 5 },
  { id: "track", label: "Track Order", link: "/track", type: "link" as const, children: [], highlight: true, order: 6 },
];

// Categories Fallback
export const DEFAULT_CATEGORIES = [
  {
    id: "cervical-devices",
    name: "Cervical Devices",
    slug: "cervical-devices",
    description: "Orthopedic neck stretchers, traction collars, and decompression devices engineered for instant pain relief.",
    image_url: "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158",
    sort_order: 1,
    is_active: true,
    product_count: 8,
    children: [
      { id: "c1", name: "Inflatable Traction", slug: "cervical-devices?type=inflatable" },
      { id: "c2", name: "Orthopedic Neck Pillows", slug: "cervical-devices?type=pillows" },
      { id: "c3", name: "Spine Alignment Supports", slug: "cervical-devices?type=supports" },
    ],
  },
  {
    id: "posture-correctors",
    name: "Posture Correctors",
    slug: "posture-correctors",
    description: "Upper back braces, clavicle supports, and posture aligners for desk workers.",
    image_url: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600&q=80",
    sort_order: 2,
    is_active: true,
    product_count: 6,
    children: [
      { id: "p1", name: "Upper Back Braces", slug: "posture-correctors?type=braces" },
      { id: "p2", name: "Thoracic Aligners", slug: "posture-correctors?type=aligners" },
      { id: "p3", name: "Magnetic Correctors", slug: "posture-correctors?type=magnetic" },
    ],
  },
  {
    id: "massage-tools",
    name: "Massage & Recovery",
    slug: "massage-tools",
    description: "Percussion massage guns, heated neck rollers, and trigger point relief nodes.",
    image_url: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?w=600&q=80",
    sort_order: 3,
    is_active: true,
    product_count: 5,
    children: [
      { id: "m1", name: "Percussion Massage Guns", slug: "massage-tools?type=guns" },
      { id: "m2", name: "Vibrating Neck Rollers", slug: "massage-tools?type=rollers" },
      { id: "m3", name: "Trigger Point Balls", slug: "massage-tools?type=balls" },
    ],
  },
  {
    id: "ergonomic-accessories",
    name: "Ergonomic Accessories",
    slug: "ergonomic-accessories",
    description: "Contoured memory foam support pillows and ergonomic desk accessories.",
    image_url: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&q=80",
    sort_order: 4,
    is_active: true,
    product_count: 7,
    children: [
      { id: "e1", name: "Memory Foam Lumbar Pads", slug: "ergonomic-accessories?type=lumbar" },
      { id: "e2", name: "Coccyx Seat Cushions", slug: "ergonomic-accessories?type=seat" },
      { id: "e3", name: "Adjustable Footrests", slug: "ergonomic-accessories?type=footrests" },
    ],
  },
  {
    id: "lumbar-supports",
    name: "Lumbar Supports",
    slug: "lumbar-supports",
    description: "Anatomical back cushions, waist supports, and spinal alignment pillows.",
    image_url: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&q=80",
    sort_order: 5,
    is_active: true,
    product_count: 4,
    children: [],
  },
];

// Features & Trust Highlights Fallback
export const DEFAULT_FEATURES = [
  {
    icon: "truck",
    title: "Free Express Shipping",
    subtitle: "On all orders over ₹999",
    text: "Free Pan-India Delivery",
  },
  {
    icon: "shield-check",
    title: "Clinical Guarantee",
    subtitle: "Doctor tested & certified",
    text: "Doctor Recommended",
  },
  {
    icon: "rotate-ccw",
    title: "30-Day Easy Returns",
    subtitle: "100% money-back policy",
    text: "30-Day Risk-Free Trial",
  },
  {
    icon: "check-circle-2",
    title: "Secure Payments",
    subtitle: "UPI, Cards, NetBanking, COD",
    text: "100% Secure Checkout",
  },
];

export const DEFAULT_TRUST_ITEMS = DEFAULT_FEATURES;

// Footer Fallback Structure
export const DEFAULT_FOOTER_COLUMNS = [
  {
    title: "Quick Links",
    links: [
      { label: "Home", url: "/", is_external: false },
      { label: "All Products", url: "/products", is_external: false },
      { label: "About Us", url: "/about", is_external: false },
      { label: "Contact Us", url: "/contact", is_external: false },
      { label: "Track Order", url: "/track", is_external: false },
    ],
  },
  {
    title: "Categories",
    links: [
      { label: "Cervical Devices", url: "/category/cervical-devices", is_external: false },
      { label: "Posture Correctors", url: "/category/posture-correctors", is_external: false },
      { label: "Massage & Recovery", url: "/category/massage-tools", is_external: false },
      { label: "Ergonomic Accessories", url: "/category/ergonomic-accessories", is_external: false },
      { label: "Lumbar Supports", url: "/category/lumbar-supports", is_external: false },
    ],
  },
  {
    title: "Policies & Support",
    links: [
      { label: "Shipping Policy", url: "/shipping-policy", is_external: false },
      { label: "Refund & Return Policy", url: "/refund-policy", is_external: false },
      { label: "Privacy Policy", url: "/privacy-policy", is_external: false },
      { label: "Terms of Service", url: "/terms", is_external: false },
      { label: "About Our Brand", url: "/about", is_external: false },
    ],
  },
];

export const DEFAULT_PAYMENT_METHODS = ["visa", "mastercard", "upi", "cod", "rupay"];

// Global Route Paths
export const DEFAULT_ROUTES = {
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

// ─── BACKWARDS-COMPATIBILITY ALIASES (Tier 2 Fallback Bridge) ────────────────
export const APP_NAME = DEFAULT_APP_NAME;
export const APP_SHORT_NAME = DEFAULT_APP_SHORT_NAME;
export const APP_TAGLINE = DEFAULT_APP_TAGLINE;
export const APP_DESCRIPTION = DEFAULT_APP_DESCRIPTION;
export const APP_URL = DEFAULT_APP_URL;
export const CURRENCY = DEFAULT_CURRENCY;
export const ITEMS_PER_PAGE = DEFAULT_ITEMS_PER_PAGE;
export const ADMIN_ITEMS_PER_PAGE = DEFAULT_ADMIN_ITEMS_PER_PAGE;
export const REVIEWS_PER_PAGE = DEFAULT_REVIEWS_PER_PAGE;
export const SEARCH_RESULTS_PER_PAGE = DEFAULT_SEARCH_RESULTS_PER_PAGE;
export const STORAGE_KEYS = DEFAULT_STORAGE_KEYS;
export const SORT_OPTIONS = DEFAULT_SORT_OPTIONS;
export const ORDER_STATUS = DEFAULT_ORDER_STATUS;
export const PAYMENT_STATUS = DEFAULT_PAYMENT_STATUS;
export const PAYMENT_METHOD = DEFAULT_PAYMENT_METHOD;
export const USER_ROLES = DEFAULT_USER_ROLES;
export const CRO_CONFIG = DEFAULT_CRO_CONFIG;
export const SUPPORT_INFO = DEFAULT_SUPPORT_INFO;
export const SOCIAL_LINKS = DEFAULT_SOCIAL_LINKS;
export const ROUTES = DEFAULT_ROUTES;
