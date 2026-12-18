import { supabase } from "@/lib/supabase";
import { normalizeProductHighlights } from "@/types/product";

export const PRODUCT_HIGHLIGHTS_SETTINGS_KEY = "product_highlights_map";

/**
 * Detects PostgREST/PostgreSQL errors caused by the `products.highlights` column
 * not yet existing in the remote database schema cache.
 */
export function isMissingHighlightsColumnError(
  error: { code?: string; message?: string; details?: string } | null | undefined
): boolean {
  if (!error) return false;
  const msg = `${error.message || ""} ${error.details || ""}`.toLowerCase();
  return (
    msg.includes("highlights") &&
    (error.code === "PGRST204" ||
      error.code === "42703" ||
      msg.includes("schema cache") ||
      msg.includes("column") ||
      msg.includes("does not exist"))
  );
}

/**
 * Resolves a product's dynamic highlight bullets from `products.highlights`,
 * falling back to `store_settings.product_highlights_map` if the column is missing or empty.
 */
export async function resolveProductHighlights(
  rawProduct: Record<string, any> | null | undefined
): Promise<string[]> {
  if (!rawProduct) return [];

  const direct = normalizeProductHighlights(rawProduct.highlights);
  if (direct.length > 0) {
    return direct;
  }

  // Fallback check in case highlights were persisted before the DB migration ran
  if (rawProduct.id) {
    try {
      const { data } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", PRODUCT_HIGHLIGHTS_SETTINGS_KEY)
        .maybeSingle();

      const map = (data as any)?.value;
      if (map && typeof map === "object" && rawProduct.id in map) {
        return normalizeProductHighlights(map[rawProduct.id]);
      }
    } catch {
      // Ignore fallback read errors cleanly
    }
  }

  return [];
}

/**
 * Persists per-product highlights into `store_settings.product_highlights_map`
 * when `products.highlights` is not yet available in the database schema.
 */
export async function saveProductHighlightsFallback(
  productId: string,
  highlights: string[]
): Promise<void> {
  const clean = normalizeProductHighlights(highlights);
  const { data: existing } = await (supabase.from("store_settings") as any)
    .select("value")
    .eq("key", PRODUCT_HIGHLIGHTS_SETTINGS_KEY)
    .maybeSingle();

  const currentMap =
    existing?.value && typeof existing.value === "object" && !Array.isArray(existing.value)
      ? { ...(existing.value as Record<string, string[]>) }
      : {};

  currentMap[productId] = clean;

  const { error } = await (supabase.from("store_settings") as any).upsert(
    {
      key: PRODUCT_HIGHLIGHTS_SETTINGS_KEY,
      value: currentMap,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );

  if (error) {
    throw new Error(`Failed to save product highlights: ${error.message}`);
  }
}

/**
 * Removes a product's entry from the `store_settings` highlights fallback map
 * once saved directly on `products.highlights`.
 */
export async function clearProductHighlightsFallback(productId: string): Promise<void> {
  try {
    const { data: existing } = await (supabase.from("store_settings") as any)
      .select("value")
      .eq("key", PRODUCT_HIGHLIGHTS_SETTINGS_KEY)
      .maybeSingle();

    const currentMap = existing?.value as Record<string, unknown> | undefined;
    if (!currentMap || typeof currentMap !== "object" || !(productId in currentMap)) {
      return;
    }

    const nextMap = { ...currentMap };
    delete nextMap[productId];

    await (supabase.from("store_settings") as any).upsert(
      {
        key: PRODUCT_HIGHLIGHTS_SETTINGS_KEY,
        value: nextMap,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );
  } catch {
    // Non-fatal cleanup
  }
}
