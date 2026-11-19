import React, { useState } from "react";
import {
  Filter,
  Plus,
  Trash2,
  X,
  Check,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { FilterCondition, FilterOperator } from "@/hooks/useGstViews";
import type { GridColumn } from "@/pages/admin/AdminGstRegister";
import type { CustomFormulaColumn } from "@/lib/gst/gstFormula";

export interface ColumnOption {
  id: string;
  label: string;
  isNumeric?: boolean;
}

export const OPERATOR_LABELS: Record<FilterOperator, string> = {
  "=": "equals (=)",
  "≠": "does not equal (≠)",
  contains: "contains",
  ">": "greater than (>)",
  "<": "less than (<)",
  between: "is between",
  in: "is in (comma-separated)",
  is_empty: "is empty",
};

/**
 * Checks if a data row matches all given AND-grouped filter conditions
 */
export function matchesFilterConditions(
  row: Record<string, any>,
  conditions: FilterCondition[]
): boolean {
  if (!conditions || conditions.length === 0) return true;

  return conditions.every((cond) => {
    const rawVal = row[cond.column];
    const op = cond.operator;
    const targetVal = cond.value;

    if (op === "is_empty") {
      return (
        rawVal === null ||
        rawVal === undefined ||
        rawVal === "" ||
        rawVal === "-" ||
        (typeof rawVal === "number" && isNaN(rawVal))
      );
    }

    if (rawVal === null || rawVal === undefined) return false;

    // Numeric comparison
    const rawNum = typeof rawVal === "number" ? rawVal : parseFloat(String(rawVal));
    const targetNum = parseFloat(targetVal);
    const isBothNumeric = !isNaN(rawNum) && !isNaN(targetNum);

    switch (op) {
      case "=":
        if (isBothNumeric) return rawNum === targetNum;
        return String(rawVal).trim().toLowerCase() === targetVal.trim().toLowerCase();

      case "≠":
        if (isBothNumeric) return rawNum !== targetNum;
        return String(rawVal).trim().toLowerCase() !== targetVal.trim().toLowerCase();

      case "contains":
        return String(rawVal).toLowerCase().includes(targetVal.trim().toLowerCase());

      case ">":
        if (isBothNumeric) return rawNum > targetNum;
        return String(rawVal) > targetVal;

      case "<":
        if (isBothNumeric) return rawNum < targetNum;
        return String(rawVal) < targetVal;

      case "between": {
        const targetNum2 = parseFloat(cond.value2 || "");
        if (isBothNumeric && !isNaN(targetNum2)) {
          const min = Math.min(targetNum, targetNum2);
          const max = Math.max(targetNum, targetNum2);
          return rawNum >= min && rawNum <= max;
        }
        const minStr = targetVal <= (cond.value2 || "") ? targetVal : cond.value2 || "";
        const maxStr = targetVal > (cond.value2 || "") ? targetVal : cond.value2 || "";
        return String(rawVal) >= minStr && String(rawVal) <= maxStr;
      }

      case "in": {
        const allowed = targetVal
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
        return allowed.includes(String(rawVal).trim().toLowerCase());
      }

      default:
        return true;
    }
  });
}

// ── ACTIVE FILTER CHIPS (Displayed in Toolbar) ──
export interface GstActiveFilterChipsProps {
  conditions: FilterCondition[];
  columns: GridColumn[];
  customColumns?: CustomFormulaColumn[];
  onRemoveCondition: (id: string) => void;
  onClearAll: () => void;
  onOpenBuilder: () => void;
}

export function GstActiveFilterChips({
  conditions,
  columns,
  customColumns = [],
  onRemoveCondition,
  onClearAll,
  onOpenBuilder,
}: GstActiveFilterChipsProps) {
  if (conditions.length === 0) return null;

  const columnLabelMap: Record<string, string> = {};
  columns.forEach((c) => {
    columnLabelMap[c.id] = c.label;
  });
  customColumns.forEach((c) => {
    columnLabelMap[c.id] = c.name;
  });

  return (
    <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 mr-1">
        <Filter className="h-3 w-3 text-emerald-600" />
        <span>Active Filters:</span>
      </span>

      {conditions.map((cond) => {
        const colLabel = columnLabelMap[cond.column] || cond.column;
        const opLabel = cond.operator;
        const valText =
          cond.operator === "is_empty"
            ? ""
            : cond.operator === "between"
            ? `${cond.value} .. ${cond.value2 || ""}`
            : cond.value;

        return (
          <span
            key={cond.id}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-900 shadow-2xs"
          >
            <span className="text-emerald-700">{colLabel}</span>
            <span className="font-mono text-emerald-600">{opLabel}</span>
            {valText && <span className="font-bold text-slate-800">"{valText}"</span>}
            <button
              type="button"
              onClick={() => onRemoveCondition(cond.id)}
              className="ml-0.5 text-emerald-600 hover:text-emerald-900 cursor-pointer"
              title="Remove filter"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        );
      })}

      <button
        type="button"
        onClick={onClearAll}
        className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 underline ml-1 cursor-pointer"
      >
        Clear All
      </button>

      <button
        type="button"
        onClick={onOpenBuilder}
        className="text-[11px] font-semibold text-emerald-700 hover:underline ml-1 cursor-pointer"
      >
        Edit Filters...
      </button>
    </div>
  );
}

// ── ADVANCED FILTER BUILDER MODAL ──
export interface GstFilterBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  conditions: FilterCondition[];
  columns: GridColumn[];
  customColumns?: CustomFormulaColumn[];
  onApplyConditions: (conditions: FilterCondition[]) => void;
}

