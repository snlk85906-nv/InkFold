import type { CartItem } from "@/types/cart";
import type { ShopifyCart, ShopifyCartLineInput } from "./shopifyTypes";
import { isSafeExternalUrl } from "@/utils/security";

/**
 * GraphQL Mutation for Shopify Storefront API cartCreate.
 * Preserves the high-converting v1.0 redirect checkout flow.
 */
const CART_CREATE_MUTATION = /* GraphQL */ `
  mutation cartCreate($input: CartInput!) {
    cartCreate(input: $input) {
      cart {
        id
        checkoutUrl
        totalQuantity
        cost {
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

/**
 * Shopify Redirect Checkout Flow Service.
 * PRD Section 12.8.
 */
export class ShopifyCheckoutService {
  /**
   * Create a Shopify Cart using the Storefront API.
   */
  async createShopifyCart(
    items: CartItem[],
    shopDomain?: string,
    storefrontToken?: string
  ): Promise<ShopifyCart> {
    const domain =
      shopDomain ||
      (typeof import.meta !== "undefined" ? import.meta.env?.VITE_SHOPIFY_STORE_DOMAIN : "") ||
      "netrava.myshopify.com";

    const token =
      storefrontToken ||
      (typeof import.meta !== "undefined" ? import.meta.env?.VITE_SHOPIFY_STOREFRONT_TOKEN : "") ||
      "";

    // Transform cart items to Shopify Storefront API line items format
    const lines: ShopifyCartLineInput[] = items.map((item) => {
      // If variantId is not already a GID format, format as GID
      const merchandiseId = item.variantId && item.variantId.startsWith("gid://")
        ? item.variantId
        : `gid://shopify/ProductVariant/${item.variantId || "1"}`;

      return {
        merchandiseId,
        quantity: item.quantity,
        attributes: [
          { key: "Product", value: item.productName },
          ...(item.variantName ? [{ key: "Option", value: item.variantName }] : []),
        ],
      };
    });

    if (token && domain) {
      try {
        const endpoint = `https://${domain}/api/2024-01/graphql.json`;
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Storefront-Access-Token": token,
          },
          body: JSON.stringify({
            query: CART_CREATE_MUTATION,
            variables: {
              input: {
                lines,
              },
            },
          }),
        });

        const json = await response.json();
        const cart = json?.data?.cartCreate?.cart;
        const errors = json?.data?.cartCreate?.userErrors;

        if (cart?.checkoutUrl) {
          return cart;
        }

        if (errors && errors.length > 0) {
          console.warn("[ShopifyCheckout] cartCreate user errors:", errors);
        }
      } catch (err) {
        console.warn("[ShopifyCheckout] Storefront API call failed:", err);
      }
    }

    // Fallback Cart URL for local / test environment
    const queryParams = items
      .map((item) => `id[]=${item.variantId || "1"}&quantity[]=${item.quantity}`)
      .join("&");

    return {
      id: `cart_${Date.now()}`,
      checkoutUrl: `https://${domain}/cart?${queryParams}`,
      totalQuantity: items.reduce((sum, item) => sum + item.quantity, 0),
    };
  }

  /**
   * Redirect browser to Shopify Hosted Checkout.
   */
  redirectToShopifyCheckout(checkoutUrl: string, shopDomain?: string): void {
    if (typeof window !== "undefined" && checkoutUrl) {
      const allowedHosts = ["myshopify.com", "shop.app"];
      if (shopDomain) allowedHosts.push(shopDomain);
      if (!isSafeExternalUrl(checkoutUrl, allowedHosts)) {
        throw new Error("Blocked redirect to untrusted Shopify checkout domain.");
      }
      window.location.href = checkoutUrl;
    }
  }
}

export const shopifyCheckout = new ShopifyCheckoutService();
