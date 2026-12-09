import React, { useEffect, useState, useMemo } from "react";
import { useParams, Link } from "react-router-dom";

import { useQueryClient } from "@tanstack/react-query";
import { Container } from "@/components/ui/Container";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { SEOHead } from "@/components/common/SEOHead";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { TrustBadges } from "@/components/common/TrustBadges";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductInfo } from "@/components/product/ProductInfo";
import { ProductDescriptionTabs } from "@/components/product/ProductDescriptionTabs";
import { RelatedProducts } from "@/components/product/RelatedProducts";
import { StickyBuyBar } from "@/components/product/StickyBuyBar";
import { ProductFAQ } from "@/components/product/ProductFAQ";
import { ProductDetailSkeleton } from "@/components/product/ProductDetailSkeleton";
import { RecentlyViewed, recordRecentlyViewed } from "@/components/product/RecentlyViewed";
import { ReviewSection } from "@/components/review/ReviewSection";
import { useProduct } from "@/hooks/useProducts";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { supabase } from "@/lib/supabase";
import { queryKeys } from "@/config/queryKeys";
import type { StoreInfo } from "@/types/storeSettings";
import { cn, formatPrice } from "@/lib/utils";
import type { ProductDetail } from "@/types/product";
import type { ProductVariant, BundleConfig } from "@/types/database";

export interface ProductDetailPageProps {
  previewProduct?: ProductDetail | null;
  isPreview?: boolean;
}

