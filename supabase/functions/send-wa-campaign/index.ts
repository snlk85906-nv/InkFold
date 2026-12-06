// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import {
  getIntegrationSecret,
  getOtpWhatsappConfig,
  requireAdminUser,
} from "../_shared/secrets.ts";
import { sendMsg91WhatsAppBulk } from "../_shared/msg91.ts";

interface ResolvedRecipient {
  phone10: string;
  e164: string;
  msg91Mobile: string;
  fullName: string;
}

async function resolveSegmentRecipients(
  segment: string,
  audienceFilter: Record<string, any> = {},
  respectOptOut = true
): Promise<ResolvedRecipient[]> {
  const map = new Map<string, ResolvedRecipient>();

  const addCandidate = (rawPhone: unknown, fullName?: string) => {
    const digits = String(rawPhone || "").replace(/\D/g, "").slice(-10);
    if (digits.length !== 10 || !/^[6-9]\d{9}$/.test(digits)) return;
    if (!map.has(digits)) {
      map.set(digits, {
        phone10: digits,
        e164: `+91${digits}`,
        msg91Mobile: `91${digits}`,
        fullName: (fullName || "Customer").trim() || "Customer",
      });
    }
  };

  if (segment === "custom_phones") {
    const phonesList = Array.isArray(audienceFilter?.phones)
      ? audienceFilter.phones
      : String(audienceFilter?.phonesText || "")
          .split(/[\n,;]+/)
          .map((s) => s.trim())
          .filter(Boolean);

    for (const p of phonesList) {
      addCandidate(p, "Customer");
    }
    return Array.from(map.values());
  }

  // Fetch opted-in profiles with phones
  let profileQuery = supabase
    .from("profiles")
    .select("id, full_name, phone, whatsapp_opt_in")
    .not("phone", "is", null);

  if (respectOptOut) {
    profileQuery = profileQuery.eq("whatsapp_opt_in", true);
  }

  const { data: profiles } = await profileQuery.limit(5000);
  const optedOutPhones = new Set<string>();
  const profileByPhone = new Map<string, string>();

  if (respectOptOut) {
    const { data: optOutRows } = await supabase
      .from("profiles")
      .select("phone")
      .eq("whatsapp_opt_in", false)
      .not("phone", "is", null);
    for (const row of optOutRows || []) {
      const d = String(row.phone || "").replace(/\D/g, "").slice(-10);
      if (d.length === 10) optedOutPhones.add(d);
    }
  }

  for (const p of profiles || []) {
    const d = String(p.phone || "").replace(/\D/g, "").slice(-10);
    if (d.length === 10) profileByPhone.set(d, p.full_name || "Customer");
  }

  if (segment === "all_opted_in") {
    for (const p of profiles || []) {
      addCandidate(p.phone, p.full_name);
    }
    return Array.from(map.values());
  }

  // Order-derived segments
  const { data: orders } = await supabase
    .from("orders")
    .select("id, user_id, total, payment_method, status, shipping_address")
    .order("created_at", { ascending: false })
    .limit(5000);

  const statsByPhone = new Map<
    string,
    { name: string; orderCount: number; deliveredCount: number; codCount: number; totalSpend: number }
  >();

  for (const o of orders || []) {
    const rawPhone = o?.shipping_address?.phone || "";
    const d = String(rawPhone).replace(/\D/g, "").slice(-10);
    if (d.length !== 10 || !/^[6-9]\d{9}$/.test(d)) continue;
    if (optedOutPhones.has(d)) continue;

    const existing = statsByPhone.get(d) || {
      name: profileByPhone.get(d) || o?.shipping_address?.full_name || "Customer",
      orderCount: 0,
      deliveredCount: 0,
      codCount: 0,
      totalSpend: 0,
    };

    existing.orderCount += 1;
    if (o.status === "delivered") existing.deliveredCount += 1;
    if (String(o.payment_method || "").toLowerCase() === "cod") existing.codCount += 1;
    existing.totalSpend += Number(o.total || 0);
    statsByPhone.set(d, existing);
  }

  const minLtv = Number(audienceFilter?.min_ltv || 2000);

  for (const [phone10, st] of statsByPhone.entries()) {
    if (segment === "repeat_buyers" && st.orderCount >= 2) {
      addCandidate(phone10, st.name);
    } else if (segment === "cod_customers" && st.codCount >= 1) {
      addCandidate(phone10, st.name);
    } else if (segment === "high_ltv" && st.totalSpend >= minLtv) {
      addCandidate(phone10, st.name);
    }
  }

  return Array.from(map.values());
}

/**
 * Resolve variable placeholders for a recipient component map
 * Supports tokens like `{{customer_name}}` or static values.
 */
function buildRecipientComponents(
  variablesSchema: Array<{ key: string; label?: string; sample?: string }>,
  variableMapping: Record<string, string>,
  recipient: ResolvedRecipient
): Record<string, unknown> {
  const components: Record<string, unknown> = {};
  for (const v of variablesSchema || []) {
    const rawVal = variableMapping?.[v.key] ?? v.sample ?? "";
    const resolved = String(rawVal)
      .replace(/\{\{\s*customer_name\s*\}\}/gi, recipient.fullName)
      .replace(/\{\{\s*phone\s*\}\}/gi, recipient.phone10);

    components[v.key] = {
      type: "text",
      value: resolved,
    };
  }
  return components;
}

