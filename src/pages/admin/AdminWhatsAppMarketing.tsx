import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  MessageSquare,
  Send,
  Plus,
  Users,
  FileText,
  ListChecks,
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useUpdateStoreSetting } from "@/hooks/useAdminSettings";
import {
  DEFAULT_OTP_WHATSAPP_CONFIG,
  type OtpWhatsappConfig,
  type WaTemplate,
  type WaCampaign,
  type WaMessageLog,
  type WaAudienceSegment,
  type WaTemplateCategory,
} from "@/types/otpMessaging";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";

type WaSubTab = "campaigns" | "templates" | "automations" | "logs";

const SEGMENT_LABELS: Record<WaAudienceSegment, string> = {
  all_opted_in: "All Opted-In Customers",
  repeat_buyers: "Repeat Buyers (2+ Orders)",
  cod_customers: "COD Customers",
  high_ltv: "High-LTV Customers (₹2,000+)",
  custom_phones: "Custom Phone List",
};

export default function AdminWhatsAppMarketing() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<WaSubTab>("campaigns");

  // ─── Queries ───────────────────────────────────────────────────────────
  const { data: templates = [], isLoading: loadingTemplates } = useQuery<WaTemplate[]>({
    queryKey: ["admin-wa-templates"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("wa_templates")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as WaTemplate[];
    },
  });

  const { data: campaigns = [], isLoading: loadingCampaigns } = useQuery<WaCampaign[]>({
    queryKey: ["admin-wa-campaigns"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("wa_campaigns")
        .select("*, template:wa_templates(*)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as WaCampaign[];
    },
  });

  const { data: logs = [], isLoading: loadingLogs, refetch: refetchLogs } = useQuery<WaMessageLog[]>({
    queryKey: ["admin-wa-logs"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("wa_message_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data || []) as WaMessageLog[];
    },
  });

  // ─── Campaign Builder State ────────────────────────────────────────────
  const [showNewCampaign, setShowNewCampaign] = useState(false);
  const [campName, setCampName] = useState("");
  const [campTemplateId, setCampTemplateId] = useState("");
  const [campSegment, setCampSegment] = useState<WaAudienceSegment>("all_opted_in");
  const [customPhonesText, setCustomPhonesText] = useState("");
  const [varMapping, setVarMapping] = useState<Record<string, string>>({});
  const [audiencePreview, setAudiencePreview] = useState<{ count: number; sample: any[] } | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [sendingCampaignId, setSendingCampaignId] = useState<string | null>(null);

  const selectedTemplate = templates.find((t) => t.id === campTemplateId) || null;

  const handleSelectTemplateForCampaign = (tid: string) => {
    setCampTemplateId(tid);
    const tpl = templates.find((t) => t.id === tid);
    if (tpl) {
      const defaults: Record<string, string> = {};
      for (const v of tpl.variables_schema || []) {
        defaults[v.key] = v.label?.toLowerCase().includes("name") ? "{{customer_name}}" : v.sample || "";
      }
      setVarMapping(defaults);
    }
  };

  const handlePreviewAudience = async () => {
    setIsPreviewing(true);
    try {
      const { data, error } = await supabase.functions.invoke("send-wa-campaign", {
        body: {
          action: "preview_audience",
          audience_segment: campSegment,
          audience_filter: campSegment === "custom_phones" ? { phonesText: customPhonesText } : {},
        },
      });
      if (error || !data?.success) throw new Error(data?.error || error?.message || "Preview failed");
      setAudiencePreview({ count: data.count, sample: data.sample || [] });
    } catch (err: any) {
      toast.error("Could not preview audience", { description: err?.message });
    } finally {
      setIsPreviewing(false);
    }
  };

  const createCampaignMutation = useMutation({
    mutationFn: async () => {
      if (!campName.trim() || !campTemplateId) {
        throw new Error("Campaign name and template are required.");
      }
      const { data, error } = await (supabase as any)
        .from("wa_campaigns")
        .insert({
          name: campName.trim(),
          template_id: campTemplateId,
          audience_segment: campSegment,
          audience_filter:
            campSegment === "custom_phones" ? { phonesText: customPhonesText } : {},
          variable_mapping: varMapping,
          status: "draft",
        })
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success("Campaign draft created!");
      setShowNewCampaign(false);
      setCampName("");
      setAudiencePreview(null);
      queryClient.invalidateQueries({ queryKey: ["admin-wa-campaigns"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const handleLaunchCampaign = async (campaignId: string) => {
    setSendingCampaignId(campaignId);
    try {
      const { data, error } = await supabase.functions.invoke("send-wa-campaign", {
        body: { action: "send_campaign", campaignId },
      });
      if (error || !data?.success) {
        throw new Error(data?.error || data?.message || error?.message || "Campaign launch failed");
      }
      toast.success(data.message || "Campaign sent!");
      queryClient.invalidateQueries({ queryKey: ["admin-wa-campaigns"] });
      queryClient.invalidateQueries({ queryKey: ["admin-wa-logs"] });
    } catch (err: any) {
      toast.error("Campaign failed", { description: err?.message });
    } finally {
      setSendingCampaignId(null);
    }
  };

  // ─── Template Modal State ──────────────────────────────────────────────
  const [tplName, setTplName] = useState("");
  const [tplCategory, setTplCategory] = useState<WaTemplateCategory>("MARKETING");
  const [tplLanguage, setTplLanguage] = useState("en");
  const [tplBody, setTplBody] = useState("");
  const [tplVarsCount, setTplVarsCount] = useState(1);

  const createTemplateMutation = useMutation({
    mutationFn: async () => {
      if (!tplName.trim() || !tplBody.trim()) {
        throw new Error("Template name and preview body are required.");
      }
      const vars = Array.from({ length: tplVarsCount }, (_, i) => ({
        key: `body_${i + 1}`,
        label: `Variable {{${i + 1}}}`,
        sample: `Value ${i + 1}`,
      }));

      const { error } = await (supabase as any).from("wa_templates").insert({
        name: tplName.trim(),
        provider: "msg91",
        category: tplCategory,
        language: tplLanguage.trim() || "en",
        body_preview: tplBody.trim(),
        variables_schema: vars,
        has_copy_otp_button: tplCategory === "AUTHENTICATION",
        status: "approved",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("MSG91 WhatsApp template added!");
      setTplName("");
      setTplBody("");
      queryClient.invalidateQueries({ queryKey: ["admin-wa-templates"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const deleteTemplateMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from("wa_templates").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Template removed");
      queryClient.invalidateQueries({ queryKey: ["admin-wa-templates"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  // ─── Automations Config State ──────────────────────────────────────────
  const { data: otpConfig } = useStoreSettings<OtpWhatsappConfig>("otp_whatsapp_config");
  const updateConfig = useUpdateStoreSetting("otp_whatsapp_config");
  const mergedConfig: OtpWhatsappConfig = {
    ...DEFAULT_OTP_WHATSAPP_CONFIG,
    ...(otpConfig || {}),
    whatsapp_marketing: {
      ...DEFAULT_OTP_WHATSAPP_CONFIG.whatsapp_marketing,
      ...(otpConfig?.whatsapp_marketing || {}),
    },
    msg91: {
      ...DEFAULT_OTP_WHATSAPP_CONFIG.msg91,
      ...(otpConfig?.msg91 || {}),
    },
  };

  const toggleAutomation = async (
    field: "auto_confirm_cod" | "auto_ndr_outreach" | "respect_opt_out"
  ) => {
    try {
      await updateConfig.mutateAsync({
        ...mergedConfig,
        whatsapp_marketing: {
          ...mergedConfig.whatsapp_marketing,
          [field]: !mergedConfig.whatsapp_marketing[field],
        },
      });
      toast.success("Automation rule updated");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 tracking-tight flex items-center gap-2.5">
            <MessageSquare className="h-7 w-7 text-emerald-600" />
            <span>MSG91 WhatsApp Marketing &amp; Auth</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage approved MSG91 WhatsApp templates, broadcast marketing campaigns, transactional alerts, and delivery logs.
          </p>
        </div>

        <Link
          to="/admin/settings"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs"
        >
          <span>Configure MSG91 Keys</span>
        </Link>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: "campaigns" as WaSubTab, label: "Broadcast Campaigns", icon: Send },
          { id: "templates" as WaSubTab, label: "MSG91 Templates", icon: FileText },
          { id: "automations" as WaSubTab, label: "Auth & Lifecycle Flows", icon: Sparkles },
          { id: "logs" as WaSubTab, label: "Delivery Logs", icon: ListChecks },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer",
                active
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              )}
            >
              <Icon className={cn("h-4 w-4", active ? "text-emerald-400" : "text-slate-400")} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: CAMPAIGNS */}
      {activeTab === "campaigns" && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800">
              WhatsApp Broadcast Campaigns ({campaigns.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowNewCampaign((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>New Campaign</span>
            </button>
          </div>

          {showNewCampaign && (
            <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Create WhatsApp Campaign</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Campaign Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Weekend Stationery Sale"
                    value={campName}
                    onChange={(e) => setCampName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    MSG91 Approved Template
                  </label>
                  <select
                    value={campTemplateId}
                    onChange={(e) => handleSelectTemplateForCampaign(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                  >
                    <option value="">Select template...</option>
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.category})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Audience Segment
                  </label>
                  <select
                    value={campSegment}
                    onChange={(e) => {
                      setCampSegment(e.target.value as WaAudienceSegment);
                      setAudiencePreview(null);
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                  >
                    {Object.entries(SEGMENT_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {campSegment === "custom_phones" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Numbers (comma or newline separated)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="9876543210, 9123456789"
                    value={customPhonesText}
                    onChange={(e) => setCustomPhonesText(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
                  />
                </div>
              )}

              {selectedTemplate && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="space-y-2.5">
                    <div className="text-xs font-bold text-slate-700">
                      Template Variable Mapping (supports {"{{customer_name}}"})
                    </div>
                    {(selectedTemplate.variables_schema || []).map((v) => (
                      <div key={v.key}>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          {v.label || v.key}
                        </label>
                        <input
                          type="text"
                          value={varMapping[v.key] ?? ""}
                          onChange={(e) =>
                            setVarMapping((p) => ({ ...p, [v.key]: e.target.value }))
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-700">WhatsApp Message Preview</div>
                    <div className="rounded-xl bg-[#E7FFDB] border border-emerald-200 p-3.5 text-xs text-slate-800 leading-relaxed shadow-2xs">
                      {selectedTemplate.body_preview}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handlePreviewAudience}
                    disabled={isPreviewing}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {isPreviewing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Users className="h-3.5 w-3.5" />
                    )}
                    <span>Check Audience Count</span>
                  </button>
                  {audiencePreview && (
                    <span className="text-xs font-bold text-emerald-700">
                      {audiencePreview.count} eligible recipient(s)
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewCampaign(false)}
                    className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => createCampaignMutation.mutate()}
                    disabled={createCampaignMutation.isPending}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    {createCampaignMutation.isPending && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    <span>Save Draft</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Campaigns Table */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
            {loadingCampaigns ? (
              <div className="p-8 flex justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
              </div>
            ) : campaigns.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No WhatsApp campaigns created yet. Click &quot;New Campaign&quot; to build your first broadcast.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-bold">Campaign</th>
                      <th className="px-4 py-3 font-bold">Template</th>
                      <th className="px-4 py-3 font-bold">Segment</th>
                      <th className="px-4 py-3 font-bold">Status</th>
                      <th className="px-4 py-3 font-bold">Sent / Delivered / Read</th>
                      <th className="px-4 py-3 font-bold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {campaigns.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-bold text-slate-900">{c.name}</td>
                        <td className="px-4 py-3 font-mono text-slate-600">
                          {c.template?.name || "—"}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {SEGMENT_LABELS[c.audience_segment] || c.audience_segment}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              "inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                              c.status === "completed"
                                ? "bg-emerald-50 text-emerald-700"
                                : c.status === "failed"
                                  ? "bg-rose-50 text-rose-700"
                                  : "bg-slate-100 text-slate-700"
                            )}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-700">
                          {c.sent_count} / {c.delivered_count} / {c.read_count}
                          {c.failed_count > 0 && (
                            <span className="ml-1.5 text-rose-600">({c.failed_count} failed)</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {c.status === "draft" && (
                            <button
                              type="button"
                              onClick={() => handleLaunchCampaign(c.id)}
                              disabled={sendingCampaignId === c.id}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                            >
                              {sendingCampaignId === c.id ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Send className="h-3 w-3" />
                              )}
                              <span>Send Now</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: TEMPLATES */}
      {activeTab === "templates" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 h-fit">
            <h3 className="text-sm font-bold text-slate-900">Register MSG91 Template</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Exact MSG91 Template Name
              </label>
              <input
                type="text"
                placeholder="e.g. netrava_diwali_sale"
                value={tplName}
                onChange={(e) => setTplName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={tplCategory}
                  onChange={(e) => setTplCategory(e.target.value as WaTemplateCategory)}
                  className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs bg-white"
                >
                  <option value="MARKETING">MARKETING</option>
                  <option value="UTILITY">UTILITY</option>
                  <option value="AUTHENTICATION">AUTHENTICATION</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Language</label>
                <input
                  type="text"
                  value={tplLanguage}
                  onChange={(e) => setTplLanguage(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Variables Count (body_1 .. body_N)
              </label>
              <input
                type="number"
                min={0}
                max={6}
                value={tplVarsCount}
                onChange={(e) => setTplVarsCount(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Body Preview Text
              </label>
              <textarea
                rows={3}
                placeholder="Hi {{1}}, enjoy 15% off with code {{2}}!"
                value={tplBody}
                onChange={(e) => setTplBody(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => createTemplateMutation.mutate()}
              disabled={createTemplateMutation.isPending}
              className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
            >
              Add Template
            </button>
          </div>

          <div className="lg:col-span-2 space-y-3">
            {loadingTemplates ? (
              <div className="p-8 flex justify-center bg-white rounded-2xl border border-slate-200">
                <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
              </div>
            ) : (
              templates.map((t) => (
                <div
                  key={t.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex items-start justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900">{t.name}</span>
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                        {t.category}
                      </span>
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        {t.language}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{t.body_preview}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteTemplateMutation.mutate(t.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 cursor-pointer"
                    title="Delete template"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: AUTOMATIONS */}
      {activeTab === "automations" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900">
            MSG91 WhatsApp Authentication &amp; Lifecycle Automations
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                key: "auto_confirm_cod" as const,
                title: "COD Order Confirmation",
                desc: "Dispatch MSG91 WhatsApp order summary with Confirm/Cancel handling.",
                tpl: mergedConfig.msg91.wa_order_confirm_template || "order_confirm_interactive",
              },
              {
                key: "auto_ndr_outreach" as const,
                title: "NDR Delivery Reschedule",
                desc: "Automatically reach out via MSG91 WhatsApp when courier marks NDR.",
                tpl: mergedConfig.msg91.wa_ndr_template || "Not configured",
              },
              {
                key: "respect_opt_out" as const,
                title: "Enforce STOP Opt-Out Compliance",
                desc: "Exclude users who reply STOP/Unsubscribe from all marketing campaigns.",
                tpl: "Webhook-synced",
              },
            ].map((item) => {
              const enabled = mergedConfig.whatsapp_marketing[item.key];
              return (
                <div
                  key={item.key}
                  className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">{item.title}</span>
                      <button
                        type="button"
                        onClick={() => toggleAutomation(item.key)}
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[10px] font-bold cursor-pointer",
                          enabled
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        )}
                      >
                        {enabled ? "Active" : "Paused"}
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500">{item.desc}</p>
                  </div>
                  <div className="text-[11px] font-mono text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded-lg">
                    Template: {item.tpl}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: DELIVERY LOGS */}
      {activeTab === "logs" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">
              Latest 100 WhatsApp Dispatches (OTP, Order Confirm, NDR, Marketing)
            </span>
            <button
              type="button"
              onClick={() => refetchLogs()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </button>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
            {loadingLogs ? (
              <div className="p-8 flex justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
              </div>
            ) : logs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">No WhatsApp logs yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-bold">Phone</th>
                      <th className="px-4 py-3 font-bold">Purpose</th>
                      <th className="px-4 py-3 font-bold">Template</th>
                      <th className="px-4 py-3 font-bold">Provider</th>
                      <th className="px-4 py-3 font-bold">Status</th>
                      <th className="px-4 py-3 font-bold">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {logs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">
                          {log.phone}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">{log.purpose}</td>
                        <td className="px-4 py-2.5 font-mono text-slate-600">
                          {log.template_name || "—"}
                        </td>
                        <td className="px-4 py-2.5 uppercase text-[10px] font-bold text-slate-500">
                          {log.provider}
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            title={log.error_message || undefined}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                              log.status === "delivered" || log.status === "read"
                                ? "bg-emerald-50 text-emerald-700"
                                : log.status === "sent"
                                  ? "bg-sky-50 text-sky-700"
                                  : log.status === "failed"
                                    ? "bg-rose-50 text-rose-700"
                                    : "bg-slate-100 text-slate-600"
                            )}
                          >
                            {log.status === "failed" ? (
                              <XCircle className="h-3 w-3" />
                            ) : log.status === "queued" ? (
                              <Clock className="h-3 w-3" />
                            ) : (
                              <CheckCircle2 className="h-3 w-3" />
                            )}
                            {log.status}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-slate-500">
                          {new Date(log.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
