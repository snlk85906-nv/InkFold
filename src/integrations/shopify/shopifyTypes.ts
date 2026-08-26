/**
 * TypeScript Type Definitions for Shopify API & Sync Models.
 * PRD Section 12.8.
 */

export interface ShopifyImage {
  id?: number | string;
  src: string;
  altText?: string | null;
  width?: number;
  height?: number;
  position?: number;
}

export interface ShopifyProductVariant {
  id: number | string;
  product_id?: number | string;
  title: string;
  price: string | number;
  compare_at_price?: string | number | null;
  sku?: string | null;
  position?: number;
  inventory_quantity?: number;
  option1?: string | null;
  option2?: string | null;
  option3?: string | null;
  image_id?: number | string | null;
}

export interface ShopifyProduct {
  id: number | string;
  title: string;
  handle: string;
  body_html?: string | null;
  vendor?: string;
  product_type?: string;
  tags?: string | string[];
  status?: string;
  images?: ShopifyImage[];
  variants?: ShopifyProductVariant[];
  created_at?: string;
  updated_at?: string;
  published_at?: string | null;
}

export interface ShopifyCartLineInput {
  merchandiseId: string; // Shopify Variant GID
  quantity: number;
  attributes?: Array<{ key: string; value: string }>;
}

export interface ShopifyCart {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost?: {
    totalAmount: {
      amount: string;
      currencyCode: string;
    };
  };
  lines?: {
    edges: Array<{
      node: {
        id: string;
        quantity: number;
        merchandise: {
          id: string;
          title: string;
          priceV2: {
            amount: string;
            currencyCode: string;
          };
        };
      };
    }>;
  };
}

export interface ShopifySyncResult {
  success: boolean;
  syncedCount: number;
  failedCount?: number;
  lastSyncAt: string;
  message?: string;
  errors?: string[];
}

export interface ShopifySyncStatus {
  enabled: boolean;
  shopDomain: string;
  checkoutMode: "native" | "shopify";
  lastSyncAt: string | null;
  isSyncing: boolean;
}
