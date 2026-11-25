/**
 * FALLBACK CONSTANTS
 * These are used ONLY when Supabase store_settings are unavailable.
 * All storefront content should be managed through the Admin Dashboard.
 * Do NOT add new hardcoded values here — add them to the seed.sql instead.
 */

// Application Branding & Metadata
export const DEFAULT_APP_NAME = "InkFold";
export const DEFAULT_APP_SHORT_NAME = "InkFold";
export const DEFAULT_APP_TAGLINE = "by Netrava • Everything your desk dreams of.";
export const DEFAULT_APP_DESCRIPTION =
  "by Netrava • Stock your desk. Feed your ideas. Thoughtfully designed stationery, fountain pens, notebooks, and desk essentials with free shipping across India.";
export const DEFAULT_APP_URL = import.meta.env.VITE_APP_URL || "https://netrava.com";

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
  email: "support@netrava.com",
  phone: "+91 98765 43210",
  whatsapp: "+91 98765 43210",
  whatsappUrl: "https://wa.me/919876543210",
  hours: "Mon - Sat: 9:00 AM - 7:00 PM IST",
  address: "Netrava Stationery Labs, Mumbai, Maharashtra 400001, India",
} as const;

// Social Media Links
export const DEFAULT_SOCIAL_LINKS = {
  instagram: "https://instagram.com/netrava",
  facebook: "https://facebook.com/netrava",
  youtube: "https://youtube.com/@netrava",
  twitter: "https://twitter.com/netrava",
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
    id: "pens-writing",
    name: "Pens & Writing",
    slug: "pens-writing",
    description: "Gel pens, fountain pens, fineliners, and archival inks for smooth everyday writing.",
    image_url: "https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=600&q=80",
    sort_order: 1,
    is_active: true,
    product_count: 24,
    children: [
      { id: "c1", name: "Gel Pens", slug: "pens-writing?type=gel-pens" },
      { id: "c2", name: "Fountain Pens", slug: "pens-writing?type=fountain-pens" },
      { id: "c3", name: "Fineliners & Markers", slug: "pens-writing?type=markers" },
      { id: "c4", name: "Refills & Ink", slug: "pens-writing?type=refills-ink" },
    ],
  },
  {
    id: "notebooks-journals",
    name: "Notebooks & Journals",
    slug: "notebooks-journals",
    description: "160 GSM paper journals, dotted bullet notebooks, and daily planners with zero bleed-through.",
    image_url: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&q=80",
    sort_order: 2,
    is_active: true,
    product_count: 32,
    children: [
      { id: "p1", name: "Dotted Journals", slug: "notebooks-journals?type=dotted-bullet" },
      { id: "p2", name: "Ruled Notebooks", slug: "notebooks-journals?type=ruled-notebooks" },
      { id: "p3", name: "Planners & Diaries", slug: "notebooks-journals?type=planners-diaries" },
      { id: "p4", name: "Hardcover Journals", slug: "notebooks-journals?type=hardcover-journals" },
    ],
  },
  {
    id: "art-craft",
    name: "Art & Craft",
    slug: "art-craft",
    description: "Watercolor pads, brush pens, sketchbooks, and creative art supplies for all skill levels.",
    image_url: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=600&q=80",
    sort_order: 3,
    is_active: true,
    product_count: 18,
    children: [
      { id: "m1", name: "Sketchbooks", slug: "art-craft?type=sketchbooks" },
      { id: "m2", name: "Watercolors", slug: "art-craft?type=watercolors" },
      { id: "m3", name: "Brush Pens", slug: "art-craft?type=brush-pens" },
    ],
  },
  {
    id: "paper-pads",
    name: "Paper & Pads",
    slug: "paper-pads",
    description: "Sticky notes, desk memos, refillable loose-leaf paper, and index cards.",
    image_url: "https://images.unsplash.com/photo-1586075010923-2dd4570fb338?w=600&q=80",
    sort_order: 4,
    is_active: true,
    product_count: 15,
    children: [
      { id: "e1", name: "Sticky Notes", slug: "paper-pads?type=sticky-notes" },
      { id: "e2", name: "Desk Notepads", slug: "paper-pads?type=notepads" },
      { id: "e3", name: "Index Cards", slug: "paper-pads?type=index-cards" },
    ],
  },
  {
    id: "desk-organization",
    name: "Desk Organization",
    slug: "desk-organization",
    description: "Pen stands, desk mats, document trays, and cable organizers for a clutter-free desk.",
    image_url: "https://images.unsplash.com/photo-1507842229451-7f01be44c067?w=600&q=80",
    sort_order: 5,
    is_active: true,
    product_count: 14,
    children: [
      { id: "d1", name: "Pen Holders", slug: "desk-organization?type=pen-stands" },
      { id: "d2", name: "Desk Mats", slug: "desk-organization?type=desk-mats" },
      { id: "d3", name: "Document Trays", slug: "desk-organization?type=document-trays" },
    ],
  },
];

// Features & Trust Highlights Fallback
export const DEFAULT_FEATURES = [
  {
    icon: "truck",
    title: "Free Express Shipping",
    subtitle: "On all orders over ₹499",
    text: "Free Pan-India Delivery",
  },
  {
    icon: "shield-check",
    title: "100% Genuine Stationery",
    subtitle: "Premium quality guaranteed",
    text: "Zero Bleed-Through",
  },
  {
    icon: "rotate-ccw",
    title: "7-Day Easy Returns",
    subtitle: "Hassle-free replacement",
    text: "7-Day Return Policy",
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
      { label: "Pens & Writing", url: "/category/pens-writing", is_external: false },
      { label: "Notebooks & Journals", url: "/category/notebooks-journals", is_external: false },
      { label: "Art & Craft", url: "/category/art-craft", is_external: false },
      { label: "Paper & Pads", url: "/category/paper-pads", is_external: false },
      { label: "Desk Organization", url: "/category/desk-organization", is_external: false },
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
