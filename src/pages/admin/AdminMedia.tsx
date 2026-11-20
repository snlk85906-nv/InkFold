import React, { useState, useMemo, useRef } from "react";
import {
  Images,
  Image as ImageIcon,
  Film,
  FileText,
  Music,
  UploadCloud,
  Link as LinkIcon,
  Search,
  Filter,
  Grid,
  List as ListIcon,
  Trash2,
  Copy,
  ExternalLink,
  Download,
  Edit2,
  Check,
  Eye,
  RefreshCw,
  Folder,
  FolderPlus,
  Tag,
  Info,
  AlertTriangle,
  X,
  Play,
  Layers,
  HardDrive,
  CheckSquare,
  Square,
  Loader2,
  Plus,
  Maximize2,
} from "lucide-react";
import {
  useAdminMedia,
  useAdminMediaStats,
  useUploadMedia,
  useUpdateMedia,
  useDeleteMedia,
  useBulkDeleteMedia,
  useImportMediaUrl,
  formatFileSize,
  detectMediaType,
} from "@/hooks/useAdminMedia";
import type { MediaItem, MediaType, MediaFilterState } from "@/types/media";
import { Modal } from "@/components/ui/Modal";
import { ImageLightbox } from "@/components/common/ImageLightbox";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const FOLDER_OPTIONS = [
  { id: "all", label: "All Folders" },
  { id: "products", label: "Products" },
  { id: "marketing", label: "Marketing & Ads" },
  { id: "banners", label: "Hero & Banners" },
  { id: "reviews", label: "Customer Reviews" },
  { id: "documents", label: "Documents & Guides" },
  { id: "general", label: "General" },
];

