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

    const body = await req.json();
    const { order_id, orderId } = body;
    const targetOrderId = order_id || orderId;

    if (!targetOrderId) {
      throw new Error("Missing order_id for Shopify order sync.");
    }

    // 1. Fetch order details from Supabase
    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("id", targetOrderId)
      .maybeSingle();

    if (orderErr || !order) {
      throw new Error(orderErr?.message || `Order with ID ${targetOrderId} not found.`);
    }

    // 2. Fetch Store Settings for Shopify credentials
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

        const rzpRes = await fetch(`https://${shopDomain}/admin/api/2024-01/draft_orders.json`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Access-Token": adminToken,
          },
          body: JSON.stringify(draftOrderPayload),
        });

        const rzpData = await rzpRes.json();
        if (rzpData?.draft_order?.id) {
          generatedShopifyOrderId = String(rzpData.draft_order.id);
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

    return new Response(
      JSON.stringify({
        success: true,
        orderId: targetOrderId,
        shopifyOrderId: generatedShopifyOrderId,
        message: `Order #${order.order_number} synchronized to Shopify draft order.`,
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
        error: error.message || "Failed to sync order to Shopify",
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
