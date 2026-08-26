// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-shopify-hmac-sha256, x-shopify-topic, x-shopify-shop-domain",
};

/**
 * Verify Shopify Base64-encoded HMAC-SHA256 signature.
 */
async function verifyShopifyHmac(secret: string, rawBody: string, hmacHeader: string): Promise<boolean> {
  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const signatureBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(rawBody));
    const calculatedBase64 = btoa(String.fromCharCode(...new Uint8Array(signatureBuffer)));

    return calculatedBase64 === hmacHeader;
  } catch (err) {
    console.warn("HMAC verification error:", err);
    return false;
  }
}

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

    const topic = req.headers.get("x-shopify-topic") || "";
    const hmacHeader = req.headers.get("x-shopify-hmac-sha256") || "";
    const rawBody = await req.text();

    let body: any = {};
    try {
      body = JSON.parse(rawBody);
    } catch {
      // Body not JSON
    }

    // 1. Fetch Store Settings for Shopify webhook secret
    let shopifyConfig: any = null;
    try {
      const { data: settingsRow } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", "integrations")
        .maybeSingle();

      shopifyConfig = settingsRow?.value?.shopify;
    } catch {
      // Ignore settings fetch failure
    }

    const secret = shopifyConfig?.webhook_secret || Deno.env.get("SHOPIFY_WEBHOOK_SECRET") || "";

    if (secret && hmacHeader) {
      const isValid = await verifyShopifyHmac(secret, rawBody, hmacHeader);
      if (!isValid) {
        return new Response("Invalid HMAC signature", { status: 401, headers: corsHeaders });
      }
    }

    // 2. Process webhook event topics
    if (topic === "products/create" || topic === "products/update") {
      const product = body;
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

      await supabase.from("products").upsert(productPayload, { onConflict: "slug" });
    } else if (topic === "products/delete") {
      const productId = body.id;
      if (productId) {
        // Soft delete / archive or deactivate
        await supabase
          .from("products")
          .update({ is_active: false, updated_at: new Date().toISOString() })
          .eq("slug", body.handle || "");
      }
    } else if (topic === "inventory_levels/update") {
      const available = body.available;
      const inventoryItemId = body.inventory_item_id;
      // Update inventory where applicable
    }

    return new Response(
      JSON.stringify({ success: true, received: true, topic }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({ success: false, error: error.message || "Webhook processing error" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
    );
  }
});
