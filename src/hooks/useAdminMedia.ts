import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type {
  MediaItem,
  MediaType,
  MediaFilterState,
  MediaLibraryStats,
  UploadMediaPayload,
  UpdateMediaPayload,
  ImportUrlPayload,
} from "@/types/media";
import { toast } from "sonner";
import { validateUploadedFile, isSafeExternalUrl } from "@/utils/security";

const LOCAL_STORAGE_KEY = "cervicalpro_admin_media_library";

// Helper: Detect MediaType from MIME or filename extension
export function detectMediaType(mimeType: string, filename = ""): MediaType {
  const mime = mimeType.toLowerCase();
  const ext = filename.split(".").pop()?.toLowerCase() || "";

  if (mime.startsWith("image/") || ["jpg", "jpeg", "png", "webp", "gif", "avif"].includes(ext)) {
    return "image";
  }
  if (mime.startsWith("video/") || ["mp4", "webm", "mov", "m4v", "mkv", "avi"].includes(ext)) {
    return "video";
  }
  if (
    mime.includes("pdf") ||
    mime.includes("document") ||
    mime.includes("text") ||
    ["pdf", "doc", "docx", "txt", "rtf", "odt", "csv", "xls", "xlsx"].includes(ext)
  ) {
    return "document";
  }
  if (mime.startsWith("audio/") || ["mp3", "wav", "ogg", "aac", "m4a", "flac"].includes(ext)) {
    return "audio";
  }
  return "other";
}

// Helper: Format bytes to human readable format
export function formatFileSize(bytes: number): string {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

// Helper: Inspect image dimensions in browser
function inspectImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve({ width: 0, height: 0 });
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

// Helper: Inspect video dimensions and duration in browser
function inspectVideoMetadata(file: File): Promise<{ width: number; height: number; duration: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      resolve({
        width: video.videoWidth || 0,
        height: video.videoHeight || 0,
        duration: Math.round(video.duration || 0),
      });
      URL.revokeObjectURL(url);
    };
    video.onerror = () => {
      resolve({ width: 0, height: 0, duration: 0 });
      URL.revokeObjectURL(url);
    };
    video.src = url;
  });
}

// Helper: Read stored real media files from LocalStorage (purging any legacy dummy seeds)
function getLocalMediaFiles(): MediaItem[] {
  try {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];

    // Filter out any legacy dummy seed items if previously stored in browser
    const realOnly = parsed.filter(
      (item) =>
        item &&
        !item.id?.startsWith("seed-") &&
        !item.id?.startsWith("catalog_") &&
        !item.url?.includes("ForBiggerBlazes") &&
        !item.url?.includes("ForBiggerJoyBlazes") &&
        !item.url?.includes("dummy.pdf")
    );

    if (realOnly.length !== parsed.length) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(realOnly));
    }

    return realOnly;
  } catch (err) {
    console.warn("[MediaLibrary] Error reading localStorage media:", err);
    return [];
  }
}

// Helper: Save media files to LocalStorage
function saveLocalMediaFiles(items: MediaItem[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
  } catch (err) {
    console.warn("[MediaLibrary] Error writing to localStorage:", err);
  }
}

/**
 * Fetch real media strictly from database and authentic uploads:
 * 1. Supabase public.media_files (real uploaded/imported media)
 * 2. Supabase public.product_images (real product catalog images)
 * 3. Any active user uploads in local registry
 */