export function GstFilterBuilderModal({
  isOpen,
  onClose,
  conditions,
  columns,
  customColumns = [],
  onApplyConditions,
}: GstFilterBuilderModalProps) {
  const [draftConditions, setDraftConditions] = useState<FilterCondition[]>(() => {
    return conditions.length > 0
      ? conditions
      : [
          {
            id: `c_${Date.now()}`,
            column: "place_of_supply_state",
            operator: "=",
            value: "",
          },
        ];
  });

  if (!isOpen) return null;

  const allColumnOptions: ColumnOption[] = [
    ...columns.map((c) => ({ id: c.id, label: c.label, isNumeric: c.isNumeric })),
    ...customColumns.map((c) => ({ id: c.id, label: c.name, isNumeric: true })),
  ];

  const handleAddCondition = () => {
    setDraftConditions((prev) => [
      ...prev,
      {
        id: `c_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        column: allColumnOptions[0]?.id || "invoice_number",
        operator: "contains",
        value: "",
      },
    ]);
  };

  const handleRemoveCondition = (id: string) => {
    setDraftConditions((prev) => prev.filter((c) => c.id !== id));
  };

  const handleUpdateCondition = (id: string, updates: Partial<FilterCondition>) => {
    setDraftConditions((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
    );
  };

  const handleApply = () => {
    // Filter out rows where value is empty unless operator is 'is_empty'
    const valid = draftConditions.filter(
      (c) => c.operator === "is_empty" || c.value.trim() !== ""
    );
    onApplyConditions(valid);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
              <SlidersHorizontal className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Advanced Filter Builder</h3>
              <p className="text-[11px] text-slate-500">
                Create AND-grouped rule conditions to filter register rows with surgical precision.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Condition Rows List */}
        <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
          {draftConditions.map((cond, idx) => (
            <div
              key={cond.id}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs animate-in fade-in duration-100"
            >
              <span className="font-mono text-[10px] font-bold text-slate-400 w-12 text-center shrink-0">
                {idx === 0 ? "WHERE" : "AND"}
              </span>

              {/* Column Selector */}
              <select
                value={cond.column}
                onChange={(e) => handleUpdateCondition(cond.id, { column: e.target.value })}
                className="flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-medium text-slate-800 focus:border-emerald-500 focus:outline-hidden text-xs"
              >
                {allColumnOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>

              {/* Operator Selector */}
              <select
                value={cond.operator}
                onChange={(e) =>
                  handleUpdateCondition(cond.id, {
                    operator: e.target.value as FilterOperator,
                  })
                }
                className="w-36 rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
              >
                {Object.entries(OPERATOR_LABELS).map(([op, label]) => (
                  <option key={op} value={op}>
                    {label}
                  </option>
                ))}
              </select>

              {/* Value Input (Hidden if 'is_empty') */}
              {cond.operator !== "is_empty" && (
                <div className="flex-1 flex items-center gap-1.5">
                  <input
                    type="text"
                    value={cond.value}
                    onChange={(e) => handleUpdateCondition(cond.id, { value: e.target.value })}
                    placeholder={
                      cond.operator === "in"
                        ? "val1, val2, val3..."
                        : cond.operator === "between"
                        ? "From..."
                        : "Value..."
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  />

                  {/* Second Value input for 'between' */}
                  {cond.operator === "between" && (
                    <input
                      type="text"
                      value={cond.value2 || ""}
                      onChange={(e) => handleUpdateCondition(cond.id, { value2: e.target.value })}
                      placeholder="To..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                    />
                  )}
                </div>
              )}

              {/* Remove Condition Button */}
              <button
                type="button"
                onClick={() => handleRemoveCondition(cond.id)}
                disabled={draftConditions.length === 1 && idx === 0}
                className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30 transition cursor-pointer"
                title="Remove condition"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        {/* Add Row Button */}
        <div>
          <button
            type="button"
            onClick={handleAddCondition}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Condition Rule</span>
          </button>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => {
              setDraftConditions([]);
              onApplyConditions([]);
              onClose();
            }}
            className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Clear Filters</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Apply Filters</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
