// ============================================
// SHOPIFY STOREFRONT API SERVICE
// ============================================
import { isSafeExternalUrl } from '@/utils/security';

export const shopifyConfig = {
  // Your Shopify store domain (without https://)
  shopDomain: import.meta.env.VITE_SHOPIFY_SHOP_DOMAIN || '',

  // Storefront API Access Token
  storefrontAccessToken: import.meta.env.VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN || '',

  // API Version
  apiVersion: '2025-01',

  // Product handle (the URL slug of your product)
  productHandle: import.meta.env.VITE_SHOPIFY_PRODUCT_HANDLE || '',

  // Enable/disable Shopify integration
  enabled: true
};

// GraphQL endpoint
const getStorefrontApiUrl = () => 
  `https://${shopifyConfig.shopDomain}/api/${shopifyConfig.apiVersion}/graphql.json`;

// Types
export interface ShopifyImage {
  url: string;
  altText: string | null;
  width: number;
  height: number;
}

export interface ShopifyVariant {
  id: string;
  title: string;
  availableForSale: boolean;
  quantityAvailable: number;
  price: {
    amount: string;
    currencyCode: string;
  };
  compareAtPrice: {
    amount: string;
    currencyCode: string;
  } | null;
  selectedOptions: {
    name: string;
    value: string;
  }[];
  image: ShopifyImage | null;
}

export interface ShopifyProduct {
  id: string;
  title: string;
  handle: string;
  description: string;
  descriptionHtml: string;
  vendor: string;
  productType: string;
  tags: string[];
  availableForSale: boolean;
  totalInventory: number;
  images: ShopifyImage[];
  variants: ShopifyVariant[];
  priceRange: {
    minVariantPrice: {
      amount: string;
      currencyCode: string;
    };
    maxVariantPrice: {
      amount: string;
      currencyCode: string;
    };
  };
  compareAtPriceRange: {
    minVariantPrice: {
      amount: string;
      currencyCode: string;
    };
    maxVariantPrice: {
      amount: string;
      currencyCode: string;
    };
  };
}

export interface ShopifyCart {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  lines: {
    id: string;
    quantity: number;
    merchandise: {
      id: string;
      title: string;
      product: {
        title: string;
      };
      image: ShopifyImage | null;
      price: {
        amount: string;
        currencyCode: string;
      };
    };
  }[];
  cost: {
    subtotalAmount: {
      amount: string;
      currencyCode: string;
    };
    totalAmount: {
      amount: string;
      currencyCode: string;
    };
  };
}

// GraphQL Queries
const PRODUCT_QUERY = `
  query getProduct($handle: String!) {
    product(handle: $handle) {
      id
      title
      handle
      description
      descriptionHtml
      vendor
      productType
      tags
      availableForSale
      totalInventory
      images(first: 10) {
        edges {
          node {
            url
            altText
            width
            height
          }
        }
      }
      variants(first: 20) {
        edges {
          node {
            id
            title
            availableForSale
            quantityAvailable
            price {
              amount
              currencyCode
            }
            compareAtPrice {
              amount
              currencyCode
            }
            selectedOptions {
              name
              value
            }
            image {
              url
              altText
              width
              height
            }
          }
        }
      }
      priceRange {
        minVariantPrice {
          amount
          currencyCode
        }
        maxVariantPrice {
          amount
          currencyCode
        }
      }
      compareAtPriceRange {
        minVariantPrice {
          amount
          currencyCode
        }
        maxVariantPrice {
          amount
          currencyCode
        }
      }
    }
  }
`;

