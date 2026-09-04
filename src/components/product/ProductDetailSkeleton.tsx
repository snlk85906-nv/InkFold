import React from "react";
import { Container } from "@/components/ui/Container";

export const ProductDetailSkeleton: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-50/50 pb-20 pt-6 animate-pulse">
      <Container>
        {/* Breadcrumb Skeleton */}
        <div className="flex items-center gap-2 mb-8">
          <div className="h-4 w-16 bg-slate-200 rounded-md" />
          <div className="h-4 w-4 bg-slate-200 rounded-md" />
          <div className="h-4 w-28 bg-slate-200 rounded-md" />
          <div className="h-4 w-4 bg-slate-200 rounded-md" />
          <div className="h-4 w-44 bg-slate-200 rounded-md" />
        </div>

        {/* Main PDP Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
          {/* Left Column: Gallery Showcase Skeleton (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Main Stage Image */}
            <div className="relative aspect-square w-full rounded-3xl bg-slate-200/90 border border-slate-200 shadow-sm overflow-hidden flex items-center justify-center">
              <div className="h-16 w-16 rounded-full bg-slate-300/60" />
            </div>

            {/* Thumbnail Carousel Row */}
            <div className="flex gap-3 overflow-hidden pt-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-20 w-20 shrink-0 rounded-2xl bg-slate-200 border border-slate-200/80"
                />
              ))}
            </div>

            {/* Extra Benefits Banner Skeleton */}
            <div className="hidden lg:grid grid-cols-3 gap-3 pt-4">
              <div className="h-20 rounded-2xl bg-slate-200/80" />
              <div className="h-20 rounded-2xl bg-slate-200/80" />
              <div className="h-20 rounded-2xl bg-slate-200/80" />
            </div>
          </div>

          {/* Right Column: Buy Box & Product Info Skeleton (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Category & Badge Row */}
            <div className="flex items-center justify-between">
              <div className="h-6 w-32 rounded-full bg-slate-200" />
              <div className="h-6 w-24 rounded-full bg-slate-200" />
            </div>

            {/* Product Title (2 lines) */}
            <div className="space-y-2.5">
              <div className="h-8 w-full rounded-xl bg-slate-200" />
              <div className="h-8 w-3/4 rounded-xl bg-slate-200" />
            </div>

            {/* Star Rating & Reviews */}
            <div className="flex items-center gap-3">
              <div className="h-5 w-28 rounded-md bg-slate-200" />
              <div className="h-4 w-32 rounded-md bg-slate-200" />
            </div>

            {/* Price Box */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
              <div className="flex items-baseline gap-3">
                <div className="h-9 w-28 rounded-lg bg-slate-200" />
                <div className="h-5 w-20 rounded-lg bg-slate-200" />
                <div className="h-6 w-20 rounded-full bg-emerald-100" />
              </div>
              <div className="h-4 w-48 rounded bg-slate-200" />
            </div>

            {/* Urgency Countdown Timer Skeleton */}
            <div className="rounded-2xl border border-amber-200/60 bg-amber-50/40 p-3.5 flex items-center justify-between">
              <div className="h-4 w-32 rounded bg-amber-200/70" />
              <div className="h-6 w-24 rounded-lg bg-amber-200/70" />
            </div>

            {/* Bundle Deals Skeleton */}
            <div className="space-y-3 pt-2">
              <div className="h-4 w-36 rounded bg-slate-200" />
              <div className="space-y-2.5">
                <div className="h-16 w-full rounded-2xl bg-slate-200/90" />
                <div className="h-16 w-full rounded-2xl bg-slate-200/90" />
                <div className="h-16 w-full rounded-2xl bg-slate-200/90" />
              </div>
            </div>

            {/* Action Buttons (Quantity + Add to Cart + Buy Now) */}
            <div className="space-y-3 pt-2">
              <div className="flex gap-3">
                <div className="h-14 w-28 rounded-2xl bg-slate-200" />
                <div className="h-14 flex-1 rounded-2xl bg-slate-200" />
              </div>
              <div className="h-14 w-full rounded-2xl bg-emerald-200/70" />
            </div>

            {/* Trust Badges 4-Grid */}
            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-200/80">
              <div className="h-14 rounded-xl bg-slate-200/70" />
              <div className="h-14 rounded-xl bg-slate-200/70" />
              <div className="h-14 rounded-xl bg-slate-200/70" />
              <div className="h-14 rounded-xl bg-slate-200/70" />
            </div>
          </div>
        </div>

        {/* Tabbed Content Accordion Skeleton */}
        <div className="mt-16 pt-12 border-t border-slate-200 max-w-4xl mx-auto space-y-4">
          <div className="h-10 w-full rounded-2xl bg-slate-200" />
          <div className="h-36 w-full rounded-2xl bg-slate-200" />
        </div>
      </Container>
    </div>
  );
};

export default ProductDetailSkeleton;