async function fetchAllRealMediaFiles(): Promise<MediaItem[]> {
  const merged: MediaItem[] = [];
  const seenUrls = new Set<string>();

  // Layer 1: Supabase media_files table (Real admin uploaded media)
  try {
    const { data, error } = await (supabase as any)
      .from("media_files")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      data.forEach((row: any) => {
        if (row.url && !seenUrls.has(row.url)) {
          seenUrls.add(row.url);
          merged.push({
            id: row.id,
            name: row.name || row.file_name || "Media Asset",
            file_name: row.file_name || "file",
            url: row.url,
            storage_path: row.storage_path,
            storage_bucket: row.storage_bucket || "media",
            file_type: row.file_type || detectMediaType(row.mime_type || "", row.file_name),
            mime_type: row.mime_type || "image/jpeg",
            file_size: Number(row.file_size) || 0,
            width: row.width,
            height: row.height,
            duration: row.duration,
            folder: row.folder || "general",
            alt_text: row.alt_text,
            caption: row.caption,
            tags: row.tags || [],
            source: row.source || "upload",
            product_id: row.product_id,
            created_at: row.created_at,
            updated_at: row.updated_at,
          });
        }
      });
    }
  } catch (err) {
    console.debug("[useAdminMedia] Supabase media_files fetch:", err);
  }

  // Layer 2: Supabase product_images table (Real database product photos)
  try {
    const { data: dbProductImages, error: pImgError } = await supabase
      .from("product_images")
      .select("id, url, alt_text, created_at, products(name)")
      .order("created_at", { ascending: false });

    if (!pImgError && Array.isArray(dbProductImages)) {
      dbProductImages.forEach((row: any) => {
        if (row.url && !seenUrls.has(row.url)) {
          seenUrls.add(row.url);
          const rawFilename = row.url.split("/").pop()?.split("?")[0] || "product_image.jpg";
          merged.push({
            id: row.id || `pimg_${Math.random().toString(36).slice(2, 9)}`,
            name: (row.products?.name ? `${row.products.name} Image` : "") || rawFilename,
            file_name: rawFilename,
            url: row.url,
            file_type: "image",
            mime_type: "image/jpeg",
            file_size: 250000,
            folder: "products",
            alt_text: row.alt_text || row.products?.name || "Product image",
            tags: ["product"],
            source: "catalog",
            product_name: row.products?.name,
            created_at: row.created_at || new Date().toISOString(),
            updated_at: row.created_at || new Date().toISOString(),
          });
        }
      });
    }
  } catch (err) {
    console.debug("[useAdminMedia] product_images fetch:", err);
  }

  // Layer 3: Local uploads in current browser registry
  const localItems = getLocalMediaFiles();
  localItems.forEach((item) => {
    if (item.url && !seenUrls.has(item.url)) {
      seenUrls.add(item.url);
      merged.push(item);
    }
  });

  return merged;
}

/**
 * Main hook to query, filter, and sort Media Library items
 */
export function useAdminMedia(filters?: Partial<MediaFilterState>) {
  return useQuery({
    queryKey: ["admin", "media-files", filters],
    queryFn: async (): Promise<MediaItem[]> => {
      const allItems = await fetchAllRealMediaFiles();

      const searchQuery = (filters?.searchQuery || "").trim().toLowerCase();
      const fileType = filters?.fileType || "all";
      const folder = filters?.folder || "all";
      const sortBy = filters?.sortBy || "created_at";
      const sortOrder = filters?.sortOrder || "desc";

      const filtered = allItems.filter((item) => {
        // 1. File Type
        if (fileType !== "all" && item.file_type !== fileType) {
          return false;
        }

        // 2. Folder
        if (folder !== "all" && item.folder.toLowerCase() !== folder.toLowerCase()) {
          return false;
        }

        // 3. Search query
        if (searchQuery) {
          const matchName = item.name.toLowerCase().includes(searchQuery);
          const matchFilename = item.file_name.toLowerCase().includes(searchQuery);
          const matchAlt = (item.alt_text || "").toLowerCase().includes(searchQuery);
          const matchCaption = (item.caption || "").toLowerCase().includes(searchQuery);
          const matchTags = (item.tags || []).some((t) => t.toLowerCase().includes(searchQuery));
          const matchProduct = (item.product_name || "").toLowerCase().includes(searchQuery);

          if (!matchName && !matchFilename && !matchAlt && !matchCaption && !matchTags && !matchProduct) {
            return false;
          }
        }

        return true;
      });

      // Sort
      filtered.sort((a, b) => {
        if (sortBy === "name") {
          const res = a.name.localeCompare(b.name);
          return sortOrder === "asc" ? res : -res;
        }
        if (sortBy === "file_size") {
          const res = (a.file_size || 0) - (b.file_size || 0);
          return sortOrder === "asc" ? res : -res;
        }
        // Default: created_at
        const timeA = new Date(a.created_at || 0).getTime();
        const timeB = new Date(b.created_at || 0).getTime();
        return sortOrder === "asc" ? timeA - timeB : timeB - timeA;
      });

      return filtered;
    },
    staleTime: 1000 * 10, // 10 seconds
  });
}

