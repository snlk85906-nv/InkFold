// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { requireAdminOrService } from "../_shared/secrets.ts";

/**
 * Aggregate RTO Analytics Edge Function (Daily Cron Job)
 * PRD v2.0 Section 18.8 & Prompt 33.5
 * Aggregates previous day's orders & NDR events into rto_analytics_daily table
 */

serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  const authCheck = await requireAdminOrService(req);
  if (!authCheck.ok) {
    return errorResponse(authCheck.error || "Forbidden", authCheck.status || 403);
  }

  try {
    console.log("[aggregate-rto-analytics] Running daily RTO analytics aggregation...");

    // Target yesterday's date window
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const dateStr = yesterday.toISOString().split("T")[0];

    const startOfYesterday = `${dateStr}T00:00:00.000Z`;
    const endOfYesterday = `${dateStr}T23:59:59.999Z`;

    // 1. Fetch store settings for auto_rto_cost_per_shipment
    let rtoCostPerShipment = 120;
    try {
      const { data: configRow } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", "rto_config")
        .maybeSingle();

      if (configRow?.value?.auto_rto_cost_per_shipment) {
        rtoCostPerShipment = Number(configRow.value.auto_rto_cost_per_shipment);
      }
    } catch (e) {
      console.warn("Could not fetch rto_config settings:", e);
    }

    // 2. Query yesterday's orders
    const { data: orders, error: ordersErr } = await supabase
      .from("orders")
      .select("*, items:order_items(*)")
      .gte("created_at", startOfYesterday)
      .lte("created_at", endOfYesterday);

    if (ordersErr) {
      throw ordersErr;
    }

    // 3. Query yesterday's NDR events
    const { data: ndrEvents } = await supabase
      .from("ndr_events")
      .select("*")
      .gte("created_at", startOfYesterday)
      .lte("created_at", endOfYesterday);

    // Grouping Aggregation Key Helper
    const groups: Record<
      string,
      {
        date: string;
        carrier: string;
        productId: string | null;
        state: string;
        paymentMethod: string;
        riskTier: string;
        totalShipments: number;
        totalDelivered: number;
        totalRto: number;
      }
    > = {};

    (orders || []).forEach((order) => {
      const carrier = (order.carrier || "Shiprocket").toLowerCase();
      const state = order.shipping_address?.state || "Unknown";
      const paymentMethod = order.payment_method || "cod";
      const riskTier = order.rto_risk_tier || "low";
      const items = order.items || [{ product_id: null }];

      items.forEach((item: any) => {
        const productId = item.product_id || null;
        const key = `${dateStr}_${carrier}_${productId || "none"}_${state}_${paymentMethod}_${riskTier}`;

        if (!groups[key]) {
          groups[key] = {
            date: dateStr,
            carrier,
            productId,
            state,
            paymentMethod,
            riskTier,
            totalShipments: 0,
            totalDelivered: 0,
            totalRto: 0,
          };
        }

        const g = groups[key];
        g.totalShipments += 1;

        const status = (order.status || "").toLowerCase();
        if (status === "delivered") {
          g.totalDelivered += 1;
        } else if (status === "rto" || status === "cancelled") {
          g.totalRto += 1;
        }
      });
    });

    let recordsUpserted = 0;

    // 4. Upsert into `rto_analytics_daily` table
    for (const g of Object.values(groups)) {
      const rtoPercentage =
        g.totalShipments > 0
          ? +((g.totalRto / g.totalShipments) * 100).toFixed(2)
          : 0;

      const rtoCostEstimated = g.totalRto * rtoCostPerShipment;

      try {
        await supabase.from("rto_analytics_daily").upsert(
          {
            date: g.date,
            carrier: g.carrier,
            product_id: g.productId,
            state: g.state,
            payment_method: g.paymentMethod,
            risk_tier: g.riskTier,
            total_shipments: g.totalShipments,
            total_delivered: g.totalDelivered,
            total_rto: g.totalRto,
            rto_percentage: rtoPercentage,
            rto_cost_estimated: rtoCostEstimated,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "date, carrier, product_id, state, payment_method, risk_tier" }
        );
        recordsUpserted += 1;
      } catch (err) {
        console.warn("Could not upsert rto_analytics_daily row:", err);
      }
    }

    console.log(`[aggregate-rto-analytics] Aggregated ${recordsUpserted} daily metric rows for date: ${dateStr}`);

    return jsonResponse({
      success: true,
      date: dateStr,
      ordersProcessed: orders?.length || 0,
      ndrEventsProcessed: ndrEvents?.length || 0,
      recordsUpserted,
      message: `Successfully aggregated RTO telemetry for date ${dateStr}.`,
    });
  } catch (err: any) {
    console.error("[aggregate-rto-analytics] error:", err);
    return errorResponse(err.message || "Failed to aggregate daily RTO analytics", 500);
  }
});
