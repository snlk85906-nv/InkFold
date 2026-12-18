import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Star,
  Upload,
  X,
  ShieldCheck,
  Loader2,
  Lock,
  Sparkles,
  AlertCircle,
  Plus,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useSubmitReview, useUserCanReview } from "@/hooks/useReviews";
import { cn } from "@/lib/utils";
import { validateUploadedFile, isSafeExternalUrl } from "@/utils/security";

export interface ReviewFormProps {
  productId: string;
  productName?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
  inModal?: boolean;
  className?: string;
}

const RATING_LABELS: Record<number, string> = {
  1: "1 Star — Poor (Needs improvement)",
  2: "2 Stars — Fair (Below expectations)",
  3: "3 Stars — Average (Met expectations)",
  4: "4 Stars — Very Good (Satisfied)",
  5: "5 Stars — Outstanding (Highly recommended!)",
};

export const ReviewForm: React.FC<ReviewFormProps> = ({
  productId,
  productName = "this product",
  onSuccess,
  onCancel,
  inModal = false,
  className,
}) => {
  const { user, profile, isAuthenticated } = useAuth();
  const { canReview, hasPurchased, eligibleOrderId, isLoading: isCheckingEligibility } =
    useUserCanReview(productId);
  const submitReview = useSubmitReview();

  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [reviewerName, setReviewerName] = useState(profile?.full_name || "");
  const [reviewerLocation, setReviewerLocation] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [customImageUrl, setCustomImageUrl] = useState("");
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // 1. Loading State while checking eligibility
  if (isCheckingEligibility) {
    return (
      <div
        className={cn(
          "text-center animate-pulse",
          inModal
            ? "py-10"
            : "rounded-[var(--radius-card)] border border-slate-200 bg-white p-8"
        )}
      >
        <Loader2 className="h-8 w-8 text-[var(--color-primary)] animate-spin mx-auto mb-3" />
        <p className="text-sm font-medium text-[var(--color-text-secondary)]">Checking verified purchase status...</p>
      </div>
    );
  }

  // 2. Unauthenticated State
  if (!isAuthenticated) {
    return (
      <div
        className={cn(
          "text-center space-y-4",
          inModal
            ? "py-4"
            : "rounded-[var(--radius-card)] border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs"
        )}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
          <Lock className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <h3 className="font-heading text-lg font-bold text-[var(--color-text-primary)]">
            Sign In to Leave a Review
          </h3>
          <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] max-w-md mx-auto">
            To ensure genuine verified customer feedback, only registered customers who
            have purchased {productName} can write a review.
          </p>
        </div>
        <div className="pt-2 flex items-center justify-center gap-3">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-[var(--radius-button)] bg-[var(--color-bg-dark)] px-6 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[var(--color-primary)] transition-colors shadow-xs"
          >
            Sign In to Account
          </Link>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-[var(--radius-button)] border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-[var(--color-bg-secondary)]"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    );
  }

  // 3. User logged in but not purchased (if strict)
  if (!canReview && !hasPurchased) {
    return (
      <div className="rounded-[var(--radius-card)] border border-amber-200 bg-amber-50/60 p-6 sm:p-8 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h3 className="font-heading text-lg font-bold text-[var(--color-text-primary)]">
          Verified Purchase Required
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
          We couldn't find a delivered order for {productName} in your account. You will be able to
          share your review once you purchase and experience the product!
        </p>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="mt-2 rounded-[var(--radius-button)] bg-white border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-[var(--color-bg-secondary)]"
          >
            Close
          </button>
        )}
      </div>
    );
  }

  // Handle local file selection
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const remainingSlots = 3 - images.length;
    const filesToProcess = Array.from(files).slice(0, remainingSlots);

    for (const file of filesToProcess) {
      const check = await validateUploadedFile(file, { maxSizeBytes: 5 * 1024 * 1024 });
      if (!check.valid) {
        setErrors((prev) => ({
          ...prev,
          images: check.error || "Please upload a valid PNG, JPEG, GIF, or WebP image under 5MB.",
        }));
        continue;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setImages((prev) => (prev.length < 3 ? [...prev, event.target!.result as string] : prev));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = customImageUrl.trim();
    if (!trimmed) return;
    if (!isSafeExternalUrl(trimmed)) {
      setErrors((prev) => ({
        ...prev,
        images: "Please enter a valid http:// or https:// image URL.",
      }));
      return;
    }
    if (images.length >= 3) {
      setErrors((prev) => ({ ...prev, images: "Maximum 3 images allowed" }));
      return;
    }
    setImages((prev) => [...prev, trimmed]);
    setCustomImageUrl("");
    setShowUrlInput(false);
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Form Validation
  const validateForm = () => {
    const errs: Record<string, string> = {};
    if (!rating || rating < 1 || rating > 5) {
      errs.rating = "Please select a star rating";
    }
    if (!title.trim()) {
      errs.title = "Please enter a headline for your review";
    } else if (title.trim().length < 4) {
      errs.title = "Review headline must be at least 4 characters";
    }
    if (!body.trim()) {
      errs.body = "Please write your review feedback";
    } else if (body.trim().length < 15) {
      errs.body = "Review body must be at least 15 characters";
    }
    if (!reviewerName.trim() && !profile?.full_name) {
      errs.reviewerName = "Please enter your name";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Form Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      await submitReview.mutateAsync({
        productId,
        orderId: eligibleOrderId,
        rating,
        title: title.trim(),
        body: body.trim(),
        images,
        reviewerName: reviewerName.trim() || profile?.full_name || "Verified Customer",
        reviewerLocation: reviewerLocation.trim() || "India",
      });

      // Reset form
      setTitle("");
      setBody("");
      setImages([]);
      setRating(5);
      onSuccess?.();
    } catch {
      // Error handled by mutation hook
    }
  };

  const activeStarRating = hoverRating !== null ? hoverRating : rating;

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "space-y-5",
        !inModal &&
          "rounded-[var(--radius-card)] border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs",
        className
      )}
    >
      {/* Header with Verified Badge (rendered inline when not inside Modal) */}
      {!inModal && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-heading text-lg sm:text-xl font-bold text-[var(--color-text-primary)]">
                Write a Verified Customer Review
              </h3>
              <span className="inline-flex items-center gap-1 rounded-[var(--radius-badge)] bg-[var(--color-primary)]/10 px-2 py-0.5 text-[11px] font-bold text-[var(--color-primary-dark)] border border-[var(--color-primary)]/20">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                <span>Verified Buyer</span>
              </span>
            </div>
            <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
              Share your honest experience with paper quality, ink flow, or daily desk use.
            </p>
          </div>
        </div>
      )}

      {/* 1. Rating Selector (Clickable Stars) */}
      <div className="space-y-2">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
          Overall Rating <span className="text-rose-500">*</span>
        </label>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div
            className="flex items-center gap-1"
            onMouseLeave={() => setHoverRating(null)}
          >
            {[1, 2, 3, 4, 5].map((starValue) => (
              <button
                key={starValue}
                type="button"
                onClick={() => setRating(starValue)}
                onMouseEnter={() => setHoverRating(starValue)}
                className="p-1 rounded-lg hover:bg-amber-50/60 focus:outline-none focus:ring-2 focus:ring-amber-400 transition-all cursor-pointer"
                aria-label={`Rate ${starValue} out of 5 stars`}
              >
                <Star
                  className={cn(
                    "h-7 w-7 transition-transform duration-150",
                    starValue <= activeStarRating
                      ? "text-amber-400 fill-amber-400 scale-110"
                      : "text-slate-200 fill-slate-100"
                  )}
                />
              </button>
            ))}
          </div>

          <span className="text-xs sm:text-sm font-semibold text-slate-700">
            {RATING_LABELS[activeStarRating]}
          </span>
        </div>
        {errors.rating && <p className="text-xs font-bold text-rose-500">{errors.rating}</p>}
      </div>

      {/* 2. Review Headline / Title */}
      <div className="space-y-1.5">
        <label htmlFor="review-title" className="block text-xs font-bold text-slate-700">
          Review Headline <span className="text-rose-500">*</span>
        </label>
        <input
          id="review-title"
          type="text"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (errors.title) setErrors((prev) => ({ ...prev, title: "" }));
          }}
          placeholder="e.g. Smooth ink flow and zero bleed-through!"
          maxLength={100}
          className={cn(
            "w-full rounded-xl border bg-white px-4 py-2.5 text-xs sm:text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] shadow-2xs focus:outline-none focus:ring-2 transition-all",
            errors.title
              ? "border-rose-400 focus:ring-rose-400"
              : "border-slate-200 focus:border-[var(--color-primary)] focus:ring-[var(--color-primary)]"
          )}
        />
        {errors.title && <p className="text-xs font-bold text-rose-500">{errors.title}</p>}
      </div>

      {/* 3. Review Body / Description */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="review-body" className="block text-xs font-bold text-slate-700">
            Detailed Review <span className="text-rose-500">*</span>
          </label>
          <span className="text-[11px] text-[var(--color-text-muted)] font-mono">
            {body.length} / 1000 characters
          </span>
        </div>
        <textarea
          id="review-body"
          rows={4}
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            if (errors.body) setErrors((prev) => ({ ...prev, body: "" }));
          }}
          placeholder="What do you think of this stationery item? Share your thoughts on paper quality, ink flow, build, or daily desk usage..."
          maxLength={1000}
          className={cn(
            "w-full rounded-xl border bg-white p-4 text-xs sm:text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] shadow-2xs focus:outline-none focus:ring-2 transition-all resize-y",
            errors.body
              ? "border-rose-400 focus:ring-rose-400"
              : "border-slate-200 focus:border-[var(--color-primary)] focus:ring-[var(--color-primary)]"
          )}
        />
        {errors.body && <p className="text-xs font-bold text-rose-500">{errors.body}</p>}
      </div>

      {/* 4. Review Photos Upload (Up to 3 images) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="block text-xs font-bold text-slate-700">
            Add Photos <span className="text-[var(--color-text-muted)] font-normal">(Optional, max 3)</span>
          </label>
          <span className="text-[11px] text-[var(--color-text-muted)]">{images.length}/3 photos added</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Thumbnails */}
          {images.map((imgUrl, idx) => (
            <div
              key={idx}
              className="group relative h-20 w-20 overflow-hidden rounded-[var(--radius-button)] border border-slate-200 bg-[var(--color-bg-tertiary)] shadow-2xs"
            >
              <img
                src={imgUrl}
                alt={`Upload preview ${idx + 1}`}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => handleRemoveImage(idx)}
                className="absolute top-1 right-1 rounded-full bg-slate-900/80 p-1 text-white hover:bg-rose-600 transition-colors shadow-xs cursor-pointer"
                title="Remove photo"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}

          {/* Upload Button */}
          {images.length < 3 && (
            <label className="flex h-20 w-20 flex-col items-center justify-center rounded-[var(--radius-button)] border-2 border-dashed border-slate-300 bg-[var(--color-bg-secondary)] hover:bg-[var(--color-bg-tertiary)] hover:border-slate-400 text-[var(--color-text-secondary)] cursor-pointer transition-all">
              <Upload className="h-5 w-5 mb-1 text-[var(--color-text-muted)]" />
              <span className="text-[10px] font-bold">Upload</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                multiple
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          )}

          {/* URL Input Toggle */}
          {images.length < 3 && !showUrlInput && (
            <button
              type="button"
              onClick={() => setShowUrlInput(true)}
              className="text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] underline cursor-pointer"
            >
              + Add via Image URL
            </button>
          )}
        </div>

        {/* URL Input Box */}
        {showUrlInput && (
          <div className="flex items-center gap-2 pt-2">
            <input
              type="url"
              value={customImageUrl}
              onChange={(e) => setCustomImageUrl(e.target.value)}
              placeholder="https://example.com/photo.jpg"
              className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-[var(--color-text-primary)] shadow-2xs focus:border-[var(--color-primary)] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddImageUrl}
              className="rounded-[var(--radius-button)] bg-[var(--color-bg-dark)] px-3 py-1.5 text-xs font-bold text-white hover:bg-[var(--color-primary)] cursor-pointer"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => setShowUrlInput(false)}
              className="text-xs text-[var(--color-text-muted)] hover:text-slate-600 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}

        {errors.images && <p className="text-xs font-bold text-rose-500">{errors.images}</p>}
      </div>

      {/* 5. Reviewer Details (Name & Location) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
        <div className="space-y-1">
          <label htmlFor="reviewer-name" className="block text-xs font-bold text-slate-700">
            Your Name / Nickname <span className="text-rose-500">*</span>
          </label>
          <input
            id="reviewer-name"
            type="text"
            value={reviewerName}
            onChange={(e) => {
              setReviewerName(e.target.value);
              if (errors.reviewerName) setErrors((prev) => ({ ...prev, reviewerName: "" }));
            }}
            placeholder={profile?.full_name || "e.g. Aarav Mehta"}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm text-[var(--color-text-primary)] shadow-2xs focus:border-[var(--color-primary)] focus:outline-none"
          />
          {errors.reviewerName && <p className="text-xs font-bold text-rose-500">{errors.reviewerName}</p>}
        </div>

        <div className="space-y-1">
          <label htmlFor="reviewer-location" className="block text-xs font-bold text-slate-700">
            Location <span className="text-[var(--color-text-muted)] font-normal">(e.g. Mumbai, MH)</span>
          </label>
          <input
            id="reviewer-location"
            type="text"
            value={reviewerLocation}
            onChange={(e) => setReviewerLocation(e.target.value)}
            placeholder="e.g. Bengaluru, KA"
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm text-[var(--color-text-primary)] shadow-2xs focus:border-[var(--color-primary)] focus:outline-none"
          />
        </div>
      </div>

      {/* 6. Moderation Policy Notice (Mandatory Per Spec) */}
      <div className="rounded-[var(--radius-card)] bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20 p-4 text-xs text-[var(--color-primary-dark)] flex items-start gap-3">
        <ShieldCheck className="h-5 w-5 text-[var(--color-primary)] shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <span className="font-bold">Moderation & Quality Assurance Policy</span>
          <p className="text-[var(--color-text-secondary)] leading-relaxed">
            Your review will appear publicly after admin moderation to keep our community spam-free
            and ensure authentic product feedback.
          </p>
        </div>
      </div>

      {/* 7. Action Buttons */}
      <div className="flex items-center justify-end gap-3 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitReview.isPending}
            className="rounded-[var(--radius-button)] border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-[var(--color-bg-secondary)] transition-colors cursor-pointer"
          >
            Cancel
          </button>
        )}

        <button
          type="submit"
          disabled={submitReview.isPending}
          className="inline-flex items-center gap-2 rounded-[var(--radius-button)] bg-[var(--color-primary)] px-7 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-[var(--color-primary-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] transition-all cursor-pointer disabled:opacity-50"
        >
          {submitReview.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Submitting Review...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 text-white/80" />
              <span>Submit Review</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};

export default ReviewForm;
