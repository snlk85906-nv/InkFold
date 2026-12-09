import React, { useState, useEffect } from "react";
import { PenSquare, ShieldCheck } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Modal } from "@/components/ui/Modal";
import { ReviewBreakdown } from "./ReviewBreakdown";
import { ReviewList } from "./ReviewList";
import { ReviewForm } from "./ReviewForm";
import { ImageLightbox } from "@/components/common/ImageLightbox";
import { useProductReviews, useReviewStats } from "@/hooks/useReviews";
import { cn } from "@/lib/utils";
import type { Review } from "@/types/database";
import type { ReviewFilter, ReviewSort } from "@/types/review";

export interface ReviewSectionProps {
  productId: string;
  productName?: string;
  className?: string;
}

export const ReviewSection: React.FC<ReviewSectionProps> = ({
  productId,
  productName = "CervicalPro™ Device",
  className,
}) => {
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [sort, setSort] = useState<ReviewSort>("recent");
  const [page, setPage] = useState<number>(1);
  const [isWriteReviewModalOpen, setIsWriteReviewModalOpen] = useState(false);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);

  // TanStack Query Hooks with keepPreviousData
  const {
    data: reviewsData,
    isLoading: isReviewsLoading,
    isFetching,
  } = useProductReviews(productId, page, filter, sort, 6);

  const { data: statsData } = useReviewStats(productId);

  const stats = statsData || reviewsData?.stats || {
    avgRating: 4.9,
    totalReviews: 892,
    recommendationRate: 97,
    starCounts: { 5: 695, 4: 134, 3: 45, 2: 10, 1: 8 },
    starPercentages: { 5: 78, 4: 15, 3: 5, 2: 1, 1: 1 },
  };

  // State to accumulate reviews when user clicks "Load More"
  const [accumulatedReviews, setAccumulatedReviews] = useState<Review[]>([]);

  useEffect(() => {
    if (reviewsData?.reviews) {
      if (page === 1) {
        // Replace with new page 1 reviews on initial load or filter/sort change
        setAccumulatedReviews(reviewsData.reviews);
      } else {
        // Append newly fetched reviews to the existing list without removing previous items
        setAccumulatedReviews((prev) => {
          const existingIds = new Set(prev.map((r) => r.id));
          const newItems = reviewsData.reviews.filter((r) => !existingIds.has(r.id));
          return [...prev, ...newItems];
        });
      }
    }
  }, [reviewsData, page]);

  const displayedReviews = accumulatedReviews.length > 0 ? accumulatedReviews : (reviewsData?.reviews || []);
  const totalCount = reviewsData?.totalCount ?? displayedReviews.length;
  const totalPages = reviewsData?.totalPages ?? 1;

  // Star bar click handler from Breakdown
  const handleRatingFilterSelect = (newFilter: ReviewFilter) => {
    setFilter((prev) => (prev === newFilter ? "all" : newFilter));
    setPage(1);
  };

  // Filter change from Tabs
  const handleFilterChange = (newFilter: ReviewFilter) => {
    setFilter(newFilter);
    setPage(1);
  };

  // Sort change
  const handleSortChange = (newSort: ReviewSort) => {
    setSort(newSort);
    setPage(1);
  };

  // Load more
  const handleLoadMore = () => {
    if (page < totalPages && !isFetching) {
      setPage((prev) => prev + 1);
    }
  };

  return (
    <section
      id="reviews"
      aria-label="Customer Reviews"
      className={cn("py-8 sm:py-16 md:py-20 bg-[var(--color-bg-secondary)]/60 border-t border-slate-200/80", className)}
    >
      <Container>
        {/* Section Header & Write Review Action */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-8 md:mb-12">
          <div>
            <span className="inline-flex items-center px-2.5 py-0.5 sm:px-3 sm:py-1 mb-1.5 sm:mb-2 text-[11px] sm:text-xs font-bold text-[var(--color-primary-dark)] bg-[var(--color-primary)]/10 rounded-[var(--radius-badge)] border border-[var(--color-primary)]/20">
              Verified Customer Feedback
            </span>
            <h2 className="font-heading text-xl sm:text-3xl md:text-4xl font-extrabold text-[var(--color-text-primary)] tracking-tight">
              Customer Reviews
            </h2>
            <p className="text-xs sm:text-sm md:text-base text-[var(--color-text-secondary)] mt-0.5 sm:mt-1 max-w-xl">
              Authentic reviews, desk setups, and everyday feedback from verified buyers.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsWriteReviewModalOpen(true)}
            className="inline-flex items-center gap-1.5 sm:gap-2 rounded-[var(--radius-button)] bg-[var(--color-bg-dark)] px-4 py-2 sm:px-6 sm:py-3 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] transition-all self-start md:self-auto cursor-pointer"
          >
            <PenSquare className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[var(--color-primary)]" />
            <span>Write a Review</span>
          </button>
        </div>

        {/* 1. Review Breakdown Summary Card */}
        <div className="mb-5 sm:mb-8 md:mb-12">
          <ReviewBreakdown
            stats={stats}
            selectedFilter={filter}
            onSelectRatingFilter={handleRatingFilterSelect}
          />
        </div>

        {/* 2. Review List with Tabs, Sort, and Cards */}
        <div>
          <ReviewList
            reviews={displayedReviews}
            totalCount={totalCount}
            currentPage={page}
            totalPages={totalPages}
            activeFilter={filter}
            activeSort={sort}
            onFilterChange={handleFilterChange}
            onSortChange={handleSortChange}
            onLoadMore={handleLoadMore}
            isLoadingMore={isFetching && page > 1}
            isFetching={isFetching}
            onImageClick={(url) => setLightboxImageUrl(url)}
          />
        </div>
      </Container>

      {/* ─── MODAL 1: WRITE A REVIEW MODAL ───────────────────────── */}
      <Modal
        isOpen={isWriteReviewModalOpen}
        onClose={() => setIsWriteReviewModalOpen(false)}
        size="lg"
        title={
          <span className="flex flex-wrap items-center gap-2">
            <span>Write a Customer Review</span>
            <span className="inline-flex items-center gap-1 rounded-[var(--radius-badge)] bg-[var(--color-primary)]/10 px-2 py-0.5 text-[11px] font-bold text-[var(--color-primary-dark)] border border-[var(--color-primary)]/20">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--color-primary)]" />
              <span>Verified Buyer</span>
            </span>
          </span>
        }
        description="Share your honest experience with paper quality, ink flow, or daily desk use."
      >
        <ReviewForm
          productId={productId}
          productName={productName}
          inModal
          onSuccess={() => setIsWriteReviewModalOpen(false)}
          onCancel={() => setIsWriteReviewModalOpen(false)}
        />
      </Modal>

      {/* ─── MODAL 2: FULLSCREEN PHOTO LIGHTBOX ──────────────────── */}
      <ImageLightbox
        isOpen={Boolean(lightboxImageUrl)}
        src={lightboxImageUrl}
        title="Verified Customer Photo"
        alt={`Customer review for ${productName}`}
        onClose={() => setLightboxImageUrl(null)}
      />
    </section>
  );
};

export default ReviewSection;
