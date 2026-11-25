import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { FALLBACK_CATALOG_PRODUCTS } from "./useProducts";
import { siteConfig } from "@/config/siteConfig";

export interface MediaLibraryItem {
  id: string;
  url: string;
  alt_text?: string | null;
  source: "upload" | "catalog";
  product_name?: string | null;
  created_at?: string;
}

/**
 * Hook to retrieve and search all available store media assets, combining
 * database uploaded images (`product_images`) and catalog assets.
 */
export function useMediaLibrary(searchTerm = "") {
  return useQuery({
    queryKey: ["admin", "media-library", searchTerm],
    queryFn: async (): Promise<MediaLibraryItem[]> => {
      const allItems: MediaLibraryItem[] = [];
      const seenUrls = new Set<string>();

      // 1. Fetch images from Supabase media_files or localStorage registry
      try {
        const localSaved = localStorage.getItem("cervicalpro_admin_media_library");
        if (localSaved) {
          const parsed = JSON.parse(localSaved);
          if (Array.isArray(parsed)) {
            parsed.forEach((item: any) => {
              if (
                item.url &&
                item.file_type === "image" &&
                !item.id?.startsWith("seed-") &&
                !seenUrls.has(item.url)
              ) {
                seenUrls.add(item.url);
                allItems.push({
                  id: item.id,
                  url: item.url,
                  alt_text: item.alt_text || item.name || "Media asset",
                  source: "upload",
                  product_name: item.product_name || item.name,
                  created_at: item.created_at,
                });
              }
            });
          }
        }
      } catch (err) {
        console.debug("[useMediaLibrary] Local registry parse error:", err);
      }

      // 1a. Fetch images from Supabase media_files table (Admin Media Library)
      try {
        const { data: mediaRows, error: mediaErr } = await (supabase as any)
          .from("media_files")
          .select("id, name, file_name, url, alt_text, file_type, mime_type, created_at")
          .order("created_at", { ascending: false });

        if (!mediaErr && Array.isArray(mediaRows)) {
          mediaRows.forEach((row: any) => {
            const isImage =
              row.file_type === "image" ||
              (typeof row.mime_type === "string" && row.mime_type.startsWith("image/"));
            if (row.url && isImage && !seenUrls.has(row.url)) {
              seenUrls.add(row.url);
              allItems.push({
                id: row.id || `mf_${Math.random()}`,
                url: row.url,
                alt_text: row.alt_text || row.name || row.file_name || "Media asset",
                source: "upload",
                product_name: row.name || row.file_name || null,
                created_at: row.created_at,
              });
            }
          });
        }
      } catch (err) {
        console.debug("[useMediaLibrary] Could not fetch media_files:", err);
      }

      // 1b. Fetch images from Supabase database
      try {
        const { data, error } = await supabase
          .from("product_images")
          .select("id, url, alt_text, created_at, products(name)")
          .order("created_at", { ascending: false });

        if (!error && data) {
          data.forEach((row: any) => {
            if (row.url && !seenUrls.has(row.url)) {
              seenUrls.add(row.url);
              allItems.push({
                id: row.id || `db_${Math.random()}`,
                url: row.url,
                alt_text: row.alt_text || row.products?.name || "Product image",
                source: "upload",
                product_name: row.products?.name || null,
                created_at: row.created_at,
              });
            }
          });
        }
      } catch (err) {
        console.warn("[useMediaLibrary] Could not fetch DB images:", err);
      }

      // 2. Fetch/aggregate default store catalog assets
      try {
        // From fallback products list
        FALLBACK_CATALOG_PRODUCTS.forEach((prod, idx) => {
          if (prod.primary_image && !seenUrls.has(prod.primary_image)) {
            seenUrls.add(prod.primary_image);
            allItems.push({
              id: `catalog_primary_${prod.id || idx}`,
              url: prod.primary_image,
              alt_text: prod.name,
              source: "catalog",
              product_name: prod.name,
              created_at: prod.created_at,
            });
          }
          if (prod.secondary_image && !seenUrls.has(prod.secondary_image)) {
            seenUrls.add(prod.secondary_image);
            allItems.push({
              id: `catalog_sec_${prod.id || idx}`,
              url: prod.secondary_image,
              alt_text: `${prod.name} (Alternate)`,
              source: "catalog",
              product_name: prod.name,
              created_at: prod.created_at,
            });
          }
        });

        // From siteConfig product images
        siteConfig.product?.images?.forEach((img, idx) => {
          if (img.url && !seenUrls.has(img.url)) {
            seenUrls.add(img.url);
            allItems.push({
              id: `site_img_${idx}`,
              url: img.url,
              alt_text: img.alt || siteConfig.product.title,
              source: "catalog",
              product_name: siteConfig.product.title,
            });
          }
        });
      } catch (err) {
        console.warn("[useMediaLibrary] Could not aggregate catalog images:", err);
      }

      // 3. Filter by search term if provided
      const query = searchTerm.trim().toLowerCase();
      if (!query) {
        return allItems;
      }

      return allItems.filter((item) => {
        const urlMatch = item.url.toLowerCase().includes(query);
        const altMatch = item.alt_text?.toLowerCase().includes(query);
        const nameMatch = item.product_name?.toLowerCase().includes(query);
        return urlMatch || altMatch || nameMatch;
      });
    },
    staleTime: 1000 * 60 * 3, // 3 minutes cache
  });
}
