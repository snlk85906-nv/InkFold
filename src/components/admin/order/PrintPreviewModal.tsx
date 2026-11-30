import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Printer,
  ExternalLink,
  FileText,
  Tag,
  ZoomIn,
  ZoomOut,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  LayoutTemplate,
} from "lucide-react";
import type { Order } from "@/types/database";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useGstSettings } from "@/hooks/useGstSettings";
import { usePrintTemplates } from "@/hooks/usePrintTemplates";
import type { StoreInfo, TaxConfig } from "@/types/storeSettings";
import type { PrintTemplate } from "@/types/printTemplate";
import { TaxInvoiceTemplate } from "./TaxInvoiceTemplate";
import { ShippingLabelTemplate } from "./ShippingLabelTemplate";
import {
  printHtmlElement,
  openStandalonePrintWindow,
  printCustomHtmlDocument,
  openCustomStandalonePrintWindow,
  buildCustomTemplateDocument,
  PRINT_PAGE_SIZES,
  LABEL_SIZE_OPTIONS,
  INVOICE_SIZE_OPTIONS,
  type LabelPageSize,
  type InvoicePageSize,
} from "@/utils/printDocument";
import {
  buildPrintTemplateContext,
  renderPrintTemplate,
} from "@/utils/templateEngine";

export type PrintTemplateType = "invoice" | "label";

const STORAGE_INVOICE_SIZE_KEY = "netrava_print_invoice_size";
const STORAGE_LABEL_SIZE_KEY = "netrava_print_label_size";