/**
 * Admin-Only WhatsApp Marketing Campaign Execution & Audience Preview Edge Function
 * Actions:
 *   - preview_audience: returns recipient count & sample without sending
 *   - send_campaign: executes a campaign in batches via MSG91 WhatsApp Bulk Outbound API
 */
serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed. Use POST.", 405);
  }

  try {
    const adminCheck = await requireAdminUser(req);
    if (!adminCheck.ok) {
      return errorResponse(adminCheck.error || "Unauthorized", adminCheck.status || 403);
    }

    const payload = await req.json().catch(() => ({}));
    const action = String(payload.action || "send_campaign");
    const otpConfig = await getOtpWhatsappConfig();
    const respectOptOut = otpConfig.whatsapp_marketing?.respect_opt_out ?? true;

    if (action === "preview_audience") {
      const recipients = await resolveSegmentRecipients(
        String(payload.audience_segment || "all_opted_in"),
        payload.audience_filter || {},
        respectOptOut
      );

      return jsonResponse({
        success: true,
        count: recipients.length,
        sample: recipients.slice(0, 5).map((r) => ({
          name: r.fullName,
          phone: r.e164,
        })),
      });
    }

    if (action === "send_campaign") {
      const campaignId = String(payload.campaignId || "");
      if (!campaignId) {
        return errorResponse("campaignId is required.", 400);
      }

      const { data: campaign, error: campErr } = await supabase
        .from("wa_campaigns")
        .select("*, template:wa_templates(*)")
        .eq("id", campaignId)
        .single();

      if (campErr || !campaign) {
        return errorResponse("Campaign not found.", 404);
      }

      if (!campaign.template) {
        return errorResponse("Campaign template not found.", 400);
      }

      const msg91AuthKey = await getIntegrationSecret("msg91_auth_key", "MSG91_AUTH_KEY");
      const msg91WaNumber =
        otpConfig.msg91.whatsapp_number || (Deno.env.get("MSG91_WHATSAPP_NUMBER") || "").trim();

      if (!msg91AuthKey || !msg91WaNumber) {
        return errorResponse(
          "MSG91 Auth Key and WhatsApp Integrated Number must be configured before sending campaigns.",
          400
        );
      }

      const recipients = await resolveSegmentRecipients(
        campaign.audience_segment,
        campaign.audience_filter || {},
        respectOptOut
      );

      if (recipients.length === 0) {
        return errorResponse("No eligible recipients found for this audience segment.", 400);
      }

      const startedAt = new Date().toISOString();
      await supabase
        .from("wa_campaigns")
        .update({
          status: "sending",
          started_at: startedAt,
          total_recipients: recipients.length,
          sent_count: 0,
          failed_count: 0,
          updated_at: startedAt,
        })
        .eq("id", campaign.id);

      const batchSize = Math.min(100, Math.max(10, otpConfig.whatsapp_marketing?.batch_size || 50));
      let sentCount = 0;
      let failedCount = 0;

      for (let i = 0; i < recipients.length; i += batchSize) {
        const chunk = recipients.slice(i, i + batchSize);
        const toAndComponents = chunk.map((rec) => ({
          to: [rec.msg91Mobile],
          components: buildRecipientComponents(
            campaign.template.variables_schema || [],
            campaign.variable_mapping || {},
            rec
          ),
        }));

        const batchRes = await sendMsg91WhatsAppBulk({
          authKey: msg91AuthKey,
          integratedNumber: msg91WaNumber,
          templateName: campaign.template.name,
          languageCode: campaign.template.language || otpConfig.msg91.whatsapp_language || "en",
          namespace: campaign.template.namespace || otpConfig.msg91.whatsapp_namespace || undefined,
          recipients: toAndComponents,
        });

        if (batchRes.ok) {
          sentCount += chunk.length;
        } else {
          failedCount += chunk.length;
        }

        const logRows = chunk.map((rec) => ({
          campaign_id: campaign.id,
          phone: rec.e164,
          provider: "msg91",
          purpose: "marketing",
          template_name: campaign.template.name,
          provider_request_id: batchRes.requestId || null,
          status: batchRes.ok ? "sent" : "failed",
          error_message: batchRes.ok ? null : batchRes.message || "Batch dispatch failed",
          raw_payload: batchRes.raw || {},
        }));

        await supabase.from("wa_message_logs").insert(logRows);
      }

      const completedAt = new Date().toISOString();
      const finalStatus = sentCount > 0 ? "completed" : "failed";

      await supabase
        .from("wa_campaigns")
        .update({
          status: finalStatus,
          completed_at: completedAt,
          sent_count: sentCount,
          failed_count: failedCount,
          updated_at: completedAt,
        })
        .eq("id", campaign.id);

      return jsonResponse({
        success: sentCount > 0,
        campaignId: campaign.id,
        status: finalStatus,
        totalRecipients: recipients.length,
        sentCount,
        failedCount,
        message:
          sentCount > 0
            ? `Campaign dispatched to ${sentCount} recipient(s).`
            : "Campaign failed to send. Check MSG91 template & credentials.",
      });
    }

    return errorResponse(`Unsupported action: ${action}`, 400);
  } catch (err: any) {
    console.error("[send-wa-campaign] error:", err);
    return errorResponse(err?.message || "Failed to process WhatsApp campaign", 500);
  }
});
