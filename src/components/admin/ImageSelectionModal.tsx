import React, { useState, useMemo } from "react";
import {
  Search,
  Check,
  Image as ImageIcon,
  CheckSquare,
  X,
  Loader2,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useMediaLibrary, type MediaLibraryItem } from "@/hooks/useMediaLibrary";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";

export interface ImageSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectImages: (images: { url: string; alt_text?: string }[]) => void;
  alreadySelectedUrls?: string[];
  maxSelectable?: number;
  subtitle?: string;
}

export function ImageSelectionModal({
  isOpen,
  onClose,
  onSelectImages,
  alreadySelectedUrls = [],
  maxSelectable = 10,
  subtitle = "Select existing uploaded images or catalog photography to add to this product.",
}: ImageSelectionModalProps) {
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebounce(searchInput, 200);
  const [activeTab, setActiveTab] = useState<"all" | "upload" | "catalog">("all");
  const [selectedItems, setSelectedItems] = useState<Map<string, MediaLibraryItem>>(new Map());

  const { data: mediaItems = [], isLoading } = useMediaLibrary(debouncedSearch);

  // Filter items by selected tab
  const filteredItems = useMemo(() => {
    if (activeTab === "all") return mediaItems;
    return mediaItems.filter((item) => item.source === activeTab);
  }, [mediaItems, activeTab]);

  const alreadySelectedSet = useMemo(
    () => new Set(alreadySelectedUrls),
    [alreadySelectedUrls]
  );

  const remainingSlots = Math.max(0, maxSelectable - alreadySelectedUrls.length);

  // Toggle selection for a single item
  const handleToggleSelect = (item: MediaLibraryItem) => {
    if (alreadySelectedSet.has(item.url)) return;

    setSelectedItems((prev) => {
      const next = new Map(prev);
      if (next.has(item.url)) {
        next.delete(item.url);
      } else {
        if (maxSelectable === 1 && alreadySelectedUrls.length === 0) {
          next.clear();
          next.set(item.url, item);
          return next;
        }
        if (next.size >= remainingSlots) {
          return next;
        }
        next.set(item.url, item);
      }
      return next;
    });
  };

  // Select all non-added visible items
  const handleSelectAllVisible = () => {
    setSelectedItems((prev) => {
      const next = new Map(prev);
      for (const item of filteredItems) {
        if (!alreadySelectedSet.has(item.url) && next.size < remainingSlots) {
          next.set(item.url, item);
        }
      }
      return next;
    });
  };

  // Clear current selection
  const handleClearSelection = () => {
    setSelectedItems(new Map());
  };

  // Confirm and insert selected items
  const handleConfirmSelection = () => {
    const list = Array.from(selectedItems.values()).map((item) => ({
      url: item.url,
      alt_text: item.alt_text || "Product image",
    }));

    if (list.length > 0) {
      onSelectImages(list);
    }
    handleClearSelection();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        handleClearSelection();
        onClose();
      }}
      size="xl"
      title={
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/60">
            <ImageIcon className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-heading text-lg font-bold text-slate-900">
              Media Library & Image Selection
            </h3>
            <p className="text-xs text-slate-500 font-normal">
              {subtitle}
            </p>
          </div>
        </div>
      }
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-bold text-slate-900">
              {selectedItems.size} image{selectedItems.size !== 1 ? "s" : ""} selected
            </span>
            <span>&bull;</span>
            <span>{remainingSlots} slots remaining</span>
            {selectedItems.size > 0 && (
              <button
                type="button"
                onClick={handleClearSelection}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700 ml-2 cursor-pointer hover:underline"
              >
                Clear selection
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                handleClearSelection();
                onClose();
              }}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer transition"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedItems.size === 0}
              onClick={handleConfirmSelection}
              className={cn(
                "flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-extrabold text-white shadow-sm transition cursor-pointer",
                selectedItems.size > 0
                  ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20 active:scale-98"
                  : "bg-slate-200 text-slate-400 cursor-not-allowed"
              )}
            >
              <Check className="h-4 w-4" />
              <span>Insert Selected ({selectedItems.size})</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* ─── Search & Tab Filters ─────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by product name, alt text, or filename..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-9 pr-8 py-2 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:border-emerald-500 focus:outline-hidden transition"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Source Tabs */}
          <div className="flex items-center rounded-xl bg-slate-100 p-1 shrink-0 text-xs font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={cn(
                "rounded-lg px-3 py-1.5 transition cursor-pointer",
                activeTab === "all"
                  ? "bg-white text-slate-900 shadow-2xs font-bold"
                  : "hover:text-slate-900"
              )}
            >
              All ({mediaItems.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("upload")}
              className={cn(
                "rounded-lg px-3 py-1.5 transition cursor-pointer",
                activeTab === "upload"
                  ? "bg-white text-slate-900 shadow-2xs font-bold"
                  : "hover:text-slate-900"
              )}
            >
              Uploaded
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("catalog")}
              className={cn(
                "rounded-lg px-3 py-1.5 transition cursor-pointer",
                activeTab === "catalog"
                  ? "bg-white text-slate-900 shadow-2xs font-bold"
                  : "hover:text-slate-900"
              )}
            >
              Catalog
            </button>
          </div>
        </div>

        {/* ─── Quick Selection Helper ───────────────────────────────── */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 px-0.5">
          <span>
            Showing {filteredItems.length} available image{filteredItems.length !== 1 ? "s" : ""}
          </span>

          {filteredItems.length > 0 && remainingSlots > 1 && (
            <button
              type="button"
              onClick={handleSelectAllVisible}
              className="text-emerald-700 hover:text-emerald-800 font-bold hover:underline cursor-pointer flex items-center gap-1"
            >
              <CheckSquare className="h-3 w-3" />
              <span>Select all visible</span>
            </button>
          )}
        </div>

        {/* ─── Media Grid ───────────────────────────────────────────── */}
        <div className="min-h-[300px] max-h-[460px] overflow-y-auto pr-1 scrollbar-thin">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-64 gap-2 text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
              <span className="text-xs font-medium">Loading media library...</span>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 gap-2 text-center p-6 border-2 border-dashed border-slate-200 rounded-2xl">
              <ImageIcon className="h-8 w-8 text-slate-300" />
              <p className="text-sm font-bold text-slate-700">No images found</p>
              <p className="text-xs text-slate-400 max-w-xs">
                {searchInput
                  ? `No images matched "${searchInput}". Try another search term.`
                  : "No images found in this category."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filteredItems.map((item) => {
                const isSelected = selectedItems.has(item.url);
                const isAlreadyInProduct = alreadySelectedSet.has(item.url);

                return (
                  <div
                    key={item.id || item.url}
                    onClick={() => handleToggleSelect(item)}
                    className={cn(
                      "group relative flex flex-col overflow-hidden rounded-xl border bg-white transition-all cursor-pointer select-none",
                      isAlreadyInProduct
                        ? "opacity-60 border-slate-200 bg-slate-50 cursor-not-allowed"
                        : isSelected
                        ? "border-emerald-500 ring-2 ring-emerald-500/25 shadow-md scale-[1.02]"
                        : "border-slate-200 hover:border-slate-300 hover:shadow-sm"
                    )}
                  >
                    {/* Thumbnail Image */}
                    <div className="relative aspect-square w-full bg-slate-100 overflow-hidden">
                      <img
                        src={item.url}
                        alt={item.alt_text || "Media thumbnail"}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                      />

                      {/* Top Selection Indicator */}
                      <div className="absolute top-2 left-2 z-10">
                        {isAlreadyInProduct ? (
                          <span className="rounded-md bg-slate-900/80 backdrop-blur-xs px-1.5 py-0.5 text-[9px] font-bold text-white shadow-xs">
                            Already Added
                          </span>
                        ) : (
                          <div
                            className={cn(
                              "flex h-5 w-5 items-center justify-center rounded-md border shadow-xs transition-all",
                              isSelected
                                ? "bg-emerald-600 border-emerald-600 text-white"
                                : "bg-white/90 border-slate-300 text-transparent group-hover:border-slate-400"
                            )}
                          >
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          </div>
                        )}
                      </div>

                      {/* Source Badge (Top-Right) */}
                      <div className="absolute top-2 right-2 z-10">
                        <span
                          className={cn(
                            "rounded-md px-1.5 py-0.5 text-[9px] font-bold shadow-2xs uppercase tracking-wider backdrop-blur-xs",
                            item.source === "upload"
                              ? "bg-indigo-600/90 text-white"
                              : "bg-emerald-700/90 text-white"
                          )}
                        >
                          {item.source}
                        </span>
                      </div>
                    </div>

                    {/* Metadata Caption */}
                    <div className="p-2 bg-slate-50/60 border-t border-slate-100 text-[11px] overflow-hidden">
                      <p className="font-bold text-slate-800 truncate" title={item.alt_text || item.product_name || "Image"}>
                        {item.alt_text || item.product_name || "Image"}
                      </p>
                      {item.product_name && (
                        <p className="text-[10px] text-slate-400 truncate mt-0.5" title={item.product_name}>
                          {item.product_name}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

export default ImageSelectionModal;
