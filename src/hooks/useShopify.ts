import { useState, useEffect, useCallback } from 'react';
import {
  fetchProduct,
  addToCart,
  getCart,
  redirectToCheckout,
  shopifyConfig,
  ShopifyProduct,
  ShopifyCart,
  ShopifyVariant,
  formatPrice,
  calculateDiscount,
} from '../services/shopify';

export interface UseShopifyReturn {
  // Product data
  product: ShopifyProduct | null;
  loading: boolean;
  error: string | null;
  
  // Selected variant
  selectedVariant: ShopifyVariant | null;
  setSelectedVariant: (variant: ShopifyVariant) => void;
  
  // Quantity
  quantity: number;
  setQuantity: (qty: number) => void;
  
  // Cart
  cart: ShopifyCart | null;
  cartLoading: boolean;
  
  // Actions
  handleAddToCart: () => Promise<void>;
  handleBuyNow: () => Promise<void>;
  
  // Helpers
  formatPrice: (amount: string | number, currencyCode?: string) => string;
  calculateDiscount: (price: string | number, compareAtPrice: string | number) => number;
  
  // Config
  isShopifyEnabled: boolean;
}

export function useShopify(): UseShopifyReturn {
  const [product, setProduct] = useState<ShopifyProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [selectedVariant, setSelectedVariant] = useState<ShopifyVariant | null>(null);
  const [quantity, setQuantity] = useState(1);
  
  const [cart, setCart] = useState<ShopifyCart | null>(null);
  const [cartLoading, setCartLoading] = useState(false);

  // Fetch product on mount
  useEffect(() => {
    async function loadProduct() {
      if (!shopifyConfig.enabled) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        
        const productData = await fetchProduct();
        
        if (productData) {
          setProduct(productData);
          
          // Set default variant (first available)
          const defaultVariant = productData.variants.find(v => v.availableForSale) || productData.variants[0];
          if (defaultVariant) {
            setSelectedVariant(defaultVariant);
          }
        } else {
          setError('Product not found');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load product');
      } finally {
        setLoading(false);
      }
    }

    loadProduct();
  }, []);

  // Load existing cart
  useEffect(() => {
    async function loadCart() {
      const existingCart = await getCart();
      if (existingCart) {
        setCart(existingCart);
      }
    }
    
    loadCart();
  }, []);

  const handleAddToCart = useCallback(async () => {
    if (!selectedVariant) return;

    try {
      setCartLoading(true);
      const updatedCart = await addToCart(selectedVariant.id, quantity);
      if (updatedCart) {
        setCart(updatedCart);
      }
    } catch (err) {
      console.error('Failed to add to cart:', err);
    } finally {
      setCartLoading(false);
    }
  }, [selectedVariant, quantity]);

  const handleBuyNow = useCallback(async () => {
    if (!selectedVariant) return;

    try {
      setCartLoading(true);
      await redirectToCheckout(selectedVariant.id, quantity);
    } catch (err) {
      console.error('Failed to checkout:', err);
      setCartLoading(false);
    }
  }, [selectedVariant, quantity]);

  return {
    product,
    loading,
    error,
    selectedVariant,
    setSelectedVariant,
    quantity,
    setQuantity,
    cart,
    cartLoading,
    handleAddToCart,
    handleBuyNow,
    formatPrice,
    calculateDiscount,
    isShopifyEnabled: shopifyConfig.enabled,
  };
}