export default function AdminMedia() {
  // ── 1. Search & Filter State ──
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<"all" | MediaType>("all");
  const [selectedFolder, setSelectedFolder] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"created_at" | "name" | "file_size">("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // ── 2. Selection & Batch Operations ──
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // ── 3. Modals State ──
  const [inspectorItem, setInspectorItem] = useState<MediaItem | null>(null);
  const [editItem, setEditItem] = useState<MediaItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<MediaItem | null>(null);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isQuickDropOpen, setIsQuickDropOpen] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [lightboxTitle, setLightboxTitle] = useState<string>("");

  // ── 4. Forms state for modals ──
  const [editForm, setEditForm] = useState({
    name: "",
    alt_text: "",
    caption: "",
    folder: "general",
    tags: "",
  });

  const [importForm, setImportForm] = useState({
    url: "",
    name: "",
    folder: "general",
    alt_text: "",
    caption: "",
  });

  const [uploadFolder, setUploadFolder] = useState("general");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const quickDropInputRef = useRef<HTMLInputElement>(null);

  // ── 5. Data & Queries ──
  const filterParams: Partial<MediaFilterState> = useMemo(
    () => ({
      searchQuery,
      fileType: selectedType,
      folder: selectedFolder,
      sortBy,
      sortOrder,
    }),
    [searchQuery, selectedType, selectedFolder, sortBy, sortOrder]
  );

  const { data: mediaItems = [], isLoading, isFetching, refetch } = useAdminMedia(filterParams);
  const stats = useAdminMediaStats();

  // Mutations
  const uploadMutation = useUploadMedia();
  const updateMutation = useUpdateMedia();
  const deleteMutation = useDeleteMedia();
  const bulkDeleteMutation = useBulkDeleteMedia();
  const importMutation = useImportMediaUrl();

  // ── Selection Handlers ──
  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAllVisible = () => {
    if (selectedIds.size === mediaItems.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(mediaItems.map((m) => m.id)));
    }
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  // Copy URL with Toast
  const copyToClipboard = (text: string, label = "URL") => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard!`);
  };

  // Trigger Edit Modal
  const openEditModal = (item: MediaItem) => {
    setEditItem(item);
    setEditForm({
      name: item.name,
      alt_text: item.alt_text || "",
      caption: item.caption || "",
      folder: item.folder || "general",
      tags: (item.tags || []).join(", "),
    });
  };

  const handleSaveEdit = async () => {
    if (!editItem) return;
    await updateMutation.mutateAsync({
      id: editItem.id,
      name: editForm.name.trim() || editItem.name,
      alt_text: editForm.alt_text.trim(),
      caption: editForm.caption.trim(),
      folder: editForm.folder,
      tags: editForm.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    });
    setEditItem(null);
  };

  // Trigger File Upload
  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const fileArray = Array.from(files);

    toast.info(`Uploading ${fileArray.length} file${fileArray.length > 1 ? "s" : ""}...`);

    for (const file of fileArray) {
      try {
        await uploadMutation.mutateAsync({
          file,
          folder: uploadFolder,
        });
      } catch (err) {
        console.error("Upload error for", file.name, err);
      }
    }

    setIsUploadModalOpen(false);
  };

  // Handle URL Import
  const handleImportUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importForm.url.trim()) {
      toast.error("Please enter a valid media URL.");
      return;
    }

    await importMutation.mutateAsync({
      url: importForm.url.trim(),
      name: importForm.name.trim() || "Imported Asset",
      folder: importForm.folder,
      alt_text: importForm.alt_text.trim(),
      caption: importForm.caption.trim(),
    });

    setImportForm({ url: "", name: "", folder: "general", alt_text: "", caption: "" });
    setIsImportModalOpen(false);
  };

  // Handle Single Delete
  const handleConfirmDelete = async () => {
    if (!deleteItem) return;
    await deleteMutation.mutateAsync(deleteItem);
    if (inspectorItem?.id === deleteItem.id) setInspectorItem(null);
    setDeleteItem(null);
  };

  // Handle Bulk Delete
  const handleConfirmBulkDelete = async () => {
    const toDelete = mediaItems.filter((m) => selectedIds.has(m.id));
    if (toDelete.length === 0) return;
    await bulkDeleteMutation.mutateAsync(toDelete);
    setSelectedIds(new Set());
    setIsBulkDeleteOpen(false);
  };

  // Batch Copy URLs
  const handleBatchCopyUrls = () => {
    const urls = mediaItems
      .filter((m) => selectedIds.has(m.id))
      .map((m) => m.url)
      .join("\n");
    copyToClipboard(urls, `${selectedIds.size} URLs`);
  };

  return (
    <div className="space-y-6">
      {/* ── 1. PAGE HEADER & ACTIONS ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 tracking-tight">
              Media Files Library
            </h1>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200/60">
              {stats.totalCount} Assets
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Storefront &amp; catalog asset center. Upload, organize, preview, and manage images, demonstration videos, and product manuals.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs cursor-pointer disabled:opacity-50"
            title="Refresh assets"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin text-emerald-600")} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs cursor-pointer"
          >
            <LinkIcon className="h-3.5 w-3.5 text-slate-500" />
            <span>Import URL</span>
          </button>

          <button
            type="button"
            onClick={() => setIsUploadModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition shadow-xs cursor-pointer"
          >
            <UploadCloud className="h-4 w-4" />
            <span>Upload Media</span>
          </button>
        </div>
      </div>

      {/* ── 2. KPI / ANALYTICS STATS CARDS ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:gap-4">
        {/* Card 1: Total Assets */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Storage
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <HardDrive className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl sm:text-2xl font-extrabold text-slate-900 font-heading">
              {formatFileSize(stats.totalSize)}
            </span>
          </div>
          <span className="text-[11px] text-slate-500 font-medium">
            Across {stats.totalCount} active files
          </span>
        </div>

        {/* Card 2: Images */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Images
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ImageIcon className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl sm:text-2xl font-extrabold text-slate-900 font-heading">
              {stats.imageCount}
            </span>
            <span className="text-[11px] font-semibold text-emerald-600">
              {stats.totalCount > 0 ? Math.round((stats.imageCount / stats.totalCount) * 100) : 0}%
            </span>
          </div>
          <span className="text-[11px] text-slate-500 font-medium">WebP, PNG, JPG photography</span>
        </div>

        {/* Card 3: Videos */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Videos &amp; Reels
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
              <Film className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl sm:text-2xl font-extrabold text-slate-900 font-heading">
              {stats.videoCount}
            </span>
            <span className="text-[11px] font-semibold text-purple-600">MP4, WebM</span>
          </div>
          <span className="text-[11px] text-slate-500 font-medium">Demonstrations &amp; unboxings</span>
        </div>

        {/* Card 4: Documents */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Documents &amp; PDFs
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl sm:text-2xl font-extrabold text-slate-900 font-heading">
              {stats.documentCount}
            </span>
            <span className="text-[11px] font-semibold text-blue-600">PDF, Guides</span>
          </div>
          <span className="text-[11px] text-slate-500 font-medium">Manuals &amp; certifications</span>
        </div>
      </div>

      {/* ── 3. SEARCH, FILTERS & CONTROLS TOOLBAR ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Box */}
          <div className="relative flex-1 max-w-lg">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by file name, alt text, tag, or product..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-9 py-2 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Type Filter Pills */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
            {[
              { id: "all", label: "All Media", icon: Layers },
              { id: "image", label: "Images", icon: ImageIcon },
              { id: "video", label: "Videos", icon: Film },
              { id: "document", label: "Docs / PDF", icon: FileText },
              { id: "audio", label: "Audio", icon: Music },
            ].map((t) => {
              const Icon = t.icon;
              const active = selectedType === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedType(t.id as any)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all whitespace-nowrap cursor-pointer",
                    active
                      ? "bg-slate-900 text-white shadow-2xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Right Toolbar Controls (Folder, Sort, Grid/Table) */}
          <div className="flex items-center gap-2">
            {/* Folder Dropdown */}
            <select
              value={selectedFolder}
              onChange={(e) => setSelectedFolder(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
            >
              {FOLDER_OPTIONS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>

            {/* Sort Dropdown */}
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [sb, so] = e.target.value.split("-") as [any, any];
                setSortBy(sb);
                setSortOrder(so);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
            >
              <option value="created_at-desc">Newest First</option>
              <option value="created_at-asc">Oldest First</option>
              <option value="name-asc">File Name (A-Z)</option>
              <option value="name-desc">File Name (Z-A)</option>
              <option value="file_size-desc">Size (Largest)</option>
              <option value="file_size-asc">Size (Smallest)</option>
            </select>

            {/* View Mode Toggle */}
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50/80 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={cn(
                  "rounded-lg p-1.5 transition-colors cursor-pointer",
                  viewMode === "grid"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-900"
                )}
                title="Grid view"
              >
                <Grid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={cn(
                  "rounded-lg p-1.5 transition-colors cursor-pointer",
                  viewMode === "table"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-900"
                )}
                title="Table view"
              >
                <ListIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── 4. BATCH ACTIONS FLOATING BAR (Appears on selection) ── */}
      {selectedIds.size > 0 && (
        <div className="sticky top-20 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/95 backdrop-blur-md px-4 py-3 shadow-md animate-fade-in">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSelectAllVisible}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:text-emerald-900 cursor-pointer"
            >
              {selectedIds.size === mediaItems.length ? (
                <CheckSquare className="h-4 w-4 text-emerald-700" />
              ) : (
                <Square className="h-4 w-4 text-emerald-700" />
              )}
              <span>
                {selectedIds.size} of {mediaItems.length} selected
              </span>
            </button>
            <span className="text-emerald-300">|</span>
            <button
              type="button"
              onClick={clearSelection}
              className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
            >
              Clear selection
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBatchCopyUrls}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-emerald-100/50 transition cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5 text-slate-500" />
              <span>Copy URLs</span>
            </button>

            <button
              type="button"
              onClick={() => setIsBulkDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 transition shadow-2xs cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete ({selectedIds.size})</span>
            </button>
          </div>
        </div>
      )}

      {/* ── 5. CONTENT BODY: GRID OR TABLE ── */}
      {isLoading ? (
        <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600 mb-3" />
          <p className="text-sm font-bold text-slate-800">Loading Media Files Library...</p>
          <p className="text-xs text-slate-500 mt-1">Fetching images, videos, and catalog documents</p>
        </div>
      ) : mediaItems.length === 0 ? (
        <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-white p-8 text-center shadow-xs">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 mb-3">
            <Images className="h-6 w-6" />
          </div>
          <h3 className="font-heading text-base font-bold text-slate-900">No media assets found</h3>
          <p className="text-xs text-slate-500 max-w-sm mt-1 mb-4">
            {searchQuery || selectedType !== "all" || selectedFolder !== "all"
              ? "No assets match your current search and filter criteria. Try resetting filters."
              : "Upload product photographs, user instruction manuals, and marketing videos to get started."}
          </p>
          <div className="flex items-center gap-2">
            {(searchQuery || selectedType !== "all" || selectedFolder !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedType("all");
                  setSelectedFolder("all");
                }}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsUploadModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
            >
              <UploadCloud className="h-4 w-4" />
              <span>Upload First Asset</span>
            </button>
          </div>
        </div>
      ) : viewMode === "grid" ? (
        /* ── GRID VIEW ── */
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {mediaItems.map((item) => {
            const isSelected = selectedIds.has(item.id);
            const isVideo = item.file_type === "video";
            const isDoc = item.file_type === "document";
            const isAudio = item.file_type === "audio";

            return (
              <div
                key={item.id}
                className={cn(
                  "group relative flex flex-col rounded-2xl border bg-white overflow-hidden shadow-xs hover:shadow-md transition-all duration-200",
                  isSelected
                    ? "border-emerald-500 ring-2 ring-emerald-500/20"
                    : "border-slate-200/90 hover:border-slate-300"
                )}
              >
                {/* Media Preview Box */}
                <div className="relative aspect-square w-full bg-slate-100 overflow-hidden flex items-center justify-center">
                  {/* Thumbnail by Type */}
                  {item.file_type === "image" ? (
                    <img
                      src={item.url}
                      alt={item.alt_text || item.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = "none";
                        const fallback = e.currentTarget.parentElement?.querySelector(".img-fallback");
                        if (fallback) (fallback as HTMLElement).classList.remove("hidden");
                      }}
                    />
                  ) : isVideo ? (
                    <div className="relative h-full w-full bg-slate-900 flex items-center justify-center overflow-hidden">
                      <video
                        src={item.url}
                        preload="metadata"
                        className="h-full w-full object-cover opacity-70"
                        muted
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-lg backdrop-blur-xs group-hover:scale-110 transition-transform">
                          <Play className="h-5 w-5 fill-slate-900 ml-0.5" />
                        </div>
                      </div>
                      {item.duration ? (
                        <span className="absolute bottom-1.5 right-1.5 rounded-md bg-black/75 px-1.5 py-0.5 text-[9px] font-bold text-white">
                          {Math.floor(item.duration / 60)}:
                          {(item.duration % 60).toString().padStart(2, "0")}
                        </span>
                      ) : null}
                    </div>
                  ) : isDoc ? (
                    <div className="flex flex-col items-center justify-center p-4 text-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 shadow-2xs">
                        <FileText className="h-6 w-6" />
                      </div>
                      <span className="mt-2 text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-100/70 px-1.5 py-0.5 rounded">
                        PDF Guide
                      </span>
                    </div>
                  ) : isAudio ? (
                    <div className="flex flex-col items-center justify-center p-4 text-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 shadow-2xs">
                        <Music className="h-6 w-6" />
                      </div>
                      <span className="mt-2 text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-100/70 px-1.5 py-0.5 rounded">
                        Audio
                      </span>
                    </div>
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-200 text-slate-500">
                      <FileText className="h-6 w-6" />
                    </div>
                  )}

                  {/* Fallback placeholder */}
                  <div className="img-fallback hidden flex flex-col items-center justify-center p-4 text-slate-400">
                    <ImageIcon className="h-8 w-8 mb-1" />
                    <span className="text-[10px]">Preview unavailable</span>
                  </div>

                  {/* Selection Checkbox (Top Left) */}
                  <div className="absolute top-2 left-2 z-10">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSelectOne(item.id);
                      }}
                      className={cn(
                        "flex h-6 w-6 items-center justify-center rounded-lg border transition-all cursor-pointer shadow-xs",
                        isSelected
                          ? "bg-emerald-600 border-emerald-600 text-white"
                          : "bg-white/90 border-slate-300 text-transparent hover:text-slate-400 opacity-90 group-hover:opacity-100"
                      )}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </button>
                  </div>

                  {/* Top-Right Badge: Format / Type */}
                  <div className="absolute top-2 right-2 z-10">
                    <span className="rounded-md bg-slate-900/80 backdrop-blur-xs px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                      {item.file_name.split(".").pop() || item.file_type}
                    </span>
                  </div>

                  {/* Quick Action Overlay on Hover */}
                  <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-2xs opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 p-2 z-10">
                    <button
                      type="button"
                      onClick={() => setInspectorItem(item)}
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-slate-800 hover:bg-emerald-600 hover:text-white transition shadow-sm cursor-pointer"
                      title="Inspect / Preview"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(item.url, "Asset URL")}
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-slate-800 hover:bg-emerald-600 hover:text-white transition shadow-sm cursor-pointer"
                      title="Copy public URL"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-slate-800 hover:bg-emerald-600 hover:text-white transition shadow-sm cursor-pointer"
                      title="Edit metadata"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteItem(item)}
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-rose-600 hover:bg-rose-600 hover:text-white transition shadow-sm cursor-pointer"
                      title="Delete asset"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Card Information Footer */}
                <div
                  className="p-2.5 flex flex-col justify-between flex-1 cursor-pointer"
                  onClick={() => setInspectorItem(item)}
                >
                  <div>
                    <h4
                      className="truncate text-xs font-bold text-slate-900"
                      title={item.name}
                    >
                      {item.name}
                    </h4>
                    <p
                      className="truncate text-[10px] text-slate-400 font-mono"
                      title={item.file_name}
                    >
                      {item.file_name}
                    </p>
                  </div>

                  <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500 font-medium">
                    <span className="capitalize rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">
                      {item.folder}
                    </span>
                    <span>{formatFileSize(item.file_size)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ── TABLE VIEW ── */
        <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-3 px-4 w-10">
                    <button
                      type="button"
                      onClick={handleSelectAllVisible}
                      className="flex items-center cursor-pointer"
                    >
                      {selectedIds.size === mediaItems.length && mediaItems.length > 0 ? (
                        <CheckSquare className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-400" />
                      )}
                    </button>
                  </th>
                  <th className="py-3 px-4">Asset</th>
                  <th className="py-3 px-4">Folder</th>
                  <th className="py-3 px-4">Type &amp; MIME</th>
                  <th className="py-3 px-4">Dimensions / Specs</th>
                  <th className="py-3 px-4">Size</th>
                  <th className="py-3 px-4">Uploaded</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {mediaItems.map((item) => {
                  const isSelected = selectedIds.has(item.id);
                  return (
                    <tr
                      key={item.id}
                      className={cn(
                        "hover:bg-slate-50/80 transition-colors",
                        isSelected && "bg-emerald-50/40"
                      )}
                    >
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => toggleSelectOne(item.id)}
                          className="flex items-center cursor-pointer"
                        >
                          {isSelected ? (
                            <CheckSquare className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <Square className="h-4 w-4 text-slate-300 hover:text-slate-500" />
                          )}
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className="relative h-11 w-11 shrink-0 rounded-xl bg-slate-100 overflow-hidden border border-slate-200 flex items-center justify-center cursor-pointer"
                            onClick={() => setInspectorItem(item)}
                          >
                            {item.file_type === "image" ? (
                              <img
                                src={item.url}
                                alt={item.name}
                                className="h-full w-full object-cover"
                              />
                            ) : item.file_type === "video" ? (
                              <Film className="h-5 w-5 text-purple-600" />
                            ) : item.file_type === "document" ? (
                              <FileText className="h-5 w-5 text-blue-600" />
                            ) : (
                              <FileText className="h-5 w-5 text-slate-500" />
                            )}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span
                              onClick={() => setInspectorItem(item)}
                              className="font-bold text-slate-900 truncate max-w-xs hover:text-emerald-600 cursor-pointer"
                            >
                              {item.name}
                            </span>
                            <span className="text-[11px] text-slate-400 font-mono truncate max-w-xs">
                              {item.file_name}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="capitalize rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                          {item.folder}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px]">
                        <span className="capitalize font-semibold text-slate-700 block">
                          {item.file_type}
                        </span>
                        <span className="text-slate-400 text-[10px]">{item.mime_type}</span>
                      </td>
                      <td className="py-3 px-4 text-[11px] font-mono">
                        {item.width && item.height
                          ? `${item.width} × ${item.height}`
                          : item.duration
                          ? `${item.duration}s video`
                          : "—"}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] font-semibold text-slate-700">
                        {formatFileSize(item.file_size)}
                      </td>
                      <td className="py-3 px-4 text-[11px] text-slate-500">
                        {new Date(item.created_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setInspectorItem(item)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer"
                            title="Inspect Details"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(item.url, "URL")}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer"
                            title="Copy URL"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer"
                            title="Edit"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteItem(item)}
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── 6. ASSET INSPECTOR & PREVIEW MODAL ── */}
      {inspectorItem && (
        <Modal
          isOpen={Boolean(inspectorItem)}
          onClose={() => setInspectorItem(null)}
          size="xl"
          title={
            <div className="flex items-center gap-2">
              <span className="font-heading text-lg font-bold text-slate-900 truncate">
                {inspectorItem.name}
              </span>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                {inspectorItem.file_type}
              </span>
            </div>
          }
          footer={
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(inspectorItem)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  <span>Edit Details</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteItem(inspectorItem);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={inspectorItem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Open Full Asset</span>
                </a>
                <button
                  type="button"
                  onClick={() => setInspectorItem(null)}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 transition cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          }
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left: Visual Preview Container */}
            <div className="flex flex-col items-center justify-center rounded-2xl bg-slate-950/5 border border-slate-200/80 p-4 min-h-[300px]">
              {inspectorItem.file_type === "image" ? (
                <div
                  className="relative group cursor-zoom-in flex items-center justify-center w-full"
                  onClick={() => {
                    setLightboxUrl(inspectorItem.url);
                    setLightboxTitle(inspectorItem.name);
                  }}
                  title="Click to view fullscreen preview"
                >
                  <img
                    src={inspectorItem.url}
                    alt={inspectorItem.alt_text || inspectorItem.name}
                    className="max-h-[360px] w-auto max-w-full rounded-xl object-contain shadow-xs transition-transform duration-200 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity text-white text-xs font-bold gap-2 backdrop-blur-2xs">
                    <Maximize2 className="h-4 w-4" />
                    <span>View Fullscreen</span>
                  </div>
                </div>
              ) : inspectorItem.file_type === "video" ? (
                <video
                  src={inspectorItem.url}
                  controls
                  autoPlay
                  className="max-h-[360px] w-full rounded-xl shadow-xs bg-black"
                />
              ) : inspectorItem.file_type === "document" ? (
                <div className="flex flex-col items-center text-center p-6 space-y-3">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 shadow-md">
                    <FileText className="h-8 w-8" />
                  </div>
                  <h4 className="font-heading font-bold text-slate-900 text-sm">
                    {inspectorItem.file_name}
                  </h4>
                  <p className="text-xs text-slate-500">
                    PDF technical document or clinical guide
                  </p>
                  <a
                    href={inspectorItem.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition"
                  >
                    <Download className="h-4 w-4" />
                    <span>View / Download Document</span>
                  </a>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-6 text-slate-400">
                  <FileText className="h-12 w-12 mb-2" />
                  <span className="text-xs">No visual preview</span>
                </div>
              )}
            </div>

            {/* Right: Asset Metadata & Specifications */}
            <div className="space-y-4">
              {/* URL & Instant Copy */}
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Public CDN / Storage URL
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={inspectorItem.url}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-700 select-all"
                  />
                  <button
                    type="button"
                    onClick={() => copyToClipboard(inspectorItem.url, "URL")}
                    className="shrink-0 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
                  >
                    Copy
                  </button>
                </div>
              </div>

              {/* Specs Grid */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-2.5">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">File Size</span>
                  <span className="font-bold text-slate-800 font-mono">
                    {formatFileSize(inspectorItem.file_size)}
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-2.5">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Resolution</span>
                  <span className="font-bold text-slate-800 font-mono">
                    {inspectorItem.width && inspectorItem.height
                      ? `${inspectorItem.width} × ${inspectorItem.height} px`
                      : "Vector / N/A"}
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-2.5">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Folder</span>
                  <span className="font-bold text-slate-800 capitalize">
                    {inspectorItem.folder}
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-2.5">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">MIME Type</span>
                  <span className="font-mono text-[11px] text-slate-800 truncate block">
                    {inspectorItem.mime_type}
                  </span>
                </div>
              </div>

              {/* Alt Text & Caption */}
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Alt Text (SEO &amp; Accessibility)
                </label>
                <p className="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs text-slate-700 leading-relaxed italic">
                  {inspectorItem.alt_text || "None provided"}
                </p>
              </div>

              {inspectorItem.caption && (
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Caption
                  </label>
                  <p className="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs text-slate-700 leading-relaxed">
                    {inspectorItem.caption}
                  </p>
                </div>
              )}

              {/* Tags */}
              {inspectorItem.tags && inspectorItem.tags.length > 0 && (
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Tags
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {inspectorItem.tags.map((t, idx) => (
                      <span
                        key={idx}
                        className="rounded-md bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 text-[10px] font-bold text-emerald-700"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Timestamps */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                <span>Created: {new Date(inspectorItem.created_at).toLocaleString()}</span>
                <span className="capitalize">Source: {inspectorItem.source}</span>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* ── 7. EDIT METADATA MODAL ── */}
      {editItem && (
        <Modal
          isOpen={Boolean(editItem)}
          onClose={() => setEditItem(null)}
          size="md"
          title={
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Edit2 className="h-4 w-4" />
              </div>
              <h3 className="font-heading text-lg font-bold text-slate-900">
                Edit Asset Metadata
              </h3>
            </div>
          }
          footer={
            <div className="flex items-center justify-end gap-2 w-full">
              <button
                type="button"
                onClick={() => setEditItem(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={updateMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
              >
                {updateMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save Changes</span>
              </button>
            </div>
          }
        >
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Display Name / Title
              </label>
              <input
                type="text"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
                placeholder="e.g. Neck Traction Device Hero Angle"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Folder Category
              </label>
              <select
                value={editForm.folder}
                onChange={(e) => setEditForm({ ...editForm, folder: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
              >
                {FOLDER_OPTIONS.filter((f) => f.id !== "all").map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Alt Text (SEO &amp; Accessibility)
              </label>
              <textarea
                rows={2}
                value={editForm.alt_text}
                onChange={(e) => setEditForm({ ...editForm, alt_text: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
                placeholder="Describe this media for Google search indexing and screen readers..."
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Caption / Internal Notes
              </label>
              <textarea
                rows={2}
                value={editForm.caption}
                onChange={(e) => setEditForm({ ...editForm, caption: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
                placeholder="Optional internal caption or placement instructions..."
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Tags (Comma separated)
              </label>
              <input
                type="text"
                value={editForm.tags}
                onChange={(e) => setEditForm({ ...editForm, tags: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
                placeholder="hero, traction, bestseller, manual"
              />
            </div>
          </div>
        </Modal>
      )}

      {/* ── 8. UPLOAD MEDIA MODAL ── */}
      <Modal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        size="lg"
        title={
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-heading text-lg font-bold text-slate-900">
                Upload New Media Files
              </h3>
              <p className="text-xs text-slate-500">
                Supported: Images (PNG, JPG, WebP), Videos (MP4, WebM), Documents (PDF)
              </p>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Destination Folder
            </label>
            <select
              value={uploadFolder}
              onChange={(e) => setUploadFolder(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
            >
              {FOLDER_OPTIONS.filter((f) => f.id !== "all").map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          {/* Drag & Drop Surface */}
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFilesSelected(e.dataTransfer.files);
            }}
            className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50/70 hover:bg-emerald-50/20 p-8 text-center transition-all cursor-pointer group"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm group-hover:scale-110 transition-transform mb-3">
              <UploadCloud className="h-7 w-7" />
            </div>
            <h4 className="font-heading font-bold text-slate-800 text-sm">
              Click to browse or drag and drop files here
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Upload multiple files at once. Max 50MB per file.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*,application/pdf"
              className="hidden"
              onChange={(e) => handleFilesSelected(e.target.files)}
            />
          </div>
        </div>
      </Modal>

      {/* ── 9. IMPORT URL MODAL ── */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        size="md"
        title={
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <LinkIcon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-heading text-lg font-bold text-slate-900">
                Import Media from URL
              </h3>
              <p className="text-xs text-slate-500">
                Directly index CDN images, MP4 video streams, or external PDF documents
              </p>
            </div>
          </div>
        }
      >
        <form onSubmit={handleImportUrlSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Direct File URL <span className="text-rose-500">*</span>
            </label>
            <input
              type="url"
              required
              value={importForm.url}
              onChange={(e) => setImportForm({ ...importForm, url: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
              placeholder="https://cdn.example.com/images/hero.webp"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Asset Name / Label
            </label>
            <input
              type="text"
              value={importForm.name}
              onChange={(e) => setImportForm({ ...importForm, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
              placeholder="e.g. Cervical Traction Hero Photography"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Folder
            </label>
            <select
              value={importForm.folder}
              onChange={(e) => setImportForm({ ...importForm, folder: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
            >
              {FOLDER_OPTIONS.filter((f) => f.id !== "all").map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Alt Text
            </label>
            <input
              type="text"
              value={importForm.alt_text}
              onChange={(e) => setImportForm({ ...importForm, alt_text: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
              placeholder="SEO image description"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsImportModalOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={importMutation.isPending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
            >
              {importMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Import Asset</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* ── 10. SINGLE DELETE CONFIRMATION MODAL ── */}
      {deleteItem && (
        <Modal
          isOpen={Boolean(deleteItem)}
          onClose={() => setDeleteItem(null)}
          size="sm"
          title={
            <div className="flex items-center gap-2 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="font-heading text-base font-bold text-slate-900">
                Confirm Deletion
              </h3>
            </div>
          }
          footer={
            <div className="flex items-center justify-end gap-2 w-full">
              <button
                type="button"
                onClick={() => setDeleteItem(null)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleteMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 transition cursor-pointer disabled:opacity-50"
              >
                {deleteMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Delete Asset</span>
              </button>
            </div>
          }
        >
          <div className="space-y-3">
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to delete{" "}
              <strong className="text-slate-900 font-semibold">"{deleteItem.name}"</strong>?
            </p>
            <div className="rounded-xl bg-amber-50 border border-amber-200/80 p-3 text-[11px] text-amber-800">
              <strong>Warning:</strong> Any product page, blog, or banner currently referencing this URL will no longer be able to display it.
            </div>
          </div>
        </Modal>
      )}

      {/* ── 11. BULK DELETE CONFIRMATION MODAL ── */}
      {isBulkDeleteOpen && (
        <Modal
          isOpen={isBulkDeleteOpen}
          onClose={() => setIsBulkDeleteOpen(false)}
          size="sm"
          title={
            <div className="flex items-center gap-2 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="font-heading text-base font-bold text-slate-900">
                Delete {selectedIds.size} Media Assets
              </h3>
            </div>
          }
          footer={
            <div className="flex items-center justify-end gap-2 w-full">
              <button
                type="button"
                onClick={() => setIsBulkDeleteOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmBulkDelete}
                disabled={bulkDeleteMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 transition cursor-pointer disabled:opacity-50"
              >
                {bulkDeleteMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Delete {selectedIds.size} Assets</span>
              </button>
            </div>
          }
        >
          <div className="space-y-3">
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete all{" "}
              <strong className="text-slate-900 font-semibold">{selectedIds.size}</strong> selected media assets from the library and storage?
            </p>
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-[11px] text-rose-800">
              This action cannot be undone. Associated product listings will fall back to their primary catalog image.
            </div>
          </div>
        </Modal>
      )}

      {/* ── 9. PRODUCTION FULLSCREEN IMAGE LIGHTBOX ── */}
      <ImageLightbox
        isOpen={Boolean(lightboxUrl)}
        onClose={() => setLightboxUrl(null)}
        src={lightboxUrl}
        title={lightboxTitle || "Media Asset Preview"}
      />
    </div>
  );
}