/**
 * Aggregate summary statistics across the whole media library
 */
export function useAdminMediaStats() {
  const { data: media = [] } = useAdminMedia();

  const stats: MediaLibraryStats = {
    totalCount: media.length,
    totalSize: media.reduce((acc, curr) => acc + (curr.file_size || 0), 0),
    imageCount: media.filter((m) => m.file_type === "image").length,
    videoCount: media.filter((m) => m.file_type === "video").length,
    documentCount: media.filter((m) => m.file_type === "document").length,
    audioCount: media.filter((m) => m.file_type === "audio").length,
  };

  return stats;
}

/**
 * Mutation: Upload Media Files (Supports single & batch)
 */
export function useUploadMedia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UploadMediaPayload): Promise<MediaItem> => {
      const { file, folder = "general", alt_text, caption, tags = [], name } = payload;

      const check = await validateUploadedFile(file, {
        maxSizeBytes: 50 * 1024 * 1024,
        allowVideo: true,
        allowPdf: true,
        allowIco: true,
      });
      if (!check.valid) {
        throw new Error(check.error || "Unsupported or potentially unsafe file format.");
      }

      const fileType = detectMediaType(check.detectedMime || file.type, file.name);
      let width: number | undefined;
      let height: number | undefined;
      let duration: number | undefined;

      // Extract specs based on type
      if (fileType === "image") {
        const dims = await inspectImageDimensions(file);
        width = dims.width || undefined;
        height = dims.height || undefined;
      } else if (fileType === "video") {
        const meta = await inspectVideoMetadata(file);
        width = meta.width || undefined;
        height = meta.height || undefined;
        duration = meta.duration || undefined;
      }

      const fileExt = check.safeExtension || file.name.split(".").pop()?.toLowerCase() || "bin";
      const safeFolder = String(folder).replace(/[^a-zA-Z0-9_-]/g, "") || "general";
      const sanitizedBase = file.name
        .replace(/\.[^/.]+$/, "")
        .replace(/[^a-zA-Z0-9_-]/g, "_")
        .slice(0, 32);
      const timestamp = Date.now();
      const storagePath = `${safeFolder}/${timestamp}_${sanitizedBase}.${fileExt}`;
      const bucketName = "media";

      let publicUrl = "";

      // 1. Attempt Supabase Storage Upload
      try {
        const { data, error } = await supabase.storage
          .from(bucketName)
          .upload(storagePath, file, {
            cacheControl: "3600",
            upsert: true,
          });

        if (!error && data) {
          const { data: urlData } = supabase.storage
            .from(bucketName)
            .getPublicUrl(storagePath);
          publicUrl = urlData.publicUrl;
        } else {
          // If bucket doesn't exist or permissions fail, try product-images bucket
          const { data: pData, error: pError } = await supabase.storage
            .from("product-images")
            .upload(storagePath, file, { cacheControl: "3600", upsert: true });

          if (!pError && pData) {
            publicUrl = supabase.storage.from("product-images").getPublicUrl(storagePath).data.publicUrl;
          }
        }
      } catch (uploadErr) {
        console.warn("[useUploadMedia] Storage upload attempt:", uploadErr);
      }

      // Fallback to Data URL if storage unavailable
      if (!publicUrl) {
        publicUrl = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve((e.target?.result as string) || "");
          reader.onerror = () => resolve(URL.createObjectURL(file));
          reader.readAsDataURL(file);
        });
      }

      const newMediaItem: MediaItem = {
        id: `media_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: name || file.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " "),
        file_name: file.name,
        url: publicUrl,
        storage_path: storagePath,
        storage_bucket: bucketName,
        file_type: fileType,
        mime_type: file.type || "application/octet-stream",
        file_size: file.size,
        width: width || null,
        height: height || null,
        duration: duration || null,
        folder,
        alt_text: alt_text || name || file.name,
        caption: caption || null,
        tags: tags.length ? tags : [fileType, folder],
        source: "upload",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // 2. Persist to Supabase Database
      try {
        await (supabase as any).from("media_files").insert({
          id: newMediaItem.id,
          name: newMediaItem.name,
          file_name: newMediaItem.file_name,
          url: newMediaItem.url,
          storage_path: newMediaItem.storage_path,
          storage_bucket: newMediaItem.storage_bucket,
          file_type: newMediaItem.file_type,
          mime_type: newMediaItem.mime_type,
          file_size: newMediaItem.file_size,
          width: newMediaItem.width,
          height: newMediaItem.height,
          duration: newMediaItem.duration,
          folder: newMediaItem.folder,
          alt_text: newMediaItem.alt_text,
          caption: newMediaItem.caption,
          tags: newMediaItem.tags,
          source: "upload",
        });
      } catch (dbErr) {
        console.debug("[useUploadMedia] DB insert:", dbErr);
      }

      // 3. Persist to LocalStorage Registry
      const currentList = getLocalMediaFiles();
      saveLocalMediaFiles([newMediaItem, ...currentList]);

      return newMediaItem;
    },
    onSuccess: (newItem) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "media-files"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "media-library"] });
      toast.success(`"${newItem.name}" uploaded successfully!`);
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to upload media file.");
    },
  });
}

/**
 * Mutation: Update Media File Metadata (Title, Alt text, Caption, Folder, Tags)
 */
export function useUpdateMedia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateMediaPayload): Promise<MediaItem> => {
      const { id, name, alt_text, caption, folder, tags } = payload;

      // 1. Update in Supabase media_files table
      try {
        await (supabase as any)
          .from("media_files")
          .update({
            ...(name !== undefined && { name }),
            ...(alt_text !== undefined && { alt_text }),
            ...(caption !== undefined && { caption }),
            ...(folder !== undefined && { folder }),
            ...(tags !== undefined && { tags }),
            updated_at: new Date().toISOString(),
          })
          .eq("id", id);
      } catch (err) {
        console.debug("[useUpdateMedia] DB update:", err);
      }

      // 2. Update in LocalStorage registry
      const localItems = getLocalMediaFiles();
      let updatedItem: MediaItem | null = null;

      const nextItems = localItems.map((item) => {
        if (item.id === id) {
          updatedItem = {
            ...item,
            ...(name !== undefined && { name }),
            ...(alt_text !== undefined && { alt_text }),
            ...(caption !== undefined && { caption }),
            ...(folder !== undefined && { folder }),
            ...(tags !== undefined && { tags }),
            updated_at: new Date().toISOString(),
          };
          return updatedItem;
        }
        return item;
      });

      if (!updatedItem) {
        updatedItem = {
          id,
          name: name || "Media Item",
          file_name: "file",
          url: "",
          file_type: "image",
          mime_type: "image/jpeg",
          file_size: 0,
          folder: folder || "general",
          alt_text,
          caption,
          tags: tags || [],
          source: "upload",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        nextItems.unshift(updatedItem);
      }

      saveLocalMediaFiles(nextItems);
      return updatedItem;
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "media-files"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "media-library"] });
      toast.success(`Updated metadata for "${updated.name}"`);
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to update media metadata.");
    },
  });
}

/**
 * Mutation: Delete Media File (Single)
 */
export function useDeleteMedia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (item: MediaItem): Promise<string> => {
      // 1. Delete from Supabase Storage if path exists
      if (item.storage_path) {
        try {
          const bucket = item.storage_bucket || "media";
          await supabase.storage.from(bucket).remove([item.storage_path]);
        } catch (storageErr) {
          console.warn("[useDeleteMedia] Storage delete:", storageErr);
        }
      }

      // 2. Delete from Supabase DB table
      try {
        await (supabase as any).from("media_files").delete().eq("id", item.id);
      } catch (dbErr) {
        console.debug("[useDeleteMedia] DB delete:", dbErr);
      }

      // 3. Delete from LocalStorage registry
      const local = getLocalMediaFiles();
      const next = local.filter((x) => x.id !== item.id && x.url !== item.url);
      saveLocalMediaFiles(next);

      return item.id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "media-files"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "media-library"] });
      toast.success("Media file deleted successfully.");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to delete media file.");
    },
  });
}

/**
 * Mutation: Bulk Delete Media Files
 */
export function useBulkDeleteMedia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (items: MediaItem[]): Promise<number> => {
      const pathsToDelete: { bucket: string; path: string }[] = [];
      const idsToDelete = items.map((i) => i.id);
      const urlsToDelete = new Set(items.map((i) => i.url));

      items.forEach((item) => {
        if (item.storage_path) {
          pathsToDelete.push({
            bucket: item.storage_bucket || "media",
            path: item.storage_path,
          });
        }
      });

      // Storage cleanup
      for (const p of pathsToDelete) {
        try {
          await supabase.storage.from(p.bucket).remove([p.path]);
        } catch {
          // ignore
        }
      }

      // DB cleanup
      try {
        await (supabase as any).from("media_files").delete().in("id", idsToDelete);
      } catch {
        // ignore
      }

      // LocalStorage cleanup
      const local = getLocalMediaFiles();
      const next = local.filter((x) => !idsToDelete.includes(x.id) && !urlsToDelete.has(x.url));
      saveLocalMediaFiles(next);

      return items.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "media-files"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "media-library"] });
      toast.success(`Deleted ${count} media asset${count > 1 ? "s" : ""}.`);
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to delete selected media files.");
    },
  });
}

/**
 * Mutation: Import Media from an External URL
 */
export function useImportMediaUrl() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ImportUrlPayload): Promise<MediaItem> => {
      const { url, name, file_type, folder = "general", alt_text, caption, tags = [] } = payload;

      const trimmedUrl = url.trim();
      if (!isSafeExternalUrl(trimmedUrl)) {
        throw new Error("Please enter a valid https:// or http:// media URL.");
      }
      const detectedType = file_type || detectMediaType("", trimmedUrl);
      const rawFilename = trimmedUrl.split("/").pop()?.split("?")[0] || `${name}.bin`;

      const newItem: MediaItem = {
        id: `url_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: name || rawFilename.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " "),
        file_name: rawFilename,
        url: trimmedUrl,
        file_type: detectedType,
        mime_type: detectedType === "image" ? "image/jpeg" : detectedType === "video" ? "video/mp4" : "application/pdf",
        file_size: 0,
        folder,
        alt_text: alt_text || name,
        caption: caption || null,
        tags: tags.length ? tags : ["imported", folder],
        source: "url",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // Persist to DB
      try {
        await (supabase as any).from("media_files").insert({
          id: newItem.id,
          name: newItem.name,
          file_name: newItem.file_name,
          url: newItem.url,
          file_type: newItem.file_type,
          mime_type: newItem.mime_type,
          file_size: newItem.file_size,
          folder: newItem.folder,
          alt_text: newItem.alt_text,
          caption: newItem.caption,
          tags: newItem.tags,
          source: "url",
        });
      } catch (err) {
        console.debug("[useImportMediaUrl] DB insert:", err);
      }

      // Persist to local
      const current = getLocalMediaFiles();
      saveLocalMediaFiles([newItem, ...current]);

      return newItem;
    },
    onSuccess: (imported) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "media-files"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "media-library"] });
      toast.success(`Imported "${imported.name}" successfully!`);
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to import media from URL.");
    },
  });
}
