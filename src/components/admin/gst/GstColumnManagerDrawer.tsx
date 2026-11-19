import React, { useState } from "react";
import {
  X,
  SlidersHorizontal,
  RotateCcw,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Pin,
  PinOff,
  Sparkles,
  Search,
  Check,
  Calculator,
  HelpCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { GridColumn } from "@/pages/admin/AdminGstRegister";
import {
  type CustomFormulaColumn,
  FORMULA_PRESETS,
  evaluateFormula,
  formatFormulaValue,
} from "@/lib/gst/gstFormula";

export interface GstColumnManagerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  columns: GridColumn[];
  customColumns: CustomFormulaColumn[];
  onSaveColumns: (columns: GridColumn[]) => void;
  onSaveCustomColumns: (customCols: CustomFormulaColumn[]) => void;
  onResetDefaults: () => void;
}

export function GstColumnManagerDrawer({
  isOpen,
  onClose,
  columns,
  customColumns,
  onSaveColumns,
  onSaveCustomColumns,
  onResetDefaults,
}: GstColumnManagerDrawerProps) {
  const [search, setSearch] = useState("");
  const [isFormulaBuilderOpen, setIsFormulaBuilderOpen] = useState(false);

  // Formula Builder State
  const [formulaName, setFormulaName] = useState("");
  const [colA, setColA] = useState("total_tax");
  const [operator, setOperator] = useState<"+" | "-" | "*" | "/">("/");
  const [useConstant, setUseConstant] = useState(false);
  const [colB, setColB] = useState("taxable_value");
  const [constantVal, setConstantVal] = useState("100");
  const [chainMultiply100, setChainMultiply100] = useState(true);
  const [wrapFunction, setWrapFunction] = useState<"none" | "round2" | "abs">("none");
  const [formulaFormat, setFormulaFormat] = useState<"currency" | "number" | "percentage" | "text">("percentage");

  if (!isOpen) return null;

  // Reorder column helper
  const moveColumn = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= columns.length) return;

    const copy = [...columns];
    const item = copy[index];
    copy.splice(index, 1);
    copy.splice(targetIndex, 0, item);
    onSaveColumns(copy);
  };

  // Toggle Visibility helper
  const toggleVisibility = (colId: string, currentVisible: boolean) => {
    if (colId === "invoice_number") return; // cannot hide primary key
    const updated = columns.map((c) => (c.id === colId ? { ...c, visible: !currentVisible } : c));
    onSaveColumns(updated);
  };

  // Toggle Pinning helper
  const togglePin = (colId: string, currentPin?: "left" | "right") => {
    const nextPin: "left" | "right" | undefined =
      currentPin === "left" ? undefined : "left";
    const updated = columns.map((c) => (c.id === colId ? { ...c, pinned: nextPin } : c));
    onSaveColumns(updated);
  };

  // Format Override helper
  const updateColumnFormat = (colId: string, format?: string) => {
    const updated = columns.map((c) =>
      c.id === colId ? { ...c, formatOverride: format } : c
    );
    onSaveColumns(updated);
  };

  // Build the formula expression string from UI state
  const computeExpressionString = (): string => {
    const secondPart = useConstant ? constantVal.trim() || "0" : colB;
    let base = `${colA} ${operator} ${secondPart}`;
    if (chainMultiply100) {
      base = `(${base}) * 100`;
    }
    if (wrapFunction === "round2") {
      return `ROUND(${base}, 2)`;
    }
    if (wrapFunction === "abs") {
      return `ABS(${base})`;
    }
    return base;
  };

  const handleApplyPreset = (preset: (typeof FORMULA_PRESETS)[0]) => {
    setFormulaName(preset.name);
    setFormulaFormat(preset.format);
    if (preset.name === "Effective Tax %") {
      setColA("total_tax");
      setOperator("/");
      setUseConstant(false);
      setColB("taxable_value");
      setChainMultiply100(true);
      setWrapFunction("round2");
    } else if (preset.name === "Taxable + Tax check") {
      setColA("taxable_value");
      setOperator("+");
      setUseConstant(false);
      setColB("total_tax");
      setChainMultiply100(false);
      setWrapFunction("none");
    } else if (preset.name === "Avg Item Value") {
      setColA("taxable_value");
      setOperator("/");
      setUseConstant(false);
      setColB("total_qty");
      setChainMultiply100(false);
      setWrapFunction("round2");
    }
  };

  const handleAddComputedColumn = () => {
    if (!formulaName.trim()) return;
    const expr = computeExpressionString();
    const newColId = `calc_${formulaName.toLowerCase().replace(/[^a-z0-9]/g, "_")}_${Date.now().toString(36)}`;

    const newCustomCol: CustomFormulaColumn = {
      id: newColId,
      name: formulaName.trim(),
      type: "formula",
      expr,
      format: formulaFormat,
      width: 140,
      minWidth: 110,
      visible: true,
      align: formulaFormat === "text" ? "left" : "right",
      isNumeric: formulaFormat !== "text",
    };

    onSaveCustomColumns([...customColumns, newCustomCol]);

    // Also add to active columns order list
    const newGridCol: GridColumn = {
      id: newColId,
      label: formulaName.trim(),
      width: 140,
      minWidth: 110,
      visible: true,
      align: formulaFormat === "text" ? "left" : "right",
      isNumeric: formulaFormat !== "text",
    };
    onSaveColumns([...columns, newGridCol]);

    // Reset formula modal form
    setFormulaName("");
    setIsFormulaBuilderOpen(false);
  };

  const handleDeleteCustomColumn = (colId: string) => {
    onSaveCustomColumns(customColumns.filter((c) => c.id !== colId));
    onSaveColumns(columns.filter((c) => c.id !== colId));
  };

  // Filter columns by search keyword
  const filteredColumns = columns.filter((col) =>
    col.label.toLowerCase().includes(search.toLowerCase())
  );

  const visibleCount = columns.filter((c) => c.visible).length;

  // Numeric column candidates for formula builder
  const numericColumnCandidates = columns.filter(
    (c) => c.isNumeric || ["taxable_value", "total_tax", "invoice_total", "total_qty", "cgst_amount", "sgst_amount", "igst_amount", "cess_amount"].includes(c.id)
  );

  // Sample data row for live formula test preview
  const sampleRow = {
    taxable_value: 1000,
    total_tax: 180,
    cgst_amount: 90,
    sgst_amount: 90,
    igst_amount: 0,
    invoice_total: 1180,
    total_qty: 2,
  };
  const currentPreviewExpr = computeExpressionString();
  const previewResult = evaluateFormula(currentPreviewExpr, sampleRow);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-white h-full shadow-2xl flex flex-col z-50 animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 shrink-0 bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
              <SlidersHorizontal className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Column Manager</h3>
              <p className="text-[11px] text-slate-500">
                {visibleCount} of {columns.length} columns visible in active register
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Action Bar: Search, Add Formula, Reset */}
        <div className="p-4 border-b border-slate-100 space-y-3 shrink-0">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search columns..."
                className="w-full rounded-xl border border-slate-200 pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            <button
              type="button"
              onClick={onResetDefaults}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer shrink-0"
              title="Reset columns to system defaults"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setIsFormulaBuilderOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
            >
              <Calculator className="h-3.5 w-3.5" />
              <span>{isFormulaBuilderOpen ? "Close Formula Builder" : "Add Computed Column (+)"}</span>
            </button>

            <span className="text-[11px] text-slate-400">
              Drag / use arrows to reorder
            </span>
          </div>
        </div>

        {/* ── FORMULA BUILDER SUB-PANEL ── */}
        {isFormulaBuilderOpen && (
          <div className="p-4 bg-emerald-50/50 border-b border-emerald-200/80 space-y-3 animate-in fade-in duration-150 shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                <span>Custom Formula Column Builder</span>
              </div>
            </div>

            {/* Presets Quick Picker */}
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Presets (GST-PRD.md F4)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {FORMULA_PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => handleApplyPreset(p)}
                    className="rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Column Name */}
            <div>
              <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                Column Name
              </label>
              <input
                type="text"
                value={formulaName}
                onChange={(e) => setFormulaName(e.target.value)}
                placeholder="e.g. Effective Tax %"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            {/* Formula Operation Builder */}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">Col A</label>
                <select
                  value={colA}
                  onChange={(e) => setColA(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium"
                >
                  {numericColumnCandidates.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">Operator</label>
                <select
                  value={operator}
                  onChange={(e) => setOperator(e.target.value as any)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs font-bold text-center"
                >
                  <option value="+">+</option>
                  <option value="-">-</option>
                  <option value="*">×</option>
                  <option value="/">÷</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-0.5">
                  <label className="text-[10px] font-semibold text-slate-500">Col B / Val</label>
                  <button
                    type="button"
                    onClick={() => setUseConstant((prev) => !prev)}
                    className="text-[9px] text-emerald-700 font-bold hover:underline"
                  >
                    {useConstant ? "Pick Col" : "Constant"}
                  </button>
                </div>
                {useConstant ? (
                  <input
                    type="number"
                    value={constantVal}
                    onChange={(e) => setConstantVal(e.target.value)}
                    placeholder="100"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px]"
                  />
                ) : (
                  <select
                    value={colB}
                    onChange={(e) => setColB(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium"
                  >
                    {numericColumnCandidates.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {/* Options: Multiply by 100, Functions, Format */}
            <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px]">
              <label className="flex items-center gap-1.5 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={chainMultiply100}
                  onChange={(e) => setChainMultiply100(e.target.checked)}
                  className="rounded text-emerald-600"
                />
                <span>× 100</span>
              </label>

              <div className="flex items-center gap-1">
                <span className="text-slate-500">Func:</span>
                <select
                  value={wrapFunction}
                  onChange={(e) => setWrapFunction(e.target.value as any)}
                  className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px]"
                >
                  <option value="none">None</option>
                  <option value="round2">ROUND(x, 2)</option>
                  <option value="abs">ABS(x)</option>
                </select>
              </div>

              <div className="flex items-center gap-1">
                <span className="text-slate-500">Format:</span>
                <select
                  value={formulaFormat}
                  onChange={(e) => setFormulaFormat(e.target.value as any)}
                  className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px]"
                >
                  <option value="currency">Currency (₹)</option>
                  <option value="percentage">Percentage (%)</option>
                  <option value="number">Number</option>
                  <option value="text">Text</option>
                </select>
              </div>
            </div>

            {/* Live Expression Preview Box */}
            <div className="rounded-lg bg-white p-2 border border-emerald-200 text-xs font-mono text-slate-700 flex items-center justify-between">
              <span className="truncate mr-2 text-[11px] text-slate-500">
                Formula: <strong className="text-emerald-800">{currentPreviewExpr}</strong>
              </span>
              <span className="shrink-0 font-bold text-emerald-700">
                Test: {formatFormulaValue(previewResult, formulaFormat)}
              </span>
            </div>

            {/* Add Button */}
            <button
              type="button"
              disabled={!formulaName.trim()}
              onClick={handleAddComputedColumn}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-40 transition cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Add Column to Grid</span>
            </button>
          </div>
        )}

        {/* ── COLUMNS REORDER & TOGGLE LIST ── */}
        <div className="flex-1 overflow-y-auto px-4 py-2 divide-y divide-slate-100">
          {filteredColumns.map((col, idx) => {
            const isCustom = col.id.startsWith("calc_");
            const isPinned = col.pinned === "left";

            return (
              <div
                key={col.id}
                className={cn(
                  "flex items-center justify-between py-2 gap-2 text-xs transition-colors",
                  col.visible ? "text-slate-800" : "text-slate-400 opacity-60"
                )}
              >
                {/* Left: Reorder Up/Down + Checkbox + Label */}
                <div className="flex items-center gap-2 min-w-0">
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveColumn(idx, "up")}
                      className="p-0.5 text-slate-400 hover:text-slate-800 disabled:opacity-20 cursor-pointer"
                      title="Move column left/up"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === columns.length - 1}
                      onClick={() => moveColumn(idx, "down")}
                      className="p-0.5 text-slate-400 hover:text-slate-800 disabled:opacity-20 cursor-pointer"
                      title="Move column right/down"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>

                  <input
                    type="checkbox"
                    checked={col.visible}
                    disabled={col.id === "invoice_number"}
                    onChange={() => toggleVisibility(col.id, col.visible)}
                    className="rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />

                  <div className="min-w-0">
                    <span className="font-semibold block truncate" title={col.label}>
                      {col.label}
                    </span>
                    {isCustom && (
                      <span className="inline-block rounded bg-emerald-100 px-1 py-0.2 text-[9px] font-bold text-emerald-800 uppercase">
                        Formula
                      </span>
                    )}
                  </div>
                </div>

                {/* Right: Pin Toggle + Format Override + Delete (for custom) */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {/* Pin button */}
                  <button
                    type="button"
                    onClick={() => togglePin(col.id, col.pinned)}
                    className={cn(
                      "p-1 rounded-md transition cursor-pointer text-[10px]",
                      isPinned
                        ? "bg-emerald-100 text-emerald-800 font-bold"
                        : "text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                    )}
                    title={isPinned ? "Unpin from left" : "Pin to left"}
                  >
                    <Pin className="h-3.5 w-3.5" />
                  </button>

                  {/* Format Override Dropdown */}
                  <select
                    value={(col as any).formatOverride || "default"}
                    onChange={(e) => updateColumnFormat(col.id, e.target.value === "default" ? undefined : e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-[10px] text-slate-700"
                    title="Per-column format override"
                  >
                    <option value="default">Default</option>
                    <option value="currency">Currency (₹)</option>
                    <option value="number">Number</option>
                    <option value="percentage">Percent (%)</option>
                    <option value="date">Date</option>
                    <option value="text">Text</option>
                  </select>

                  {/* Delete button if custom computed column */}
                  {isCustom && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCustomColumn(col.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="Delete computed column"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Drawer Footer */}
        <div className="border-t border-slate-200 p-4 bg-slate-50 flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-500">
            Changes auto-save to current view
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-slate-800 transition cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
