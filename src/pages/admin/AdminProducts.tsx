import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  Filter,
  Trash2,
  Edit,
  ExternalLink,
  Eye,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Package,
  Layers,
  ArrowUpDown,
  MoreVertical,
  X,
  Sparkles,
  RefreshCw,
  Flame,
  Star,
} from "lucide-react";
import { DataTable, type ColumnDef } from "@/components/admin/DataTable";
import {
  useAdminProducts,
  useDeleteProduct,
  useBulkProductActions,
  useToggleFeaturedProduct,
  useSetSpotlightProduct,
  type AdminProductItem,
} from "@/hooks/useAdminProducts";
import { useAllAdminSettings } from "@/hooks/useAdminSettings";
import { useCategories } from "@/hooks/useCategories";
import { formatPrice, cn } from "@/lib/utils";
import { toast } from "sonner";

export default function AdminProducts() {
  const navigate = useNavigate();

  // Filter & Search states
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "draft" | "out_of_stock">("all");
  const [sortField, setSortField] = useState("created_at");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 25;

  // Selected IDs for Bulk Actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals
  const [productToDelete, setProductToDelete] = useState<AdminProductItem | null>(null);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);

  // Queries & Mutations
  const { data, isLoading, isFetching, isError, refetch } = useAdminProducts({
    search,
    categoryId,
    status,
    sortField,
    sortDirection,
    page: currentPage,
    limit: pageSize,
  });


  const { data: adminSettings } = useAllAdminSettings();
  const currentSpotlightId = adminSettings?.homepage_config?.spotlight_product_id;

  const { data: categories = [] } = useCategories();
  const deleteProductMutation = useDeleteProduct();
  const bulkActionMutation = useBulkProductActions();
  const toggleFeaturedMutation = useToggleFeaturedProduct();
  const setSpotlightMutation = useSetSpotlightProduct();

  const products = data?.products || [];
  const totalCount = data?.totalCount || 0;
  const totalPages = data?.totalPages || 1;

  // Sorting handler
  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  // Selection handlers
  const handleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    const allIds = products.map((p) => p.id);
    const isAllSelected = allIds.length > 0 && allIds.every((id) => selectedIds.includes(id));

    if (isAllSelected) {
      setSelectedIds((prev) => prev.filter((id) => !allIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...allIds])));
    }
  };

  // Delete product action
  const confirmDeleteProduct = async () => {
    if (!productToDelete) return;
    try {
      await deleteProductMutation.mutateAsync(productToDelete.id);
      toast.success(`Product "${productToDelete.name}" deleted successfully.`);
      setProductToDelete(null);
      setSelectedIds((prev) => prev.filter((id) => id !== productToDelete.id));
    } catch (err: any) {
      toast.error(err.message || "Failed to delete product.");
    }
  };

  // Bulk action handlers
  const handleBulkActivate = async () => {
    if (selectedIds.length === 0) return;
    try {
      await bulkActionMutation.mutateAsync({
        action: "activate",
        productIds: selectedIds,
      });
      toast.success(`Activated ${selectedIds.length} products.`);
      setSelectedIds([]);
    } catch (err: any) {
      toast.error(err.message || "Bulk activate failed.");
    }
  };

  const handleBulkDeactivate = async () => {
    if (selectedIds.length === 0) return;
    try {
      await bulkActionMutation.mutateAsync({
        action: "deactivate",
        productIds: selectedIds,
      });
      toast.success(`Deactivated ${selectedIds.length} products.`);
      setSelectedIds([]);
    } catch (err: any) {
      toast.error(err.message || "Bulk deactivate failed.");
    }
  };

  const handleBulkFeature = async () => {
    if (selectedIds.length === 0) return;
    try {
      await bulkActionMutation.mutateAsync({
        action: "feature",
        productIds: selectedIds,
      });
      toast.success(`Marked ${selectedIds.length} products as Featured.`);
      setSelectedIds([]);
    } catch (err: any) {
      toast.error(err.message || "Bulk feature failed.");
    }
  };

  const handleBulkUnfeature = async () => {
    if (selectedIds.length === 0) return;
    try {
      await bulkActionMutation.mutateAsync({
        action: "unfeature",
        productIds: selectedIds,
      });
      toast.success(`Removed ${selectedIds.length} products from Featured.`);
      setSelectedIds([]);
    } catch (err: any) {
      toast.error(err.message || "Bulk unfeature failed.");
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    try {
      await bulkActionMutation.mutateAsync({
        action: "delete",
        productIds: selectedIds,
      });
      toast.success(`Deleted ${selectedIds.length} products.`);
      setSelectedIds([]);
      setShowBulkDeleteModal(false);
    } catch (err: any) {
      toast.error(err.message || "Bulk delete failed.");
    }
  };

  // Columns definition
  const columns: ColumnDef<AdminProductItem>[] = [
    {
      key: "name",
      label: "Product",
      sortable: true,
      render: (product) => (
        <div className="flex items-center gap-3 max-w-[280px]">
          <img
            src={product.primary_image}
            alt={product.name}
            className="h-11 w-11 shrink-0 rounded-xl object-cover border border-slate-200 bg-slate-50"
            onError={(e) => {
              (e.target as HTMLElement).style.display = "none";
            }}
          />
          <div className="overflow-hidden">
            <Link
              to={`/admin/products/${product.id}/edit`}
              className="block truncate font-bold text-slate-900 hover:text-emerald-600 transition-colors"
              title={product.name}
            >
              {product.name}
            </Link>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <span className="truncate">{product.category_name || "Uncategorized"}</span>
              {product.variants_count > 0 && (
                <>
                  <span>•</span>
                  <span className="font-semibold text-slate-500">
                    {product.variants_count} variant{product.variants_count > 1 ? "s" : ""}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "sku",
      label: "SKU",
      sortable: true,
      render: (product) => (
        <div className="font-mono text-xs text-slate-600">
          {product.sku || <span className="text-slate-300 font-sans italic">None</span>}
        </div>
      ),
    },
    {
      key: "base_price",
      label: "Price",
      sortable: true,
      render: (product) => (
        <div>
          <span className="font-bold text-slate-900">{formatPrice(product.base_price)}</span>
          {product.compare_at_price && product.compare_at_price > product.base_price && (
            <span className="block text-[10px] text-slate-400 line-through">
              {formatPrice(product.compare_at_price)}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "stock_quantity",
      label: "Stock",
      sortable: true,
      render: (product) => {
        const isOutOfStock = product.stock_quantity <= 0;
        const isLowStock =
          product.stock_quantity > 0 &&
          product.stock_quantity <= (product.low_stock_threshold || 5);

        return (
          <div>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold",
                isOutOfStock
                  ? "bg-rose-50 text-rose-700 border border-rose-200"
                  : isLowStock
                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                  : "bg-emerald-50 text-emerald-700 border border-emerald-200"
              )}
            >
              {isOutOfStock ? (
                <XCircle className="h-3 w-3" />
              ) : isLowStock ? (
                <AlertTriangle className="h-3 w-3" />
              ) : (
                <CheckCircle2 className="h-3 w-3" />
              )}
              <span>{product.stock_quantity} in stock</span>
            </span>
          </div>
        );
      },
    },
    {
      key: "sales_count",
      label: "Sold",
      sortable: true,
      align: "center",
      render: (product) => (
        <span className="font-semibold text-slate-700">{product.sales_count}</span>
      ),
    },
    {
      key: "cod_enabled",
      label: "COD",
      sortable: true,
      align: "center",
      render: (product) => (
        <span
          className={cn(
            "inline-flex items-center justify-center h-6 w-6 rounded-full text-xs font-bold",
            product.cod_enabled !== false
              ? "bg-emerald-100 text-emerald-700"
              : "bg-rose-100 text-rose-700"
          )}
          title={product.cod_enabled !== false ? "COD Enabled" : "COD Disabled (Prepaid Only)"}
        >
          {product.cod_enabled !== false ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <XCircle className="h-4 w-4" />
          )}
        </span>
      ),
    },
    {
      key: "rto_percentage",
      label: "RTO%",
      sortable: true,
      align: "center",
      render: (product) => {
        const rate = product.rto_percentage ?? 0;
        const isLow = rate < 10;
        const isMedium = rate >= 10 && rate <= 20;

        return (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold border",
              isLow
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : isMedium
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : "bg-rose-50 text-rose-700 border-rose-200"
            )}
            title={`Historical RTO Rate: ${rate}%`}
          >
            {rate.toFixed(1)}%
          </span>
        );
      },
    },
    {
      key: "is_active",
      label: "Status",
      sortable: true,
      render: (product) => (
        <span
          className={cn(
            "inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
            product.is_active
              ? "bg-emerald-100 text-emerald-800"
              : "bg-slate-100 text-slate-600"
          )}
        >
          {product.is_active ? "Active" : "Draft"}
        </span>
      ),
    },
    {
      key: "is_featured",
      label: "Featured",
      sortable: true,
      align: "center",
      render: (product) => (
        <button
          type="button"
          onClick={async (e) => {
            e.stopPropagation();
            try {
              await toggleFeaturedMutation.mutateAsync({
                id: product.id,
                is_featured: !product.is_featured,
              });
              toast.success(
                product.is_featured
                  ? `Removed "${product.name}" from featured.`
                  : `Marked "${product.name}" as featured!`
              );
            } catch (err: any) {
              toast.error(err.message || "Failed to update featured status.");
            }
          }}
          className={cn(
            "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer",
            product.is_featured
              ? "bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200"
              : "bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
          )}
          title={product.is_featured ? "Click to remove from featured" : "Click to mark as featured"}
        >
          <Sparkles className={cn("h-3 w-3", product.is_featured ? "text-amber-600 fill-amber-500" : "text-slate-400")} />
          <span>{product.is_featured ? "Featured" : "Regular"}</span>
        </button>
      ),
    },
    {
      key: "spotlight",
      label: "Homepage Hero",
      align: "center",
      render: (product) => {
        const isSpotlight = currentSpotlightId === product.id;
        return (
          <button
            type="button"
            onClick={async (e) => {
              e.stopPropagation();
              try {
                const newSpotlightId = isSpotlight ? null : product.id;
                await setSpotlightMutation.mutateAsync(newSpotlightId);
                toast.success(
                  isSpotlight
                    ? `Cleared "${product.name}" from Homepage Spotlight.`
                    : `⭐ "${product.name}" is now featured as Homepage Spotlight Hero!`
                );
              } catch (err: any) {
                toast.error(err.message || "Failed to update spotlight product.");
              }
            }}
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold transition cursor-pointer",
              isSpotlight
                ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs hover:brightness-110"
                : "border border-dashed border-slate-300 bg-white text-slate-500 hover:border-emerald-500 hover:text-emerald-700 hover:bg-emerald-50"
            )}
            title={isSpotlight ? "Currently featured on Homepage Spotlight — Click to unset" : "Click to set as Homepage Spotlight Hero Product"}
          >
            <Flame className={cn("h-3 w-3", isSpotlight ? "text-amber-300 fill-amber-300 animate-pulse" : "text-slate-400")} />
            <span>{isSpotlight ? "Active Hero" : "Set as Hero"}</span>
          </button>
        );
      },
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (product) => (
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          {/* View on live store */}
          {product.is_active && (
            <Link
              to={`/products/${product.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-emerald-600 transition"
              title="View on storefront"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}

          {/* Edit Product */}
          <Link
            to={`/admin/products/${product.id}/edit`}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-emerald-600 transition"
            title="Edit product"
          >
            <Edit className="h-3.5 w-3.5" />
          </Link>

          {/* Delete Product */}
          <button
            type="button"
            onClick={() => setProductToDelete(product)}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition cursor-pointer"
            title="Delete product"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* ── 1. Page Header & Actions ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 tracking-tight">
            Products Management
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage product catalog, SKUs, inventory, pricing, bundles, and SEO.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-slate-900 transition disabled:opacity-50 cursor-pointer"
            title="Refresh product list"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin text-emerald-600")} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <Link
            to="/admin/products/new"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-700/20 hover:bg-emerald-700 transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add New Product</span>
          </Link>
        </div>
      </div>

      {/* ── 2. Filter Bar & Status Tabs ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {(
            [
              { id: "all", label: "All", count: totalCount },
              { id: "active", label: "Active", count: data?.activeCount },
              { id: "draft", label: "Drafts", count: data?.draftCount },
              { id: "out_of_stock", label: "Out of Stock", count: data?.outOfStockCount },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatus(tab.id);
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

        {/* Search & Category Filter */}
        <div className="flex items-center gap-2">
          {/* Category Dropdown */}
          <div className="relative">
            <select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setCurrentPage(1);
              }}
              className="appearance-none rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 pr-8 text-xs font-medium text-slate-700 hover:bg-slate-100 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <Filter className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>

          {/* Search Input */}
          <div className="relative flex-1 sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search products, SKU..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-hidden"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── 3. Bulk Actions Floating Bar ── */}
      {selectedIds.length > 0 && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-2.5 text-xs text-emerald-900 shadow-sm animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="flex items-center gap-2 font-bold">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white text-[10px]">
              {selectedIds.length}
            </span>
            <span>products selected</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBulkFeature}
              disabled={bulkActionMutation.isPending}
              className="rounded-lg bg-amber-500 text-white px-3 py-1 text-xs font-bold hover:bg-amber-600 transition cursor-pointer"
            >
              Mark Featured
            </button>
            <button
              type="button"
              onClick={handleBulkUnfeature}
              disabled={bulkActionMutation.isPending}
              className="rounded-lg bg-white border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Unfeature
            </button>
            <button
              type="button"
              onClick={handleBulkActivate}
              disabled={bulkActionMutation.isPending}
              className="rounded-lg bg-white border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Activate
            </button>
            <button
              type="button"
              onClick={handleBulkDeactivate}
              disabled={bulkActionMutation.isPending}
              className="rounded-lg bg-white border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Deactivate
            </button>
            <button
              type="button"
              onClick={() => setShowBulkDeleteModal(true)}
              disabled={bulkActionMutation.isPending}
              className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-bold text-white hover:bg-rose-700 transition cursor-pointer"
            >
              Delete Selected
            </button>
          </div>
        </div>
      )}

      {/* ── 4. Main Products Data Table ── */}
      <DataTable
        columns={columns}
        data={products}
        isLoading={isLoading}
        isError={isError}
        errorMessage="Unable to load product records. Please check your Supabase connection and try again."
        onRetry={() => refetch()}
        selectable
        selectedIds={selectedIds}
        onSelectRow={handleSelectRow}

        onSelectAll={handleSelectAll}
        sortKey={sortField}
        sortDirection={sortDirection}
        onSort={handleSort}
        onRowClick={(item) => navigate(`/admin/products/${item.id}/edit`)}
        pagination={{
          currentPage,
          totalPages,
          totalItems: totalCount,
          pageSize,
          onPageChange: setCurrentPage,
        }}
        emptyMessage="No products found"
        emptyDescription={
          search || categoryId || status !== "all"
            ? "Try changing your filters or search keyword."
            : "Get started by adding your first product to the catalog."
        }
        emptyAction={
          <Link
            to="/admin/products/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
          >
            <Plus className="h-4 w-4" />
            <span>Add First Product</span>
          </Link>
        }
      />

      {/* ── 5. Single Product Delete Modal ── */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 mb-4 border border-rose-100">
              <AlertTriangle className="h-6 w-6" />
            </div>

            <h3 className="text-lg font-bold font-heading text-slate-900">
              Delete Product?
            </h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Are you sure you want to permanently delete{" "}
              <strong className="text-slate-900 font-semibold">
                "{productToDelete.name}"
              </strong>
              ? All associated variants, images, bundle configurations, and customer reviews will be deleted.
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setProductToDelete(null)}
                disabled={deleteProductMutation.isPending}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteProduct}
                disabled={deleteProductMutation.isPending}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 transition cursor-pointer disabled:opacity-50"
              >
                {deleteProductMutation.isPending ? "Deleting..." : "Delete Permanently"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 6. Bulk Delete Modal ── */}
      {showBulkDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 mb-4 border border-rose-100">
              <Trash2 className="h-6 w-6" />
            </div>

            <h3 className="text-lg font-bold font-heading text-slate-900">
              Delete {selectedIds.length} Selected Products?
            </h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              This will permanently delete all {selectedIds.length} selected products and their associated media, bundles, and reviews from Supabase database. This action cannot be undone.
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowBulkDeleteModal(false)}
                disabled={bulkActionMutation.isPending}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleBulkDelete}
                disabled={bulkActionMutation.isPending}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 transition cursor-pointer disabled:opacity-50"
              >
                {bulkActionMutation.isPending ? "Deleting..." : "Delete Selected"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
