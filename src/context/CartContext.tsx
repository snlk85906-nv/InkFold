import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import { toast } from "sonner";
import { DEFAULT_STORAGE_KEYS, DEFAULT_CRO_CONFIG } from "@/config/constants";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { integrationManager } from "@/integrations";
import { supabase } from "@/lib/supabase";
import type { CartItem, CartSummary, AppliedCoupon } from "@/types/cart";
import type { Product, ProductVariant, BundleConfig, Coupon } from "@/types/database";

export interface AddItemOptions {
  product: Pick<Product, "id" | "name" | "slug" | "base_price" | "compare_at_price"> & {
    primary_image?: string;
    image_url?: string | null;
  };
  variant?: ProductVariant | null;
  bundle?: BundleConfig | null;
  quantity?: number;
  imageUrl?: string;
}

export type AddItemPayload = CartItem | AddItemOptions;

export interface CartContextType {
  items: CartItem[];
  isOpen: boolean;
  isLoading: boolean;
  totalItems: number;
  itemCount: number;
  subtotal: number;
  discount: number;
  savings: number;
  total: number;
  summary: CartSummary;
  appliedCoupon: AppliedCoupon | null;

  // Actions
  addItem: (
    itemOrOptions: AddItemPayload,
    variant?: ProductVariant | null,
    quantity?: number,
    bundle?: BundleConfig | null
  ) => void;
  removeItem: (id: string) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  toggleDrawer: () => void;
  toggleCart: () => void;
  applyCoupon: (code: string) => Promise<{ success: boolean; message: string }>;
  removeCoupon: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const useCart = (): CartContextType => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { data: shippingConfig } = useStoreSettings<any>("shipping_config");
  const { data: croConfig } = useStoreSettings<any>("cro_config");

  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(DEFAULT_STORAGE_KEYS.CART);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Failed to parse cart from localStorage", e);
      return [];
    }
  });

  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);

  // Sync with localStorage
  useEffect(() => {
    try {
      localStorage.setItem(DEFAULT_STORAGE_KEYS.CART, JSON.stringify(items));
    } catch (e) {
      console.error("Failed to save cart to localStorage", e);
    }
  }, [items]);

  // Clear applied coupon if cart becomes empty
  useEffect(() => {
    if (items.length === 0 && appliedCoupon) {
      setAppliedCoupon(null);
    }
  }, [items.length, appliedCoupon]);

  // Compute totalItems / itemCount
  const totalItems = useMemo(
    () => items.reduce((acc, item) => acc + item.quantity, 0),
    [items]
  );

  // Calculate gross subtotal & original total to determine discounts
  const { subtotal, originalTotal } = useMemo(() => {
    return items.reduce(
      (acc, item) => {
        acc.subtotal += item.unitPrice * item.quantity;
        acc.originalTotal += (item.originalPrice || item.unitPrice) * item.quantity;
        return acc;
      },
      { subtotal: 0, originalTotal: 0 }
    );
  }, [items]);

  // Calculate Coupon & Savings
  const couponDiscount = appliedCoupon?.discountAmount || 0;
  const bundleAndSaleSavings = Math.max(0, originalTotal - subtotal);
  const totalDiscount = bundleAndSaleSavings + couponDiscount;

  // Tier 1 Supabase config -> Tier 2 Constants fallback
  const freeShippingThreshold = Number(
    shippingConfig?.free_shipping_threshold ??
    croConfig?.free_shipping_threshold ??
    DEFAULT_CRO_CONFIG.FREE_SHIPPING_THRESHOLD
  );
  const isFreeShippingEligible = subtotal >= freeShippingThreshold || subtotal === 0;
  const freeShippingRemaining = Math.max(0, freeShippingThreshold - subtotal);
  const estimatedShipping = isFreeShippingEligible ? 0 : 99; // Standard ₹99 under threshold
  const estimatedTax = 0; // Prices are tax-inclusive in D2C India
  const netTotal = Math.max(0, subtotal - couponDiscount + estimatedShipping + estimatedTax);

  const summary: CartSummary = useMemo(
    () => ({
      subtotal,
      discount: totalDiscount,
      shipping: estimatedShipping,
      tax: estimatedTax,
      total: netTotal,
      itemCount: totalItems,
      freeShippingThreshold,
      freeShippingRemaining,
      isFreeShippingEligible,
      appliedCoupon,
    }),
    [
      subtotal,
      totalDiscount,
      estimatedShipping,
      estimatedTax,
      netTotal,
      totalItems,
      freeShippingThreshold,
      freeShippingRemaining,
      isFreeShippingEligible,
      appliedCoupon,
    ]
  );

  // Add Item to Cart (Handles multiple overloads: CartItem object OR (product, variant, qty, bundle))
  const addItem = useCallback(
    (
      itemOrOptions: AddItemPayload,
      optionalVariant?: ProductVariant | null,
      optionalQuantity = 1,
      optionalBundle?: BundleConfig | null
    ) => {
      let newItem: CartItem;

      // Check if first argument is a full CartItem object
      if ("productId" in itemOrOptions && "unitPrice" in itemOrOptions) {
        newItem = itemOrOptions as CartItem;
      } else if ("product" in itemOrOptions) {
        // Options format: { product, variant, bundle, quantity, imageUrl }
        const p = itemOrOptions.product;
        const v = itemOrOptions.variant;
        const b = itemOrOptions.bundle;
        const q = itemOrOptions.quantity || 1;

        let effectiveUnitPrice = Number(p.base_price);
        let effectiveComparePrice = Number(p.compare_at_price || p.base_price);

        // Variant override
        if (v && v.price) {
          effectiveUnitPrice = Number(v.price);
          effectiveComparePrice = Number(v.compare_at_price || v.price);
        }

        // Bundle override: bundle price applies for the entire bundle quantity
        if (b && b.price) {
          const bundleQty = Number(b.quantity) || 1;
          effectiveUnitPrice = Number(b.price) / bundleQty;
          effectiveComparePrice = Number(b.compare_at_price || b.price) / bundleQty;
        }

        const lineId = [
          p.id,
          v?.id || "default",
          b?.id || "standard",
        ].join("-");

        const img =
          itemOrOptions.imageUrl ||
          p.primary_image ||
          p.image_url ||
          "/placeholder-product.webp";

        newItem = {
          id: lineId,
          productId: p.id,
          productSlug: p.slug,
          productName: p.name,
          variantId: v?.id || null,
          variantName: v?.name || null,
          bundleId: b?.id || null,
          bundleName: b?.name || null,
          bundleQuantity: b?.quantity ? Number(b.quantity) : undefined,
          unitPrice: effectiveUnitPrice,
          originalPrice: effectiveComparePrice,
          quantity: q,
          imageUrl: img,
          sku: v?.sku || null,
        };
      } else {
        // Positional format: addItem(product, variant, quantity, bundle)
        const p = itemOrOptions as any;
        const v = optionalVariant;
        const b = optionalBundle;
        const q = optionalQuantity || 1;

        let effectiveUnitPrice = Number(p.base_price || p.price || 0);
        let effectiveComparePrice = Number(
          p.compare_at_price || p.originalPrice || p.base_price || p.price || 0
        );

        if (v && v.price) {
          effectiveUnitPrice = Number(v.price);
          effectiveComparePrice = Number(v.compare_at_price || v.price);
        }

        if (b && b.price) {
          const bundleQty = Number(b.quantity) || 1;
          effectiveUnitPrice = Number(b.price) / bundleQty;
          effectiveComparePrice = Number(b.compare_at_price || b.price) / bundleQty;
        }

        const lineId = [
          p.id || "product",
          v?.id || "default",
          b?.id || "standard",
        ].join("-");

        const img =
          p.primary_image ||
          p.image_url ||
          p.images?.[0]?.url ||
          p.image ||
          "/placeholder-product.webp";

        newItem = {
          id: lineId,
          productId: p.id || "unknown",
          productSlug: p.slug || p.id || "",
          productName: p.name || p.title || "Product",
          variantId: v?.id || null,
          variantName: v?.name || null,
          bundleId: b?.id || null,
          bundleName: b?.name || null,
          bundleQuantity: b?.quantity ? Number(b.quantity) : undefined,
          unitPrice: effectiveUnitPrice,
          originalPrice: effectiveComparePrice,
          quantity: q,
          imageUrl: img,
          sku: v?.sku || null,
        };
      }

      setItems((prev) => {
        const existingIdx = prev.findIndex((item) => item.id === newItem.id);
        if (existingIdx >= 0) {
          const updated = [...prev];
          updated[existingIdx] = {
            ...updated[existingIdx],
            quantity: updated[existingIdx].quantity + newItem.quantity,
          };
          return updated;
        }
        return [...prev, newItem];
      });

      setIsOpen(true);
      toast.success("Added to cart!", {
        description: newItem.bundleName
          ? `${newItem.productName} (${newItem.bundleName})`
          : newItem.productName,
      });

      // Third-party Tracking Integration (GA4, Meta Pixel)
      try {
        integrationManager.trackAddToCart(
          {
            id: newItem.productId,
            sku: newItem.sku || newItem.productId,
            name: newItem.productName,
            productName: newItem.productName,
            price: newItem.unitPrice,
            unitPrice: newItem.unitPrice,
            quantity: newItem.quantity,
            variantName: newItem.variantName || undefined,
            bundleName: newItem.bundleName || undefined,
          },
          newItem.quantity
        );
      } catch (trackErr) {
        console.warn("[CartContext] trackAddToCart error:", trackErr);
      }
    },
    []
  );

  const removeItem = useCallback((id: string) => {
    setItems((prev) => {
      const removed = prev.find((item) => item.id === id);
      if (removed) {
        toast.info("Removed from cart", {
          description: removed.productName,
        });
      }
      return prev.filter((item) => item.id !== id);
    });
  }, []);


  const updateQuantity = useCallback(
    (id: string, quantity: number) => {
      if (quantity <= 0) {
        removeItem(id);
        return;
      }
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, quantity } : item))
      );
    },
    [removeItem]
  );

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedCoupon(null);
    try {
      localStorage.removeItem(DEFAULT_STORAGE_KEYS.CART);
    } catch {
      // Ignore
    }
  }, []);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);
  const toggleDrawer = useCallback(() => setIsOpen((prev) => !prev), []);

  const applyCoupon = useCallback(
    async (code: string): Promise<{ success: boolean; message: string }> => {
      setIsLoading(true);
      try {
        const cleanCode = code.trim().toUpperCase();
        if (!cleanCode) {
          return { success: false, message: "Please enter a valid coupon code." };
        }

        const { data, error } = await supabase
          .from("coupons")
          .select("*")
          .eq("code", cleanCode)
          .maybeSingle();

        if (error) {
          console.error("[CartContext] Failed to validate coupon:", error.message);
          toast.error("Unable to verify coupon right now. Please try again.");
          return { success: false, message: "Unable to verify coupon right now. Please try again." };
        }

        const dbCoupon = data as unknown as Coupon | null;

        if (!dbCoupon) {
          toast.error(`Invalid coupon code "${cleanCode}"`);
          return { success: false, message: `Coupon code "${cleanCode}" is not valid.` };
        }

        if (!dbCoupon.is_active) {
          const msg = `Coupon "${cleanCode}" is currently inactive.`;
          toast.error(msg);
          return { success: false, message: msg };
        }

        const now = Date.now();
        if (dbCoupon.starts_at && new Date(dbCoupon.starts_at).getTime() > now) {
          const msg = `Coupon "${cleanCode}" is not active yet.`;
          toast.error(msg);
          return { success: false, message: msg };
        }

        if (dbCoupon.expires_at && new Date(dbCoupon.expires_at).getTime() < now) {
          const msg = `Coupon "${cleanCode}" has expired.`;
          toast.error(msg);
          return { success: false, message: msg };
        }

        if (
          dbCoupon.max_uses !== null &&
          dbCoupon.max_uses !== undefined &&
          dbCoupon.used_count >= dbCoupon.max_uses
        ) {
          const msg = `Coupon "${cleanCode}" has reached its usage limit.`;
          toast.error(msg);
          return { success: false, message: msg };
        }

        const minOrder = Number(dbCoupon.min_order_amount) || 0;
        if (subtotal < minOrder) {
          const msg = `Minimum order of ₹${minOrder} required to use "${cleanCode}".`;
          toast.error(msg);
          return { success: false, message: msg };
        }

        // Determine applicable subtotal based on coupon scope
        let applicableSubtotal = subtotal;
        if (dbCoupon.applies_to === "product" && dbCoupon.target_ids?.length > 0) {
          applicableSubtotal = items
            .filter((item) => dbCoupon.target_ids.includes(item.productId))
            .reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

          if (applicableSubtotal <= 0) {
            const msg = `Coupon "${cleanCode}" does not apply to the items in your cart.`;
            toast.error(msg);
            return { success: false, message: msg };
          }
        } else if (dbCoupon.applies_to === "category" && dbCoupon.target_ids?.length > 0) {
          const productIds = items
            .map((i) => i.productId)
            .filter((id): id is string => Boolean(id && id.length === 36));

          if (productIds.length > 0) {
            const { data: prodRows } = await supabase
              .from("products")
              .select("id, category_id")
              .in("id", productIds);

            const matchingProductIds = new Set(
              ((prodRows as Array<{ id: string; category_id: string | null }> | null) || [])
                .filter((p) => p.category_id && dbCoupon.target_ids.includes(p.category_id))
                .map((p) => p.id)
            );

            applicableSubtotal = items
              .filter((item) => matchingProductIds.has(item.productId))
              .reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
          } else {
            applicableSubtotal = 0;
          }

          if (applicableSubtotal <= 0) {
            const msg = `Coupon "${cleanCode}" is not valid for the categories in your cart.`;
            toast.error(msg);
            return { success: false, message: msg };
          }
        }

        const couponValue = Number(dbCoupon.value) || 0;
        let discountAmount = 0;
        let successMessage = "";

        if (dbCoupon.type === "percentage") {
          discountAmount = Math.min(
            applicableSubtotal,
            Math.round((applicableSubtotal * couponValue) / 100)
          );
          successMessage = `${couponValue}% discount applied.`;
        } else if (dbCoupon.type === "fixed_amount") {
          discountAmount = Math.min(applicableSubtotal, Math.round(couponValue));
          successMessage = `₹${discountAmount} discount applied.`;
        } else if (dbCoupon.type === "free_shipping") {
          discountAmount = estimatedShipping;
          successMessage = `Free delivery unlocked.`;
        }

        const applied: AppliedCoupon = {
          code: dbCoupon.code,
          type: dbCoupon.type,
          value: couponValue,
          discountAmount,
        };

        setAppliedCoupon(applied);
        toast.success(
          discountAmount > 0
            ? `Coupon ${dbCoupon.code} applied! Saved ₹${discountAmount}`
            : `Coupon ${dbCoupon.code} applied!`
        );
        return { success: true, message: successMessage };
      } finally {
        setIsLoading(false);
      }
    },
    [subtotal, items, estimatedShipping]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
    toast.info("Coupon removed");
  }, []);

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        isLoading,
        totalItems,
        itemCount: totalItems,
        subtotal,
        discount: totalDiscount,
        savings: totalDiscount,
        total: netTotal,
        summary,
        appliedCoupon,
        addItem,
        removeItem,
        removeFromCart: removeItem,
        updateQuantity,
        clearCart,
        openCart,
        closeCart,
        toggleDrawer,
        toggleCart: toggleDrawer,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export default CartContext;
