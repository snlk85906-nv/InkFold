import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Save,
  Upload,
  Download,
  Printer,
  ExternalLink,
  Code2,
  Columns2,
  Eye,
  ZoomIn,
  ZoomOut,
  Sparkles,
  PanelLeftClose,
  PanelLeftOpen,
  SlidersHorizontal,
  Check,
  Loader2,
  Tag,
  FileText,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import {
  usePrintTemplate,
  useCreatePrintTemplate,
  useUpdatePrintTemplate,
} from "@/hooks/usePrintTemplates";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useGstSettings } from "@/hooks/useGstSettings";
import type { StoreInfo, TaxConfig } from "@/types/storeSettings";
import type { Order } from "@/types/database";
import type { PrintTemplateCategory } from "@/types/printTemplate";
import {
  PRINT_PAGE_SIZES,
  LABEL_SIZE_OPTIONS,
  INVOICE_SIZE_OPTIONS,
  buildCustomTemplateDocument,
  printCustomHtmlDocument,
  openCustomStandalonePrintWindow,
  type InvoicePageSize,
  type LabelPageSize,
} from "@/utils/printDocument";
import {
  escapeHtml,
  sanitizePrintTemplateCss,
  sanitizePrintTemplateHtml,
} from "@/utils/sanitize";
import {
  buildPrintTemplateContext,
  renderPrintTemplate,
  splitCombinedHtmlUpload,
  TEMPLATE_VARIABLES_REFERENCE,
} from "@/utils/templateEngine";
import {
  STARTER_SHIPPING_LABEL_HTML,
  STARTER_SHIPPING_LABEL_CSS,
  STARTER_TAX_INVOICE_HTML,
  STARTER_TAX_INVOICE_CSS,
} from "@/config/defaultPrintTemplates";

const SAMPLE_PREPAID_ORDER: Order & { order_items: any[] } = {
  id: "sample-prepaid",
  user_id: null,
  order_number: "ORD-2026-1042",
  email: "aarav.sharma@example.com",
  phone: "+91 98765 43210",
  status: "processing",
  payment_status: "paid",
  payment_method: "razorpay",
  payment_id: "pay_Sample123",
  subtotal: 2499,
  discount_amount: 200,
  shipping_amount: 0,
  tax_amount: 350.69,
  total: 2299,
  currency: "INR",
  coupon_code: "WELCOME200",
  shipping_address: {
    full_name: "Aarav Sharma",
    phone: "+91 98765 43210",
    address_line_1: "Flat 402, Emerald Residency, MG Road",
    address_line_2: "Near Indiranagar Metro",
    city: "Bengaluru",
    state: "Karnataka",
    pin_code: "560038",
    country: "India",
  },
  billing_address: null,
  tracking_number: "SR898004652",
  tracking_url: null,
  carrier: "Delhivery Express (via Shiprocket)",
  notes: "Deliver between 10 AM - 6 PM",
  shopify_order_id: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  order_items: [
    {
      id: "item-1",
      product_name: "Cervical Pro Ergonomic Pillow",
      variant_name: "Standard / Charcoal Grey",
      sku: "CP-PIL-01",
      quantity: 1,
      unit_price: 2299,
      total_price: 2299,
    },
  ],
};

const SAMPLE_COD_ORDER: Order & { order_items: any[] } = {
  ...SAMPLE_PREPAID_ORDER,
  id: "sample-cod",
  order_number: "ORD-2026-1088",
  payment_status: "pending",
  payment_method: "cod",
  tracking_number: "BD774920114",
  carrier: "BlueDart Surface",
  shipping_address: {
    full_name: "Priya Nair",
    phone: "+91 98201 55432",
    address_line_1: "14B Sea Breeze Apartments, Bandra West",
    address_line_2: "",
    city: "Mumbai",
    state: "Maharashtra",
    pin_code: "400050",
    country: "India",
  },
  order_items: [
    {
      id: "item-1",
      product_name: "Cervical Pro Ergonomic Pillow",
      variant_name: "Queen / Ivory",
      sku: "CP-PIL-02",
      quantity: 2,
      unit_price: 1149.5,
      total_price: 2299,
    },
  ],
};

interface CodePaneProps {
  label: string;
  accentClass: string;
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
}

