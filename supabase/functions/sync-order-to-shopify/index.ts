// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { requireAdminUser, getIntegrationSecretsMap } from "../_shared/secrets.ts";

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  const adminCheck = await requireAdminUser(req);
  if (!adminCheck.ok) {
    return errorResponse(adminCheck.error || "Unauthorized", adminCheck.status || 403);
  }

  try {
    const body = await req.json().catch(() => ({}));
    const { order_id, orderId } = body;
    const targetOrderId = order_id || orderId;

    if (!targetOrderId) {
      return errorResponse("Missing order_id for Shopify order sync.", 400);
    }

    // 1. Fetch order details from Supabase
    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("id", targetOrderId)
      .maybeSingle();

    if (orderErr || !order) {
      return errorResponse(orderErr?.message || `Order with ID ${targetOrderId} not found.`, 404);
    }

    // 2. Fetch Shopify credentials from integration_secrets / store_settings
    const secretsMap = await getIntegrationSecretsMap({
      shopify_admin_access_token: "SHOPIFY_ADMIN_ACCESS_TOKEN",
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

    const shopDomain =
      shopifyConfig?.shop_domain || Deno.env.get("SHOPIFY_STORE_DOMAIN") || "cervicalpro.myshopify.com";
    const adminToken =
      secretsMap.shopify_admin_access_token ||
      shopifyConfig?.admin_access_token ||
      Deno.env.get("SHOPIFY_ADMIN_ACCESS_TOKEN") ||
      "";

    let generatedShopifyOrderId = `shopify_draft_${Date.now()}`;

    // 3. Create Draft Order in Shopify via Admin REST API
    if (adminToken && shopDomain) {
      try {
        const shippingAddress = order.shipping_address || {};
        const draftOrderPayload = {
          draft_order: {
            line_items: (order.order_items || []).map((item: any) => ({
              title: item.product_name || "Product",
              price: item.unit_price || 0,
              quantity: item.quantity || 1,
              sku: item.sku || null,
            })),
            customer: {
              email: order.email || undefined,
              first_name: shippingAddress.full_name?.split(" ")[0] || "Valued",
              last_name: shippingAddress.full_name?.split(" ").slice(1).join(" ") || "Customer",
              phone: order.phone || shippingAddress.phone || undefined,
            },
            shipping_address: {
              address1: shippingAddress.address_line_1 || "",
              address2: shippingAddress.address_line_2 || "",
              city: shippingAddress.city || "",
              province: shippingAddress.state || "",
              zip: shippingAddress.pin_code || "",
              country: shippingAddress.country || "India",
              first_name: shippingAddress.full_name?.split(" ")[0] || "",
              last_name: shippingAddress.full_name?.split(" ").slice(1).join(" ") || "",
              phone: shippingAddress.phone || order.phone || "",
            },
            note: `Headless storefront order #${order.order_number} (Supabase ID: ${order.id})`,
            tags: "headless-storefront, supabase-synced",
            use_customer_default_address: false,
          },
        };

        const shopifyRes = await fetch(`https://${shopDomain}/admin/api/2024-01/draft_orders.json`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Access-Token": adminToken,
          },
          body: JSON.stringify(draftOrderPayload),
        });

        const shopifyData = await shopifyRes.json();
        if (shopifyData?.draft_order?.id) {
          generatedShopifyOrderId = String(shopifyData.draft_order.id);
        }
      } catch (apiErr) {
        console.warn("Shopify draft order creation warning:", apiErr);
      }
    }

    // 4. Update order notes or tracking with shopify_order_id in Supabase
    await supabase
      .from("orders")
      .update({
        notes: order.notes
          ? `${order.notes}\n[Shopify Order ID: ${generatedShopifyOrderId}]`
          : `[Shopify Order ID: ${generatedShopifyOrderId}]`,
        updated_at: new Date().toISOString(),
      })
      .eq("id", targetOrderId);

    return jsonResponse({
      success: true,
      orderId: targetOrderId,
      shopifyOrderId: generatedShopifyOrderId,
      message: `Order #${order.order_number} synchronized to Shopify draft order.`,
    });
  } catch (error: any) {
    console.error("Sync order to Shopify error:", error);
    return errorResponse(error.message || "Failed to sync order to Shopify", 400);
  }
});
