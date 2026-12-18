import React, { useState, useRef } from "react";
import {
  UploadCloud,
  Image as ImageIcon,
  Images as ImagesIcon,
  Star,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Plus,
  Loader2,
  Link as LinkIcon,
  AlertCircle,
  Eye,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { ImageSelectionModal } from "./ImageSelectionModal";
import { ImageLightbox } from "@/components/common/ImageLightbox";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { validateUploadedFile, isSafeExternalUrl } from "@/utils/security";

export interface UploadedImageItem {
  id?: string;
  url: string;
  alt_text?: string | null;
  sort_order: number;
  is_primary: boolean;
  file?: File;
}

interface ImageUploaderProps {
  productId?: string;
  images: UploadedImageItem[];
  onChange: (images: UploadedImageItem[]) => void;
  maxImages?: number;
  className?: string;
}

export function ImageUploader({
  productId = "temp",
  images = [],
  onChange,
  maxImages = 10,
  className,
}: ImageUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [customUrl, setCustomUrl] = useState("");
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Helper to read and optimize image as a persistent Base64 Data URL (guarantees image persistence across reloads)
  const readFileAsDataUrl = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const rawResult = (e.target?.result as string) || "";
        if (!rawResult) {
          resolve("");
          return;
        }

        const img = new Image();
        img.onload = () => {
          try {
            const maxDimension = 1200;
            let { width, height } = img;
            if (width > maxDimension || height > maxDimension) {
              if (width > height) {
                height = Math.round((height * maxDimension) / width);
                width = maxDimension;
              } else {
                width = Math.round((width * maxDimension) / height);
                height = maxDimension;
              }
            }

            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.drawImage(img, 0, 0, width, height);
              const compressed = canvas.toDataURL("image/webp", 0.85);
              resolve(compressed);
            } else {
              resolve(rawResult);
            }
          } catch {
            resolve(rawResult);
          }
        };
        img.onerror = () => resolve(rawResult);
        img.src = rawResult;
      };
      reader.onerror = () => resolve("");
      reader.readAsDataURL(file);
    });
  };

  // Upload single or multiple files to Supabase Storage with persistent Data URL fallback
  const handleUploadFiles = async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    if (images.length + fileArray.length > maxImages) {
      toast.error(`Maximum ${maxImages} images allowed per product.`);
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    const newUploaded: UploadedImageItem[] = [];

    for (let i = 0; i < fileArray.length; i++) {
      const file = fileArray[i];

      const check = await validateUploadedFile(file, {
        maxSizeBytes: 10 * 1024 * 1024,
      });
      if (!check.valid) {
        toast.error(check.error || `File "${file.name}" is not a supported image.`);
        continue;
      }

      const fileExt = check.safeExtension || "webp";
      const sanitizedName = file.name
        .replace(/[^a-zA-Z0-9]/g, "_")
        .slice(0, 20);
      const safeProductSegment = String(productId).replace(/[^a-zA-Z0-9_-]/g, "") || "temp";
      const filePath = `products/${safeProductSegment}/${Date.now()}_${sanitizedName}.${fileExt}`;

      let publicUrl = "";

      // 1. Attempt Supabase storage upload to 'product-images'
      try {
        const { data, error } = await supabase.storage
          .from("product-images")
          .upload(filePath, file, {
            cacheControl: "3600",
            upsert: true,
          });

        if (!error && data) {
          const { data: urlData } = supabase.storage
            .from("product-images")
            .getPublicUrl(data.path);
          publicUrl = urlData.publicUrl;
        } else {
          // Attempt fallback bucket 'products'
          const { data: dataFallback, error: errorFallback } = await supabase.storage
            .from("products")
            .upload(filePath, file, {
              cacheControl: "3600",
              upsert: true,
            });

          if (!errorFallback && dataFallback) {
            const { data: urlData2 } = supabase.storage
              .from("products")
              .getPublicUrl(dataFallback.path);
            publicUrl = urlData2.publicUrl;
          }
        }
      } catch (storageErr) {
        console.warn("[ImageUploader] Supabase storage upload error:", storageErr);
      }

      // 2. If storage upload fails (e.g. bucket not created in Supabase), fallback to persistent compressed Base64 Data URL
      if (!publicUrl) {
        try {
          publicUrl = await readFileAsDataUrl(file);
        } catch {
          publicUrl = URL.createObjectURL(file);
        }
      }

      if (publicUrl) {
        const isFirst = images.length === 0 && newUploaded.length === 0;

        newUploaded.push({
          id: `img_${Date.now()}_${i}`,
          url: publicUrl,
          alt_text: file.name.replace(/\.[^/.]+$/, ""),
          sort_order: images.length + newUploaded.length,
          is_primary: isFirst,
          file,
        });
      }

      setUploadProgress(Math.round(((i + 1) / fileArray.length) * 100));
    }

    if (newUploaded.length > 0) {
      onChange([...images, ...newUploaded]);
      toast.success(
        `Added ${newUploaded.length} image${newUploaded.length > 1 ? "s" : ""}.`
      );
    }

    setIsUploading(false);
    setUploadProgress(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Add multiple selected images from Media Library
  const handleInsertFromMediaLibrary = (
    selected: { url: string; alt_text?: string }[]
  ) => {
    const existingUrls = new Set(images.map((img) => img.url));
    const newItems: UploadedImageItem[] = [];

    selected.forEach((item, idx) => {
      if (!existingUrls.has(item.url) && images.length + newItems.length < maxImages) {
        existingUrls.add(item.url);
        newItems.push({
          id: `media_${Date.now()}_${idx}`,
          url: item.url,
          alt_text: item.alt_text || "Product image",
          sort_order: images.length + newItems.length,
          is_primary: images.length === 0 && newItems.length === 0,
        });
      }
    });

    if (newItems.length > 0) {
      onChange([...images, ...newItems]);
      toast.success(
        `Added ${newItems.length} image${newItems.length > 1 ? "s" : ""} from Media Library.`
      );
    }
  };

  // Add image via direct URL
  const handleAddCustomUrl = () => {
    const trimmed = customUrl.trim();
    if (!trimmed) return;

    if (!isSafeExternalUrl(trimmed)) {
      toast.error("Please enter a valid https:// or http:// image URL.");
      return;
    }

    const isFirst = images.length === 0;
    const newImage: UploadedImageItem = {
      id: `img_url_${Date.now()}`,
      url: trimmed,
      alt_text: "Product image",
      sort_order: images.length,
      is_primary: isFirst,
    };

    onChange([...images, newImage]);
    setCustomUrl("");
    setShowUrlInput(false);
    toast.success("Image URL added.");
  };

  // Set primary image
  const handleSetPrimary = (index: number) => {
    const updated = images.map((img, idx) => ({
      ...img,
      is_primary: idx === index,
    }));
    onChange(updated);
    toast.success("Primary product image set.");
  };

  // Delete image
  const handleDeleteImage = (index: number) => {
    const target = images[index];
    const updated = images.filter((_, idx) => idx !== index);

    // If removed was primary, make first remaining item primary
    if (target.is_primary && updated.length > 0) {
      updated[0].is_primary = true;
    }

    // Reassign sort orders
    const reordered = updated.map((img, idx) => ({
      ...img,
      sort_order: idx,
    }));

    onChange(reordered);
    toast.info("Image removed.");
  };

  // Move image position
  const handleMove = (index: number, direction: "left" | "right") => {
    const targetIndex = direction === "left" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= images.length) return;

    const list = [...images];
    const [moved] = list.splice(index, 1);
    list.splice(targetIndex, 0, moved);

    const reordered = list.map((img, idx) => ({
      ...img,
      sort_order: idx,
    }));

    onChange(reordered);
  };

  // Update alt text
  const handleAltChange = (index: number, alt: string) => {
    const updated = [...images];
    updated[index].alt_text = alt;
    onChange(updated);
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* ── Dropzone Area ── */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files) {
            handleUploadFiles(e.dataTransfer.files);
          }
        }}
        onClick={() => fileInputRef.current?.click()}
        className={cn(
          "relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-all duration-200 cursor-pointer select-none",
          isDragging
            ? "border-emerald-500 bg-emerald-50/70 scale-[1.01]"
            : "border-slate-300 bg-slate-50/60 hover:border-emerald-400 hover:bg-slate-50"
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) handleUploadFiles(e.target.files);
          }}
        />

        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm border border-slate-200 mb-3 group-hover:scale-110 transition-transform">
          {isUploading ? (
            <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
          ) : (
            <UploadCloud className="h-6 w-6" />
          )}
        </div>

        <p className="text-sm font-bold text-slate-800">
          {isUploading
            ? `Uploading images... ${uploadProgress !== null ? `${uploadProgress}%` : ""}`
            : "Drag & drop images here, or click to browse"}
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Supports PNG, JPG, WebP, AVIF (up to 10MB each). Max {maxImages} images.
        </p>

        {/* Action buttons row */}
        <div
          className="mt-4 flex flex-wrap items-center justify-center gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setShowMediaModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50/90 px-3.5 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 hover:border-emerald-400 transition cursor-pointer shadow-2xs"
          >
            <ImagesIcon className="h-3.5 w-3.5 text-emerald-600" />
            <span>Select Existing Images</span>
          </button>

          <button
            type="button"
            onClick={() => setShowUrlInput(!showUrlInput)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-emerald-700 transition cursor-pointer"
          >
            <LinkIcon className="h-3.5 w-3.5" />
            <span>{showUrlInput ? "Hide URL Input" : "Add from URL"}</span>
          </button>
        </div>
      </div>

      {/* Direct URL Input Row */}
      {showUrlInput && (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-xs animate-in fade-in duration-150">
          <input
            type="url"
            value={customUrl}
            onChange={(e) => setCustomUrl(e.target.value)}
            placeholder="https://example.com/images/product-angle-1.webp"
            className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-hidden"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddCustomUrl();
              }
            }}
          />
          <button
            type="button"
            onClick={handleAddCustomUrl}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 transition cursor-pointer"
          >
            Add
          </button>
        </div>
      )}

      {/* ── Uploaded Gallery Grid ── */}
      {images.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-slate-700">
              Product Images ({images.length}/{maxImages})
            </span>
            <span className="text-[11px] text-slate-400">
              ★ Primary image appears in store listings
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {images.map((img, idx) => (
              <div
                key={img.id || img.url}
                className={cn(
                  "group relative flex flex-col overflow-hidden rounded-xl border bg-white shadow-2xs transition-all",
                  img.is_primary
                    ? "border-emerald-500 ring-2 ring-emerald-500/20"
                    : "border-slate-200 hover:border-slate-300"
                )}
              >
                {/* Thumbnail Image */}
                <div className="relative aspect-square w-full bg-slate-100 overflow-hidden">
                  <img
                    src={img.url}
                    alt={img.alt_text || `Product photo ${idx + 1}`}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />

                  {/* Primary Badge Overlay */}
                  {img.is_primary && (
                    <div className="absolute top-2 left-2 flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
                      <Star className="h-3 w-3 fill-white" />
                      <span>Primary</span>
                    </div>
                  )}

                  {/* Top-right Actions: Preview & Remove */}
                  <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => setPreviewIndex(idx)}
                      title="Preview full size"
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900/70 text-white backdrop-blur-xs hover:bg-slate-900 hover:scale-105 transition-all cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteImage(idx)}
                      title="Remove image"
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900/70 text-white backdrop-blur-xs hover:bg-rose-600 hover:scale-105 transition-all cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Bottom Hover Actions (Set Primary, Move Left/Right) */}
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, "left")}
                        title="Move left"
                        className="flex h-6 w-6 items-center justify-center rounded bg-white/20 text-white hover:bg-white/40 disabled:opacity-30 disabled:cursor-not-allowed transition"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === images.length - 1}
                        onClick={() => handleMove(idx, "right")}
                        title="Move right"
                        className="flex h-6 w-6 items-center justify-center rounded bg-white/20 text-white hover:bg-white/40 disabled:opacity-30 disabled:cursor-not-allowed transition"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {!img.is_primary && (
                      <button
                        type="button"
                        onClick={() => handleSetPrimary(idx)}
                        title="Set as primary image"
                        className="flex items-center gap-1 rounded bg-white/20 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-emerald-600 transition cursor-pointer"
                      >
                        <Star className="h-3 w-3" />
                        <span>Make Primary</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Alt Text Input */}
                <div className="p-2 border-t border-slate-100 bg-slate-50/50">
                  <input
                    type="text"
                    value={img.alt_text || ""}
                    onChange={(e) => handleAltChange(idx, e.target.value)}
                    placeholder="Alt text / caption..."
                    className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* ── Image Selection Modal ── */}
      <ImageSelectionModal
        isOpen={showMediaModal}
        onClose={() => setShowMediaModal(false)}
        onSelectImages={handleInsertFromMediaLibrary}
        alreadySelectedUrls={images.map((img) => img.url)}
        maxSelectable={maxImages}
      />

      {/* ── Production Fullscreen Lightbox Preview ── */}
      <ImageLightbox
        isOpen={previewIndex !== null}
        onClose={() => setPreviewIndex(null)}
        images={images.map((img) => img.url)}
        currentIndex={previewIndex ?? 0}
        onIndexChange={(i) => setPreviewIndex(i)}
        title="Product Image Preview"
      />
    </div>
  );
}

export default ImageUploader;
