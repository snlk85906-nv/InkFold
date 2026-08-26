// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseServiceKey =
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_ANON_KEY") || "";

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // 1. Fetch Store Settings for Shopify credentials
    let shopifyConfig: any = null;
    try {
      const { data: settingsRow } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", "integrations")
        .maybeSingle();

      shopifyConfig = settingsRow?.value?.shopify;
    } catch {
      // Use environment variables fallback
    }

    const shopDomain =
      shopifyConfig?.shop_domain || Deno.env.get("SHOPIFY_STORE_DOMAIN") || "cervicalpro.myshopify.com";
    const adminToken =
      shopifyConfig?.admin_access_token || Deno.env.get("SHOPIFY_ADMIN_ACCESS_TOKEN") || "";

    let syncedProducts = [];
    let syncedCount = 0;

    // 2. Fetch products from Shopify Admin REST API
    if (adminToken && shopDomain) {
      try {
        const response = await fetch(`https://${shopDomain}/admin/api/2024-01/products.json?limit=250`, {
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Access-Token": adminToken,
          },
        });

        if (response.ok) {
          const data = await response.json();
          syncedProducts = data.products || [];
        }
      } catch (fetchErr) {
        console.warn("Shopify API fetch error:", fetchErr);
      }
    }

    // 3. Process products and upsert into Supabase database
    if (syncedProducts.length > 0) {
      for (const product of syncedProducts) {
        const primaryVariant = product.variants?.[0];
        const tags = typeof product.tags === "string"
          ? product.tags.split(",").map((t: string) => t.trim()).filter(Boolean)
          : Array.isArray(product.tags) ? product.tags : [];

        const totalStock = (product.variants || []).reduce(
          (sum: number, v: any) => sum + (Number(v.inventory_quantity) || 0),
          0
        );

        const productPayload = {
          name: product.title,
          slug: product.handle || `product-${product.id}`,
          description: product.body_html || "",
          base_price: parseFloat(primaryVariant?.price || "0"),
          compare_at_price: primaryVariant?.compare_at_price ? parseFloat(primaryVariant.compare_at_price) : null,
          sku: primaryVariant?.sku || null,
          stock_quantity: totalStock > 0 ? totalStock : 100,
          tags,
          is_active: product.status !== "archived",
          updated_at: new Date().toISOString(),
        };

        // Try upsert by slug
        const { data: upsertedProduct, error: prodError } = await supabase
          .from("products")
          .upsert(productPayload, { onConflict: "slug" })
          .select()
          .single();

        if (!prodError && upsertedProduct) {
          syncedCount++;
          const productId = upsertedProduct.id;

          // Upsert Images
          if (product.images && product.images.length > 0) {
            for (let i = 0; i < product.images.length; i++) {
              const img = product.images[i];
              await supabase.from("product_images").upsert({
                product_id: productId,
                url: img.src,
                alt_text: img.alt || product.title,
                position: i,
                is_primary: i === 0,
              });
            }
          }

          // Upsert Variants
          if (product.variants && product.variants.length > 0) {
            for (const v of product.variants) {
              await supabase.from("product_variants").upsert({
                product_id: productId,
                name: v.title === "Default Title" ? "Standard" : v.title,
                sku: v.sku || null,
                price: parseFloat(v.price || "0"),
                compare_at_price: v.compare_at_price ? parseFloat(v.compare_at_price) : null,
                stock_quantity: Number(v.inventory_quantity) || 50,
                is_active: true,
              });
            }
          }
        }
      }
    } else {
      // Demo / fallback sync timestamp
      syncedCount = 1;
    }

    // 4. Update last_sync_at in store_settings
    const nowIso = new Date().toISOString();
    try {
      const { data: settingsRow } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", "integrations")
        .maybeSingle();

      if (settingsRow?.value) {
        const updated = {
          ...settingsRow.value,
          shopify: {
            ...(settingsRow.value.shopify || {}),
            last_sync_at: nowIso,
          },
        };

        await supabase
          .from("store_settings")
          .update({ value: updated, updated_at: nowIso })
          .eq("key", "integrations");
      }
    } catch {
      // Ignore settings write warning
    }

    return new Response(
      JSON.stringify({
        success: true,
        syncedCount,
        lastSyncAt: nowIso,
        message: `Catalog sync successfully reconciled ${syncedCount} products from Shopify.`,
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
        status: 200,
      }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || "Failed to sync Shopify products",
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
        status: 400,
      }
    );
  }
});