const CREATE_CART_MUTATION = `
  mutation createCart($lines: [CartLineInput!]!, $discountCodes: [String!], $attributes: [AttributeInput!]) {
    cartCreate(input: { lines: $lines, discountCodes: $discountCodes, attributes: $attributes }) {
      cart {
        id
        checkoutUrl
        totalQuantity
        discountCodes {
          code
          applicable
        }
        lines(first: 10) {
          edges {
            node {
              id
              quantity
              merchandise {
                ... on ProductVariant {
                  id
                  title
                  product {
                    title
                  }
                  image {
                    url
                    altText
                    width
                    height
                  }
                  price {
                    amount
                    currencyCode
                  }
                }
              }
              cost {
                totalAmount {
                  amount
                  currencyCode
                }
                compareAtAmountPerQuantity {
                  amount
                  currencyCode
                }
              }
            }
          }
        }
        cost {
          subtotalAmount {
            amount
            currencyCode
          }
          totalAmount {
            amount
            currencyCode
          }
          totalDutyAmount {
            amount
            currencyCode
          }
        }
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const ADD_TO_CART_MUTATION = `
  mutation addToCart($cartId: ID!, $lines: [CartLineInput!]!) {
    cartLinesAdd(cartId: $cartId, lines: $lines) {
      cart {
        id
        checkoutUrl
        totalQuantity
        lines(first: 10) {
          edges {
            node {
              id
              quantity
              merchandise {
                ... on ProductVariant {
                  id
                  title
                  product {
                    title
                  }
                  image {
                    url
                    altText
                    width
                    height
                  }
                  price {
                    amount
                    currencyCode
                  }
                }
              }
            }
          }
        }
        cost {
          subtotalAmount {
            amount
            currencyCode
          }
          totalAmount {
            amount
            currencyCode
          }
        }
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const GET_CART_QUERY = `
  query getCart($cartId: ID!) {
    cart(id: $cartId) {
      id
      checkoutUrl
      totalQuantity
      lines(first: 10) {
        edges {
          node {
            id
            quantity
            merchandise {
              ... on ProductVariant {
                id
                title
                product {
                  title
                }
                image {
                  url
                  altText
                  width
                  height
                }
                price {
                  amount
                  currencyCode
                }
              }
            }
          }
        }
      }
      cost {
        subtotalAmount {
          amount
          currencyCode
        }
        totalAmount {
          amount
          currencyCode
        }
      }
    }
  }
`;

// API Helper
async function shopifyFetch<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const response = await fetch(getStorefrontApiUrl(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': shopifyConfig.storefrontAccessToken,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    throw new Error(`Shopify API error: ${response.statusText}`);
  }

  const json = await response.json();

  if (json.errors) {
    throw new Error(json.errors.map((e: { message: string }) => e.message).join(', '));
  }

  return json.data;
}

// Transform Shopify product to our format
function transformProduct(shopifyProduct: any): ShopifyProduct {
  return {
    id: shopifyProduct.id,
    title: shopifyProduct.title,
    handle: shopifyProduct.handle,
    description: shopifyProduct.description,
    descriptionHtml: shopifyProduct.descriptionHtml,
    vendor: shopifyProduct.vendor,
    productType: shopifyProduct.productType,
    tags: shopifyProduct.tags,
    availableForSale: shopifyProduct.availableForSale,
    totalInventory: shopifyProduct.totalInventory,
    images: shopifyProduct.images.edges.map((edge: any) => edge.node),
    variants: shopifyProduct.variants.edges.map((edge: any) => edge.node),
    priceRange: shopifyProduct.priceRange,
    compareAtPriceRange: shopifyProduct.compareAtPriceRange,
  };
}

function transformCart(shopifyCart: any): ShopifyCart {
  return {
    id: shopifyCart.id,
    checkoutUrl: shopifyCart.checkoutUrl,
    totalQuantity: shopifyCart.totalQuantity,
    lines: shopifyCart.lines.edges.map((edge: any) => ({
      id: edge.node.id,
      quantity: edge.node.quantity,
      merchandise: edge.node.merchandise,
    })),
    cost: shopifyCart.cost,
  };
}

// Product cache for faster loading
let productCache: ShopifyProduct | null = null;
let cacheTimestamp: number = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// API Functions
export async function fetchProduct(handle?: string, useCache: boolean = true): Promise<ShopifyProduct | null> {
  if (!shopifyConfig.enabled) {
    return null;
  }

  // Check cache first
  const productHandle = handle || shopifyConfig.productHandle;
  if (useCache && productCache && Date.now() - cacheTimestamp < CACHE_DURATION) {
    return productCache;
  }

  try {
    const data = await shopifyFetch<{ product: any }>(PRODUCT_QUERY, {
      handle: productHandle,
    });

    if (!data.product) {
      console.warn('Product not found:', productHandle);
      return null;
    }

    const product = transformProduct(data.product);
    
    // Update cache
    productCache = product;
    cacheTimestamp = Date.now();

    return product;
  } catch (error) {
    console.error('Error fetching product:', error);
    // Return cached product if available even if fetch fails
    if (productCache) {
      return productCache;
    }
    return null;
  }
}

// Preload product for faster initial load
export function preloadProduct(): void {
  if (shopifyConfig.enabled && !productCache) {
    fetchProduct();
  }
}

// Get cached product immediately (for components that need instant data)
export function getCachedProduct(): ShopifyProduct | null {
  return productCache;
}

export interface CreateCartOptions {
  variantId: string;
  quantity?: number;
  discountCode?: string;
  bundleType?: string;
  bundlePrice?: number;
}

export async function createCart(
  variantId: string, 
  quantity: number = 1,
  discountCode?: string,
  bundleType?: string
): Promise<ShopifyCart | null> {
  try {
    // Prepare variables
    const variables: Record<string, unknown> = {
      lines: [{ merchandiseId: variantId, quantity }],
    };

    // Add discount codes if provided
    if (discountCode) {
      variables.discountCodes = [discountCode];
    }

    // Add cart attributes for bundle tracking
    if (bundleType) {
      variables.attributes = [
        { key: 'bundle_type', value: bundleType },
        { key: 'bundle_quantity', value: String(quantity) },
        { key: 'source', value: 'landing_page' },
      ];
    }

    const data = await shopifyFetch<{ cartCreate: { cart: any; userErrors: any[] } }>(
      CREATE_CART_MUTATION,
      variables
    );

    if (data.cartCreate.userErrors.length > 0) {
      console.error('Cart creation errors:', data.cartCreate.userErrors);
      return null;
    }

    const cart = transformCart(data.cartCreate.cart);
    
    // Store cart ID in localStorage
    localStorage.setItem('shopify_cart_id', cart.id);
    
    return cart;
  } catch (error) {
    console.error('Error creating cart:', error);
    return null;
  }
}

export async function addToCart(variantId: string, quantity: number = 1): Promise<ShopifyCart | null> {
  const cartId = localStorage.getItem('shopify_cart_id');

  if (!cartId) {
    return createCart(variantId, quantity);
  }

  try {
    const data = await shopifyFetch<{ cartLinesAdd: { cart: any; userErrors: any[] } }>(
      ADD_TO_CART_MUTATION,
      {
        cartId,
        lines: [{ merchandiseId: variantId, quantity }],
      }
    );

    if (data.cartLinesAdd.userErrors.length > 0) {
      // If cart doesn't exist anymore, create a new one
      if (data.cartLinesAdd.userErrors.some((e: any) => e.message.includes('cart'))) {
        localStorage.removeItem('shopify_cart_id');
        return createCart(variantId, quantity);
      }
      console.error('Add to cart errors:', data.cartLinesAdd.userErrors);
      return null;
    }

    return transformCart(data.cartLinesAdd.cart);
  } catch (error) {
    console.error('Error adding to cart:', error);
    return null;
  }
}

export async function getCart(): Promise<ShopifyCart | null> {
  const cartId = localStorage.getItem('shopify_cart_id');

  if (!cartId) {
    return null;
  }

  try {
    const data = await shopifyFetch<{ cart: any }>(GET_CART_QUERY, { cartId });

    if (!data.cart) {
      localStorage.removeItem('shopify_cart_id');
      return null;
    }

    return transformCart(data.cart);
  } catch (error) {
    console.error('Error fetching cart:', error);
    return null;
  }
}

export interface CheckoutOptions {
  variantId: string;
  quantity?: number;
  discountCode?: string;
  bundleType?: string;
  bundlePrice?: number;
}

export async function redirectToCheckout(
  variantId: string, 
  quantity: number = 1,
  discountCode?: string,
  bundleType?: string
): Promise<void> {
  // Create cart with discount code applied directly
  const cart = await createCart(variantId, quantity, discountCode, bundleType);
  
  if (cart?.checkoutUrl) {
    // Append discount code to checkout URL as backup (in case cart discount didn't apply)
    let checkoutUrl = cart.checkoutUrl;
    if (discountCode) {
      const separator = checkoutUrl.includes('?') ? '&' : '?';
      checkoutUrl = `${checkoutUrl}${separator}discount=${encodeURIComponent(discountCode)}`;
    }
    const allowedHosts = ['myshopify.com', 'shop.app'];
    if (shopifyConfig.shopDomain) allowedHosts.push(shopifyConfig.shopDomain);
    if (!isSafeExternalUrl(checkoutUrl, allowedHosts)) {
      throw new Error('Blocked unsafe Shopify checkout redirect URL.');
    }
    window.location.href = checkoutUrl;
  } else {
    throw new Error('Failed to create checkout');
  }
}

// Shopify Service Object (for convenience)
export const shopifyService = {
  fetchProduct,
  createCart,
  addToCart,
  getCart,
  redirectToCheckout,
  formatPrice,
  calculateDiscount,
  getCheckoutUrl: async (cartId: string): Promise<string | null> => {
    try {
      const data = await shopifyFetch<{ cart: any }>(GET_CART_QUERY, { cartId });
      return data.cart?.checkoutUrl || null;
    } catch {
      return null;
    }
  },
};

// Format price helper
export function formatPrice(amount: string | number, currencyCode: string = 'INR'): string {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  if (currencyCode === 'INR') {
    return `₹${numAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  }
  
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currencyCode,
  }).format(numAmount);
}

// Calculate discount percentage
export function calculateDiscount(price: string | number, compareAtPrice: string | number): number {
  const current = typeof price === 'string' ? parseFloat(price) : price;
  const original = typeof compareAtPrice === 'string' ? parseFloat(compareAtPrice) : compareAtPrice;
  
  if (original <= current) return 0;
  
  return Math.round(((original - current) / original) * 100);
}