const LineNumberedEditor: React.FC<CodePaneProps> = ({
  label,
  accentClass,
  value,
  onChange,
  placeholder,
  textareaRef,
}) => {
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const localRef = useRef<HTMLTextAreaElement | null>(null);
  const ref = textareaRef || localRef;

  const lineCount = useMemo(() => Math.max(1, value.split("\n").length), [value]);

  const handleScroll = () => {
    if (gutterRef.current && ref.current) {
      gutterRef.current.scrollTop = ref.current.scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = value.substring(0, start) + "  " + value.substring(end);
      onChange(next);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900 border-b border-slate-800 shrink-0">
        <span className={cn("text-[11px] font-bold uppercase tracking-wider", accentClass)}>
          {label}
        </span>
        <span className="text-[10px] font-mono text-slate-500">
          {lineCount} lines · Tab = 2 spaces
        </span>
      </div>
      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-10 shrink-0 select-none overflow-hidden bg-slate-900/70 border-r border-slate-800/80 py-3 text-right pr-2 font-mono text-[11px] leading-[1.6] text-slate-600"
        >
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <textarea
          ref={ref}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          placeholder={placeholder}
          className="flex-1 h-full w-full resize-none bg-transparent p-3 font-mono text-xs leading-[1.6] text-slate-100 focus:outline-none overflow-auto"
        />
      </div>
    </div>
  );
};

export default function AdminPrintTemplateEditor() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const initialType: PrintTemplateCategory =
    searchParams.get("type") === "invoice" ? "invoice" : "shipping_label";

  const { data: existingTemplate, isLoading: isLoadingTemplate } =
    usePrintTemplate(id);
  const createMutation = useCreatePrintTemplate();
  const updateMutation = useUpdatePrintTemplate();

  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");
  const { data: taxConfig } = useStoreSettings<TaxConfig>("tax_config");
  const { data: gstSettings } = useGstSettings();

  // Optional latest real order from Supabase for realistic testing
  const { data: latestRealOrder } = useQuery({
    queryKey: ["print-editor", "latest-order"],
    queryFn: async () => {
      const { data } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return (data as unknown as Order & { order_items: any[] }) || null;
    },
    staleTime: 5 * 60 * 1000,
  });

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<PrintTemplateCategory>(initialType);
  const [htmlContent, setHtmlContent] = useState(() =>
    initialType === "invoice" ? STARTER_TAX_INVOICE_HTML : STARTER_SHIPPING_LABEL_HTML
  );
  const [cssContent, setCssContent] = useState(() =>
    initialType === "invoice" ? STARTER_TAX_INVOICE_CSS : STARTER_SHIPPING_LABEL_CSS
  );
  const [defaultPageSize, setDefaultPageSize] = useState<
    InvoicePageSize | LabelPageSize
  >(initialType === "invoice" ? "A4" : "4x6");
  const [isDefault, setIsDefault] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [hydratedId, setHydratedId] = useState<string | null>(null);

  // Studio UI state
  const [editorMode, setEditorMode] = useState<"html" | "css" | "split">("split");
  const [showVariables, setShowVariables] = useState(true);
  const [showMetaPopover, setShowMetaPopover] = useState(false);
  const [previewSource, setPreviewSource] = useState<"prepaid" | "cod" | "real">("prepaid");
  const [zoom, setZoom] = useState<number>(
    PRINT_PAGE_SIZES[initialType === "invoice" ? "A4" : "4x6"].defaultZoom
  );
  const [insertedToken, setInsertedToken] = useState<string | null>(null);

  const htmlTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const htmlFileInputRef = useRef<HTMLInputElement | null>(null);
  const cssFileInputRef = useRef<HTMLInputElement | null>(null);

  // Hydrate when editing an existing template
  useEffect(() => {
    if (existingTemplate && existingTemplate.id !== hydratedId) {
      setName(existingTemplate.name);
      setDescription(existingTemplate.description || "");
      setType(existingTemplate.type);
      setHtmlContent(existingTemplate.html_content);
      setCssContent(existingTemplate.css_content);
      setDefaultPageSize(existingTemplate.default_page_size);
      setIsDefault(existingTemplate.is_default);
      setIsActive(existingTemplate.is_active);
      setZoom(
        PRINT_PAGE_SIZES[existingTemplate.default_page_size]?.defaultZoom || 90
      );
      setHydratedId(existingTemplate.id);
    }
  }, [existingTemplate, hydratedId]);

  const sizeOptions =
    type === "shipping_label" ? LABEL_SIZE_OPTIONS : INVOICE_SIZE_OPTIONS;
  const activeSizeSpec = PRINT_PAGE_SIZES[defaultPageSize] || PRINT_PAGE_SIZES.A4;

  const previewOrder = useMemo(() => {
    if (previewSource === "real" && latestRealOrder) return latestRealOrder;
    if (previewSource === "cod") return SAMPLE_COD_ORDER;
    return SAMPLE_PREPAID_ORDER;
  }, [previewSource, latestRealOrder]);

  const renderedPreview = useMemo(() => {
    const ctx = buildPrintTemplateContext(
      previewOrder,
      storeInfo,
      taxConfig,
      gstSettings
    );
    const { html, css } = renderPrintTemplate(htmlContent, cssContent, ctx);
    const srcDoc = buildCustomTemplateDocument(
      html,
      css,
      name || "Template Preview",
      { pageSize: defaultPageSize },
      false
    );
    return { html, css, srcDoc };
  }, [
    previewOrder,
    storeInfo,
    taxConfig,
    gstSettings,
    htmlContent,
    cssContent,
    name,
    defaultPageSize,
  ]);

  const handleSwitchType = (nextType: PrintTemplateCategory) => {
    if (isEditMode) return;
    setType(nextType);
    const nextSize = nextType === "invoice" ? "A4" : "4x6";
    setDefaultPageSize(nextSize);
    setZoom(PRINT_PAGE_SIZES[nextSize].defaultZoom);
    setHtmlContent(
      nextType === "invoice"
        ? STARTER_TAX_INVOICE_HTML
        : STARTER_SHIPPING_LABEL_HTML
    );
    setCssContent(
      nextType === "invoice"
        ? STARTER_TAX_INVOICE_CSS
        : STARTER_SHIPPING_LABEL_CSS
    );
  };

  const handleInsertVariable = (token: string) => {
    navigator.clipboard.writeText(token);
    setInsertedToken(token);
    setTimeout(() => setInsertedToken(null), 1200);

    const el = htmlTextareaRef.current;
    if (el && editorMode !== "css") {
      const start = el.selectionStart ?? htmlContent.length;
      const end = el.selectionEnd ?? htmlContent.length;
      const updated =
        htmlContent.substring(0, start) + token + htmlContent.substring(end);
      setHtmlContent(updated);
      requestAnimationFrame(() => {
        el.focus();
        el.selectionStart = el.selectionEnd = start + token.length;
      });
      toast.success(`Inserted & copied ${token}`);
    } else {
      toast.success(`Copied ${token}`);
    }
  };

  const handleHtmlFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/\.html?$/i.test(file.name) || file.size > 512 * 1024) {
      toast.error("Please select a valid .html/.htm file under 512KB");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || "");
      const { html, css } = splitCombinedHtmlUpload(content);
      if (!name.trim()) {
        setName(file.name.replace(/\.html?$/i, ""));
      }
      setHtmlContent(sanitizePrintTemplateHtml(html));
      if (css) setCssContent(sanitizePrintTemplateCss(css));
      toast.success(
        css
          ? "Uploaded & sanitized HTML and extracted <style> into CSS pane"
          : "Uploaded & sanitized HTML file"
      );
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleCssFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/\.css$/i.test(file.name) || file.size > 512 * 1024) {
      toast.error("Please select a valid .css file under 512KB");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setCssContent(sanitizePrintTemplateCss(String(reader.result || "")));
      toast.success("Uploaded & sanitized CSS stylesheet");
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleExportHtml = () => {
    const safeCss = sanitizePrintTemplateCss(cssContent);
    const safeHtml = sanitizePrintTemplateHtml(htmlContent);
    const combined = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(name || "Print Template")}</title>
<style>
${safeCss}
</style>
</head>
<body>
${safeHtml}
</body>
</html>`;
    const blob = new Blob([combined], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(name || "template").toLowerCase().replace(/\s+/g, "-")}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("Please enter a template name");
      return;
    }
    if (!htmlContent.trim()) {
      toast.error("HTML content cannot be empty");
      return;
    }

    if (isEditMode && id) {
      await updateMutation.mutateAsync({
        id,
        name: name.trim(),
        description: description.trim(),
        type,
        html_content: htmlContent,
        css_content: cssContent,
        default_page_size: defaultPageSize,
        is_default: isDefault,
        is_active: isActive,
      });
    } else {
      const created = await createMutation.mutateAsync({
        name: name.trim(),
        description: description.trim(),
        type,
        html_content: htmlContent,
        css_content: cssContent,
        default_page_size: defaultPageSize,
        is_default: isDefault,
        is_active: isActive,
      });
      navigate(`/admin/print-templates/${created.id}/edit`, { replace: true });
    }
  };

  const groupedVariables = useMemo(() => {
    const groups: Record<string, typeof TEMPLATE_VARIABLES_REFERENCE> = {};
    for (const item of TEMPLATE_VARIABLES_REFERENCE) {
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
    }
    return groups;
  }, []);

  if (isEditMode && isLoadingTemplate) {
    return (
      <div className="flex h-[70vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="text-xs font-medium text-slate-500">
          Loading Print Template Studio...
        </p>
      </div>
    );
  }

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="flex flex-col h-[calc(100vh-5.5rem)] min-h-[640px] -m-2 sm:-m-3 rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
      {/* ── 1. Top Studio Toolbar ── */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5 shrink-0">
        {/* Left: Back + Name + Type + Size */}
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => navigate("/admin/print-templates")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Templates</span>
          </button>

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              type === "shipping_label"
                ? "Untitled Shipping Label..."
                : "Untitled Tax Invoice..."
            }
            className="w-48 sm:w-64 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-bold text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none"
          />

          {/* Type Selector (Editable on New, Badge on Edit) */}
          {!isEditMode ? (
            <div className="flex items-center rounded-xl bg-slate-100 p-0.5 border border-slate-200">
              <button
                type="button"
                onClick={() => handleSwitchType("shipping_label")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer",
                  type === "shipping_label"
                    ? "bg-white text-blue-700 shadow-2xs"
                    : "text-slate-600"
                )}
              >
                <Tag className="h-3 w-3" />
                <span>Label</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchType("invoice")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer",
                  type === "invoice"
                    ? "bg-white text-emerald-700 shadow-2xs"
                    : "text-slate-600"
                )}
              >
                <FileText className="h-3 w-3" />
                <span>Invoice</span>
              </button>
            </div>
          ) : (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold border",
                type === "shipping_label"
                  ? "bg-blue-50 text-blue-700 border-blue-200"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200"
              )}
            >
              {type === "shipping_label" ? (
                <Tag className="h-3 w-3" />
              ) : (
                <FileText className="h-3 w-3" />
              )}
              <span>
                {type === "shipping_label" ? "Shipping Label" : "Tax Invoice"}
              </span>
            </span>
          )}

          {/* Paper Size Selector */}
          <select
            value={defaultPageSize}
            onChange={(e) => {
              const nextSize = e.target.value as InvoicePageSize | LabelPageSize;
              setDefaultPageSize(nextSize);
              setZoom(PRINT_PAGE_SIZES[nextSize].defaultZoom);
            }}
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none cursor-pointer"
          >
            {sizeOptions.map((sz) => (
              <option key={sz} value={sz}>
                {PRINT_PAGE_SIZES[sz].label}
              </option>
            ))}
          </select>
        </div>

        {/* Right: Uploads, Toggles, Save */}
        <div className="flex flex-wrap items-center gap-1.5 relative">
          <input
            ref={htmlFileInputRef}
            type="file"
            accept=".html,.htm,text/html"
            className="hidden"
            onChange={handleHtmlFileUpload}
          />
          <input
            ref={cssFileInputRef}
            type="file"
            accept=".css,text/css"
            className="hidden"
            onChange={handleCssFileUpload}
          />

          <button
            type="button"
            onClick={() => setIsDefault((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer transition",
              isDefault
                ? "border-amber-300 bg-amber-50 text-amber-800"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            )}
            title="Set as default template for this document type"
          >
            <Star
              className={cn(
                "h-3.5 w-3.5",
                isDefault ? "fill-amber-500 text-amber-500" : "text-slate-400"
              )}
            />
            <span>Default</span>
          </button>

          <button
            type="button"
            onClick={() => htmlFileInputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-emerald-600" />
            <span>.HTML</span>
          </button>

          <button
            type="button"
            onClick={() => cssFileInputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-blue-600" />
            <span>.CSS</span>
          </button>

          <button
            type="button"
            onClick={handleExportHtml}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            title="Download standalone HTML file"
          >
            <Download className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setShowMetaPopover((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold cursor-pointer",
              showMetaPopover
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            )}
            title="Template Settings & Boilerplate"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() =>
              printCustomHtmlDocument(
                renderedPreview.html,
                renderedPreview.css,
                name || "Template Test Print",
                { pageSize: defaultPageSize }
              )
            }
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            title="Test Print"
          >
            <Printer className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Test Print</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>{isEditMode ? "Update" : "Save Template"}</span>
          </button>

          {/* Settings Popover */}
          {showMetaPopover && (
            <div className="absolute right-0 top-11 z-30 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl space-y-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Description / Notes
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Notes for warehouse or billing team"
                  className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span>Active (selectable in Print Center)</span>
              </label>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setHtmlContent(
                      type === "invoice"
                        ? STARTER_TAX_INVOICE_HTML
                        : STARTER_SHIPPING_LABEL_HTML
                    );
                    setCssContent(
                      type === "invoice"
                        ? STARTER_TAX_INVOICE_CSS
                        : STARTER_SHIPPING_LABEL_CSS
                    );
                    setShowMetaPopover(false);
                    toast.success("Loaded starter boilerplate");
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Reset to Starter Boilerplate</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowMetaPopover(false)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* ── 2. 3-Pane Studio Body ── */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Pane 1: Collapsible Variables Sidebar */}
        {showVariables && (
          <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-slate-200 bg-slate-50/70 overflow-hidden">
            <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200 bg-white">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                Variables (Click to Insert)
              </span>
              <button
                type="button"
                onClick={() => setShowVariables(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                title="Collapse Variables"
              >
                <PanelLeftClose className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
              {Object.entries(groupedVariables).map(([category, items]) => (
                <div key={category} className="space-y-1">
                  <div className="px-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {category}
                  </div>
                  <div className="space-y-1">
                    {items.map((v) => (
                      <button
                        key={v.token}
                        type="button"
                        onClick={() => handleInsertVariable(v.token)}
                        className="w-full text-left rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 hover:border-emerald-400 hover:bg-emerald-50/30 transition cursor-pointer group"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-semibold text-slate-800 truncate">
                            {v.label}
                          </span>
                          {insertedToken === v.token && (
                            <Check className="h-3 w-3 text-emerald-600 shrink-0" />
                          )}
                        </div>
                        <code className="block text-[10px] font-mono text-emerald-700 truncate">
                          {v.token}
                        </code>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </aside>
        )}

        {/* Pane 2: Code Editor */}
        <section className="flex-1 flex flex-col min-w-0 border-r border-slate-200 bg-slate-950">
          {/* Editor Mode Bar */}
          <div className="flex items-center justify-between px-3 py-2 bg-slate-900 border-b border-slate-800 shrink-0">
            <div className="flex items-center gap-1.5">
              {!showVariables && (
                <button
                  type="button"
                  onClick={() => setShowVariables(true)}
                  className="hidden lg:inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2 py-1 text-[11px] font-semibold text-slate-300 hover:text-white mr-1 cursor-pointer"
                  title="Show Variables"
                >
                  <PanelLeftOpen className="h-3.5 w-3.5" />
                  <span>Vars</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setEditorMode("html")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer",
                  editorMode === "html"
                    ? "bg-emerald-600 text-white"
                    : "text-slate-400 hover:text-white"
                )}
              >
                <Code2 className="h-3.5 w-3.5" />
                <span>HTML</span>
              </button>
              <button
                type="button"
                onClick={() => setEditorMode("css")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer",
                  editorMode === "css"
                    ? "bg-blue-600 text-white"
                    : "text-slate-400 hover:text-white"
                )}
              >
                <Code2 className="h-3.5 w-3.5" />
                <span>CSS</span>
              </button>
              <button
                type="button"
                onClick={() => setEditorMode("split")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer",
                  editorMode === "split"
                    ? "bg-slate-700 text-white"
                    : "text-slate-400 hover:text-white"
                )}
              >
                <Columns2 className="h-3.5 w-3.5" />
                <span>Split</span>
              </button>
            </div>
            <span className="text-[10px] font-mono text-slate-400 hidden sm:inline">
              HTML + CSS Isolated Engine
            </span>
          </div>

          {/* Code Areas */}
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            {editorMode === "split" ? (
              <>
                <div className="flex-1 min-h-0 border-b border-slate-800">
                  <LineNumberedEditor
                    label="HTML Template"
                    accentClass="text-emerald-400"
                    value={htmlContent}
                    onChange={setHtmlContent}
                    placeholder="<div>{{order.order_number}}</div>"
                    textareaRef={htmlTextareaRef}
                  />
                </div>
                <div className="h-[42%] min-h-0">
                  <LineNumberedEditor
                    label="CSS Stylesheet"
                    accentClass="text-blue-400"
                    value={cssContent}
                    onChange={setCssContent}
                    placeholder=".label-sheet { width: 4in; }"
                  />
                </div>
              </>
            ) : editorMode === "html" ? (
              <LineNumberedEditor
                label="HTML Template"
                accentClass="text-emerald-400"
                value={htmlContent}
                onChange={setHtmlContent}
                placeholder="<div>{{order.order_number}}</div>"
                textareaRef={htmlTextareaRef}
              />
            ) : (
              <LineNumberedEditor
                label="CSS Stylesheet"
                accentClass="text-blue-400"
                value={cssContent}
                onChange={setCssContent}
                placeholder=".label-sheet { width: 4in; }"
              />
            )}
          </div>
        </section>

        {/* Pane 3: Live Paper Preview Canvas */}
        <section className="flex-1 flex flex-col min-w-0 bg-slate-100/90 overflow-hidden">
          {/* Preview Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2 shrink-0">
            <div className="flex items-center gap-2">
              <Eye className="h-3.5 w-3.5 text-emerald-600" />
              <select
                value={previewSource}
                onChange={(e) =>
                  setPreviewSource(e.target.value as "prepaid" | "cod" | "real")
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-700 cursor-pointer"
              >
                <option value="prepaid">Sample: Prepaid Order</option>
                <option value="cod">Sample: COD Order</option>
                {latestRealOrder && (
                  <option value="real">
                    Latest Order: #{latestRealOrder.order_number}
                  </option>
                )}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-0.5 rounded-lg bg-slate-100 border border-slate-200 px-1 py-0.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(50, z - 10))}
                  className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                  title="Zoom Out"
                >
                  <ZoomOut className="h-3 w-3" />
                </button>
                <span className="font-mono text-[10px] font-bold px-1 text-slate-700 min-w-9 text-center">
                  {zoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(130, z + 10))}
                  className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                  title="Zoom In"
                >
                  <ZoomIn className="h-3 w-3" />
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  openCustomStandalonePrintWindow(
                    renderedPreview.html,
                    renderedPreview.css,
                    name || "Template Preview",
                    { pageSize: defaultPageSize }
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                title="Open Preview in Separate Browser Window"
              >
                <ExternalLink className="h-3 w-3" />
                <span className="hidden xl:inline">Popout</span>
              </button>
            </div>
          </div>

          {/* Scaled Paper Sheet */}
          <div className="flex-1 overflow-auto p-6 flex justify-center items-start">
            <div
              className="transition-transform duration-150 ease-out origin-top"
              style={{ transform: `scale(${zoom / 100})` }}
            >
              <div className="shadow-[0_12px_36px_rgba(0,0,0,0.14)] border border-slate-300/80 bg-white">
                <iframe
                  title="Print Template Live Preview"
                  sandbox="allow-same-origin"
                  srcDoc={renderedPreview.srcDoc}
                  style={{
                    width: activeSizeSpec.previewWidth,
                    height: activeSizeSpec.previewHeight || "280mm",
                    border: 0,
                    display: "block",
                    background: "#ffffff",
                  }}
                />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
