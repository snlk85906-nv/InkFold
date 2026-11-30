import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Printer,
  FileText,
  Tag,
  Plus,
  Code2,
  Trash2,
  Star,
  Copy,
  Loader2,
  Power,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  usePrintTemplates,
  useCreatePrintTemplate,
  useUpdatePrintTemplate,
  useDeletePrintTemplate,
} from "@/hooks/usePrintTemplates";
import type {
  PrintTemplate,
  PrintTemplateCategory,
} from "@/types/printTemplate";
import { PRINT_PAGE_SIZES } from "@/utils/printDocument";

export function PrintTemplatesTab() {
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] =
    useState<PrintTemplateCategory>("shipping_label");

  const { data: templates = [], isLoading } = usePrintTemplates(activeCategory);
  const createMutation = useCreatePrintTemplate();
  const updateMutation = useUpdatePrintTemplate();
  const deleteMutation = useDeletePrintTemplate();

  const handleDuplicateTemplate = async (tpl: PrintTemplate) => {
    await createMutation.mutateAsync({
      name: `${tpl.name} (Copy)`,
      description: tpl.description,
      type: tpl.type,
      html_content: tpl.html_content,
      css_content: tpl.css_content,
      default_page_size: tpl.default_page_size,
      is_default: false,
      is_active: true,
    });
  };

  return (
    <div className="space-y-6 rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-base font-bold font-heading text-slate-900 flex items-center gap-2">
            <Printer className="h-5 w-5 text-emerald-600" />
            Shipping Label &amp; Invoice Templates
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Upload custom HTML/CSS templates and choose which template to use when printing orders.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            navigate(`/admin/print-templates/new?type=${activeCategory}`)
          }
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>
            Upload / New{" "}
            {activeCategory === "shipping_label" ? "Label" : "Invoice"} Template
          </span>
        </button>
      </div>

      {/* Category Switcher */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveCategory("shipping_label")}
          className={cn(
            "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer",
            activeCategory === "shipping_label"
              ? "bg-slate-900 text-white shadow-xs"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          )}
        >
          <Tag className="h-4 w-4 text-blue-400" />
          <span>Shipping Labels</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveCategory("invoice")}
          className={cn(
            "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer",
            activeCategory === "invoice"
              ? "bg-slate-900 text-white shadow-xs"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          )}
        >
          <FileText className="h-4 w-4 text-emerald-400" />
          <span>Tax Invoices</span>
        </button>
      </div>

      {/* Built-in System Default Card */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-slate-900">
              Built-in System{" "}
              {activeCategory === "shipping_label"
                ? "Shipping Label"
                : "GST Tax Invoice"}
            </span>
            <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
              System Fallback
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Always available in the Print Center. Cannot be deleted.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            navigate(`/admin/print-templates/new?type=${activeCategory}`)
          }
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Create Custom Variant</span>
        </button>
      </div>

      {/* Custom Templates List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-10 text-xs text-slate-500 gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
          <span>Loading custom templates...</span>
        </div>
      ) : templates.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center space-y-2">
          <p className="text-sm font-bold text-slate-800">
            No custom{" "}
            {activeCategory === "shipping_label"
              ? "shipping label"
              : "invoice"}{" "}
            templates uploaded yet
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Upload your own HTML &amp; CSS layout or start from our boilerplate in the full-page Template Studio.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:border-slate-300 transition"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 truncate">
                    {tpl.name}
                  </span>
                  {tpl.is_default && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      <Star className="h-3 w-3 fill-emerald-600 text-emerald-600" />
                      Default
                    </span>
                  )}
                  <span
                    className={cn(
                      "rounded-md px-2 py-0.5 text-[10px] font-bold",
                      tpl.is_active
                        ? "bg-blue-50 text-blue-700 border border-blue-200"
                        : "bg-slate-100 text-slate-500 border border-slate-200"
                    )}
                  >
                    {tpl.is_active ? "Active" : "Inactive"}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                    {PRINT_PAGE_SIZES[tpl.default_page_size]?.label ||
                      tpl.default_page_size}
                  </span>
                </div>
                {tpl.description && (
                  <p className="text-xs text-slate-500 truncate">
                    {tpl.description}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {!tpl.is_default && (
                  <button
                    type="button"
                    onClick={() =>
                      updateMutation.mutate({ id: tpl.id, is_default: true })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    title="Set as Default"
                  >
                    <Star className="h-3.5 w-3.5 text-amber-500" />
                    <span>Set Default</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    updateMutation.mutate({
                      id: tpl.id,
                      is_active: !tpl.is_active,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  title={tpl.is_active ? "Disable" : "Enable"}
                >
                  <Power className="h-3.5 w-3.5" />
                  <span>{tpl.is_active ? "Disable" : "Enable"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicateTemplate(tpl)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  title="Duplicate"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/admin/print-templates/${tpl.id}/edit`)
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  <Code2 className="h-3.5 w-3.5" />
                  <span>Edit in Studio</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        `Delete template "${tpl.name}"? This cannot be undone.`
                      )
                    ) {
                      deleteMutation.mutate(tpl.id);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