interface PrintPreviewModalProps {
  order: Order;
  isOpen: boolean;
  onClose: () => void;
  initialTab?: PrintTemplateType;
  allowTemplateSelection?: boolean;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  order,
  isOpen,
  onClose,
  initialTab = "invoice",
  allowTemplateSelection = true,
}) => {
  const [activeTab, setActiveTab] = useState<PrintTemplateType>(initialTab);
  const [invoiceSize, setInvoiceSize] = useState<InvoicePageSize>(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem(STORAGE_INVOICE_SIZE_KEY) : null;
    return saved && INVOICE_SIZE_OPTIONS.includes(saved as InvoicePageSize)
      ? (saved as InvoicePageSize)
      : "A4";
  });
  const [labelSize, setLabelSize] = useState<LabelPageSize>(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem(STORAGE_LABEL_SIZE_KEY) : null;
    return saved && LABEL_SIZE_OPTIONS.includes(saved as LabelPageSize)
      ? (saved as LabelPageSize)
      : "4x6";
  });
  const [zoomLevel, setZoomLevel] = useState<number>(100);

  const [selectedInvoiceTemplateId, setSelectedInvoiceTemplateId] = useState<string>("system");
  const [selectedLabelTemplateId, setSelectedLabelTemplateId] = useState<string>("system");
  const [hasInitializedInvoiceTpl, setHasInitializedInvoiceTpl] = useState(false);
  const [hasInitializedLabelTpl, setHasInitializedLabelTpl] = useState(false);

  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");
  const { data: taxConfig } = useStoreSettings<TaxConfig>("tax_config");
  const { data: gstSettings } = useGstSettings();

  const { data: invoiceTemplates = [] } = usePrintTemplates("invoice", true);
  const { data: labelTemplates = [] } = usePrintTemplates("shipping_label", true);

  // Auto-select default custom template (if configured) on first load
  useEffect(() => {
    if (!hasInitializedInvoiceTpl && invoiceTemplates.length > 0) {
      const def = invoiceTemplates.find((t) => t.is_default);
      if (def) {
        setSelectedInvoiceTemplateId(def.id);
        if (INVOICE_SIZE_OPTIONS.includes(def.default_page_size as InvoicePageSize)) {
          setInvoiceSize(def.default_page_size as InvoicePageSize);
        }
      }
      setHasInitializedInvoiceTpl(true);
    }
  }, [invoiceTemplates, hasInitializedInvoiceTpl]);

  useEffect(() => {
    if (!hasInitializedLabelTpl && labelTemplates.length > 0) {
      const def = labelTemplates.find((t) => t.is_default);
      if (def) {
        setSelectedLabelTemplateId(def.id);
        if (LABEL_SIZE_OPTIONS.includes(def.default_page_size as LabelPageSize)) {
          setLabelSize(def.default_page_size as LabelPageSize);
        }
      }
      setHasInitializedLabelTpl(true);
    }
  }, [labelTemplates, hasInitializedLabelTpl]);

  const activeTemplates: PrintTemplate[] =
    activeTab === "invoice" ? invoiceTemplates : labelTemplates;
  const activeTemplateId =
    activeTab === "invoice" ? selectedInvoiceTemplateId : selectedLabelTemplateId;
  const selectedCustomTemplate: PrintTemplate | undefined =
    activeTemplateId === "system"
      ? undefined
      : activeTemplates.find((t) => t.id === activeTemplateId);

  const activeSize = activeTab === "invoice" ? invoiceSize : labelSize;
  const activeSizeSpec = PRINT_PAGE_SIZES[activeSize];

  // Keep state in sync with initialTab when opened
  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      const targetSize = initialTab === "invoice" ? invoiceSize : labelSize;
      setZoomLevel(PRINT_PAGE_SIZES[targetSize].defaultZoom);
    }
  }, [isOpen, initialTab]);

  // Handle ESC key to close modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const renderedCustom = useMemo(() => {
    if (!selectedCustomTemplate) return null;
    const context = buildPrintTemplateContext(order, storeInfo, taxConfig, gstSettings);
    const { html, css } = renderPrintTemplate(
      selectedCustomTemplate.html_content,
      selectedCustomTemplate.css_content,
      context
    );
    const title =
      activeTab === "invoice"
        ? `Tax_Invoice_${order.order_number}`
        : `Shipping_Label_${order.tracking_number || order.order_number}`;
    const srcDoc = buildCustomTemplateDocument(
      html,
      css,
      title,
      { pageSize: activeSize },
      false
    );
    return { html, css, title, srcDoc };
  }, [selectedCustomTemplate, order, storeInfo, taxConfig, gstSettings, activeTab, activeSize]);

  if (!isOpen) return null;

  const handleSelectSize = (size: InvoicePageSize | LabelPageSize) => {
    if (activeTab === "invoice") {
      setInvoiceSize(size as InvoicePageSize);
      localStorage.setItem(STORAGE_INVOICE_SIZE_KEY, size);
    } else {
      setLabelSize(size as LabelPageSize);
      localStorage.setItem(STORAGE_LABEL_SIZE_KEY, size);
    }
    setZoomLevel(PRINT_PAGE_SIZES[size].defaultZoom);
  };

  const handleSelectTemplate = (templateId: string) => {
    if (activeTab === "invoice") {
      setSelectedInvoiceTemplateId(templateId);
      const tpl = invoiceTemplates.find((t) => t.id === templateId);
      if (tpl && INVOICE_SIZE_OPTIONS.includes(tpl.default_page_size as InvoicePageSize)) {
        handleSelectSize(tpl.default_page_size as InvoicePageSize);
      }
    } else {
      setSelectedLabelTemplateId(templateId);
      const tpl = labelTemplates.find((t) => t.id === templateId);
      if (tpl && LABEL_SIZE_OPTIONS.includes(tpl.default_page_size as LabelPageSize)) {
        handleSelectSize(tpl.default_page_size as LabelPageSize);
      }
    }
  };

  const handlePrint = () => {
    if (renderedCustom) {
      printCustomHtmlDocument(
        renderedCustom.html,
        renderedCustom.css,
        renderedCustom.title,
        { pageSize: activeSize }
      );
      return;
    }

    if (activeTab === "invoice") {
      printHtmlElement(
        "tax-invoice-printable",
        `Tax_Invoice_${order.order_number}`,
        { pageSize: invoiceSize }
      );
    } else {
      printHtmlElement(
        "shipping-label-printable",
        `Shipping_Label_${order.tracking_number || order.order_number}`,
        { pageSize: labelSize }
      );
    }
  };

  const handleOpenPopout = () => {
    if (renderedCustom) {
      openCustomStandalonePrintWindow(
        renderedCustom.html,
        renderedCustom.css,
        renderedCustom.title,
        { pageSize: activeSize }
      );
      return;
    }

    if (activeTab === "invoice") {
      openStandalonePrintWindow(
        "tax-invoice-printable",
        `Tax_Invoice_${order.order_number}`,
        { pageSize: invoiceSize }
      );
    } else {
      openStandalonePrintWindow(
        "shipping-label-printable",
        `Shipping_Label_${order.tracking_number || order.order_number}`,
        { pageSize: labelSize }
      );
    }
  };

  const isPrepaid =
    order.payment_status === "paid" || order.payment_method !== "cod";

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-2 sm:p-5 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150 select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="flex flex-col h-[94vh] max-h-[920px] w-full max-w-5xl rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xl overflow-hidden text-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── 1. Top Header Bar (Light Theme) ── */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/90 bg-white px-4 sm:px-6 py-3.5 shrink-0 shadow-2xs">
          {/* Left: Branding & Order Details */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/60 shadow-2xs">
              <Printer className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-heading text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                  Document Print Center
                </h3>
                <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                  {order.order_number}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                {activeTab === "invoice"
                  ? "Standard Indian GST Tax Invoice (Rule 46 Compliant)"
                  : `Courier Shipping Consignment (${order.tracking_number || "AWB Pending"})`}
              </p>
            </div>
          </div>

          {/* Center: Segmented Document Switcher */}
          <div className="flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200/80">
            <button
              type="button"
              onClick={() => {
                setActiveTab("invoice");
                setZoomLevel(PRINT_PAGE_SIZES[invoiceSize].defaultZoom);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                activeTab === "invoice"
                  ? "bg-white text-emerald-800 shadow-xs border border-slate-200/70"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <FileText className={`h-3.5 w-3.5 ${activeTab === "invoice" ? "text-emerald-600" : "text-slate-400"}`} />
              <span>Tax Invoice</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("label");
                setZoomLevel(PRINT_PAGE_SIZES[labelSize].defaultZoom);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                activeTab === "label"
                  ? "bg-white text-blue-800 shadow-xs border border-slate-200/70"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Tag className={`h-3.5 w-3.5 ${activeTab === "label" ? "text-blue-600" : "text-slate-400"}`} />
              <span>Shipping Label</span>
            </button>
          </div>

          {/* Right: Zoom + Actions + Close */}
          <div className="flex items-center gap-2">
            {/* Zoom Controls */}
            <div className="hidden sm:flex items-center gap-1 rounded-xl bg-slate-100 border border-slate-200 px-1 py-0.5 text-xs">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(50, z - 10))}
                className="p-1 text-slate-500 hover:text-slate-800 transition cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono text-[11px] font-bold px-1.5 text-slate-700 min-w-10 text-center">
                {zoomLevel}%
              </span>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(130, z + 10))}
                className="p-1 text-slate-500 hover:text-slate-800 transition cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Print Primary Button */}
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:from-emerald-700 hover:to-teal-700 transition cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>Print {activeTab === "invoice" ? "Invoice" : "Label"}</span>
            </button>

            {/* Close Modal */}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
              title="Close (Esc)"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* ── 2. Body Workbench (Left Options + Right Preview) ── */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Control Rail (Light Theme) */}
          <div className="hidden md:flex flex-col w-72 shrink-0 border-r border-slate-200/90 bg-slate-50/70 p-4 space-y-4 overflow-y-auto">
            {/* Template Selection Card */}
            {allowTemplateSelection && (
              <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                    <LayoutTemplate className="h-3 w-3 text-emerald-600" />
                    Print Template
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400">
                    {activeTemplates.length + 1} available
                  </span>
                </div>

                <select
                  value={activeTemplateId}
                  onChange={(e) => handleSelectTemplate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-none cursor-pointer"
                >
                  <option value="system">Built-in System Default</option>
                  {activeTemplates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name} {tpl.is_default ? "★" : ""}
                    </option>
                  ))}
                </select>
                {selectedCustomTemplate?.description && (
                  <p className="text-[10px] text-slate-500 leading-snug">
                    {selectedCustomTemplate.description}
                  </p>
                )}
              </div>
            )}

            {/* Format Selection Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Printer / Paper Size
                </span>
                <span className="text-[10px] font-mono font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-1.5 py-0.5 rounded">
                  {activeSizeSpec.dimensionsText}
                </span>
              </div>

              <div className="space-y-1.5">
                {(activeTab === "label" ? LABEL_SIZE_OPTIONS : INVOICE_SIZE_OPTIONS).map((sizeKey) => {
                  const spec = PRINT_PAGE_SIZES[sizeKey];
                  const isSelected = activeSize === sizeKey;
                  return (
                    <label
                      key={sizeKey}
                      onClick={() => handleSelectSize(sizeKey)}
                      className={`flex items-start gap-2.5 rounded-xl border p-2 cursor-pointer transition ${
                        isSelected
                          ? "border-emerald-500 bg-emerald-50/60 text-emerald-950 shadow-2xs"
                          : "border-slate-200 bg-slate-50/50 text-slate-600 hover:bg-slate-100/70"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`${activeTab}_format`}
                        checked={isSelected}
                        onChange={() => handleSelectSize(sizeKey)}
                        className="mt-0.5 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {spec.label}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500 block leading-tight mt-0.5">
                          {spec.description}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Consignment Quick Details Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs space-y-2 text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Consignment Summary
              </span>

              <div className="space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">Recipient:</span>
                  <span className="font-bold text-slate-900 truncate max-w-[130px]">
                    {order.shipping_address?.full_name || "Customer"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Destination:</span>
                  <span className="font-bold text-slate-900">
                    {order.shipping_address?.city || "Destination"} (
                    {order.shipping_address?.pin_code || "PIN"})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment:</span>
                  <span
                    className={`font-bold uppercase ${
                      isPrepaid ? "text-emerald-700" : "text-amber-700"
                    }`}
                  >
                    {isPrepaid ? "Prepaid" : "COD (Collect)"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Carrier:</span>
                  <span className="font-semibold text-slate-800 truncate max-w-[130px]">
                    {order.carrier?.split("(")[0] || "Express Carrier"}
                  </span>
                </div>
              </div>
            </div>

            {/* Browser Print Tips Card */}
            <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-3 text-[11px] text-blue-900 space-y-1">
              <span className="font-bold text-blue-900 flex items-center gap-1 text-[10px] uppercase tracking-wider">
                <HelpCircle className="h-3 w-3 text-blue-600" />
                Browser Print Tips
              </span>
              <p className="leading-relaxed text-blue-800">
                To download as PDF, choose <strong>"Save as PDF"</strong> in the browser print dialog destination.
              </p>
            </div>

            {/* Popout in Separate Window CTA */}
            <button
              type="button"
              onClick={handleOpenPopout}
              className="mt-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 shadow-2xs transition cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
              <span>Open in Separate Window</span>
            </button>
          </div>

          {/* Right Document Preview Workspace (Light Slate Canvas) */}
          <div className="flex-1 bg-slate-100/90 overflow-auto p-4 sm:p-8 flex flex-col items-center">
            {/* Mobile Template & Size Selector */}
            <div className="md:hidden w-full max-w-md mb-3 space-y-2">
              {allowTemplateSelection && activeTemplates.length > 0 && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-2xs">
                  <span className="font-bold text-slate-600 shrink-0">Template:</span>
                  <select
                    value={activeTemplateId}
                    onChange={(e) => handleSelectTemplate(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-bold text-slate-900"
                  >
                    <option value="system">Built-in System Default</option>
                    {activeTemplates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-2xs">
                <span className="font-bold text-slate-600 shrink-0">Paper Size:</span>
                <select
                  value={activeSize}
                  onChange={(e) => handleSelectSize(e.target.value as InvoicePageSize | LabelPageSize)}
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-bold text-slate-900"
                >
                  {(activeTab === "label" ? LABEL_SIZE_OPTIONS : INVOICE_SIZE_OPTIONS).map((sizeKey) => (
                    <option key={sizeKey} value={sizeKey}>
                      {PRINT_PAGE_SIZES[sizeKey].label} ({PRINT_PAGE_SIZES[sizeKey].dimensionsText})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              className="transition-transform duration-200 ease-out origin-top flex justify-center w-full"
              style={{
                transform: `scale(${zoomLevel / 100})`,
                transformOrigin: "top center",
              }}
            >
              {/* Paper Sheet Shadow */}
              <div className="shadow-[0_12px_36px_rgba(0,0,0,0.12)] border border-slate-300/80 rounded-sm overflow-hidden bg-white text-black">
                {renderedCustom ? (
                  <iframe
                    title={renderedCustom.title}
                    sandbox="allow-same-origin"
                    srcDoc={renderedCustom.srcDoc}
                    style={{
                      width: activeSizeSpec.previewWidth,
                      height: activeSizeSpec.previewHeight || "280mm",
                      border: 0,
                      display: "block",
                      background: "#ffffff",
                    }}
                  />
                ) : activeTab === "invoice" ? (
                  <TaxInvoiceTemplate
                    order={order}
                    storeInfo={storeInfo}
                    taxConfig={taxConfig}
                    gstin={gstSettings?.gstin}
                    pageSize={invoiceSize}
                  />
                ) : (
                  <ShippingLabelTemplate
                    order={order}
                    storeInfo={storeInfo}
                    pageSize={labelSize}
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── 3. Bottom Helper Toolbar (Light Theme) ── */}
        <div className="flex items-center justify-between border-t border-slate-200/90 bg-white px-4 sm:px-6 py-2.5 text-xs text-slate-500 shrink-0">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span className="font-medium text-slate-600">
              {selectedCustomTemplate
                ? `${selectedCustomTemplate.name} · `
                : "System Default · "}
              {activeSizeSpec.label} ({activeSizeSpec.dimensionsText})
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setZoomLevel(100)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset Zoom (100%)</span>
            </button>
            <span className="text-slate-300">|</span>
            <button
              type="button"
              onClick={handlePrint}
              className="font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer"
            >
              Print Now →
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // Render directly at body level via React Portal to avoid layout CSS transforms
  return createPortal(modalContent, document.body);
};