export default function ProductDetailPage({
  previewProduct = null,
  isPreview = false,
}: ProductDetailPageProps = {}) {
  const { slug } = useParams<{ slug: string }>();
  const queryClient = useQueryClient();
  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");
  const storeName = storeInfo?.store_name || "Inkfold";

  // Fetch product from Supabase Query Hook (skipped in live preview mode)
  const { data: dbProduct, isLoading, isPending, isError, refetch } = useProduct(
    isPreview ? undefined : slug
  );
  const isInitialLoading = !isPreview && (isLoading || isPending) && !dbProduct;

  const product: ProductDetail | null = isPreview
    ? previewProduct || null
    : dbProduct || null;

  // Selected Variant and Bundle states lifted up to synchronize Buy Box & StickyBuyBar
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(() => {
    if (product?.variants && product.variants.length > 0) {
      return product.variants[0];
    }
    return null;
  });

  const [selectedBundle, setSelectedBundle] = useState<BundleConfig | null>(() => {
    if (product?.bundles && product.bundles.length > 0) {
      return product.bundles.find((b) => b.is_default) || product.bundles[0];
    }
    return null;
  });

  // Keep variant and bundle synced when product loads or changes in real-time
  useEffect(() => {
    if (!product) return;
    if (product.bundles && product.bundles.length > 0) {
      setSelectedBundle((prev) => {
        if (prev) {
          const fresh = product.bundles.find((b) => b.id === prev.id || b.name === prev.name);
          if (fresh) return fresh;
        }
        return product.bundles.find((b) => b.is_default) || product.bundles[0];
      });
    } else {
      setSelectedBundle(null);
    }

    if (product.variants && product.variants.length > 0) {
      setSelectedVariant((prev) => {
        if (prev) {
          const fresh = product.variants.find((v) => v.id === prev.id || v.name === prev.name);
          if (fresh) return fresh;
        }
        return product.variants[0];
      });
    } else {
      setSelectedVariant(null);
    }
  }, [product?.id, product?.bundles, product?.variants]);

  // Real-time Supabase Subscription for live product, variant, and bundle updates
  useEffect(() => {
    if (isPreview || !product?.id) return;

    const channel = supabase
      .channel(`product_realtime_${product.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bundle_configs",
          filter: `product_id=eq.${product.id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: queryKeys.products.detail(slug || "") });
          refetch();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "products",
          filter: `id=eq.${product.id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: queryKeys.products.detail(slug || "") });
          refetch();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "product_variants",
          filter: `product_id=eq.${product.id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: queryKeys.products.detail(slug || "") });
          refetch();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [product?.id, slug, queryClient, refetch]);

  // Pricing calculations for current selection
  const effectivePrice = useMemo(() => {
    if (!product) return 0;
    if (selectedBundle) {
      return selectedBundle.price;
    }
    if (selectedVariant) {
      return selectedVariant.price;
    }
    return product.base_price;
  }, [product, selectedBundle, selectedVariant]);

  const effectiveCompareAtPrice = useMemo(() => {
    if (!product) return null;
    if (selectedBundle) {
      return (
        selectedBundle.compare_at_price ||
        (product.base_price * selectedBundle.quantity > selectedBundle.price
          ? product.base_price * selectedBundle.quantity
          : null)
      );
    }
    if (selectedVariant) {
      return selectedVariant.compare_at_price;
    }
    return product.compare_at_price;
  }, [product, selectedBundle, selectedVariant]);

  // Track product in Recently Viewed localStorage
  useEffect(() => {
    if (isPreview) return;
    if (product) {
      recordRecentlyViewed({
        id: product.id,
        name: product.name,
        slug: product.slug,
        base_price: product.base_price,
        compare_at_price: product.compare_at_price,
        primary_image: product.primary_image,
        category_name: product.category?.name || "Stationery",
        category_slug: product.category?.slug || "notebooks-journals",
        category_id: product.category_id,
        stock_quantity: product.stock_quantity,
        is_in_stock: product.stock_quantity > 0,
        is_featured: product.is_featured,
        sales_count: product.sales_count,
        avg_rating: product.avg_rating,
        review_count: product.review_count,
        tags: product.tags,
        discount_percentage: product.discount_percentage,
      });
    }
  }, [product, isPreview]);

  // Scroll to reviews helper
  const handleScrollToReviews = () => {
    const el = document.getElementById("reviews");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  if (isInitialLoading) {
    return <ProductDetailSkeleton />;
  }

  if (isError) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[var(--color-bg-secondary)]/50 py-16">
        <Container size="narrow">
          <ErrorState
            title="Failed to Load Product Details"
            message="We were unable to load the product information from the catalog. Please verify your connection and try again."
            onRetry={() => {
              queryClient.invalidateQueries();
              refetch();
            }}
            homeLink="/products"
          />
        </Container>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[var(--color-bg-secondary)]/50 py-16">
        <Container size="narrow">
          <EmptyState
            title="Product Not Found"
            description="The stationery item you are looking for does not exist or may have been moved."
            action={{
              label: "Explore All Products",
              href: "/products",
              variant: "primary",
            }}
          />
        </Container>
      </div>
    );
  }


  const categoryName = product.category?.name || "Stationery";
  const categorySlug = product.category?.slug || "notebooks-journals";

  const pdpTitle = product.meta_title || `${product.name} — Stationery & Tools`;

  const pdpDescription =
    product.meta_description ||
    product.short_description ||
    `Shop ${product.name} online with free shipping over ₹499 and 7-day easy returns across India.`;

  const canonicalPath = `/products/${product.slug}`;
  const canonicalUrl = typeof window !== "undefined"
    ? `${window.location.origin}${canonicalPath}`
    : `https://netrava.com${canonicalPath}`;
  const primaryImage =
    product.primary_image ||
    (product.gallery_images && product.gallery_images[0]) ||
    "https://netrava.com/og-image.jpg";
  const galleryImages =
    product.gallery_images && product.gallery_images.length > 0
      ? product.gallery_images
      : [primaryImage];

  // Google Product Structured Data (JSON-LD)
  const productSchema = {
    "@context": "https://schema.org/",
    "@type": "Product",
    name: product.name,
    image: galleryImages,
    description: product.short_description || product.description || product.name,
    sku: product.sku || product.slug,
    brand: {
      "@type": "Brand",
      name: storeName,
    },
    offers: {
      "@type": "Offer",
      url: canonicalUrl,
      priceCurrency: "INR",
      price: product.base_price,
      priceValidUntil: new Date(Date.now() + 1000 * 60 * 60 * 24 * 365).toISOString().split("T")[0],
      availability:
        product.stock_quantity > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
    ...(product.rating_breakdown?.totalReviews || product.avg_rating
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue:
              product.rating_breakdown?.avgRating || product.avg_rating || 4.8,
            reviewCount:
              product.rating_breakdown?.totalReviews || product.review_count || 1,
            bestRating: "5",
            worstRating: "1",
          },
        }
      : {}),
  };

  return (
    <div className="min-h-screen bg-[var(--color-bg-secondary)]/50 pb-20">
      {/* ─── DYNAMIC SEO HEAD WITH JSON-LD ─────────────────────────── */}
      <SEOHead
        title={pdpTitle}
        description={pdpDescription}
        ogImage={primaryImage}
        canonicalPath={canonicalPath}
        canonicalUrl={canonicalUrl}
        ogType="product"
        noIndex={isPreview}
        structuredData={productSchema}
      />

      {/* ─── TOP BREADCRUMBS ────────────────────────────────────────── */}
      <div className="border-b border-slate-200/80 bg-white py-3 sm:py-4">
        <Container>
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: categoryName, href: `/category/${categorySlug}` },
              { label: product.name },
            ]}
          />
        </Container>
      </div>

      {/* ─── ABOVE THE FOLD: GALLERY (50%) + BUY BOX (50%) ─────────── */}
      <section className="py-6 sm:py-10">
        <Container>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            {/* Left: Product Gallery (Sticky on Desktop) */}
            <div className="lg:col-span-6">
              <div className="lg:sticky lg:top-24 space-y-4">
                <ProductGallery
                  images={
                    product.gallery_images && product.gallery_images.length > 0
                      ? product.gallery_images
                      : [product.primary_image]
                  }
                  productName={product.name}
                  discountPercentage={product.discount_percentage}
                  isBestSeller={product.is_featured}
                />
              </div>
            </div>

            {/* Right: Buy Box Info */}
            <div id="product-buy-box" className="lg:col-span-6">
              <ProductInfo
                product={product}
                selectedVariant={selectedVariant}
                selectedBundle={selectedBundle}
                onVariantChange={setSelectedVariant}
                onBundleChange={setSelectedBundle}
                onReviewClick={handleScrollToReviews}
              />
            </div>
          </div>
        </Container>
      </section>

      {/* ─── PRODUCT DETAILS TABS (BELOW THE FOLD) ─────────────────── */}
      <ProductDescriptionTabs
        product={product}
        categoryName={categoryName}
        tabs={product.description_tabs}
      />

      {/* ─── DYNAMIC CUSTOMER REVIEWS SECTION ──────────────────────── */}
      <ReviewSection productId={product.id} productName={product.name} />

      {/* ─── CRO TRUST BADGES (PRODUCT FOOTER POSITION) ───────────── */}
      <section className="py-8 bg-white/60 border-y border-slate-200/80">
        <Container>
          <TrustBadges position="product_footer" columns={4} />
        </Container>
      </section>

      {/* ─── PRODUCT FAQS ACCORDION ────────────────────────────────── */}
      <ProductFAQ faqs={product.faqs} productName={product.name} />

      {/* ─── RELATED PRODUCTS CAROUSEL ─────────────────────────────── */}
      <RelatedProducts
        currentProductId={product.id}
        categoryId={product.category_id}
        categorySlug={categorySlug}
        tags={product.tags}
      />

      {/* ─── RECENTLY VIEWED SHELF ─────────────────────────────────── */}
      <RecentlyViewed currentProductId={product.id} />

      {/* ─── STICKY BUY BAR (SCROLL-TRIGGERED) ─────────────────────── */}
      <StickyBuyBar
        product={product}
        selectedVariant={selectedVariant}
        selectedBundle={selectedBundle}
        price={effectivePrice}
        compareAtPrice={effectiveCompareAtPrice}
        targetBuyBoxId="product-buy-box"
      />
    </div>
  );
}
