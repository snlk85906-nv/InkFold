import React, { useState } from "react";
import { Check, ChevronDown, ChevronUp, Plus, Sparkles, Trash2 } from "lucide-react";
import { normalizeProductHighlights } from "@/types/product";
import { cn } from "@/lib/utils";

export interface ProductHighlightsEditorProps {
  highlights: string[];
  onChange: (highlights: string[]) => void;
  placeholder?: string;
  emptyMessage?: string;
  helperText?: string;
  fallbackDefaults?: string[];
}

/**
 * Reusable ordered bullet-list editor for Product Highlights (PDP Buy Box bullets).
 * Supports inline editing, reordering, deletion, adding via Enter or button, and optional store defaults import.
 */
export function ProductHighlightsEditor({
  highlights,
  onChange,
  placeholder = "e.g. Ultra-thick 160 GSM bamboo paper — zero bleed-through or ghosting",
  emptyMessage = "No product highlights added yet.",
  helperText,
  fallbackDefaults,
}: ProductHighlightsEditorProps) {
  const [draft, setDraft] = useState("");
  const items = Array.isArray(highlights) ? highlights : [];

  const handleAdd = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onChange([...items, trimmed]);
    setDraft("");
  };

  const handleUpdateAt = (index: number, value: string) => {
    const next = [...items];
    next[index] = value;
    onChange(next);
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    onChange(next);
  };

  const handleRemove = (index: number) => {
    onChange(items.filter((_, i) => i !== index));
  };

  const handleCopyDefaults = () => {
    const cleanDefaults = normalizeProductHighlights(fallbackDefaults);
    if (cleanDefaults.length === 0) return;
    onChange(cleanDefaults);
  };

  return (
    <div className="space-y-3">
      {items.length > 0 ? (
        <div className="space-y-2">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 focus-within:border-emerald-500 focus-within:bg-white transition-colors"
            >
              <Check className="h-4 w-4 text-emerald-600 shrink-0" />
              <input
                type="text"
                value={item}
                onChange={(e) => handleUpdateAt(idx, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                  }
                }}
                placeholder="Enter highlight text..."
                aria-label={`Highlight ${idx + 1}`}
                className="flex-1 bg-transparent text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden"
              />
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleMove(idx, -1)}
                  disabled={idx === 0}
                  title="Move up"
                  aria-label={`Move highlight ${idx + 1} up`}
                  className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer disabled:cursor-default transition"
                >
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMove(idx, 1)}
                  disabled={idx === items.length - 1}
                  title="Move down"
                  aria-label={`Move highlight ${idx + 1} down`}
                  className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer disabled:cursor-default transition"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  title="Remove highlight"
                  aria-label={`Remove highlight ${idx + 1}`}
                  className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer transition"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <span>{emptyMessage}</span>
          {fallbackDefaults && fallbackDefaults.length > 0 && (
            <button
              type="button"
              onClick={handleCopyDefaults}
              className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 transition cursor-pointer shrink-0"
            >
              <Sparkles className="h-3 w-3" />
              <span>Copy Store Defaults ({fallbackDefaults.length})</span>
            </button>
          )}
        </div>
      )}

      {/* Add new highlight input */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={placeholder}
          className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={!draft.trim()}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition shrink-0 cursor-pointer",
            draft.trim()
              ? "bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs"
              : "bg-slate-100 text-slate-400 cursor-not-allowed"
          )}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add</span>
        </button>
      </div>

      {helperText && (
        <p className="text-[11px] text-slate-500 leading-relaxed">{helperText}</p>
      )}
    </div>
  );
}

export default ProductHighlightsEditor;
