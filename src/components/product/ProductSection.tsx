import React, { useEffect, useState } from "react";
import { Container } from "../ui/Container";
import { ProductGallery } from "./ProductGallery";
import { ProductInfo } from "./ProductInfo";
import { fetchProduct, ShopifyProduct, shopifyConfig } from "../../services/shopify";
import { siteConfig } from "../../config/siteConfig";
import { Icon } from "../icons/Icon";
import type { ProductDetail } from "@/types/product";

// Export product state for use in other components
export let shopifyProductState: ShopifyProduct | null = null;

const DEFAULT_FLAGSHIP_PRODUCT: ProductDetail = {
  id: "cervicalpro-flagship",
  name: "CervicalPro™ Smart Neck Traction Device",
  slug: "cervicalpro-traction-device",
  short_description: "Doctor-recommended three-way cervical spine decompression for instant, long-lasting neck and shoulder pain relief.",
  description: "Clinically engineered traction pillow with inflatable neck curve support.",
  base_price: 1499,
  compare_at_price: 3999,
  discount_percentage: 62,
  cost_price: 600,
  sku: "CP-TRAC-01",
  barcode: null,
  shopify_product_id: null,
  weight_grams: 350,
  is_taxable: true,
  tax_rate: 18,
  meta_title: "CervicalPro™ Smart Neck Traction Device",
  meta_description: "Doctor-recommended three-way cervical spine decompression.",
  category_id: "cervical-devices",
  stock_quantity: 48,
  low_stock_threshold: 8,
  is_active: true,
  is_featured: true,
  sales_count: 5240,
  avg_rating: 4.9,
  review_count: 1420,
  tags: ["bestseller", "traction", "doctor-choice"],
  highlights: [
    "Three-way cervical spine decompression support",
    "Ergonomic memory-contour curve for daily 10-minute relief",
    "Breathable, skin-safe cover with protective storage pouch",
  ],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  primary_image: "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158",
  gallery_images: [
    "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158",
    "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow2.jpg?v=1770526159",
    "https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&q=80",
    "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800&q=80",
  ],
  category: {
    id: "cervical-devices",
    name: "Cervical Devices",
    slug: "cervical-devices",
    description: null,
    image_url: null,
    parent_id: null,
    sort_order: 1,
    is_active: true,
    meta_title: null,
    meta_description: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  bundles: [
    {
      id: "bundle-1",
      product_id: "cervicalpro-flagship",
      name: "1x Standard Pack",
      quantity: 1,
      price: 1499,
      compare_at_price: 3999,
      badge: null,
      discount_code: null,
      is_default: false,
      sort_order: 1,
      is_active: true,
      created_at: new Date().toISOString(),
    },
    {
      id: "bundle-2",
      product_id: "cervicalpro-flagship",
      name: "2x Family Double Pack",
      quantity: 2,
      price: 2499,
      compare_at_price: 7998,
      badge: "Most Popular",
      discount_code: "DOUBLE",
      is_default: true,
      sort_order: 2,
      is_active: true,
      created_at: new Date().toISOString(),
    },
    {
      id: "bundle-3",
      product_id: "cervicalpro-flagship",
      name: "3x Ultimate Care Pack",
      quantity: 3,
      price: 3499,
      compare_at_price: 11997,
      badge: "Best Value",
      discount_code: "ULTIMATE",
      is_default: false,
      sort_order: 3,
      is_active: true,
      created_at: new Date().toISOString(),
    },
  ],
  variants: [],
  images: [],
  rating_breakdown: {
    avgRating: 4.9,
    totalReviews: 1420,
    starCounts: { 5: 1240, 4: 150, 3: 20, 2: 6, 1: 4 },
    starPercentages: { 5: 87, 4: 11, 3: 1, 2: 1, 1: 0 },
  },
  recent_reviews: [],
};

export function ProductSection() {
  const [shopifyProduct, setShopifyProduct] = useState<ShopifyProduct | null>(null);
  const [loading, setLoading] = useState(shopifyConfig.enabled);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadProduct() {
      if (!shopifyConfig.enabled) {
        setLoading(false);
        return;
      }

      try {
        const product = await fetchProduct();
        if (product) {
          setShopifyProduct(product);
          shopifyProductState = product;
        } else {
          setError("Product not found");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load product");
      } finally {
        setLoading(false);
      }
    }

    loadProduct();
  }, []);

  const galleryImages = shopifyProduct?.images?.map((img) => img.url) || DEFAULT_FLAGSHIP_PRODUCT.gallery_images;

  return (
    <section id="product" className="py-8 sm:py-12 lg:py-20 bg-white">
      <Container>
        {loading ? (
          <div className="flex items-center justify-center py-12 sm:py-16">
            <div className="text-center">
              <div className="w-8 h-8 sm:w-10 sm:h-10 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-slate-500 text-sm sm:text-base">Loading product details...</p>
            </div>
          </div>
        ) : error ? (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-center mb-6">
            <Icon name="alert-triangle" size={24} className="text-amber-500 mx-auto mb-2" />
            <p className="text-amber-700 font-medium text-sm">{error}</p>
            <p className="text-amber-600 text-xs mt-1">Using fallback product data</p>
          </div>
        ) : null}

        <div className={`grid lg:grid-cols-2 gap-8 lg:gap-14 ${loading ? "opacity-50 pointer-events-none" : ""}`}>
          {/* Left: Gallery (Sticky on Desktop) */}
          <div>
            <div className="lg:sticky lg:top-24 space-y-4">
              <ProductGallery
                images={galleryImages}
                productName={DEFAULT_FLAGSHIP_PRODUCT.name}
                discountPercentage={DEFAULT_FLAGSHIP_PRODUCT.discount_percentage}
                isBestSeller={true}
              />
            </div>
          </div>

          {/* Right: Buy Box Info */}
          <div>
            <ProductInfo
              product={DEFAULT_FLAGSHIP_PRODUCT}
            />
          </div>
        </div>
      </Container>
    </section>
  );
}

// Export getShopifyProduct function for use in other components
export function getShopifyProduct(): ShopifyProduct | null {
  return shopifyProductState;
}

export default ProductSection;
