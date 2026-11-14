import { supabase } from "@/lib/supabase";

export interface StorageUploadResult {
  url: string | null;
  error: string | null;
}

/**
 * Uploads an image or icon file to the Supabase Storage 'brand-assets' bucket.
 * Matches PRD Section 8.3.
 *
 * @param file The file selected by the user
 * @param folder Subfolder inside 'brand-assets' bucket (e.g. 'logos', 'favicons')
 * @returns Object containing public URL or error message
 */
export async function uploadBrandAsset(
  file: File,
  folder: string = "logos"
): Promise<StorageUploadResult> {
  try {
    // 1. Validation: File size limit (5MB as per PRD Section 8.3)
    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return {
        url: null,
        error: "File size exceeds 5MB limit. Please upload a smaller image.",
      };
    }

    // 2. Validation: Allowed MIME types
    const allowedTypes = [
      "image/svg+xml",
      "image/png",
      "image/webp",
      "image/jpeg",
      "image/x-icon",
      "image/vnd.microsoft.icon",
    ];

    if (!allowedTypes.includes(file.type) && !file.name.endsWith(".ico")) {
      return {
        url: null,
        error: "Invalid file type. Supported formats: SVG, PNG, WebP, JPEG, ICO.",
      };
    }

    // 3. Generate sanitized unique path
    const extension = file.name.split(".").pop()?.toLowerCase() || "png";
    const cleanBaseName = file.name
      .replace(/\.[^/.]+$/, "")
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .toLowerCase();
    const filePath = `${folder}/${cleanBaseName}-${Date.now()}.${extension}`;

    // 4. Upload to Supabase Storage bucket 'brand-assets'
    const { data, error } = await supabase.storage
      .from("brand-assets")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: true,
      });

    if (error) {
      throw error;
    }

    // 5. Retrieve public URL
    const { data: publicUrlData } = supabase.storage
      .from("brand-assets")
      .getPublicUrl(data.path);

    if (!publicUrlData?.publicUrl) {
      throw new Error("Failed to generate public URL for uploaded asset.");
    }

    return {
      url: publicUrlData.publicUrl,
      error: null,
    };
  } catch (err: any) {
    console.error("[uploadBrandAsset] Storage error:", err);
    return {
      url: null,
      error:
        err.message ||
        "Failed to upload asset to Supabase Storage. Ensure 'brand-assets' bucket exists with public read access.",
    };
  }
}

