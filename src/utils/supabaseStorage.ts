import { supabase } from "@/lib/supabase";
import { validateUploadedFile } from "@/utils/security";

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
    // 1. Magic-byte, size, MIME, and extension validation (5MB, no SVG/HTML/executables)
    const check = await validateUploadedFile(file, {
      maxSizeBytes: 5 * 1024 * 1024,
      allowIco: true,
    });
    if (!check.valid) {
      return {
        url: null,
        error: check.error || "Invalid file type. Supported formats: PNG, WebP, JPEG, GIF, AVIF, ICO.",
      };
    }

    // 2. Generate sanitized unique path
    const safeFolder = String(folder).replace(/[^a-zA-Z0-9_-]/g, "") || "logos";
    const extension = check.safeExtension || "png";
    const cleanBaseName = file.name
      .replace(/\.[^/.]+$/, "")
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .toLowerCase();
    const filePath = `${safeFolder}/${cleanBaseName}-${Date.now()}.${extension}`;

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

