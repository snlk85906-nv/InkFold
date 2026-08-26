import { createContext, useContext, ReactNode } from 'react';
import { useShopify, UseShopifyReturn } from '../hooks/useShopify';

const ShopifyContext = createContext<UseShopifyReturn | null>(null);

interface ShopifyProviderProps {
  children: ReactNode;
}

export function ShopifyProvider({ children }: ShopifyProviderProps) {
  const shopify = useShopify();
  
  return (
    <ShopifyContext.Provider value={shopify}>
      {children}
    </ShopifyContext.Provider>
  );
}

export function useShopifyContext(): UseShopifyReturn {
  const context = useContext(ShopifyContext);
  
  if (!context) {
    throw new Error('useShopifyContext must be used within a ShopifyProvider');
  }
  
  return context;
}
