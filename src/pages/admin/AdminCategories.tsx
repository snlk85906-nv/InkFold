import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  FolderTree,
  Plus,
  Edit,
  Trash2,
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  Package,
  Layers,
  Image as ImageIcon,
  AlertTriangle,
  Lock,
  Unlock,
  CheckCircle2,
  XCircle,
  X,
  ExternalLink,
  Search,
  MoveUp,
  MoveDown,
  ArrowUpDown,
  Sparkles,
  Loader2,
  Info,
} from "lucide-react";
import {
  useAdminCategories,
  useAdminCategoryTree,
  buildAdminCategoryTree,
  useUpsertCategory,
  useDeleteCategory,
  useReorderCategories,
  type AdminCategoryItem,
  type AdminCategoryTreeNode,
  type UpsertCategoryPayload,
} from "@/hooks/useAdminCategories";
import { slugify, cn } from "@/lib/utils";
import { ImageSelectionModal } from "@/components/admin/ImageSelectionModal";
import { toast } from "sonner";

export default function AdminCategories() {
  const { data: categories = [], isLoading, isFetching, isError, refetch } = useAdminCategories();
  const upsertMutation = useUpsertCategory();
  const deleteMutation = useDeleteCategory();
  const reorderMutation = useReorderCategories();


  // Search & Filter
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({});

  // Modals state
  const [modalOpen, setModalOpen] = useState(false);
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<AdminCategoryItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCategoryItem | null>(null);

  // Category Form State
  const [formName, setFormName] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [slugLocked, setSlugLocked] = useState(true);
  const [formDescription, setFormDescription] = useState("");
  const [formImageUrl, setFormImageUrl] = useState("");
  const [formParentId, setFormParentId] = useState("");
  const [formSortOrder, setFormSortOrder] = useState(0);
  const [formIsActive, setFormIsActive] = useState(true);
  const [formMetaTitle, setFormMetaTitle] = useState("");
  const [formMetaDesc, setFormMetaDesc] = useState("");

  // Build tree
  const tree = buildAdminCategoryTree(categories);

  // Initialize all top categories as expanded
  useEffect(() => {
    if (categories.length > 0) {
      const initialExpanded: Record<string, boolean> = {};
      categories.forEach((cat) => {
        if (!cat.parent_id) {
          initialExpanded[cat.id] = true;
        }
      });
      setExpandedNodes((prev) => ({ ...initialExpanded, ...prev }));
    }
  }, [categories]);

  // Handle opening modal for Add vs Edit
  const handleOpenAddModal = (parentId?: string) => {
    setEditingCategory(null);
    setFormName("");
    setFormSlug("");
    setSlugLocked(true);
    setFormDescription("");
    setFormImageUrl("");
    setFormParentId(parentId || "");
    setFormSortOrder(categories.length + 1);
    setFormIsActive(true);
    setFormMetaTitle("");
    setFormMetaDesc("");
    setModalOpen(true);
  };

  const handleOpenEditModal = (cat: AdminCategoryItem) => {
    setEditingCategory(cat);
    setFormName(cat.name);
    setFormSlug(cat.slug);
    setSlugLocked(false);
    setFormDescription(cat.description || "");
    setFormImageUrl(cat.image_url || "");
    setFormParentId(cat.parent_id || "");
    setFormSortOrder(cat.sort_order || 0);
    setFormIsActive(cat.is_active);
    setFormMetaTitle(cat.meta_title || "");
    setFormMetaDesc(cat.meta_description || "");
    setModalOpen(true);
  };

  // Name change auto-slug
  const handleNameChange = (val: string) => {
    setFormName(val);
    if (slugLocked) {
      setFormSlug(slugify(val));
    }
  };

  // Save Category Handler
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast.error("Category name is required.");
      return;
    }

    const payload: UpsertCategoryPayload = {
      id: editingCategory ? editingCategory.id : undefined,
      name: formName.trim(),
      slug: formSlug.trim() || slugify(formName),
      description: formDescription.trim() || null,
      image_url: formImageUrl.trim() || null,
      parent_id: formParentId || null,
      sort_order: Number(formSortOrder) || 0,
      is_active: formIsActive,
      meta_title: formMetaTitle.trim() || null,
      meta_description: formMetaDesc.trim() || null,
    };

    try {
      await upsertMutation.mutateAsync(payload);
      toast.success(
        editingCategory
          ? `Category "${payload.name}" updated successfully.`
          : `Category "${payload.name}" created successfully.`
      );
      setModalOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to save category.");
    }
  };

  // Delete Category Action
  const handleDeleteCategory = async () => {
    if (!deleteTarget) return;

    try {
      await deleteMutation.mutateAsync({
        id: deleteTarget.id,
        productCount: deleteTarget.product_count,
      });
      toast.success(`Category "${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete category.");
    }
  };

  // Toggle active status directly
  const handleToggleActive = async (cat: AdminCategoryItem) => {
    try {
      await upsertMutation.mutateAsync({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        image_url: cat.image_url,
        parent_id: cat.parent_id,
        sort_order: cat.sort_order,
        is_active: !cat.is_active,
        meta_title: cat.meta_title,
        meta_description: cat.meta_description,
      });
      toast.success(`Category "${cat.name}" is now ${!cat.is_active ? "active" : "hidden"}.`);
    } catch (err: any) {
      toast.error(err.message || "Failed to toggle status.");
    }
  };

  // Move Sort Order Up/Down
  const handleMoveOrder = async (
    cat: AdminCategoryItem,
    direction: "up" | "down",
    siblings: AdminCategoryItem[]
  ) => {
    const currentIndex = siblings.findIndex((s) => s.id === cat.id);
    if (currentIndex === -1) return;

    const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= siblings.length) return;

    const otherCat = siblings[targetIndex];

    const updates = [
      { id: cat.id, sort_order: otherCat.sort_order || targetIndex },
      { id: otherCat.id, sort_order: cat.sort_order || currentIndex },
    ];

    try {
      await reorderMutation.mutateAsync(updates);
      toast.success("Category order updated.");
    } catch (err: any) {
      toast.error("Failed to reorder categories.");
    }
  };

  // Toggle node expansion
  const toggleExpand = (id: string) => {
    setExpandedNodes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Filter root categories based on search
  const filteredTree = tree.filter((root) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    const matchesRoot =
      root.name.toLowerCase().includes(term) || root.slug.toLowerCase().includes(term);
    const matchesChild = root.children.some(
      (c) => c.name.toLowerCase().includes(term) || c.slug.toLowerCase().includes(term)
    );
    return matchesRoot || matchesChild;
  });

  // Potential parent categories (only root categories that aren't the current category being edited)
  const availableParents = categories.filter(
    (c) => !c.parent_id && (!editingCategory || c.id !== editingCategory.id)
  );

  return (
    <div className="space-y-6">
      {/* ── 1. Page Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 tracking-tight">
            Categories & Taxonomy
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Organize catalog hierarchy, subcategories, product mappings, and SEO metadata.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleOpenAddModal()}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-700/20 hover:bg-emerald-700 transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add Root Category</span>
        </button>
      </div>

      {/* ── 2. Filter & Info Bar ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <FolderTree className="h-4 w-4 text-emerald-600" />
          <span>
            Total Categories:{" "}
            <strong className="text-slate-900 font-bold">{categories.length}</strong> (
            {categories.filter((c) => !c.parent_id).length} Primary,{" "}
            {categories.filter((c) => c.parent_id).length} Subcategories)
          </span>
        </div>

        <div className="relative flex-1 sm:w-64 sm:flex-none">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search categories..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-hidden"
          />
        </div>
      </div>

      {/* ── 3. Hierarchical Category Tree ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-4 border-b border-slate-200 bg-slate-50/80 px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-600">
          <div className="col-span-12 sm:col-span-5">Category & Hierarchy</div>
          <div className="hidden sm:block sm:col-span-2">Slug</div>
          <div className="hidden sm:block sm:col-span-2 text-center">Assigned Products</div>
          <div className="hidden sm:block sm:col-span-1 text-center">Status</div>
          <div className="col-span-12 sm:col-span-2 text-right">Actions</div>
        </div>

        {/* Loading Skeleton */}
        {isLoading ? (
          <div className="divide-y divide-slate-100 p-6 space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-4 animate-pulse pt-2">
                <div className="h-10 w-10 rounded-xl bg-slate-200" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-4 w-48 rounded bg-slate-200" />
                  <div className="h-3 w-28 rounded bg-slate-100" />
                </div>
                <div className="h-6 w-16 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="p-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 mb-3">
              <FolderTree className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-slate-900">Failed to Load Categories</p>
            <p className="text-xs text-slate-500 mt-1">
              Unable to load category hierarchy from Supabase. Please check your connection.
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 transition cursor-pointer"
            >
              <span>Retry Loading</span>
            </button>
          </div>
        ) : filteredTree.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 mb-3">
              <FolderTree className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">No categories found</p>
            <p className="text-xs text-slate-400 mt-1">
              {searchTerm ? "No categories match your search keyword." : "Get started by adding your first category."}
            </p>
          </div>

        ) : (
          <div className="divide-y divide-slate-100">
            {filteredTree.map((root, rootIndex) => {
              const isExpanded = Boolean(expandedNodes[root.id]);
              const hasChildren = root.children.length > 0;

              return (
                <React.Fragment key={root.id}>
                  {/* ── Root Category Row ── */}
                  <div className="grid grid-cols-12 gap-4 px-6 py-3.5 items-center hover:bg-slate-50/70 transition">
                    {/* Category Title & Thumbnail */}
                    <div className="col-span-12 sm:col-span-5 flex items-center gap-3">
                      {/* Expand / Collapse Button */}
                      {hasChildren ? (
                        <button
                          type="button"
                          onClick={() => toggleExpand(root.id)}
                          className="flex h-6 w-6 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                          title={isExpanded ? "Collapse subcategories" : "Expand subcategories"}
                        >
                          {isExpanded ? (
                            <ChevronDown className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5" />
                          )}
                        </button>
                      ) : (
                        <span className="h-6 w-6 flex items-center justify-center text-slate-300">
                          •
                        </span>
                      )}

                      {/* Thumbnail Image / Icon */}
                      <div className="relative h-10 w-10 shrink-0 rounded-xl border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center">
                        {root.image_url ? (
                          <img
                            src={root.image_url}
                            alt={root.name}
                            className="h-full w-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = "none";
                            }}
                          />
                        ) : (
                          <Folder className="h-5 w-5 text-emerald-600" />
                        )}
                      </div>

                      {/* Details */}
                      <div className="overflow-hidden">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900 truncate">
                            {root.name}
                          </span>
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                            #{root.sort_order}
                          </span>
                        </div>
                        {root.description && (
                          <p className="text-xs text-slate-400 truncate max-w-sm">
                            {root.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Slug */}
                    <div className="hidden sm:block sm:col-span-2">
                      <span className="font-mono text-xs text-slate-500 bg-slate-100/80 px-2 py-1 rounded-md">
                        /{root.slug}
                      </span>
                    </div>

                    {/* Product Count */}
                    <div className="hidden sm:flex sm:col-span-2 items-center justify-center">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold",
                          root.product_count > 0
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-slate-100 text-slate-500"
                        )}
                      >
                        <Package className="h-3 w-3" />
                        <span>
                          {root.product_count} product{root.product_count === 1 ? "" : "s"}
                        </span>
                      </span>
                    </div>

                    {/* Status Toggle */}
                    <div className="hidden sm:flex sm:col-span-1 items-center justify-center">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(root)}
                        className={cn(
                          "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                          root.is_active ? "bg-emerald-600" : "bg-slate-300"
                        )}
                        title={root.is_active ? "Active in store" : "Hidden / Draft"}
                      >
                        <span
                          className={cn(
                            "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                            root.is_active ? "translate-x-4" : "translate-x-0"
                          )}
                        />
                      </button>
                    </div>

                    {/* Actions */}
                    <div className="col-span-12 sm:col-span-2 flex items-center justify-end gap-1.5">
                      {/* Sort Order Up */}
                      <button
                        type="button"
                        onClick={() => handleMoveOrder(root, "up", tree)}
                        disabled={rootIndex === 0 || reorderMutation.isPending}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition disabled:opacity-30 cursor-pointer"
                        title="Move Up"
                      >
                        <MoveUp className="h-3.5 w-3.5" />
                      </button>

                      {/* Sort Order Down */}
                      <button
                        type="button"
                        onClick={() => handleMoveOrder(root, "down", tree)}
                        disabled={rootIndex === tree.length - 1 || reorderMutation.isPending}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition disabled:opacity-30 cursor-pointer"
                        title="Move Down"
                      >
                        <MoveDown className="h-3.5 w-3.5" />
                      </button>

                      {/* Add Subcategory */}
                      <button
                        type="button"
                        onClick={() => handleOpenAddModal(root.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
                        title="Add subcategory inside this category"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>

                      {/* Edit */}
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(root)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-emerald-600 transition cursor-pointer"
                        title="Edit category"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </button>

                      {/* Delete */}
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(root)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition cursor-pointer"
                        title="Delete category"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* ── Subcategory Rows (Children) ── */}
                  {hasChildren &&
                    isExpanded &&
                    root.children.map((child, childIndex) => (
                      <div
                        key={child.id}
                        className="grid grid-cols-12 gap-4 px-6 py-2.5 pl-14 items-center bg-slate-50/50 hover:bg-slate-100/60 transition border-t border-dashed border-slate-200"
                      >
                        {/* Subcategory Name */}
                        <div className="col-span-12 sm:col-span-5 flex items-center gap-3">
                          <span className="text-slate-300 text-sm">↳</span>
                          <div className="h-8 w-8 shrink-0 rounded-lg border border-slate-200 bg-white overflow-hidden flex items-center justify-center">
                            {child.image_url ? (
                              <img
                                src={child.image_url}
                                alt={child.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <FolderOpen className="h-4 w-4 text-emerald-500" />
                            )}
                          </div>
                          <div className="overflow-hidden">
                            <span className="font-semibold text-xs text-slate-800 truncate block">
                              {child.name}
                            </span>
                            {child.description && (
                              <p className="text-[11px] text-slate-400 truncate max-w-xs">
                                {child.description}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Slug */}
                        <div className="hidden sm:block sm:col-span-2">
                          <span className="font-mono text-[11px] text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                            /{child.slug}
                          </span>
                        </div>

                        {/* Product Count */}
                        <div className="hidden sm:flex sm:col-span-2 items-center justify-center">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold",
                              child.product_count > 0
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-white text-slate-400 border border-slate-200"
                            )}
                          >
                            <Package className="h-2.5 w-2.5" />
                            <span>
                              {child.product_count} product{child.product_count === 1 ? "" : "s"}
                            </span>
                          </span>
                        </div>

                        {/* Status Toggle */}
                        <div className="hidden sm:flex sm:col-span-1 items-center justify-center">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(child)}
                            className={cn(
                              "relative inline-flex h-4 w-7 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                              child.is_active ? "bg-emerald-600" : "bg-slate-300"
                            )}
                            title={child.is_active ? "Active" : "Hidden"}
                          >
                            <span
                              className={cn(
                                "pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                                child.is_active ? "translate-x-3" : "translate-x-0"
                              )}
                            />
                          </button>
                        </div>

                        {/* Subcategory Actions */}
                        <div className="col-span-12 sm:col-span-2 flex items-center justify-end gap-1.5">
                          {/* Move Up */}
                          <button
                            type="button"
                            onClick={() => handleMoveOrder(child, "up", root.children)}
                            disabled={childIndex === 0 || reorderMutation.isPending}
                            className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 transition disabled:opacity-30 cursor-pointer"
                            title="Move Up"
                          >
                            <MoveUp className="h-3 w-3" />
                          </button>

                          {/* Move Down */}
                          <button
                            type="button"
                            onClick={() => handleMoveOrder(child, "down", root.children)}
                            disabled={
                              childIndex === root.children.length - 1 ||
                              reorderMutation.isPending
                            }
                            className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 transition disabled:opacity-30 cursor-pointer"
                            title="Move Down"
                          >
                            <MoveDown className="h-3 w-3" />
                          </button>

                          {/* Edit */}
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(child)}
                            className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:text-emerald-600 transition cursor-pointer"
                            title="Edit subcategory"
                          >
                            <Edit className="h-3 w-3" />
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(child)}
                            className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white text-rose-500 hover:text-rose-700 transition cursor-pointer"
                            title="Delete subcategory"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                </React.Fragment>
              );
            })}
          </div>
        )}
      </div>

      {/* ── 4. Add / Edit Category Modal Dialog ── */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                  <FolderTree className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold font-heading text-slate-900">
                    {editingCategory ? `Edit: ${editingCategory.name}` : "Create New Category"}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {editingCategory ? "Update taxonomy details" : "Add category or subcategory"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Category Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Cervical Traction Devices"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden"
                  required
                />
              </div>

              {/* Slug */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    URL Slug <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setSlugLocked(!slugLocked)}
                    className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {slugLocked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                    <span>{slugLocked ? "Locked (Auto)" : "Manual"}</span>
                  </button>
                </div>
                <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                  <span className="px-3 text-xs text-slate-400 font-mono">/category/</span>
                  <input
                    type="text"
                    value={formSlug}
                    onChange={(e) => setFormSlug(e.target.value)}
                    disabled={slugLocked}
                    className="flex-1 bg-transparent py-2 pr-3 text-xs font-mono text-slate-800 focus:outline-hidden disabled:text-slate-500"
                    required
                  />
                </div>
              </div>

              {/* Parent Category Hierarchy Selector */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Parent Category
                </label>
                <select
                  value={formParentId}
                  onChange={(e) => setFormParentId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                >
                  <option value="">-- None (Top Level Root Category) --</option>
                  {availableParents.map((p) => (
                    <option key={p.id} value={p.id}>
                      📁 {p.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  Select a parent category to create a subcategory (max 2 levels hierarchy).
                </p>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Short summary for category banner and meta descriptions..."
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden leading-relaxed"
                />
              </div>

              {/* Image URL & Media Picker */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                    Thumbnail / Banner Image URL
                  </label>
                  <button
                    type="button"
                    onClick={() => setMediaModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>Select from Media</span>
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={formImageUrl}
                    onChange={(e) => setFormImageUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/... or select from Media Files"
                    className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden"
                  />
                  {formImageUrl && (
                    <div className="relative shrink-0 group">
                      <img
                        src={formImageUrl}
                        alt="Preview"
                        className="h-9 w-9 rounded-lg object-cover border border-slate-200"
                      />
                      <button
                        type="button"
                        onClick={() => setFormImageUrl("")}
                        title="Remove image"
                        className="absolute -top-1.5 -right-1.5 hidden group-hover:flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-white shadow-xs cursor-pointer"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Sort Order & Active */}
              <div className="grid grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={formSortOrder}
                    onChange={(e) => setFormSortOrder(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                <div className="flex flex-col justify-end">
                  <div className="flex items-center gap-2 pb-2">
                    <input
                      type="checkbox"
                      id="form_is_active"
                      checked={formIsActive}
                      onChange={(e) => setFormIsActive(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <label
                      htmlFor="form_is_active"
                      className="text-xs font-bold text-slate-800 cursor-pointer"
                    >
                      Active on Storefront
                    </label>
                  </div>
                </div>
              </div>

              {/* SEO Fields Accordion / Section */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block">
                  Search Engine Optimization (SEO)
                </span>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Meta Title</label>
                  <input
                    type="text"
                    value={formMetaTitle}
                    onChange={(e) => setFormMetaTitle(e.target.value)}
                    placeholder={`${formName || "Category"} | Cervical Pro`}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Meta Description</label>
                  <textarea
                    rows={2}
                    value={formMetaDesc}
                    onChange={(e) => setFormMetaDesc(e.target.value)}
                    placeholder="Explore doctor-approved orthopedic cervical care products..."
                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Form Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={upsertMutation.isPending}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={upsertMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
                >
                  {upsertMutation.isPending ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>{editingCategory ? "Update Category" : "Save Category"}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── 5. Category Deletion & Safety Protection Modal ── */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div
              className={cn(
                "flex h-12 w-12 items-center justify-center rounded-2xl mb-4 border",
                deleteTarget.product_count > 0
                  ? "bg-amber-50 text-amber-600 border-amber-200"
                  : "bg-rose-50 text-rose-600 border-rose-200"
              )}
            >
              <AlertTriangle className="h-6 w-6" />
            </div>

            <h3 className="text-lg font-bold font-heading text-slate-900">
              {deleteTarget.product_count > 0
                ? "Cannot Delete Category"
                : `Delete Category: ${deleteTarget.name}?`}
            </h3>

            {deleteTarget.product_count > 0 ? (
              <div className="space-y-3 mt-2">
                <p className="text-xs text-slate-600 leading-relaxed">
                  The category <strong className="text-slate-900">"{deleteTarget.name}"</strong> is
                  currently assigned to{" "}
                  <strong className="text-amber-700 font-bold">
                    {deleteTarget.product_count} product(s)
                  </strong>
                  .
                </p>
                <div className="rounded-xl bg-amber-50/80 border border-amber-200 p-3 text-xs text-amber-900 flex items-start gap-2">
                  <Info className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                  <span>
                    To protect catalog integrity, please reassign or remove all assigned products
                    from this category in the{" "}
                    <Link
                      to="/admin/products"
                      className="font-bold underline text-amber-950 hover:text-black"
                    >
                      Products Manager
                    </Link>{" "}
                    before deleting.
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Are you sure you want to delete{" "}
                <strong className="text-slate-900">"{deleteTarget.name}"</strong>? This action
                cannot be undone.
              </p>
            )}

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                {deleteTarget.product_count > 0 ? "Understood / Close" : "Cancel"}
              </button>

              {deleteTarget.product_count === 0 && (
                <button
                  type="button"
                  onClick={handleDeleteCategory}
                  disabled={deleteMutation.isPending}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 transition cursor-pointer disabled:opacity-50"
                >
                  {deleteMutation.isPending ? "Deleting..." : "Delete Permanently"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── 6. Media Library Selection Modal ── */}
      <ImageSelectionModal
        isOpen={mediaModalOpen}
        onClose={() => setMediaModalOpen(false)}
        onSelectImages={(selected) => {
          if (selected[0]?.url) {
            setFormImageUrl(selected[0].url);
            toast.success("Image selected from Media Library.");
          }
        }}
        maxSelectable={1}
        subtitle="Select an image from your Media Files or catalog to use as the category thumbnail."
      />
    </div>
  );
}
