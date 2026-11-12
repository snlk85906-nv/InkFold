import React, { useState } from "react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useUpdateStoreSetting } from "@/hooks/useAdminSettings";
import type { LocalizationConfig } from "@/types/storeSettings";
import { DEFAULT_LOCALIZATION_CONFIG } from "@/config/defaultStoreSettings";
import { toast } from "sonner";
import { Languages, Search, Save, Loader2, RefreshCw } from "lucide-react";

export function LocalizationTab() {
  const { data: dbLoc } = useStoreSettings<LocalizationConfig>("localization_config");
  const updateSettingMutation = useUpdateStoreSetting();

  const [localization, setLocalization] = useState<LocalizationConfig>(
    dbLoc || DEFAULT_LOCALIZATION_CONFIG
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const prevLocRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (dbLoc) {
      const serialized = JSON.stringify(dbLoc);
      if (prevLocRef.current !== serialized) {
        prevLocRef.current = serialized;
        setLocalization(dbLoc);
      }
    }
  }, [dbLoc]);

  const handleLabelChange = (key: string, value: string) => {
    setLocalization((prev) => ({
      ...prev,
      labels: {
        ...prev.labels,
        [key]: value,
      },
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateSettingMutation.mutateAsync({
        key: "localization_config",
        value: localization,
      });
      toast.success("Labels & localization dictionary saved successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save labels");
    } finally {
      setIsSaving(false);
    }
  };

  const labelEntries = Object.entries(localization.labels || {});
  const filteredLabels = labelEntries.filter(
    ([key, val]) =>
      key.toLowerCase().includes(searchQuery.toLowerCase()) ||
      val.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Languages className="h-5 w-5 text-emerald-600" />
            Labels & Storefront Copy Dictionary
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Every text string, button label, and alert on the storefront is fully configurable below.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700 shadow-md transition disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Labels Dictionary
        </button>
      </div>

      {/* ── Search & Filter ── */}
      <div className="flex items-center gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
        <Search className="h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search labels by key or text (e.g. 'cart', 'buy', 'shipping')..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 bg-transparent text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden"
        />
        {searchQuery && (
          <span className="text-xs text-slate-400">
            {filteredLabels.length} of {labelEntries.length} strings
          </span>
        )}
      </div>

      {/* ── Labels Dictionary Grid ── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredLabels.map(([key, value]) => (
            <div
              key={key}
              className="flex flex-col gap-1.5 p-3 rounded-xl border border-slate-100 bg-slate-50/60 hover:border-slate-200 transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-bold text-slate-500">{key}</span>
                {value.includes("{") && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">
                    Dynamic Token
                  </span>
                )}
              </div>
              <input
                type="text"
                value={value}
                onChange={(e) => handleLabelChange(key, e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default LocalizationTab;

