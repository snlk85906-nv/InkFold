import { useStoreSettings } from "./useStoreSettings";
import type { LocalizationConfig } from "@/types/storeSettings";

/**
 * Default UI labels registry as defined in PRD Section 9.1.
 * Categorized by: Navigation, Product, Cart, Search, Trust & CRO, Error & Status.
 */
export const DEFAULT_LABELS: Record<string, string> = {
  // ─── 1. Navigation & Layout ───
  nav_home: "Home",
  nav_shop: "Shop",
  nav_categories: "Categories",
  nav_about: "About",
  nav_contact: "Contact",
  nav_track_order: "Track Order",
  mobile_menu_title: "Menu",
  sign_in: "Sign In",
  register: "Register",
  sign_out: "Sign Out",
  whatsapp_support_text: "Chat with Stationery Support on WhatsApp",
  footer_copyright: "© {year} {store_name}. All rights reserved.",
  footer_newsletter_title: "Stay Updated",
  footer_newsletter_subtitle: "Get exclusive deals & stationery drops",
  footer_newsletter_cta: "Subscribe",

  // ─── 2. Product & Catalog ───
  add_to_cart: "Add to Cart",
  buy_now: "Buy Now",
  out_of_stock: "Out of Stock",
  sale_badge: "Sale",
  new_badge: "New",
  bestseller_badge: "Bestseller",
  free_shipping_badge: "Free Shipping",
  reviews_tab: "Reviews",
  description_tab: "Description",
  specifications_tab: "Specifications",
  related_products: "You May Also Like",
  price_from: "From",
  price_was: "MRP",
  discount_off: "{percent}% OFF",
  inclusive_tax: "Inclusive of all taxes",
  sku_label: "SKU:",
  quantity_label: "Quantity",
  size_label: "Size",
  color_label: "Color",

  // ─── 3. Cart & Checkout ───
  cart_title: "Shopping Cart",
  empty_cart: "Your cart is empty",
  empty_cart_cta: "Continue Shopping",
  cart_subtotal: "Subtotal",
  cart_shipping: "Shipping",
  cart_tax: "GST (18%)",
  cart_total: "Total",
  proceed_checkout: "Proceed to Checkout",
  order_summary: "Order Summary",
  shipping_address: "Shipping Address",
  payment_method: "Payment Method",
  place_order: "Place Order",
  cod_label: "Cash on Delivery",
  online_payment_label: "Pay Online",
  applying_coupon: "Applying...",
  coupon_applied: "Coupon applied! You saved {amount}",
  coupon_invalid: "Invalid coupon code",
  coupon_placeholder: "Enter coupon code",

  // ─── 4. Search & Filters ───
  search_placeholder: "Search for products...",
  search_no_results: 'No products found for "{query}"',
  filter_title: "Filters",
  filter_price_range: "Price Range",
  filter_category: "Category",
  filter_clear_all: "Clear All",
  sort_by: "Sort by",
  sort_newest: "Newest First",
  sort_price_low: "Price: Low to High",
  sort_price_high: "Price: High to Low",
  sort_popular: "Most Popular",
  showing_results: "Showing {count} of {total} products",

  // ─── 5. Trust & CRO ───
  viewers_text: "{count} people viewing this right now",
  sold_recently: "{count} sold in last 24 hours",
  low_stock: "Only {count} left in stock!",
  free_ship_progress: "Add ₹{remaining} more for FREE shipping!",
  free_ship_achieved: "🎉 You've unlocked FREE shipping!",
  exit_popup_title: "Wait! Don't leave yet",
  exit_popup_subtitle: "Here's a special offer just for you",
  exit_popup_cta: "Claim My Discount",

  // ─── 6. Error & Status Messages ───
  error_404_title: "Page Not Found",
  error_404_text: "The page you're looking for doesn't exist.",
  error_generic: "Something went wrong. Please try again.",
  loading_text: "Loading...",
  added_to_cart: "Added to cart!",
  removed_from_cart: "Removed from cart",
  wishlist_added: "Added to wishlist",
};

/**
 * Hook to resolve any UI text string dynamically from Supabase `localization_config`.
 * Implementation of PRD Section 9.2:
 * 1. First try: localization?.labels?.[key]
 * 2. Fallback: DEFAULT_LABELS[key]
 * 3. Last resort: the key itself
 * 4. Apply template replacements: replace {placeholder} with replacement values
 *
 * @param key Label identifier (e.g., 'nav_home', 'search_placeholder', 'footer_copyright')
 * @param replacements Optional key-value pairs for placeholders like {count}, {amount}, {year}, {store_name}
 */
export function useLabel(
  key: string,
  replacements?: Record<string, string | number>
): string {
  const { data: localization } = useStoreSettings<LocalizationConfig>("localization_config");

  const cleanKey = key.replace(/^labels\./, "");

  let label =
    localization?.labels?.[key] ??
    localization?.labels?.[cleanKey] ??
    DEFAULT_LABELS[key] ??
    DEFAULT_LABELS[cleanKey] ??
    key;

  if (replacements) {
    Object.entries(replacements).forEach(([placeholder, value]) => {
      label = label.replace(new RegExp(`\\{${placeholder}\\}`, "g"), String(value));
    });
  }

  return label;
}

/**
 * Non-hook resolver for static/SSR/utility use outside React component rendering tree.
 */
export function resolveLabel(
  key: string,
  labels?: Record<string, string>,
  replacements?: Record<string, string | number>
): string {
  const cleanKey = key.replace(/^labels\./, "");

  let label =
    labels?.[key] ??
    labels?.[cleanKey] ??
    DEFAULT_LABELS[key] ??
    DEFAULT_LABELS[cleanKey] ??
    key;

  if (replacements) {
    Object.entries(replacements).forEach(([placeholder, value]) => {
      label = label.replace(new RegExp(`\\{${placeholder}\\}`, "g"), String(value));
    });
  }

  return label;
}

export default useLabel;
