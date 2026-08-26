import React, { createContext, useContext, useState } from 'react';
import { siteConfig } from '../config/siteConfig';

export interface Bundle {
  id: string;
  name: string;
  description?: string;
  quantity: number;
  extraDiscount: number;
  badge: string | null;
  popular: boolean;
}

interface BundleContextType {
  selectedBundle: Bundle;
  setSelectedBundle: (bundle: Bundle) => void;
  shopifyPrice: number;
  setShopifyPrice: (price: number) => void;
  shopifyCompareAtPrice: number;
  setShopifyCompareAtPrice: (price: number) => void;
  quantity: number;
  setQuantity: (qty: number) => void;
  // Calculated values
  pricePerItem: number;
  originalPricePerItem: number;
  totalPrice: number;
  totalOriginalPrice: number;
  savingsPercent: number;
}

const BundleContext = createContext<BundleContextType | undefined>(undefined);

export function BundleProvider({ children }: { children: React.ReactNode }) {
  // Get default bundle (popular one or first)
  const bundleItems = siteConfig.bundles?.items || [];
  const defaultBundle = bundleItems.find(b => b.popular) || bundleItems[0] || {
    id: 'single',
    name: '1x Bag',
    quantity: 1,
    extraDiscount: 0,
    badge: null,
    popular: false,
  };
  
  const [selectedBundle, setSelectedBundle] = useState<Bundle>(defaultBundle as Bundle);
  const [shopifyPrice, setShopifyPrice] = useState<number>(siteConfig.product.pricing.currentPrice);
  const [shopifyCompareAtPrice, setShopifyCompareAtPrice] = useState<number>(siteConfig.product.pricing.originalPrice);
  const [quantity, setQuantity] = useState<number>(1);

  // Calculate prices based on selected bundle
  const pricePerItem = Math.round(shopifyPrice * (1 - selectedBundle.extraDiscount / 100));
  const originalPricePerItem = shopifyCompareAtPrice;
  const totalPrice = pricePerItem * selectedBundle.quantity * quantity;
  const totalOriginalPrice = originalPricePerItem * selectedBundle.quantity * quantity;
  const savingsPercent = Math.round(((totalOriginalPrice - totalPrice) / totalOriginalPrice) * 100);

  return (
    <BundleContext.Provider
      value={{
        selectedBundle,
        setSelectedBundle,
        shopifyPrice,
        setShopifyPrice,
        shopifyCompareAtPrice,
        setShopifyCompareAtPrice,
        quantity,
        setQuantity,
        pricePerItem,
        originalPricePerItem,
        totalPrice,
        totalOriginalPrice,
        savingsPercent,
      }}
    >
      {children}
    </BundleContext.Provider>
  );
}

export function useBundle() {
  const context = useContext(BundleContext);
  if (context === undefined) {
    throw new Error('useBundle must be used within a BundleProvider');
  }
  return context;
}
