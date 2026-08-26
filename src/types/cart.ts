import type { CouponType } from "./database";

/**
 * Individual line item stored in the shopping cart.
 */
export interface CartItem {
  /** Unique ID for the cart line item (e.g. hash of productId + variantId + bundleId) */
  id: string;
  productId: string;
  productSlug: string;
  productName: string;
  variantId?: string | null;
  variantName?: string | null;
  bundleId?: string | null;
  bundleName?: string | null;
  bundleQuantity?: number;
  unitPrice: number;
  originalPrice: number;
  quantity: number;
  imageUrl: string;
  sku?: string | null;
  maxStock?: number;
}

/**
 * Applied coupon discount data.
 */
export interface AppliedCoupon {
  code: string;
  type: CouponType;
  value: number;
  discountAmount: number;
}

/**
 * Financial calculation summary of the cart.
 */
export interface CartSummary {
  /** Gross sum of line items (unitPrice * quantity) */
  subtotal: number;
  /** Total discount savings (coupon + bundles) */
  discount: number;
  /** Estimated shipping cost (0 if free shipping eligible) */
  shipping: number;
  /** Estimated tax amount */
  tax: number;
  /** Net payable total */
  total: number;
  /** Total units of products */
  itemCount: number;
  /** Threshold required to qualify for free delivery */
  freeShippingThreshold: number;
  /** Amount remaining to unlock free delivery */
  freeShippingRemaining: number;
  /** True when subtotal >= freeShippingThreshold */
  isFreeShippingEligible: boolean;
  /** Active coupon applied to cart, if any */
  appliedCoupon: AppliedCoupon | null;
}

/**
 * Complete shopping cart state.
 */
export interface CartState {
  items: CartItem[];
  summary: CartSummary;
  isOpen: boolean; // Controls mini-cart drawer open/close
  isLoading: boolean;
}

/**
 * Interface for Cart Context provider and hook.
 */
export interface CartContextType extends CartState {
  addItem: (item: Omit<CartItem, "id">) => void;
  removeItem: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => Promise<{ success: boolean; message: string }>;
  removeCoupon: () => void;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
}
