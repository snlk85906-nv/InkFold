import React, { useState } from "react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useUpdateStoreSetting } from "@/hooks/useAdminSettings";
import type { NavigationConfig } from "@/types/storeSettings";
import { DEFAULT_NAVIGATION_CONFIG } from "@/config/defaultStoreSettings";
import { toast } from "sonner";
import {
  Compass,
  Plus,
  Trash2,
  Save,
  Loader2,
  RefreshCw,
  MoveUp,
  MoveDown,
  Menu,
} from "lucide-react";

export function NavigationTab() {
  const { data: dbNav } = useStoreSettings<NavigationConfig>("navigation_config");
  const updateSettingMutation = useUpdateStoreSetting();

  const [nav, setNav] = useState<NavigationConfig>(dbNav || DEFAULT_NAVIGATION_CONFIG);
  const [isSaving, setIsSaving] = useState(false);

  const prevNavRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (dbNav) {
      const serialized = JSON.stringify(dbNav);
      if (prevNavRef.current !== serialized) {
        prevNavRef.current = serialized;
        setNav(dbNav);
      }
    }
  }, [dbNav]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateSettingMutation.mutateAsync({
        key: "navigation_config",
        value: nav,
      });
      toast.success("Navigation & layout settings saved successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save navigation settings");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddHeaderLink = () => {
    const newId = `link-${Date.now()}`;
    setNav((prev) => ({
      ...prev,
      header: {
        ...prev.header,
        main_nav: [
          ...prev.header.main_nav,
          {
            id: newId,
            label: "New Link",
            link: "/products",
            type: "link",
            children: [],
            highlight: false,
            order: prev.header.main_nav.length + 1,
          },
        ],
      },
    }));
  };

  const handleRemoveHeaderLink = (index: number) => {
    setNav((prev) => ({
      ...prev,
      header: {
        ...prev.header,
        main_nav: prev.header.main_nav.filter((_, i) => i !== index),
      },
    }));
  };

  const handleMoveHeaderLink = (index: number, direction: "up" | "down") => {
    const links = [...nav.header.main_nav];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= links.length) return;

    const temp = links[index];
    links[index] = links[targetIndex];
    links[targetIndex] = temp;

    setNav((prev) => ({
      ...prev,
      header: {
        ...prev.header,
        main_nav: links,
      },
    }));
  };

  const handleAddFooterColumn = () => {
    setNav((prev) => ({
      ...prev,
      footer: {
        ...prev.footer,
        columns: [
          ...prev.footer.columns,
          {
            title: "New Column",
            links: [{ label: "Sample Link", url: "/", is_external: false }],
          },
        ],
      },
    }));
  };

  const handleRemoveFooterColumn = (colIndex: number) => {
    setNav((prev) => ({
      ...prev,
      footer: {
        ...prev.footer,
        columns: prev.footer.columns.filter((_, i) => i !== colIndex),
      },
    }));
  };

  const handleAddFooterLink = (colIndex: number) => {
    setNav((prev) => {
      const updatedCols = [...prev.footer.columns];
      updatedCols[colIndex].links.push({
        label: "New Link",
        url: "/",
        is_external: false,
      });
      return {
        ...prev,
        footer: {
          ...prev.footer,
          columns: updatedCols,
        },
      };
    });
  };

  const handleRemoveFooterLink = (colIndex: number, linkIndex: number) => {
    setNav((prev) => {
      const updatedCols = [...prev.footer.columns];
      updatedCols[colIndex].links = updatedCols[colIndex].links.filter((_, i) => i !== linkIndex);
      return {
        ...prev,
        footer: {
          ...prev.footer,
          columns: updatedCols,
        },
      };
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Compass className="h-5 w-5 text-emerald-600" />
            Navigation & Layout Configuration
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage header navigation links, footer columns, and layout parameters without code changes.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700 shadow-md transition disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Navigation
        </button>
      </div>

      {/* ── HEADER NAVIGATION ── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Header Navigation Menu</h3>
            <p className="text-xs text-slate-500">Reorder links, edit labels, or add new navigation items.</p>
          </div>
          <button
            type="button"
            onClick={handleAddHeaderLink}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100 transition"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Menu Link
          </button>
        </div>

        <div className="space-y-2.5">
          {nav.header.main_nav.map((link, idx) => (
            <div
              key={link.id || idx}
              className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70"
            >
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => handleMoveHeaderLink(idx, "up")}
                  className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-30"
                >
                  <MoveUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === nav.header.main_nav.length - 1}
                  onClick={() => handleMoveHeaderLink(idx, "down")}
                  className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-30"
                >
                  <MoveDown className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-1">
                <input
                  type="text"
                  placeholder="Label"
                  value={link.label}
                  onChange={(e) => {
                    const links = [...nav.header.main_nav];
                    links[idx].label = e.target.value;
                    setNav((prev) => ({ ...prev, header: { ...prev.header, main_nav: links } }));
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                />
                <input
                  type="text"
                  placeholder="URL Path (/products)"
                  value={link.link}
                  onChange={(e) => {
                    const links = [...nav.header.main_nav];
                    links[idx].link = e.target.value;
                    setNav((prev) => ({ ...prev, header: { ...prev.header, main_nav: links } }));
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono"
                />
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={link.highlight}
                    onChange={(e) => {
                      const links = [...nav.header.main_nav];
                      links[idx].highlight = e.target.checked;
                      setNav((prev) => ({ ...prev, header: { ...prev.header, main_nav: links } }));
                    }}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Highlight as button CTA
                </label>
              </div>

              <button
                type="button"
                onClick={() => handleRemoveHeaderLink(idx)}
                className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* ── FOOTER COLUMNS ── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Footer Navigation Columns</h3>
            <p className="text-xs text-slate-500">Configure multi-column links in the customer storefront footer.</p>
          </div>
          <button
            type="button"
            onClick={handleAddFooterColumn}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100 transition"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Footer Column
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {nav.footer.columns.map((col, cIdx) => (
            <div key={cIdx} className="rounded-xl border border-slate-200 p-4 bg-slate-50/50 space-y-3">
              <div className="flex items-center justify-between">
                <input
                  type="text"
                  value={col.title}
                  onChange={(e) => {
                    const cols = [...nav.footer.columns];
                    cols[cIdx].title = e.target.value;
                    setNav((prev) => ({ ...prev, footer: { ...prev.footer, columns: cols } }));
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-900 w-2/3"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveFooterColumn(cIdx)}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-2">
                {col.links.map((link, lIdx) => (
                  <div key={lIdx} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      placeholder="Label"
                      value={link.label}
                      onChange={(e) => {
                        const cols = [...nav.footer.columns];
                        cols[cIdx].links[lIdx].label = e.target.value;
                        setNav((prev) => ({ ...prev, footer: { ...prev.footer, columns: cols } }));
                      }}
                      className="w-1/2 rounded border border-slate-200 bg-white px-2 py-1 text-[11px]"
                    />
                    <input
                      type="text"
                      placeholder="URL"
                      value={link.url}
                      onChange={(e) => {
                        const cols = [...nav.footer.columns];
                        cols[cIdx].links[lIdx].url = e.target.value;
                        setNav((prev) => ({ ...prev, footer: { ...prev.footer, columns: cols } }));
                      }}
                      className="flex-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveFooterLink(cIdx, lIdx)}
                      className="text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => handleAddFooterLink(cIdx)}
                  className="text-[11px] font-bold text-emerald-600 hover:underline flex items-center gap-1 pt-1"
                >
                  <Plus className="h-3 w-3" />
                  Add Link
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default NavigationTab;

