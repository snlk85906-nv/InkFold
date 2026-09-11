import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Star,
  CheckCircle2,
  XCircle,
  Trash2,
  Search,
  Filter,
  Eye,
  Check,
  X,
  AlertTriangle,
  MessageSquare,
  ShieldCheck,
  ThumbsUp,
  Image as ImageIcon,
  Upload,
  Download,
  FileJson,
  Package,
} from "lucide-react";
import { DataTable, type ColumnDef } from "@/components/admin/DataTable";
import { BulkReviewUploadModal } from "@/components/admin/BulkReviewUploadModal";
import {
  useAdminReviews,
  useUpdateReviewStatus,
  useBulkUpdateReviewStatus,
  useDeleteReview,
  type AdminReviewItem,
} from "@/hooks/useAdminReviews";
import { useAdminProducts } from "@/hooks/useAdminProducts";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function AdminReviews() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | "approved" | "pending">("all");
  const [ratingFilter, setRatingFilter] = useState<number | undefined>(undefined);
  const [productFilter, setProductFilter] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 25;

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [reviewToDelete, setReviewToDelete] = useState<AdminReviewItem | null>(null);
  const [expandedReviewId, setExpandedReviewId] = useState<string | null>(null);

  // Fetch product list for product filter dropdown
  const { data: productsData } = useAdminProducts({ limit: 100 });
  const productsList = productsData?.products || [];

  const { data, isLoading, isError, refetch } = useAdminReviews({
    search,
    status,
    rating: ratingFilter,
    productId: productFilter || undefined,
    page: currentPage,
    limit: pageSize,
  });



  const updateStatusMutation = useUpdateReviewStatus();
  const bulkUpdateMutation = useBulkUpdateReviewStatus();
  const deleteMutation = useDeleteReview();

  const reviews = data?.reviews || [];
  const totalCount = data?.totalCount || 0;
  const totalPages = data?.totalPages || 1;

  // Single review approve/reject
  const handleToggleApproval = async (review: AdminReviewItem, newStatus: boolean) => {
    try {
      await updateStatusMutation.mutateAsync({
        reviewId: review.id,
        isApproved: newStatus,
      });
      toast.success(`Review by "${review.reviewer_name}" ${newStatus ? "approved" : "hidden"}.`);
    } catch (err: any) {
      toast.error(err.message || "Failed to update review status.");
    }
  };

  // Bulk actions
  const handleBulkApprove = async () => {
    if (selectedIds.length === 0) return;
    try {
      await bulkUpdateMutation.mutateAsync({
        reviewIds: selectedIds,
        isApproved: true,
      });
      toast.success(`Approved ${selectedIds.length} reviews.`);
      setSelectedIds([]);
    } catch (err: any) {
      toast.error(err.message || "Bulk approve failed.");
    }
  };

  const handleBulkReject = async () => {
    if (selectedIds.length === 0) return;
    try {
      await bulkUpdateMutation.mutateAsync({
        reviewIds: selectedIds,
        isApproved: false,
      });
      toast.success(`Hidden / Rejected ${selectedIds.length} reviews.`);
      setSelectedIds([]);
    } catch (err: any) {
      toast.error(err.message || "Bulk reject failed.");
    }
  };

  // Delete review
  const handleConfirmDelete = async () => {
    if (!reviewToDelete) return;
    try {
      await deleteMutation.mutateAsync(reviewToDelete.id);
      toast.success("Review permanently deleted.");
      setReviewToDelete(null);
      setSelectedIds((prev) => prev.filter((id) => id !== reviewToDelete.id));
    } catch (err: any) {
      toast.error(err.message || "Failed to delete review.");
    }
  };

  // Selection handlers
  const handleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    const allIds = reviews.map((r) => r.id);
    const isAllSelected = allIds.length > 0 && allIds.every((id) => selectedIds.includes(id));
    if (isAllSelected) {
      setSelectedIds((prev) => prev.filter((id) => !allIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...allIds])));
    }
  };

  const columns: ColumnDef<AdminReviewItem>[] = [
    {
      key: "product_name",
      label: "Product",
      render: (rev) => (
        <div className="max-w-[200px]">
          <span className="font-bold text-xs text-slate-900 truncate block">
            {rev.product_name}
          </span>
          <span className="text-[10px] text-slate-400 font-mono truncate block">
            Product ID: {rev.product_id?.slice(0, 8)}...
          </span>
        </div>
      ),
    },
    {
      key: "reviewer_name",
      label: "Reviewer",
      render: (rev) => (
        <div className="text-xs">
          <span className="font-bold text-slate-800 block">{rev.reviewer_name}</span>
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
            {rev.is_verified && (
              <span className="inline-flex items-center gap-0.5 text-emerald-600 font-semibold">
                <ShieldCheck className="h-3 w-3" /> Verified Buyer
              </span>
            )}
            {rev.reviewer_location && <span>• {rev.reviewer_location}</span>}
          </div>
        </div>
      ),
    },
    {
      key: "rating",
      label: "Rating",
      render: (rev) => (
        <div className="flex items-center gap-1">
          <div className="flex text-amber-400">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={cn("h-3.5 w-3.5", i < rev.rating ? "fill-amber-400" : "text-slate-200")}
              />
            ))}
          </div>
          <span className="text-xs font-bold text-slate-700 ml-1">{rev.rating}.0</span>
        </div>
      ),
    },
    {
      key: "body",
      label: "Review Feedback",
      render: (rev) => {
        const isExpanded = expandedReviewId === rev.id;
        return (
          <div className="max-w-[340px] text-xs">
            {rev.title && (
              <p className="font-bold text-slate-900 mb-0.5">"{rev.title}"</p>
            )}
            <p
              className={cn(
                "text-slate-600 leading-relaxed cursor-pointer",
                !isExpanded && "line-clamp-2"
              )}
              onClick={() => setExpandedReviewId(isExpanded ? null : rev.id)}
              title="Click to expand/collapse review text"
            >
              {rev.body}
            </p>
            {rev.images && rev.images.length > 0 && (
              <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                <ImageIcon className="h-3 w-3 text-emerald-600" />
                <span>{rev.images.length} customer photo(s) attached</span>
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: "is_approved",
      label: "Status",
      render: (rev) => (
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
            rev.is_approved
              ? "bg-emerald-100 text-emerald-800"
              : "bg-amber-100 text-amber-800"
          )}
        >
          {rev.is_approved ? "Approved" : "Pending"}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Moderation",
      align: "right",
      render: (rev) => (
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          {!rev.is_approved ? (
            <button
              type="button"
              onClick={() => handleToggleApproval(rev, true)}
              className="flex h-7 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-[11px] font-bold text-white hover:bg-emerald-700 transition cursor-pointer"
              title="Approve review"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Approve</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleToggleApproval(rev, false)}
              className="flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
              title="Hide / Unapprove review"
            >
              <X className="h-3.5 w-3.5" />
              <span>Hide</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setReviewToDelete(rev)}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition cursor-pointer"
            title="Delete spam review"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  // Export reviews to JSON file
  const handleExportJson = () => {
    if (!reviews || reviews.length === 0) {
      toast.error("No reviews available to export.");
      return;
    }

    const exportData = reviews.map((r) => ({
      reviewer_name: r.reviewer_name,
      reviewer_location: r.reviewer_location,
      rating: r.rating,
      title: r.title,
      body: r.body,
      images: r.images,
      is_verified: r.is_verified,
      is_approved: r.is_approved,
      helpful_count: r.helpful_count,
      created_at: r.created_at,
      product_name: r.product_name,
      product_id: r.product_id,
    }));

    const jsonStr = JSON.stringify(exportData, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cervicalpro_reviews_export_${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${exportData.length} reviews as JSON!`);
  };

  return (
    <div className="space-y-6">
      {/* ── 1. Page Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 tracking-tight">
            Customer Reviews Moderation
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Approve verified customer testimonials, monitor star ratings, and upload bulk review sets.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition cursor-pointer"
            title="Export displayed reviews as JSON"
          >
            <Download className="h-4 w-4 text-slate-500" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => setIsUploadModalOpen(true)}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            <span>Bulk Import JSON</span>
          </button>
        </div>
      </div>

      {/* ── 2. Filter & Tabs Bar ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        {/* Status Tabs */}
        <div className="flex items-center gap-1">
          {[
            { id: "all", label: "All Reviews", count: totalCount },
            { id: "pending", label: "Pending Approval", count: data?.pendingCount },
            { id: "approved", label: "Approved", count: data?.approvedCount },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatus(tab.id as any);
                setCurrentPage(1);
              }}
              className={cn(
                "flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap",
                status === tab.id
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100"
              )}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.2 text-[10px]",
                    status === tab.id ? "bg-white/20 text-white" : "bg-slate-200/80 text-slate-700"
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Product Filter, Rating Filter & Search */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Product Filter */}
          <select
            value={productFilter}
            onChange={(e) => {
              setProductFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="max-w-[160px] truncate rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
          >
            <option value="">All Products</option>
            {productsList.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          {/* Rating Filter */}
          <select
            value={ratingFilter || ""}
            onChange={(e) => {
              setRatingFilter(e.target.value ? Number(e.target.value) : undefined);
              setCurrentPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
          >
            <option value="">All Star Ratings</option>
            <option value="5">⭐⭐⭐⭐⭐ (5 Stars)</option>
            <option value="4">⭐⭐⭐⭐ (4 Stars)</option>
            <option value="3">⭐⭐⭐ (3 Stars)</option>
            <option value="2">⭐⭐ (2 Stars)</option>
            <option value="1">⭐ (1 Star)</option>
          </select>

          {/* Search Box */}
          <div className="relative flex-1 sm:w-52">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search reviewer, product..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-hidden"
            />
          </div>
        </div>
      </div>

      {/* ── 3. Bulk Actions Floating Bar ── */}
      {selectedIds.length > 0 && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-2.5 text-xs text-emerald-900 shadow-sm">
          <div className="flex items-center gap-2 font-bold">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white text-[10px]">
              {selectedIds.length}
            </span>
            <span>reviews selected</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBulkApprove}
              disabled={bulkUpdateMutation.isPending}
              className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700 transition cursor-pointer"
            >
              Approve Selected
            </button>
            <button
              type="button"
              onClick={handleBulkReject}
              disabled={bulkUpdateMutation.isPending}
              className="rounded-lg bg-white border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Hide / Reject Selected
            </button>
          </div>
        </div>
      )}

      {/* ── 4. Reviews DataTable ── */}
      <DataTable
        columns={columns}
        data={reviews}
        isLoading={isLoading}
        isError={isError}
        errorMessage="Unable to load customer reviews. Please check your Supabase connection and try again."
        onRetry={() => refetch()}
        selectable
        selectedIds={selectedIds}
        onSelectRow={handleSelectRow}

        onSelectAll={handleSelectAll}
        pagination={{
          currentPage,
          totalPages,
          totalItems: totalCount,
          pageSize,
          onPageChange: setCurrentPage,
        }}
        emptyMessage="No reviews found"
        emptyDescription={
          search || status !== "all" || ratingFilter || productFilter
            ? "Try clearing your filters or search query."
            : "Customer reviews and product testimonials will appear here for moderation."
        }
      />

      {/* ── 5. Delete Spam Review Modal ── */}
      {reviewToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
              <AlertTriangle className="h-6 w-6" />
            </div>

            <h3 className="text-lg font-bold font-heading text-slate-900">
              Delete Spam Review?
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Are you sure you want to permanently delete the review by{" "}
              <strong className="text-slate-900 font-semibold">"{reviewToDelete.reviewer_name}"</strong>?
              This action cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setReviewToDelete(null)}
                disabled={deleteMutation.isPending}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleteMutation.isPending}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 transition cursor-pointer disabled:opacity-50"
              >
                {deleteMutation.isPending ? "Deleting..." : "Delete Permanently"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 6. Bulk Review JSON Upload Modal ── */}
      <BulkReviewUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        preselectedProductId={productFilter || undefined}
      />
    </div>
  );
}

