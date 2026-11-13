import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { StoreSettingsKey } from "@/types/storeSettings";

/**
 * Bulk hook for initial storefront load optimization (Layer 1 cache priming).
 * Fetches ALL settings in a single query and returns a key-value map.
 * Matches PRD Section 17.2 and 18.1.
 */
export function useAllStoreSettings(): UseQueryResult<Record<StoreSettingsKey, any>, Error> {
  return useQuery<Record<StoreSettingsKey, any>, Error>({
    queryKey: ["store-settings"],
    queryFn: async (): Promise<Record<StoreSettingsKey, any>> => {
      const { data, error } = await supabase
        .from("store_settings")
        .select("key, value");

      if (error) throw error;

      // Convert array to key-value map
      const settingsMap: Record<string, any> = {};
      data?.forEach((row: { key: string; value: any }) => {
        let val = row.value;
        if (typeof val === "string") {
          try {
            val = JSON.parse(val);
          } catch {
            // retain raw string if not JSON
          }
        }
        settingsMap[row.key] = val;
      });

      return settingsMap as Record<StoreSettingsKey, any>;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    refetchOnWindowFocus: false,
    retry: 2,
  });
}

export default useAllStoreSettings;

