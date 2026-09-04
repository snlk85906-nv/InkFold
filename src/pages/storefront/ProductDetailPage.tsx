import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

import {
  ShieldCheck,
  Truck,
  RotateCcw,
  CheckCircle2,
  Package,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Container } from "@/components/ui/Container";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { SEOHead } from "@/components/common/SEOHead";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/Tabs";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductInfo } from "@/components/product/ProductInfo";
import { RelatedProducts } from "@/components/product/RelatedProducts";
import { StickyBuyBar } from "@/components/product/StickyBuyBar";
import { ProductFAQ } from "@/components/product/ProductFAQ";
import { ProductDetailSkeleton } from "@/components/product/ProductDetailSkeleton";
import { RecentlyViewed, recordRecentlyViewed } from "@/components/product/RecentlyViewed";
import { ReviewSection } from "@/components/review/ReviewSection";
import { useProduct } from "@/hooks/useProducts";
import { cn, formatPrice } from "@/lib/utils";
import type { ProductDetail } from "@/types/product";

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const queryClient = useQueryClient();

  // Fetch product from Supabase Query Hook
  const { data: dbProduct, isLoading, isError, refetch } = useProduct(slug);

  const product: ProductDetail | null = dbProduct || null;

  // Track product in Recently Viewed localStorage
  useEffect(() => {
    if (product) {
      recordRecentlyViewed({
        id: product.id,
        name: product.name,
        slug: product.slug,
        base_price: product.base_price,
        compare_at_price: product.compare_at_price,
        primary_image: product.primary_image,
        category_name: product.category?.name || "Orthopedic",
        category_slug: product.category?.slug || "cervical-devices",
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
  }, [product]);

  // Scroll to reviews helper
  const handleScrollToReviews = () => {
    const el = document.getElementById("reviews");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  if (isLoading) {
    return <ProductDetailSkeleton />;
  }

  if (isError) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-slate-50/50 py-16">
        <Container size="narrow">
          <ErrorState
            title="Failed to Load Product Details"
            message="We were unable to load the product information from our medical catalog. Please verify your connection and try again."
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
      <div className="min-h-[70vh] flex items-center justify-center bg-slate-50/50 py-16">
        <Container size="narrow">
          <EmptyState
            title="Product Not Found"
            description="The orthopedic product you are looking for does not exist or may have been discontinued."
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


  const categoryName = product.category?.name || "Orthopedic Care";
  const categorySlug = product.category?.slug || "cervical-devices";

  const pdpTitle =
    product.meta_title ||
    (product.short_description
      ? `${product.name} — ${product.short_description} | Cervical Pro`
      : `${product.name} | Cervical Pro`);

  const pdpDescription =
    product.meta_description ||
    product.short_description ||
    `Buy ${product.name} online at Cervical Pro. Physician-approved orthopedic pain relief with fast shipping and 30-day money-back guarantee.`;

  const canonicalUrl = `https://cervicalpro.com/products/${product.slug}`;
  const primaryImage =
    product.primary_image ||
    (product.gallery_images && product.gallery_images[0]) ||
    "https://cervicalpro.com/og-image.jpg";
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
      name: "Cervical Pro",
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
    <div className="min-h-screen bg-slate-50/50 pb-20">
      {/* ─── DYNAMIC SEO HEAD WITH JSON-LD ─────────────────────────── */}
      <SEOHead
        title={pdpTitle}
        description={pdpDescription}
        ogImage={primaryImage}
        canonicalUrl={canonicalUrl}
        ogType="product"
        jsonLd={productSchema}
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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left: Product Gallery (Sticky on Desktop) */}
            <div className="lg:col-span-6 lg:sticky lg:top-24 lg:self-start">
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

            {/* Right: Buy Box Info */}
            <div id="product-buy-box" className="lg:col-span-6">
              <ProductInfo product={product} onReviewClick={handleScrollToReviews} />
            </div>
          </div>
        </Container>
      </section>

      {/* ─── PRODUCT DETAILS TABS (BELOW THE FOLD) ─────────────────── */}
      <section className="py-10 sm:py-16 bg-white border-t border-slate-200/80">
        <Container>
          <Tabs defaultValue="description" className="space-y-6 sm:space-y-8">
            {/* Tabs Navigation (Responsive scrollable tab bar on mobile) */}
            <div className="border-b border-slate-200">
              <TabsList
                variant="underline"
                className="overflow-x-auto scrollbar-none flex-nowrap gap-2 sm:gap-6 pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 w-full"
              >
                <TabsTrigger
                  value="description"
                  className="pb-3 px-2 sm:px-3 text-xs sm:text-sm md:text-base font-semibold shrink-0 whitespace-nowrap"
                >
                  Description & Benefits
                </TabsTrigger>
                <TabsTrigger
                  value="specifications"
                  className="pb-3 px-2 sm:px-3 text-xs sm:text-sm md:text-base font-semibold shrink-0 whitespace-nowrap"
                >
                  Technical Specs
                </TabsTrigger>
                <TabsTrigger
                  value="shipping"
                  className="pb-3 px-2 sm:px-3 text-xs sm:text-sm md:text-base font-semibold shrink-0 whitespace-nowrap"
                >
                  Shipping & Delivery
                </TabsTrigger>
                <TabsTrigger
                  value="returns"
                  className="pb-3 px-2 sm:px-3 text-xs sm:text-sm md:text-base font-semibold shrink-0 whitespace-nowrap"
                >
                  30-Day Risk-Free Trial
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Tab 1: Description */}
            <TabsContent value="description" className="space-y-6 animate-fade-in">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
                <div className="lg:col-span-7 space-y-4 text-slate-700 leading-relaxed text-xs sm:text-sm md:text-base">
                  <h3 className="font-heading text-lg sm:text-xl font-bold text-slate-900">
                    Why Physicians Recommend This Solution
                  </h3>
                  {product.description ? (
                    <div
                      className="prose prose-slate max-w-none text-slate-700 space-y-3 text-xs sm:text-sm md:text-base"
                      dangerouslySetInnerHTML={{ __html: product.description }}
                    />
                  ) : (
                    <p>{product.short_description}</p>
                  )}

                  <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                    <div className="flex items-center gap-2 rounded-xl bg-emerald-50/60 p-2.5 sm:p-3 border border-emerald-100 text-xs font-semibold text-emerald-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>Expands Intervertebral Discs</span>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-emerald-50/60 p-2.5 sm:p-3 border border-emerald-100 text-xs font-semibold text-emerald-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>Alleviates Pinched Nerves</span>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-emerald-50/60 p-2.5 sm:p-3 border border-emerald-100 text-xs font-semibold text-emerald-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>Restores Natural Spine Curve</span>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-emerald-50/60 p-2.5 sm:p-3 border border-emerald-100 text-xs font-semibold text-emerald-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>Releases Shoulder Knots</span>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-50 p-5 sm:p-6 text-center">
                  <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 mx-auto mb-3 sm:mb-4">
                    <ShieldCheck className="h-7 w-7 sm:h-8 sm:w-8" />
                  </div>
                  <h4 className="font-heading text-base sm:text-lg font-bold text-slate-900 mb-1">
                    Physician Quality Tested
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Clinically tested for biocompatibility, cervical safety standards, and progressive spinal decompression efficacy.
                  </p>
                </div>
              </div>
            </TabsContent>

            {/* Tab 2: Specifications Table */}
            <TabsContent value="specifications" className="animate-fade-in">
              <div className="w-full max-w-3xl overflow-x-auto rounded-2xl border border-slate-200 shadow-2xs">
                <table className="w-full text-left text-xs sm:text-sm">
                  <tbody className="divide-y divide-slate-200">
                    <tr className="bg-slate-50/70">
                      <td className="py-2.5 px-3 sm:py-3 sm:px-4 font-bold text-slate-900 w-1/3 min-w-[120px]">SKU Model</td>
                      <td className="py-2.5 px-3 sm:py-3 sm:px-4 text-slate-700 font-mono">{product.sku || "CP-ORTHO-01"}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 sm:py-3 sm:px-4 font-bold text-slate-900 min-w-[120px]">Material Composition</td>
                      <td className="py-2.5 px-3 sm:py-3 sm:px-4 text-slate-700">Hypoallergenic Medical-Grade Velour & Memory Latex</td>
                    </tr>
                    <tr className="bg-slate-50/70">
                      <td className="py-2.5 px-3 sm:py-3 sm:px-4 font-bold text-slate-900 min-w-[120px]">Recommended Usage</td>
                      <td className="py-2.5 px-3 sm:py-3 sm:px-4 text-slate-700">10–15 minutes, 1–2 times daily</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 sm:py-3 sm:px-4 font-bold text-slate-900 min-w-[120px]">Category</td>
                      <td className="py-2.5 px-3 sm:py-3 sm:px-4 text-slate-700">{categoryName}</td>
                    </tr>
                    <tr className="bg-slate-50/70">
                      <td className="py-2.5 px-3 sm:py-3 sm:px-4 font-bold text-slate-900 min-w-[120px]">Warranty</td>
                      <td className="py-2.5 px-3 sm:py-3 sm:px-4 text-slate-700">1-Year Full Manufacturer Replacement Guarantee</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 sm:py-3 sm:px-4 font-bold text-slate-900 min-w-[120px]">In the Box</td>
                      <td className="py-2.5 px-3 sm:py-3 sm:px-4 text-slate-700">1x Device, User Manual, Quick-Start Posture Chart</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </TabsContent>

            {/* Tab 3: Shipping & Delivery */}
            <TabsContent value="shipping" className="animate-fade-in space-y-4 text-slate-700 text-xs sm:text-sm leading-relaxed max-w-3xl">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 pb-3 sm:pb-4">
                <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <Truck className="h-5 w-5 sm:h-6 sm:w-6 text-emerald-600 mb-1.5 sm:mb-2" />
                  <div className="font-bold text-slate-900 text-xs sm:text-sm">Express Transit</div>
                  <div className="text-[11px] sm:text-xs text-slate-500 mt-0.5 sm:mt-1">2 to 4 business days delivery anywhere across India.</div>
                </div>
                <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <Package className="h-5 w-5 sm:h-6 sm:w-6 text-indigo-600 mb-1.5 sm:mb-2" />
                  <div className="font-bold text-slate-900 text-xs sm:text-sm">Same-Day Dispatch</div>
                  <div className="text-[11px] sm:text-xs text-slate-500 mt-0.5 sm:mt-1">Orders placed before 2 PM IST ship the same day.</div>
                </div>
                <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <ShieldCheck className="h-5 w-5 sm:h-6 sm:w-6 text-blue-600 mb-1.5 sm:mb-2" />
                  <div className="font-bold text-slate-900 text-xs sm:text-sm">Live SMS Tracking</div>
                  <div className="text-[11px] sm:text-xs text-slate-500 mt-0.5 sm:mt-1">Real-time WhatsApp and SMS tracking updates provided.</div>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                We partner with Bluedart, Delhivery, and Xpressbees to ensure safe, tamper-proof doorstep delivery. Free shipping is automatically applied on all orders above ₹999.
              </p>
            </TabsContent>

            {/* Tab 4: 30-Day Risk-Free Trial */}
            <TabsContent value="returns" className="animate-fade-in space-y-4 text-slate-700 text-xs sm:text-sm leading-relaxed max-w-3xl">
              <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1.5 sm:space-y-2">
                <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm sm:text-base">
                  <RotateCcw className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-700 shrink-0" />
                  <span>100% Risk-Free 30-Day In-Home Trial</span>
                </div>
                <p className="text-xs sm:text-sm text-emerald-800 leading-relaxed">
                  We are confident you will experience profound neck comfort. Try your product for a full 30 days. If you're not completely pain-free and delighted, contact our support team for an effortless return and 100% refund.
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </Container>
      </section>

      {/* ─── DYNAMIC CUSTOMER REVIEWS SECTION ──────────────────────── */}
      <ReviewSection productId={product.id} productName={product.name} />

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
        targetBuyBoxId="product-buy-box"
      />
    </div>
  );
}
