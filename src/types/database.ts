/**
 * Cervical Pro v2.0 - Supabase Database Types
 * Generated and strictly typed according to PRD v2.0 Section 7 (Database Schema).
 */

import type {
  GstSettings,
  GstInvoice,
  GstInvoiceItem,
  GstCreditNote,
  GstException,
  GstReportView,
  GstAuditLog,
  TaxModel,
  SupplyType,
  InvoiceStatus,
  CreditNoteStatus,
  CreditNoteReason,
  InvoiceTrigger,
  PlaceOfSupplySource,
  RoundingMode,
} from "./gst";

export * from "./gst";

import type {
  RtoRiskProfile,
  PincodeRtoData,
  ProductRtoSettings,
  RtoVerification,
  NdrEvent,
  RtoAnalyticsDaily,
  RtoRiskTier,
  PincodeZone,
  PincodeRiskLevel,
  RtoVerificationType,
  RtoVerificationStatus,
} from "./rto";

export * from "./rto";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "customer" | "admin" | "manager" | "support";

export type OrderStatus =
  | "pending"
  | "pending_verification"
  | "confirmed"
  | "processing"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | "refunded"
  | "rto";

export type PaymentStatus =
  | "pending"
  | "paid"
  | "partial"
  | "failed"
  | "refunded"
  | "partially_refunded";

export type PaymentMethod = "razorpay" | "stripe" | "cashfree" | "cod";

export type CouponType = "percentage" | "fixed_amount";

export type CouponAppliesTo = "all" | "category" | "product";

// ─── 1. Category ───────────────────────────────────────────
export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  parent_id: string | null;
  sort_order: number;
  is_active: boolean;
  meta_title: string | null;
  meta_description: string | null;
  created_at: string;
  updated_at: string;
}

// ─── 2. Product ────────────────────────────────────────────
export interface Product {
  id: string;
  name: string;
  slug: string;
  short_description: string | null;
  description: string; // HTML content
  category_id: string | null;
  base_price: number;
  compare_at_price: number | null;
  cost_price: number | null;
  sku: string | null;
  barcode: string | null;
  stock_quantity: number;
  low_stock_threshold: number;
  weight_grams: number | null;
  is_active: boolean;
  is_featured: boolean;
  is_taxable: boolean;
  tax_rate: number;
  hsn_code?: string | null;
  gst_rate?: number | null;
  cess_rate?: number | null;
  tags: string[];
  meta_title: string | null;
  meta_description: string | null;
  shopify_product_id: string | null;
  sales_count: number;
  avg_rating: number;
  review_count: number;
  description_tabs?: any;
  highlights?: string[] | null;
  created_at: string;
  updated_at: string;
}

// ─── 3. Product Variant ────────────────────────────────────
export interface ProductVariant {
  id: string;
  product_id: string;
  name: string; // e.g. "Blue / L"
  sku: string | null;
  price: number;
  compare_at_price: number | null;
  stock_quantity: number;
  options: Record<string, string>; // e.g. { "color": "Blue", "size": "L" }
  shopify_variant_id: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

// ─── 4. Product Image ──────────────────────────────────────
export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  alt_text: string | null;
  sort_order: number;
  is_primary: boolean;
  created_at: string;
}

