import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { queryKeys } from "@/config/queryKeys";
import type { Page } from "@/types/database";
import { DEFAULT_PAGES, normalizePageRow } from "./useAdminPages";

/**
 * Hook to fetch page content by slug from Supabase `pages` table
 * (falling back to `page_content` table or built-in DEFAULT_PAGES).
 */
export function usePageContent(slug: string | undefined) {
  const cleanSlug = slug?.trim().toLowerCase().replace(/^\/+|\/+$/g, "");

  return useQuery({
    queryKey: queryKeys.pageContent.detail(cleanSlug || ""),
    queryFn: async (): Promise<Page | null> => {
      if (!cleanSlug) return null;

      // 1. Primary: Query Supabase `pages` table
      try {
        const { data, error } = await supabase
          .from("pages" as any)
          .select("*")
          .eq("slug", cleanSlug)
          .maybeSingle();

        if (!error && data) {
          return normalizePageRow(data);
        }
      } catch (err) {
        console.warn(`[usePageContent] Notice querying pages table for "${cleanSlug}":`, err);
      }

      // 2. Secondary: Query legacy `page_content` table
      try {
        const { data, error } = await supabase
          .from("page_content")
          .select("*")
          .eq("slug", cleanSlug)
          .maybeSingle();

        if (!error && data) {
          return normalizePageRow(data);
        }
      } catch (err) {
        console.warn(`[usePageContent] Notice querying page_content table for "${cleanSlug}":`, err);
      }

      // 3. Resilient fallback: Pre-seeded standard pages
      const defaultPage = DEFAULT_PAGES.find((p) => p.slug === cleanSlug);
      return defaultPage || null;
    },
    enabled: Boolean(cleanSlug),
    staleTime: 1000 * 60 * 5, // 5 minutes cache
  });
}
