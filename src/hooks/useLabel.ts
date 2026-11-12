import { useStoreSettings } from "./useStoreSettings";
import { DEFAULT_LOCALIZATION_CONFIG } from "@/config/defaultStoreSettings";
import type { LocalizationConfig } from "@/types/storeSettings";

/**
 * Hook to resolve any UI text string dynamically from Supabase `localization_config`.
 * Supports dynamic template tokens like `{count}`, `{amount}`, `{store_name}`, `{year}`, etc.
 * Falls back to default copy if the key is not in Supabase.
 */
export function useLabel(
  key: string,
  replacements?: Record<string, string | number>
): string {
  const { data: localization } = useStoreSettings<LocalizationConfig>("localization_config");

  let label =
    localization?.labels?.[key] ||
    DEFAULT_LOCALIZATION_CONFIG.labels[key] ||
    key;

  if (replacements) {
    Object.entries(replacements).forEach(([placeholder, value]) => {
      label = label.replace(new RegExp(`\\{${placeholder}\\}`, "g"), String(value));
    });
  }

  return label;
}

/**
 * Non-hook resolver for static/SSR/utility use
 */
export function resolveLabel(
  key: string,
  labels?: Record<string, string>,
  replacements?: Record<string, string | number>
): string {
  let label =
    labels?.[key] ||
    DEFAULT_LOCALIZATION_CONFIG.labels[key] ||
    key;

  if (replacements) {
    Object.entries(replacements).forEach(([placeholder, value]) => {
      label = label.replace(new RegExp(`\\{${placeholder}\\}`, "g"), String(value));
    });
  }

  return label;
}

