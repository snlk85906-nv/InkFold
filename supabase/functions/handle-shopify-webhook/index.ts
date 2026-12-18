// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { verifyShopifyHmac } from "../_shared/verifyWebhook.ts";
import { getIntegrationSecretsMap } from "../_shared/secrets.ts";

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    const topic = req.headers.get("x-shopify-topic") || "";
    const hmacHeader = req.headers.get("x-shopify-hmac-sha256") || "";
    const rawBody = await req.text();

    let body: any = {};
    try {
      body = JSON.parse(rawBody);
    } catch {
      // Body not JSON
    }

    // 1. Fetch Shopify webhook secret from integration_secrets / env
    const secretsMap = await getIntegrationSecretsMap({
      shopify_webhook_secret: "SHOPIFY_WEBHOOK_SECRET",
    });

    let shopifyConfig: any = null;
    try {
      const { data: settingsRow } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", "integrations")
        .maybeSingle();

      shopifyConfig = settingsRow?.value?.shopify;
    } catch (err) {
      console.warn("Store settings fetch notice:", err);
    }

    const secret =
      secretsMap.shopify_webhook_secret ||
      shopifyConfig?.webhook_secret ||
      Deno.env.get("SHOPIFY_WEBHOOK_SECRET") ||
      "";

    if (!secret) {
      console.error("Shopify webhook_secret is not configured.");
      return errorResponse("Shopify webhook configuration missing.", 500);
    }

    if (!hmacHeader) {
      console.error("Missing x-shopify-hmac-sha256 header in webhook request.");
      return errorResponse("Missing webhook HMAC signature.", 401);
    }

    const isValid = await verifyShopifyHmac(rawBody, hmacHeader, secret);
    if (!isValid) {
      console.error("Shopify HMAC signature verification failed.");
      return errorResponse("Invalid Shopify HMAC signature", 401);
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
        // Soft delete / archive
        await supabase
          .from("products")
          .update({ is_active: false, updated_at: new Date().toISOString() })
          .eq("slug", body.handle || "");
      }
    } else if (topic === "inventory_levels/update") {
      const available = body.available;
      const inventoryItemId = body.inventory_item_id;
      // Handle inventory level updates where needed
    }

    return jsonResponse({ success: true, received: true, topic });
  } catch (error: any) {
    console.error("Shopify webhook processing error:", error);
    return errorResponse(error.message || "Webhook processing error", 400);
  }
});
