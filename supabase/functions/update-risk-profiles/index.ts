// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { requireAdminOrService } from "../_shared/secrets.ts";

/**
 * Update Risk Profiles Edge Function (Daily Cron Job)
 * PRD v2.0 Section 18.8 & Prompt 33.5
 * Recalculates customer risk profiles, delivery stats & risk tiers across historical orders
 */

serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  const authCheck = await requireAdminOrService(req);
  if (!authCheck.ok) {
    return errorResponse(authCheck.error || "Forbidden", authCheck.status || 403);
  }

  try {
    console.log("[update-risk-profiles] Starting daily customer risk profile recalculation...");

    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

    // 1. Fetch all orders from last 90 days
    const { data: orders, error: ordersErr } = await supabase
      .from("orders")
      .select("id, phone, email, status, total, created_at, shipping_address")
      .gte("created_at", ninetyDaysAgo.toISOString());

    if (ordersErr) {
      throw ordersErr;
    }

    if (!orders || orders.length === 0) {
      return jsonResponse({
        success: true,
        message: "No orders found in the last 90 days to recalculate.",
        profilesUpdated: 0,
      });
    }

    // 2. Group orders by cleaned phone number
    const phoneMap: Record<
      string,
      {
        email: string | null;
        totalOrders: number;
        delivered: number;
        rtoCount: number;
        firstSeen: Date;
        lastRtoDate: Date | null;
      }
    > = {};

    orders.forEach((order) => {
      const rawPhone = order.phone || order.shipping_address?.phone;
      if (!rawPhone) return;

      const phone = String(rawPhone).replace(/\D/g, "").slice(-10);
      if (phone.length !== 10) return;

      if (!phoneMap[phone]) {
        phoneMap[phone] = {
          email: order.email || null,
          totalOrders: 0,
          delivered: 0,
          rtoCount: 0,
          firstSeen: new Date(order.created_at),
          lastRtoDate: null,
        };
      }

      const entry = phoneMap[phone];
      entry.totalOrders += 1;

      const orderCreated = new Date(order.created_at);
      if (orderCreated < entry.firstSeen) {
        entry.firstSeen = orderCreated;
      }

      const status = (order.status || "").toLowerCase();
      if (status === "delivered") {
        entry.delivered += 1;
      } else if (status === "rto" || status === "cancelled") {
        entry.rtoCount += 1;
        if (!entry.lastRtoDate || orderCreated > entry.lastRtoDate) {
          entry.lastRtoDate = orderCreated;
        }
      }
    });

    const now = new Date();
    let updatedCount = 0;

    // 3. Upsert recalculated profiles into `rto_risk_profiles`
    for (const [phone, stats] of Object.entries(phoneMap)) {
      const rtoPercentage =
        stats.totalOrders > 0
          ? +((stats.rtoCount / stats.totalOrders) * 100).toFixed(2)
          : 0;

      const phoneAgeDays = Math.max(
        1,
        Math.floor((now.getTime() - stats.firstSeen.getTime()) / (1000 * 60 * 60 * 24))
      );

      // Heuristic for burner / disposable number patterns
      const isBurner =
        phoneAgeDays <= 2 && stats.rtoCount > 1 && stats.delivered === 0;

      // Classify Risk Tier
      let riskTier = "low";
      let baseScore = Math.min(100, Math.round(rtoPercentage * 0.8));

      if (rtoPercentage >= 50 || isBurner) {
        riskTier = "critical";
        baseScore = Math.max(75, baseScore);
      } else if (rtoPercentage >= 25) {
        riskTier = "high";
        baseScore = Math.max(55, baseScore);
      } else if (rtoPercentage >= 10) {
        riskTier = "medium";
        baseScore = Math.max(35, baseScore);
      } else {
        riskTier = "low";
      }

      try {
        await supabase.from("rto_risk_profiles").upsert(
          {
            phone,
            email: stats.email,
            risk_score: baseScore,
            total_orders: stats.totalOrders,
            successful_deliveries: stats.delivered,
            rto_count: stats.rtoCount,
            rto_percentage: rtoPercentage,
            last_rto_date: stats.lastRtoDate ? stats.lastRtoDate.toISOString() : null,
            phone_age_days: phoneAgeDays,
            is_burner_phone: isBurner,
            risk_tier: riskTier,
            updated_at: now.toISOString(),
          },
          { onConflict: "phone" }
        );
        updatedCount += 1;
      } catch (err) {
        console.warn(`Failed to update profile for ${phone}:`, err);
      }
    }

    console.log(`[update-risk-profiles] Finished. Recalculated ${updatedCount} profiles.`);

    return jsonResponse({
      success: true,
      profilesUpdated: updatedCount,
      totalOrdersEvaluated: orders.length,
      evaluatedAt: now.toISOString(),
      message: `Successfully recalculated ${updatedCount} customer RTO risk profiles.`,
    });
  } catch (err: any) {
    console.error("[update-risk-profiles] error:", err);
    return errorResponse(err.message || "Failed to update customer risk profiles", 500);
  }
});