// ─── 5. Bundle Config ──────────────────────────────────────
export interface BundleConfig {
  id: string;
  product_id: string;
  name: string; // e.g. "2-Pack"
  quantity: number;
  price: number;
  compare_at_price: number | null;
  badge: string | null; // e.g. "Popular", "Best Value"
  discount_code: string | null;
  is_default: boolean;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

// ─── 6. Profile (extends auth.users) ────────────────────────
export interface Profile {
  id: string; // = auth.users.id
  email?: string | null;
  full_name: string | null;
  phone: string | null;
  phone_verified?: boolean;
  auth_provider?: "phone" | "google" | "both";
  phone_linked_at?: string | null;
  google_email?: string | null;
  google_avatar_url?: string | null;
  last_login_at?: string | null;
  login_count?: number;
  avatar_url: string | null;
  admin_notes?: string | null;
  whatsapp_opt_in?: boolean;
  whatsapp_opted_out_at?: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

// ─── 6b. OTP Audit Log ─────────────────────────────────────
export interface OtpAuditLog {
  id: string;
  phone: string;
  otp_type: "signup" | "login" | "phone_link" | "checkout" | "password_reset";
  status: "sent" | "verified" | "failed" | "expired" | "rate_limited";
  ip_address: string | null;
  user_agent: string | null;
  attempt_count: number;
  created_at: string;
}

// ─── 7. Address ────────────────────────────────────────────
export interface Address {
  id: string;
  user_id: string;
  label: string | null; // e.g. "Home", "Work"
  full_name: string;
  phone: string;
  address_line_1: string;
  address_line_2: string | null;
  city: string;
  state: string;
  pin_code: string;
  country: string;
  is_default: boolean;
  created_at: string;
}

// ─── 8. Order ──────────────────────────────────────────────
export interface OrderAddressJson {
  full_name: string;
  phone: string;
  email?: string;
  address_line_1: string;
  address_line_2?: string | null;
  city: string;
  state: string;
  pin_code: string;
  country: string;
}

export interface Order {
  id: string;
  user_id: string | null; // nullable for guest checkout
  order_number: string; // e.g. "ORD-12345"
  email: string;
  customer_name?: string | null;
  customer_email?: string | null;
  phone: string;
  whatsapp_opt_in?: boolean;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod;
  payment_id: string | null;
  subtotal: number;
  discount_amount: number;
  shipping_amount: number;
  tax_amount: number;
  total: number;
  total_paise?: number | null;
  currency: string; // 'INR'
  coupon_code: string | null;
  shipping_address: OrderAddressJson;
  billing_address: OrderAddressJson | null;
  tracking_number: string | null;
  tracking_url: string | null;
  carrier: string | null;
  courier?: string | null;
  notes: string | null;
  shopify_order_id: string | null;
  gst_invoice_id?: string | null;
  place_of_supply_code?: string | null;
  buyer_gstin?: string | null;
  risk_score?: number | null;
  risk_tier?: string | null;
  order_source?: "checkout" | "admin";
  created_at: string;
  updated_at: string;
}

export type AbandonedCartStatus =
  | "checkout_started"
  | "payment_initiated"
  | "payment_cancelled"
  | "payment_failed"
  | "recovered"
  | "expired";

export interface AbandonedCartItem {
  product_id?: string | null;
  variant_id?: string | null;
  product_name: string;
  variant_name?: string | null;
  sku?: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  image_url?: string | null;
}

export interface AbandonedCart {
  id: string;
  session_token: string;
  user_id: string | null;
  email: string;
  customer_email?: string | null;
  phone: string;
  customer_name: string | null;
  phone_verified: boolean;
  whatsapp_opt_in?: boolean;
  checkout_url?: string | null;
  abandoned_notified_at?: string | null;
  payment_method: PaymentMethod;
  provider_order_id: string | null;
  status: AbandonedCartStatus;
  failure_reason: string | null;
  items: AbandonedCartItem[];
  subtotal: number;
  discount_amount: number;
  shipping_amount: number;
  tax_amount: number;
  total: number;
  total_paise?: number | null;
  currency: string;
  coupon_code: string | null;
  shipping_address: OrderAddressJson;
  billing_address: OrderAddressJson | null;
  notes: string | null;
  recovered_order_id: string | null;
  recovery_email_sent_at: string | null;
  recovery_whatsapp_sent_at: string | null;
  recovery_attempts: number;
  abandoned_at: string;
  created_at: string;
  updated_at: string;
}

// ─── 9. Order Item ─────────────────────────────────────────
export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name: string; // snapshot
  variant_name: string | null; // snapshot
  sku: string | null; // snapshot
  quantity: number;
  unit_price: number;
  total_price: number;
  image_url: string | null; // snapshot
  created_at: string;
}

// ─── 10. Review ────────────────────────────────────────────
export interface Review {
  id: string;
  user_id: string | null;
  product_id: string;
  order_id: string | null; // optional, for verified purchase badge
  rating: number; // 1 to 5
  title: string | null;
  body: string;
  images: string[];
  is_verified: boolean;
  is_approved: boolean; // admin moderation
  helpful_count: number;
  reviewer_name: string;
  reviewer_location: string | null;
  created_at: string;
}

// ─── 11. Wishlist ──────────────────────────────────────────
export interface Wishlist {
  id: string;
  user_id: string;
  product_id: string;
  created_at: string;
}

// ─── 12. Coupon ────────────────────────────────────────────
export interface Coupon {
  id: string;
  code: string; // unique
  type: CouponType;
  value: number;
  min_order_amount: number;
  max_uses: number | null;
  used_count: number;
  starts_at: string | null;
  expires_at: string | null;
  is_active: boolean;
  applies_to: CouponAppliesTo;
  target_ids: string[]; // category or product UUIDs
  created_at: string;
}

// ─── 13. Store Settings ────────────────────────────────────
export type StoreSettings<T = Json> = {
  id: string;
  key: string;
  value: T;
  updated_at: string;
};

// ─── 14. Page / CMS Pages System (PRD Section 14) ──────────
export type PageStatus = "draft" | "published" | "archived";
export type PageTemplate = "default" | "policy" | "landing" | "faq" | string;

export interface Page {
  id: string;
  slug: string;
  title: string;
  content: string; // HTML or Markdown
  body?: string; // backwards compatibility alias for content
  excerpt?: string | null;
  featured_image_url?: string | null;
  status: PageStatus;
  is_published?: boolean; // helper boolean (status === 'published')
  seo_title?: string | null;
  meta_title?: string | null; // compat
  seo_description?: string | null;
  meta_description?: string | null; // compat
  seo_keywords?: string[] | null;
  og_image_url?: string | null;
  canonical_url?: string | null;
  no_index?: boolean;
  template: PageTemplate;
  show_in_navigation?: boolean;
  navigation_label?: string | null;
  navigation_order?: number;
  created_at?: string;
  updated_at: string;
  published_at?: string | null;
  category?: string | null;
  updated_by?: string | null;
}

// Backwards-compatible alias for PageContent
export type PageContent = Page;

// ─── 15. Product FAQ ───────────────────────────────────────
export interface ProductFaq {
  id: string;
  product_id: string;
  question: string;
  answer: string;
  sort_order: number;
  created_at: string;
}

// ─── 16. Media File (PRD Media Library) ───────────────────
export interface MediaFile {
  id: string;
  name: string;
  file_name: string;
  url: string;
  storage_path?: string | null;
  storage_bucket?: string | null;
  file_type: "image" | "video" | "document" | "audio" | "other";
  mime_type: string;
  file_size: number;
  width?: number | null;
  height?: number | null;
  duration?: number | null;
  folder: string;
  alt_text?: string | null;
  caption?: string | null;
  tags?: string[];
  source: string;
  product_id?: string | null;
  created_at: string;
  updated_at: string;
}

// ─── Supabase Database Type Definitions ────────────────────
type TableRow<T> = { [K in keyof T]: T[K] };

export type Database = {
  public: {
    Tables: {
      categories: {
        Row: TableRow<Category>;
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          image_url?: string | null;
          parent_id?: string | null;
          sort_order?: number;
          is_active?: boolean;
          meta_title?: string | null;
          meta_description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          image_url?: string | null;
          parent_id?: string | null;
          sort_order?: number;
          is_active?: boolean;
          meta_title?: string | null;
          meta_description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: TableRow<Product>;
        Insert: {
          id?: string;
          name: string;
          slug: string;
          short_description?: string | null;
          description?: string;
          category_id?: string | null;
          base_price: number;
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
          hsn_code?: string | null;
          gst_rate?: number | null;
          cess_rate?: number | null;
          tags?: string[];
          meta_title?: string | null;
          meta_description?: string | null;
          shopify_product_id?: string | null;
          sales_count?: number;
          avg_rating?: number;
          review_count?: number;
          description_tabs?: any;
          highlights?: string[] | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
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
          hsn_code?: string | null;
          gst_rate?: number | null;
          cess_rate?: number | null;
          tags?: string[];
          meta_title?: string | null;
          meta_description?: string | null;
          shopify_product_id?: string | null;
          sales_count?: number;
          avg_rating?: number;
          review_count?: number;
          description_tabs?: any;
          highlights?: string[] | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      product_variants: {
        Row: TableRow<ProductVariant>;
        Insert: {
          id?: string;
          product_id: string;
          name: string;
          sku?: string | null;
          price: number;
          compare_at_price?: number | null;
          stock_quantity?: number;
          options?: Record<string, string>;
          shopify_variant_id?: string | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          name?: string;
          sku?: string | null;
          price?: number;
          compare_at_price?: number | null;
          stock_quantity?: number;
          options?: Record<string, string>;
          shopify_variant_id?: string | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      product_images: {
        Row: TableRow<ProductImage>;
        Insert: {
          id?: string;
          product_id: string;
          url: string;
          alt_text?: string | null;
          sort_order?: number;
          is_primary?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          url?: string;
          alt_text?: string | null;
          sort_order?: number;
          is_primary?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      bundle_configs: {
        Row: TableRow<BundleConfig>;
        Insert: {
          id?: string;
          product_id: string;
          name: string;
          quantity?: number;
          price: number;
          compare_at_price?: number | null;
          badge?: string | null;
          discount_code?: string | null;
          is_default?: boolean;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          name?: string;
          quantity?: number;
          price?: number;
          compare_at_price?: number | null;
          badge?: string | null;
          discount_code?: string | null;
          is_default?: boolean;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: TableRow<Profile>;
        Insert: {
          id: string;
          email?: string | null;
          full_name?: string | null;
          phone?: string | null;
          phone_verified?: boolean;
          auth_provider?: "phone" | "google" | "both";
          phone_linked_at?: string | null;
          google_email?: string | null;
          google_avatar_url?: string | null;
          last_login_at?: string | null;
          login_count?: number;
          avatar_url?: string | null;
          admin_notes?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string | null;
          full_name?: string | null;
          phone?: string | null;
          phone_verified?: boolean;
          auth_provider?: "phone" | "google" | "both";
          phone_linked_at?: string | null;
          google_email?: string | null;
          google_avatar_url?: string | null;
          last_login_at?: string | null;
          login_count?: number;
          avatar_url?: string | null;
          admin_notes?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      otp_audit_log: {
        Row: TableRow<OtpAuditLog>;
        Insert: {
          id?: string;
          phone: string;
          otp_type: "signup" | "login" | "phone_link" | "checkout" | "password_reset";
          status: "sent" | "verified" | "failed" | "expired" | "rate_limited";
          ip_address?: string | null;
          user_agent?: string | null;
          attempt_count?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          phone?: string;
          otp_type?: "signup" | "login" | "phone_link" | "checkout" | "password_reset";
          status?: "sent" | "verified" | "failed" | "expired" | "rate_limited";
          ip_address?: string | null;
          user_agent?: string | null;
          attempt_count?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      addresses: {
        Row: TableRow<Address>;
        Insert: {
          id?: string;
          user_id: string;
          label?: string | null;
          full_name: string;
          phone: string;
          address_line_1: string;
          address_line_2?: string | null;
          city: string;
          state: string;
          pin_code: string;
          country?: string;
          is_default?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          label?: string | null;
          full_name?: string;
          phone?: string;
          address_line_1?: string;
          address_line_2?: string | null;
          city?: string;
          state?: string;
          pin_code?: string;
          country?: string;
          is_default?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: TableRow<Order>;
        Insert: {
          id?: string;
          user_id?: string | null;
          order_number?: string;
          email: string;
          customer_name?: string | null;
          customer_email?: string | null;
          phone: string;
          whatsapp_opt_in?: boolean;
          status?: OrderStatus;
          payment_status?: PaymentStatus;
          payment_method: PaymentMethod;
          payment_id?: string | null;
          subtotal: number;
          discount_amount?: number;
          shipping_amount?: number;
          tax_amount?: number;
          total: number;
          currency?: string;
          coupon_code?: string | null;
          shipping_address: OrderAddressJson;
          billing_address?: OrderAddressJson | null;
          tracking_number?: string | null;
          tracking_url?: string | null;
          carrier?: string | null;
          courier?: string | null;
          notes?: string | null;
          shopify_order_id?: string | null;
          gst_invoice_id?: string | null;
          place_of_supply_code?: string | null;
          buyer_gstin?: string | null;
          risk_score?: number | null;
          risk_tier?: string | null;
          order_source?: "checkout" | "admin";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          order_number?: string;
          email?: string;
          customer_name?: string | null;
          customer_email?: string | null;
          phone?: string;
          whatsapp_opt_in?: boolean;
          status?: OrderStatus;
          payment_status?: PaymentStatus;
          payment_method?: PaymentMethod;
          payment_id?: string | null;
          subtotal?: number;
          discount_amount?: number;
          shipping_amount?: number;
          tax_amount?: number;
          total?: number;
          currency?: string;
          coupon_code?: string | null;
          shipping_address?: OrderAddressJson;
          billing_address?: OrderAddressJson | null;
          tracking_number?: string | null;
          tracking_url?: string | null;
          carrier?: string | null;
          courier?: string | null;
          notes?: string | null;
          shopify_order_id?: string | null;
          gst_invoice_id?: string | null;
          place_of_supply_code?: string | null;
          buyer_gstin?: string | null;
          risk_score?: number | null;
          risk_tier?: string | null;
          order_source?: "checkout" | "admin";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      abandoned_carts: {
        Row: TableRow<AbandonedCart>;
        Insert: {
          id?: string;
          session_token: string;
          user_id?: string | null;
          email: string;
          customer_email?: string | null;
          phone: string;
          customer_name?: string | null;
          phone_verified?: boolean;
          whatsapp_opt_in?: boolean;
          checkout_url?: string | null;
          abandoned_notified_at?: string | null;
          payment_method?: PaymentMethod;
          provider_order_id?: string | null;
          status?: AbandonedCartStatus;
          failure_reason?: string | null;
          items?: AbandonedCartItem[];
          subtotal?: number;
          discount_amount?: number;
          shipping_amount?: number;
          tax_amount?: number;
          total?: number;
          currency?: string;
          coupon_code?: string | null;
          shipping_address?: OrderAddressJson;
          billing_address?: OrderAddressJson | null;
          notes?: string | null;
          recovered_order_id?: string | null;
          recovery_email_sent_at?: string | null;
          recovery_whatsapp_sent_at?: string | null;
          recovery_attempts?: number;
          abandoned_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          session_token?: string;
          user_id?: string | null;
          email?: string;
          customer_email?: string | null;
          phone?: string;
          customer_name?: string | null;
          phone_verified?: boolean;
          whatsapp_opt_in?: boolean;
          checkout_url?: string | null;
          abandoned_notified_at?: string | null;
          payment_method?: PaymentMethod;
          provider_order_id?: string | null;
          status?: AbandonedCartStatus;
          failure_reason?: string | null;
          items?: AbandonedCartItem[];
          subtotal?: number;
          discount_amount?: number;
          shipping_amount?: number;
          tax_amount?: number;
          total?: number;
          currency?: string;
          coupon_code?: string | null;
          shipping_address?: OrderAddressJson;
          billing_address?: OrderAddressJson | null;
          notes?: string | null;
          recovered_order_id?: string | null;
          recovery_email_sent_at?: string | null;
          recovery_whatsapp_sent_at?: string | null;
          recovery_attempts?: number;
          abandoned_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      order_items: {
        Row: TableRow<OrderItem>;
        Insert: {
          id?: string;
          order_id: string;
          product_id?: string | null;
          variant_id?: string | null;
          product_name: string;
          variant_name?: string | null;
          sku?: string | null;
          quantity?: number;
          unit_price: number;
          total_price: number;
          image_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          product_id?: string | null;
          variant_id?: string | null;
          product_name?: string;
          variant_name?: string | null;
          sku?: string | null;
          quantity?: number;
          unit_price?: number;
          total_price?: number;
          image_url?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      reviews: {
        Row: TableRow<Review>;
        Insert: {
          id?: string;
          user_id?: string | null;
          product_id: string;
          order_id?: string | null;
          rating: number;
          title?: string | null;
          body: string;
          images?: string[];
          is_verified?: boolean;
          is_approved?: boolean;
          helpful_count?: number;
          reviewer_name: string;
          reviewer_location?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          product_id?: string;
          order_id?: string | null;
          rating?: number;
          title?: string | null;
          body?: string;
          images?: string[];
          is_verified?: boolean;
          is_approved?: boolean;
          helpful_count?: number;
          reviewer_name?: string;
          reviewer_location?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      wishlists: {
        Row: TableRow<Wishlist>;
        Insert: {
          id?: string;
          user_id: string;
          product_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          product_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      coupons: {
        Row: TableRow<Coupon>;
        Insert: {
          id?: string;
          code: string;
          type: CouponType;
          value: number;
          min_order_amount?: number;
          max_uses?: number | null;
          used_count?: number;
          starts_at?: string | null;
          expires_at?: string | null;
          is_active?: boolean;
          applies_to?: CouponAppliesTo;
          target_ids?: string[];
          created_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          type?: CouponType;
          value?: number;
          min_order_amount?: number;
          max_uses?: number | null;
          used_count?: number;
          starts_at?: string | null;
          expires_at?: string | null;
          is_active?: boolean;
          applies_to?: CouponAppliesTo;
          target_ids?: string[];
          created_at?: string;
        };
        Relationships: [];
      };
      store_settings: {
        Row: StoreSettings;
        Insert: {
          id?: string;
          key: string;
          value?: Json;
          updated_at?: string;
        };
        Update: {
          id?: string;
          key?: string;
          value?: Json;
          updated_at?: string;
        };
        Relationships: [];
      };
      print_templates: {
        Row: {
          id: string;
          name: string;
          description: string;
          type: "invoice" | "shipping_label";
          html_content: string;
          css_content: string;
          default_page_size: string;
          is_default: boolean;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string;
          type: "invoice" | "shipping_label";
          html_content: string;
          css_content?: string;
          default_page_size?: string;
          is_default?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string;
          type?: "invoice" | "shipping_label";
          html_content?: string;
          css_content?: string;
          default_page_size?: string;
          is_default?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      pages: {
        Row: TableRow<Page>;
        Insert: {
          id?: string;
          title: string;
          slug: string;
          content?: string;
          body?: string;
          excerpt?: string | null;
          featured_image_url?: string | null;
          status?: PageStatus;
          seo_title?: string | null;
          seo_description?: string | null;
          seo_keywords?: string[] | null;
          og_image_url?: string | null;
          canonical_url?: string | null;
          no_index?: boolean;
          template?: PageTemplate;
          show_in_navigation?: boolean;
          navigation_label?: string | null;
          navigation_order?: number;
          created_at?: string;
          updated_at?: string;
          published_at?: string | null;
          category?: string | null;
          updated_by?: string | null;
        };
        Update: {
          id?: string;
          title?: string;
          slug?: string;
          content?: string;
          body?: string;
          excerpt?: string | null;
          featured_image_url?: string | null;
          status?: PageStatus;
          seo_title?: string | null;
          seo_description?: string | null;
          seo_keywords?: string[] | null;
          og_image_url?: string | null;
          canonical_url?: string | null;
          no_index?: boolean;
          template?: PageTemplate;
          show_in_navigation?: boolean;
          navigation_label?: string | null;
          navigation_order?: number;
          created_at?: string;
          updated_at?: string;
          published_at?: string | null;
          category?: string | null;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      page_content: {
        Row: TableRow<PageContent>;
        Insert: {
          id?: string;
          slug: string;
          title: string;
          body?: string;
          meta_title?: string | null;
          meta_description?: string | null;
          is_published?: boolean;
          category?: string | null;
          template?: string | null;
          excerpt?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          id?: string;
          slug?: string;
          title?: string;
          body?: string;
          meta_title?: string | null;
          meta_description?: string | null;
          is_published?: boolean;
          category?: string | null;
          template?: string | null;
          excerpt?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      product_faqs: {
        Row: TableRow<ProductFaq>;
        Insert: {
          id?: string;
          product_id: string;
          question: string;
          answer: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          question?: string;
          answer?: string;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      media_files: {
        Row: TableRow<MediaFile>;
        Insert: {
          id?: string;
          name: string;
          file_name: string;
          url: string;
          storage_path?: string | null;
          storage_bucket?: string | null;
          file_type?: "image" | "video" | "document" | "audio" | "other";
          mime_type?: string;
          file_size?: number;
          width?: number | null;
          height?: number | null;
          duration?: number | null;
          folder?: string;
          alt_text?: string | null;
          caption?: string | null;
          tags?: string[];
          source?: string;
          product_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          file_name?: string;
          url?: string;
          storage_path?: string | null;
          storage_bucket?: string | null;
          file_type?: "image" | "video" | "document" | "audio" | "other";
          mime_type?: string;
          file_size?: number;
          width?: number | null;
          height?: number | null;
          duration?: number | null;
          folder?: string;
          alt_text?: string | null;
          caption?: string | null;
          tags?: string[];
          source?: string;
          product_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      gst_settings: {
        Row: TableRow<GstSettings>;
        Insert: {
          id?: string;
          enabled?: boolean;
          gstin?: string | null;
          legal_name?: string | null;
          trade_name?: string | null;
          reg_address?: Json | null;
          state_code?: string | null;
          state_name?: string | null;
          tax_model?: TaxModel;
          default_gst_rate?: number;
          hsn_digits?: 4 | 6 | 8;
          shipping_taxable?: boolean;
          shipping_gst_rate?: number;
          rounding_mode?: RoundingMode;
          invoice_prefix?: string;
          cn_prefix?: string;
          fy_auto_reset?: boolean;
          current_fy?: string;
          invoice_counter?: number;
          cn_counter?: number;
          invoice_trigger?: InvoiceTrigger;
          place_of_supply_source?: PlaceOfSupplySource;
          collect_buyer_gstin?: boolean;
          footer_notes?: string | null;
          terms?: string | null;
          signature_url?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          enabled?: boolean;
          gstin?: string | null;
          legal_name?: string | null;
          trade_name?: string | null;
          reg_address?: Json | null;
          state_code?: string | null;
          state_name?: string | null;
          tax_model?: TaxModel;
          default_gst_rate?: number;
          hsn_digits?: 4 | 6 | 8;
          shipping_taxable?: boolean;
          shipping_gst_rate?: number;
          rounding_mode?: RoundingMode;
          invoice_prefix?: string;
          cn_prefix?: string;
          fy_auto_reset?: boolean;
          current_fy?: string;
          invoice_counter?: number;
          cn_counter?: number;
          invoice_trigger?: InvoiceTrigger;
          place_of_supply_source?: PlaceOfSupplySource;
          collect_buyer_gstin?: boolean;
          footer_notes?: string | null;
          terms?: string | null;
          signature_url?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      gst_invoices: {
        Row: TableRow<GstInvoice>;
        Insert: {
          id?: string;
          order_id: string;
          invoice_number: string;
          fy: string;
          invoice_date?: string;
          status?: InvoiceStatus;
          supply_type: SupplyType;
          place_of_supply_state?: string | null;
          place_of_supply_code?: string | null;
          seller_snapshot: Json;
          buyer_snapshot: Json;
          is_b2b?: boolean;
          taxable_value: number;
          cgst_amount?: number;
          sgst_amount?: number;
          igst_amount?: number;
          cess_amount?: number;
          total_tax: number;
          round_off?: number;
          invoice_total: number;
          payment_method?: string | null;
          notes?: string | null;
          irn?: string | null;
          irn_qr?: string | null;
          meta?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          invoice_number?: string;
          fy?: string;
          invoice_date?: string;
          status?: InvoiceStatus;
          supply_type?: SupplyType;
          place_of_supply_state?: string | null;
          place_of_supply_code?: string | null;
          seller_snapshot?: Json;
          buyer_snapshot?: Json;
          is_b2b?: boolean;
          taxable_value?: number;
          cgst_amount?: number;
          sgst_amount?: number;
          igst_amount?: number;
          cess_amount?: number;
          total_tax?: number;
          round_off?: number;
          invoice_total?: number;
          payment_method?: string | null;
          notes?: string | null;
          irn?: string | null;
          irn_qr?: string | null;
          meta?: Json | null;
          created_at?: string;
        };
        Relationships: [];
      };
      gst_invoice_items: {
        Row: TableRow<GstInvoiceItem>;
        Insert: {
          id?: string;
          invoice_id: string;
          line_no: number;
          product_id?: string | null;
          title: string;
          sku?: string | null;
          hsn_code?: string | null;
          qty: number;
          unit_price: number;
          discount?: number;
          taxable_value: number;
          gst_rate: number;
          cgst_rate?: number;
          cgst_amount?: number;
          sgst_rate?: number;
          sgst_amount?: number;
          igst_rate?: number;
          igst_amount?: number;
          line_total: number;
        };
        Update: {
          id?: string;
          invoice_id?: string;
          line_no?: number;
          product_id?: string | null;
          title?: string;
          sku?: string | null;
          hsn_code?: string | null;
          qty?: number;
          unit_price?: number;
          discount?: number;
          taxable_value?: number;
          gst_rate?: number;
          cgst_rate?: number;
          cgst_amount?: number;
          sgst_rate?: number;
          sgst_amount?: number;
          igst_rate?: number;
          igst_amount?: number;
          line_total?: number;
        };
        Relationships: [];
      };
      gst_credit_notes: {
        Row: TableRow<GstCreditNote>;
        Insert: {
          id?: string;
          cn_number: string;
          fy: string;
          invoice_id: string;
          order_id: string;
          reason: CreditNoteReason;
          taxable_value: number;
          cgst_amount?: number;
          sgst_amount?: number;
          igst_amount?: number;
          total: number;
          status?: CreditNoteStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          cn_number?: string;
          fy?: string;
          invoice_id?: string;
          order_id?: string;
          reason?: CreditNoteReason;
          taxable_value?: number;
          cgst_amount?: number;
          sgst_amount?: number;
          igst_amount?: number;
          total?: number;
          status?: CreditNoteStatus;
          created_at?: string;
        };
        Relationships: [];
      };
      gst_exceptions: {
        Row: TableRow<GstException>;
        Insert: {
          id?: string;
          order_id: string;
          reason_code: string;
          detail?: string | null;
          resolved?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          reason_code?: string;
          detail?: string | null;
          resolved?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      gst_report_views: {
        Row: TableRow<GstReportView>;
        Insert: {
          id?: string;
          name: string;
          owner_id?: string | null;
          is_store_default?: boolean;
          columns: Json;
          filters?: Json | null;
          sorts?: Json | null;
          custom_columns?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          owner_id?: string | null;
          is_store_default?: boolean;
          columns?: Json;
          filters?: Json | null;
          sorts?: Json | null;
          custom_columns?: Json | null;
          created_at?: string;
        };
        Relationships: [];
      };
      gst_audit_log: {
        Row: TableRow<GstAuditLog>;
        Insert: {
          id?: string;
          entity: string;
          entity_id?: string | null;
          action: string;
          actor_id?: string | null;
          before?: Json | null;
          after?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          entity?: string;
          entity_id?: string | null;
          action?: string;
          actor_id?: string | null;
          before?: Json | null;
          after?: Json | null;
          created_at?: string;
        };
        Relationships: [];
      };
      pincode_rto_data: {
        Row: PincodeRtoData;
        Insert: {
          id?: string;
          pincode: string;
          state?: string | null;
          city?: string | null;
          zone?: PincodeZone;
          is_cod_enabled?: boolean;
          is_serviceable?: boolean;
          total_deliveries?: number;
          rto_count?: number;
          rto_percentage?: number;
          avg_delivery_days?: number | null;
          carrier_performance?: Record<string, number>;
          risk_level?: PincodeRiskLevel;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          pincode?: string;
          state?: string | null;
          city?: string | null;
          zone?: PincodeZone;
          is_cod_enabled?: boolean;
          is_serviceable?: boolean;
          total_deliveries?: number;
          rto_count?: number;
          rto_percentage?: number;
          avg_delivery_days?: number | null;
          carrier_performance?: Record<string, number>;
          risk_level?: PincodeRiskLevel;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      rto_risk_profiles: {
        Row: RtoRiskProfile;
        Insert: {
          id?: string;
          phone: string;
          email?: string | null;
          risk_score?: number;
          total_orders?: number;
          successful_deliveries?: number;
          rto_count?: number;
          rto_percentage?: number;
          last_rto_date?: string | null;
          phone_age_days?: number;
          is_burner_phone?: boolean;
          risk_tier?: RtoRiskTier;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          phone?: string;
          email?: string | null;
          risk_score?: number;
          total_orders?: number;
          successful_deliveries?: number;
          rto_count?: number;
          rto_percentage?: number;
          last_rto_date?: string | null;
          phone_age_days?: number;
          is_burner_phone?: boolean;
          risk_tier?: RtoRiskTier;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      product_rto_settings: {
        Row: ProductRtoSettings;
        Insert: {
          id?: string;
          product_id: string;
          cod_enabled?: boolean;
          require_partial_deposit?: boolean;
          partial_deposit_amount?: number;
          max_cod_quantity?: number;
          risk_tier?: "low" | "medium" | "high";
          require_otp?: boolean;
          require_manual_approval?: boolean;
          prepaid_only_message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          cod_enabled?: boolean;
          require_partial_deposit?: boolean;
          partial_deposit_amount?: number;
          max_cod_quantity?: number;
          risk_tier?: "low" | "medium" | "high";
          require_otp?: boolean;
          require_manual_approval?: boolean;
          prepaid_only_message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      rto_verifications: {
        Row: RtoVerification;
        Insert: {
          id?: string;
          order_id?: string | null;
          phone: string;
          verification_type: RtoVerificationType;
          status?: RtoVerificationStatus;
          otp_code?: string | null;
          otp_expires_at?: string | null;
          response_data?: Record<string, unknown>;
          verified_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string | null;
          phone?: string;
          verification_type?: RtoVerificationType;
          status?: RtoVerificationStatus;
          otp_code?: string | null;
          otp_expires_at?: string | null;
          response_data?: Record<string, unknown>;
          verified_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      ndr_events: {
        Row: NdrEvent;
        Insert: {
          id?: string;
          order_id: string;
          shipment_id?: string | null;
          awb?: string | null;
          carrier?: string | null;
          attempt_number?: number;
          ndr_reason?: string | null;
          ndr_code?: string | null;
          action_taken?: string | null;
          customer_response?: string | null;
          rescheduled_date?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          shipment_id?: string | null;
          awb?: string | null;
          carrier?: string | null;
          attempt_number?: number;
          ndr_reason?: string | null;
          ndr_code?: string | null;
          action_taken?: string | null;
          customer_response?: string | null;
          rescheduled_date?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      rto_analytics_daily: {
        Row: RtoAnalyticsDaily;
        Insert: {
          id?: string;
          date: string;
          carrier?: string | null;
          product_id?: string | null;
          state?: string | null;
          payment_method?: string | null;
          risk_tier?: RtoRiskTier | null;
          total_shipments?: number;
          total_delivered?: number;
          total_rto?: number;
          rto_percentage?: number;
          rto_cost_estimated?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          date?: string;
          carrier?: string | null;
          product_id?: string | null;
          state?: string | null;
          payment_method?: string | null;
          risk_tier?: RtoRiskTier | null;
          total_shipments?: number;
          total_delivered?: number;
          total_rto?: number;
          rto_percentage?: number;
          rto_cost_estimated?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      netrava_webhook_deliveries: {
        Row: {
          id: string;
          event_id: string;
          event_type: string;
          entity_type: string;
          entity_id: string;
          status: "pending" | "sent" | "deduplicated" | "failed" | "skipped";
          http_status: number | null;
          attempts: number;
          last_error: string | null;
          response_json: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          event_id: string;
          event_type: string;
          entity_type: string;
          entity_id: string;
          status?: "pending" | "sent" | "deduplicated" | "failed" | "skipped";
          http_status?: number | null;
          attempts?: number;
          last_error?: string | null;
          response_json?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          event_id?: string;
          event_type?: string;
          entity_type?: string;
          entity_id?: string;
          status?: "pending" | "sent" | "deduplicated" | "failed" | "skipped";
          http_status?: number | null;
          attempts?: number;
          last_error?: string | null;
          response_json?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_order_tracking: {
        Args: {
          p_order_number: string;
          p_phone_or_email?: string | null;
        };
        Returns: {
          success: boolean;
          error?: string;
          order?: {
            id: string;
            order_number: string;
            status: string;
            payment_method: string;
            payment_status: string;
            subtotal: number;
            discount_amount: number;
            shipping_amount: number;
            tax_amount: number;
            total: number;
            currency: string;
            shipping_address: Record<string, unknown>;
            tracking_number: string | null;
            tracking_url: string | null;
            carrier: string | null;
            phone: string;
            created_at: string;
            updated_at: string;
            order_items: Array<{
              id: string;
              order_id: string;
              product_name: string;
              variant_name: string | null;
              sku: string | null;
              quantity: number;
              unit_price: number;
              total_price: number;
              image_url: string | null;
            }>;
          };
        };
      };
      search_products: {
        Args: {
          search_query: string;
          result_limit?: number;
          result_offset?: number;
        };
        Returns: Product[];
      };
      check_otp_rate_limit: {
        Args: {
          p_phone: string;
          p_ip?: string | null;
        };
        Returns: {
          allowed: boolean;
          reason?: string;
          message?: string;
          retry_after_minutes?: number;
        };
      };
      link_phone_to_account: {
        Args: {
          p_user_id: string;
          p_phone: string;
        };
        Returns: boolean;
      };
    };
    Enums: {
      user_role: UserRole;
      order_status: OrderStatus;
      payment_status: PaymentStatus;
      payment_method: PaymentMethod;
      coupon_type: CouponType;
      coupon_applies_to: CouponAppliesTo;
    };
  };
}
