import React, { useState, useEffect, useRef } from "react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useUpdateStoreSetting } from "@/hooks/useAdminSettings";
import type { ShippingConfig, TaxConfig } from "@/types/storeSettings";
import {
  DEFAULT_SHIPPING_CONFIG,
  DEFAULT_TAX_CONFIG,
} from "@/config/defaultStoreSettings";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Truck,
  Receipt,
  Save,
  Loader2,
  Plus,
  Trash2,
  MapPin,
  Check,
  Percent,
  FileText,
  Clock,
  ShieldCheck,
  ChevronDown,
  X,
} from "lucide-react";

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Jammu & Kashmir",
  "Ladakh",
  "Chandigarh",
  "Puducherry",
];

export function ShippingTaxTab() {
  const { data: dbShipping, isLoading: isShippingLoading } =
    useStoreSettings<ShippingConfig>("shipping_config");
  const { data: dbTax, isLoading: isTaxLoading } =
    useStoreSettings<TaxConfig>("tax_config");

  const updateSettingMutation = useUpdateStoreSetting();

  const [shipping, setShipping] = useState<ShippingConfig>(() => ({
    ...DEFAULT_SHIPPING_CONFIG,
    ...(dbShipping || {}),
    zones: Array.isArray(dbShipping?.zones)
      ? dbShipping.zones
      : DEFAULT_SHIPPING_CONFIG.zones,
    display: {
      ...DEFAULT_SHIPPING_CONFIG.display,
      ...(dbShipping?.display || {}),
    },
  }));

  const [tax, setTax] = useState<TaxConfig>(() => ({
    ...DEFAULT_TAX_CONFIG,
    ...(dbTax || {}),
  }));

  const [isSaving, setIsSaving] = useState(false);
  const [openStateDropdownIndex, setOpenStateDropdownIndex] = useState<number | null>(null);

  const prevShippingRef = useRef<string | null>(null);
  const prevTaxRef = useRef<string | null>(null);

  useEffect(() => {
    if (dbShipping) {
      const serialized = JSON.stringify(dbShipping);
      if (prevShippingRef.current !== serialized) {
        prevShippingRef.current = serialized;
        setShipping({
          ...DEFAULT_SHIPPING_CONFIG,
          ...dbShipping,
          zones: Array.isArray(dbShipping.zones)
            ? dbShipping.zones
            : DEFAULT_SHIPPING_CONFIG.zones,
          display: {
            ...DEFAULT_SHIPPING_CONFIG.display,
            ...(dbShipping.display || {}),
          },
        });
      }
    }
  }, [dbShipping]);

  useEffect(() => {
    if (dbTax) {
      const serialized = JSON.stringify(dbTax);
      if (prevTaxRef.current !== serialized) {
        prevTaxRef.current = serialized;
        setTax({
          ...DEFAULT_TAX_CONFIG,
          ...dbTax,
        });
      }
    }
  }, [dbTax]);

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      await Promise.all([
        updateSettingMutation.mutateAsync({
          key: "shipping_config",
          value: shipping,
        }),
        updateSettingMutation.mutateAsync({
          key: "tax_config",
          value: tax,
        }),
      ]);
      toast.success("Shipping & Tax configurations saved successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save shipping & tax settings");
    } finally {
      setIsSaving(false);
    }
  };

  const addZone = () => {
    setShipping((prev) => ({
      ...prev,
      zones: [
        ...prev.zones,
        {
          name: "New Shipping Zone",
          states: [],
          standard_days: "3-5",
          express_days: "1-2",
          charge_override: null,
        },
      ],
    }));
  };

  const removeZone = (index: number) => {
    setShipping((prev) => ({
      ...prev,
      zones: prev.zones.filter((_, i) => i !== index),
    }));
  };

  const updateZone = (index: number, field: string, value: any) => {
    setShipping((prev) => {
      const updated = [...prev.zones];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, zones: updated };
    });
  };

  const toggleStateInZone = (zoneIndex: number, stateName: string) => {
    setShipping((prev) => {
      const updated = [...prev.zones];
      const currentStates = updated[zoneIndex].states || [];
      const hasState = currentStates.includes(stateName);
      updated[zoneIndex] = {
        ...updated[zoneIndex],
        states: hasState
          ? currentStates.filter((s) => s !== stateName)
          : [...currentStates, stateName],
      };
      return { ...prev, zones: updated };
    });
  };

  if (isShippingLoading || isTaxLoading) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="text-xs text-slate-500 font-medium">Loading shipping and tax settings...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── Tab Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-base font-bold font-heading text-slate-900 flex items-center gap-2">
            <Truck className="h-5 w-5 text-emerald-600" />
            Shipping Logistics &amp; GST Tax Configuration
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage nationwide domestic delivery zones, shipping fee thresholds, and Indian GST taxation rules.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSaveAll}
          disabled={isSaving || updateSettingMutation.isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-700/20 hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
        >
          {isSaving || updateSettingMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              <span>Save Shipping &amp; Tax</span>
            </>
          )}
        </button>
      </div>

      {/* ── 1. Core Shipping Rates & Thresholds ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
          Free Delivery Threshold &amp; Default Courier Fees
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Free Shipping Minimum Cart Value (₹)
            </label>
            <input
              type="number"
              min={0}
              value={shipping.free_shipping_threshold}
              onChange={(e) =>
                setShipping((prev) => ({
                  ...prev,
                  free_shipping_threshold: Number(e.target.value),
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">
              Carts at or exceeding this subtotal qualify for free standard shipping.
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Default Standard Shipping Fee (₹)
            </label>
            <input
              type="number"
              min={0}
              value={shipping.default_shipping_charge}
              onChange={(e) =>
                setShipping((prev) => ({
                  ...prev,
                  default_shipping_charge: Number(e.target.value),
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">
              Applied when order total is below free shipping threshold.
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Express / Priority Shipping Charge (₹)
            </label>
            <input
              type="number"
              min={0}
              value={shipping.express_shipping_charge}
              onChange={(e) =>
                setShipping((prev) => ({
                  ...prev,
                  express_shipping_charge: Number(e.target.value),
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">
              Optional air-courier premium upgrade available during checkout.
            </span>
          </div>
        </div>
      </div>

      {/* ── 2. Shipping Zones Table ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900">Regional Shipping Zones &amp; Overrides</h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Define delivery SLAs and specific rate overrides per region (e.g. Metro, Tier 2, Northeast).
            </p>
          </div>

          <button
            type="button"
            onClick={addZone}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-emerald-600" />
            <span>Add Zone</span>
          </button>
        </div>

        <div className="space-y-4">
          {shipping.zones.map((zone, zIdx) => (
            <div
              key={zIdx}
              className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-4 space-y-3"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex-1">
                  <input
                    type="text"
                    value={zone.name}
                    onChange={(e) => updateZone(zIdx, "name", e.target.value)}
                    placeholder="Zone Name (e.g. Metro, Remote)"
                    className="w-full sm:w-64 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-500 font-semibold">Std Days:</span>
                    <input
                      type="text"
                      value={zone.standard_days}
                      onChange={(e) => updateZone(zIdx, "standard_days", e.target.value)}
                      placeholder="2-4"
                      className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-center font-bold text-slate-800"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-500 font-semibold">Exp Days:</span>
                    <input
                      type="text"
                      value={zone.express_days}
                      onChange={(e) => updateZone(zIdx, "express_days", e.target.value)}
                      placeholder="1-2"
                      className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-center font-bold text-slate-800"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-500 font-semibold">Override (₹):</span>
                    <input
                      type="number"
                      placeholder="Default"
                      value={zone.charge_override !== null ? zone.charge_override : ""}
                      onChange={(e) =>
                        updateZone(
                          zIdx,
                          "charge_override",
                          e.target.value === "" ? null : Number(e.target.value)
                        )
                      }
                      className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-center font-bold text-slate-800"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => removeZone(zIdx)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                    title="Remove zone"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* State Selection Tags */}
              <div className="pt-1">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Assigned States ({zone.states?.length || 0})
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setOpenStateDropdownIndex(
                        openStateDropdownIndex === zIdx ? null : zIdx
                      )
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                  >
                    <span>{openStateDropdownIndex === zIdx ? "Close State Selector" : "Edit States List"}</span>
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform",
                        openStateDropdownIndex === zIdx ? "rotate-180" : ""
                      )}
                    />
                  </button>
                </div>

                {/* State Tag Badges */}
                <div className="flex flex-wrap gap-1.5">
                  {(zone.states || []).map((state) => (
                    <span
                      key={state}
                      className="inline-flex items-center gap-1 rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-800"
                    >
                      {state}
                      <button
                        type="button"
                        onClick={() => toggleStateInZone(zIdx, state)}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  {(!zone.states || zone.states.length === 0) && (
                    <span className="text-[11px] text-slate-400 italic">
                      No states assigned (click 'Edit States List' above)
                    </span>
                  )}
                </div>

                {/* Dropdown state multi-select picker */}
                {openStateDropdownIndex === zIdx && (
                  <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3 shadow-md space-y-2">
                    <p className="text-[11px] font-semibold text-slate-500">
                      Click state to toggle assignment in this zone:
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-48 overflow-y-auto pr-1">
                      {INDIAN_STATES.map((st) => {
                        const selected = (zone.states || []).includes(st);
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => toggleStateInZone(zIdx, st)}
                            className={cn(
                              "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[11px] text-left font-medium transition cursor-pointer",
                              selected
                                ? "bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold"
                                : "bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200/70"
                            )}
                          >
                            <span className="truncate">{st}</span>
                            {selected && <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── 3. Storefront Shipping Display Toggles ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
          Storefront Shipping Display Options
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={shipping.display.show_estimated_delivery}
              onChange={(e) =>
                setShipping((prev) => ({
                  ...prev,
                  display: {
                    ...prev.display,
                    show_estimated_delivery: e.target.checked,
                  },
                }))
              }
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
            />
            <div>
              <span className="text-xs font-bold text-slate-900 block">
                Estimated Delivery Date
              </span>
              <span className="text-[11px] text-slate-500">
                Shows dynamic "Get it by Thursday, Nov 20" badge on PDP
              </span>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={shipping.display.pincode_check_enabled}
              onChange={(e) =>
                setShipping((prev) => ({
                  ...prev,
                  display: {
                    ...prev.display,
                    pincode_check_enabled: e.target.checked,
                  },
                }))
              }
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
            />
            <div>
              <span className="text-xs font-bold text-slate-900 block">
                Pincode Delivery Check
              </span>
              <span className="text-[11px] text-slate-500">
                Lets customer enter 6-digit pin to verify delivery SLA &amp; COD
              </span>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={shipping.display.show_shipping_calculator}
              onChange={(e) =>
                setShipping((prev) => ({
                  ...prev,
                  display: {
                    ...prev.display,
                    show_shipping_calculator: e.target.checked,
                  },
                }))
              }
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
            />
            <div>
              <span className="text-xs font-bold text-slate-900 block">
                Cart Shipping Calculator
              </span>
              <span className="text-[11px] text-slate-500">
                Shows interactive zip calculator in cart summary
              </span>
            </div>
          </label>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            Delivery Text Template (uses <code className="text-emerald-700">{`{date}`}</code>)
          </label>
          <input
            type="text"
            value={shipping.display.delivery_text_template}
            onChange={(e) =>
              setShipping((prev) => ({
                ...prev,
                display: {
                  ...prev.display,
                  delivery_text_template: e.target.value,
                },
              }))
            }
            className="w-full sm:w-1/2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900"
          />
        </div>
      </div>

      {/* ── 4. GST & Tax Configuration ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 text-purple-600 border border-purple-200/60">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Goods and Services Tax (GST) &amp; Invoicing</h3>
              <p className="text-xs text-slate-500">
                Indian tax compliance, tax-inclusive pricing, and HSN code classification.
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={tax.gst_enabled}
              onChange={(e) =>
                setTax((prev) => ({
                  ...prev,
                  gst_enabled: e.target.checked,
                }))
              }
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Default GST Rate (%)
            </label>
            <div className="relative">
              <input
                type="number"
                min={0}
                max={100}
                value={tax.gst_rate}
                onChange={(e) =>
                  setTax((prev) => ({
                    ...prev,
                    gst_rate: Number(e.target.value),
                  }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 pr-8 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                %
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Tax Label for Invoice / Checkout
            </label>
            <input
              type="text"
              value={tax.tax_label}
              onChange={(e) =>
                setTax((prev) => ({
                  ...prev,
                  tax_label: e.target.value,
                }))
              }
              placeholder="e.g. GST (18%)"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Default HSN Code
            </label>
            <input
              type="text"
              value={tax.hsn_code_default}
              onChange={(e) =>
                setTax((prev) => ({
                  ...prev,
                  hsn_code_default: e.target.value,
                }))
              }
              placeholder="e.g. 9019"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">
              9019: Mechano-therapy &amp; orthopedic massage appliances.
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2 border-t border-slate-100">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={tax.prices_include_tax}
              onChange={(e) =>
                setTax((prev) => ({
                  ...prev,
                  prices_include_tax: e.target.checked,
                }))
              }
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
            />
            <span className="text-xs font-semibold text-slate-800">
              Product listing prices already include tax (Gross Pricing)
            </span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={tax.show_tax_on_product}
              onChange={(e) =>
                setTax((prev) => ({
                  ...prev,
                  show_tax_on_product: e.target.checked,
                }))
              }
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
            />
            <span className="text-xs font-semibold text-slate-800">
              Display "Inclusive of all taxes" disclaimer next to product price
            </span>
          </label>
        </div>
      </div>
    </div>
  );
}

export default ShippingTaxTab;

