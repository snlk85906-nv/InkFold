/**
 * Netrava / Cervical Pro - Media Library Types
 * Comprehensive data contracts for all media files (Images, Videos, Documents, Audio)
 */

export type MediaType = "image" | "video" | "document" | "audio" | "other";

export type MediaFolder =
  | "all"
  | "products"
  | "marketing"
  | "banners"
  | "reviews"
  | "documents"
  | "general";

export interface MediaItem {
  id: string;
  name: string; // User-friendly label or filename
  file_name: string; // Actual file name with extension
  url: string; // Public or CDN URL
  storage_path?: string | null; // Relative path in Supabase storage bucket
  storage_bucket?: string | null; // Bucket name (e.g. 'media' or 'product-images')
  file_type: MediaType;
  mime_type: string;
  file_size: number; // In bytes
  width?: number | null;
  height?: number | null;
  duration?: number | null; // In seconds (video/audio)
  folder: string; // 'products', 'marketing', 'banners', 'reviews', 'documents', 'general'
  alt_text?: string | null;
  caption?: string | null;
  tags?: string[];
  source: "upload" | "storage" | "catalog" | "url";
  product_id?: string | null;
  product_name?: string | null;
  created_at: string;
  updated_at: string;
}

export interface MediaFilterState {
  searchQuery: string;
  fileType: "all" | MediaType;
  folder: "all" | string;
  sortBy: "created_at" | "name" | "file_size";
  sortOrder: "asc" | "desc";
}

export interface MediaLibraryStats {
  totalCount: number;
  totalSize: number;
  imageCount: number;
  videoCount: number;
  documentCount: number;
  audioCount: number;
}

export interface UploadMediaPayload {
  file: File;
  folder?: string;
  alt_text?: string;
  caption?: string;
  tags?: string[];
  name?: string;
}

export interface UpdateMediaPayload {
  id: string;
  name?: string;
  alt_text?: string | null;
  caption?: string | null;
  folder?: string;
  tags?: string[];
}

export interface ImportUrlPayload {
  url: string;
  name: string;
  file_type?: MediaType;
  folder?: string;
  alt_text?: string;
  caption?: string;
  tags?: string[];
}
