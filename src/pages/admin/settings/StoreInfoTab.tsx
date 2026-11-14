import React, { useState, useEffect, useRef } from "react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useUpdateStoreSetting } from "@/hooks/useAdminSettings";
import type { StoreInfo } from "@/types/storeSettings";
import { DEFAULT_STORE_INFO } from "@/config/defaultStoreSettings";
import { toast } from "sonner";
import {
  Store,
  Mail,
  Phone,
  MessageCircle,
  MapPin,
  Share2,
  Clock,
  DollarSign,
  Save,
  Loader2,
  RefreshCw,
  Building,
  Globe2,
  Instagram,
  Facebook,
  Twitter,
  Youtube,
  Linkedin,
  Bookmark,
} from "lucide-react";

export function StoreInfoTab() {
  const { data: dbStoreInfo, isLoading } = useStoreSettings<StoreInfo>("store_info");
  const updateSettingMutation = useUpdateStoreSetting("store_info");

  const [formData, setFormData] = useState<StoreInfo>(() => ({
    ...DEFAULT_STORE_INFO,
    ...(dbStoreInfo || {}),
    address: {
      ...DEFAULT_STORE_INFO.address,
      ...(dbStoreInfo?.address || {}),
    },
    social_links: {
      ...DEFAULT_STORE_INFO.social_links,
      ...(dbStoreInfo?.social_links || {}),
    },
  }));

  const prevSerializedRef = useRef<string | null>(null);

  useEffect(() => {
    if (dbStoreInfo) {
      const serialized = JSON.stringify(dbStoreInfo);
      if (prevSerializedRef.current !== serialized) {
        prevSerializedRef.current = serialized;
        setFormData({
          ...DEFAULT_STORE_INFO,
          ...dbStoreInfo,
          address: {
            ...DEFAULT_STORE_INFO.address,
            ...(dbStoreInfo.address || {}),
          },
          social_links: {
            ...DEFAULT_STORE_INFO.social_links,
            ...(dbStoreInfo.social_links || {}),
          },
        });
      }
    }
  }, [dbStoreInfo]);

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!formData.store_name?.trim()) {
      toast.error("Store Name is required.");
      return;
    }

    try {
      await updateSettingMutation.mutateAsync(formData);
      toast.success("Store information saved successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save store information.");
    }
  };

  const handleReset = () => {
    if (confirm("Reset all store information fields to system defaults?")) {
      setFormData(DEFAULT_STORE_INFO);
      toast.info("Fields reset to defaults. Click 'Save Changes' to persist.");
    }
  };

  // Loading Skeleton while fetching
  if (isLoading && !dbStoreInfo) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-64 bg-slate-200 rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-24 bg-slate-100 rounded-2xl border border-slate-200/60" />
          <div className="h-24 bg-slate-100 rounded-2xl border border-slate-200/60" />
        </div>
        <div className="h-48 bg-slate-100 rounded-2xl border border-slate-200/60" />
        <div className="h-48 bg-slate-100 rounded-2xl border border-slate-200/60" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* ── Top Header & Actions ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-base font-bold font-heading text-slate-900 flex items-center gap-2">
            <Store className="h-5 w-5 text-emerald-600" />
            Store Information & Company Identity
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your store's public profile, customer support contacts, physical address, and social links.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="submit"
            disabled={updateSettingMutation.isPending}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 text-xs font-bold text-white shadow-sm shadow-emerald-700/20 hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
          >
            {updateSettingMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── SECTION 1: Brand & Legal Identity ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
          <Building className="h-4 w-4 text-emerald-600" />
          Store Identity & Branding
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Store Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.store_name}
              onChange={(e) => setFormData({ ...formData, store_name: e.target.value })}
              placeholder="Cervical Pro"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Tagline / Slogan
            </label>
            <input
              type="text"
              value={formData.tagline}
              onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
              placeholder="Orthopedic Tech & Neck Pain Relief"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Legal Registered Entity Name
            </label>
            <input
              type="text"
              value={formData.legal_name}
              onChange={(e) => setFormData({ ...formData, legal_name: e.target.value })}
              placeholder="CervicalPro Healthcare Pvt. Ltd."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>
        </div>
      </div>

      {/* ── SECTION 2: Contact, Support & WhatsApp ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
          <Phone className="h-4 w-4 text-emerald-600" />
          Contact & Customer Care Channels
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-slate-400" />
              Contact Email
            </label>
            <input
              type="email"
              value={formData.contact_email}
              onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
              placeholder="support@cervicalpro.in"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-slate-400" />
              Support Email
            </label>
            <input
              type="email"
              value={formData.support_email}
              onChange={(e) => setFormData({ ...formData, support_email: e.target.value })}
              placeholder="help@cervicalpro.in"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-slate-400" />
              Contact Phone
            </label>
            <input
              type="tel"
              value={formData.contact_phone}
              onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
              placeholder="+91-9876543210"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
              <MessageCircle className="h-3.5 w-3.5 text-emerald-500" />
              WhatsApp Number
            </label>
            <input
              type="tel"
              value={formData.whatsapp_number}
              onChange={(e) => setFormData({ ...formData, whatsapp_number: e.target.value })}
              placeholder="919876543210"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
            <MessageCircle className="h-3.5 w-3.5 text-emerald-500" />
            WhatsApp Floating Widget Prefilled Message
          </label>
          <textarea
            rows={2}
            value={formData.whatsapp_prefilled_message}
            onChange={(e) =>
              setFormData({ ...formData, whatsapp_prefilled_message: e.target.value })
            }
            placeholder="Hi Cervical Pro team! I have a question about orthopedic neck devices..."
            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
          />
        </div>
      </div>

      {/* ── SECTION 3: Registered Physical Address (Fieldset) ── */}
      <fieldset className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs space-y-4">
        <legend className="px-2 text-sm font-bold text-slate-900 flex items-center gap-2">
          <MapPin className="h-4 w-4 text-emerald-600" />
          Registered Corporate Address
        </legend>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Address Line 1
            </label>
            <input
              type="text"
              value={formData.address?.line1 || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  address: { ...formData.address, line1: e.target.value },
                })
              }
              placeholder="123 Health Innovation Boulevard"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Address Line 2 (Optional)
            </label>
            <input
              type="text"
              value={formData.address?.line2 || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  address: { ...formData.address, line2: e.target.value },
                })
              }
              placeholder="Suite 400, Medical Tech Park"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              City
            </label>
            <input
              type="text"
              value={formData.address?.city || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  address: { ...formData.address, city: e.target.value },
                })
              }
              placeholder="Mumbai"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              State / Province
            </label>
            <input
              type="text"
              value={formData.address?.state || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  address: { ...formData.address, state: e.target.value },
                })
              }
              placeholder="Maharashtra"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              PIN / Postal Code
            </label>
            <input
              type="text"
              value={formData.address?.pincode || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  address: { ...formData.address, pincode: e.target.value },
                })
              }
              placeholder="400001"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Country
            </label>
            <input
              type="text"
              value={formData.address?.country || "India"}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  address: { ...formData.address, country: e.target.value },
                })
              }
              placeholder="India"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>
        </div>
      </fieldset>

      {/* ── SECTION 4: Social Media Links ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
          <Share2 className="h-4 w-4 text-emerald-600" />
          Official Social Media Handles
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Instagram className="h-4 w-4 text-pink-500" />
              Instagram URL
            </label>
            <input
              type="url"
              value={formData.social_links?.instagram || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  social_links: { ...formData.social_links, instagram: e.target.value },
                })
              }
              placeholder="https://instagram.com/cervicalpro"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Facebook className="h-4 w-4 text-blue-600" />
              Facebook URL
            </label>
            <input
              type="url"
              value={formData.social_links?.facebook || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  social_links: { ...formData.social_links, facebook: e.target.value },
                })
              }
              placeholder="https://facebook.com/cervicalpro"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Twitter className="h-4 w-4 text-slate-800" />
              Twitter / X URL
            </label>
            <input
              type="url"
              value={formData.social_links?.twitter || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  social_links: { ...formData.social_links, twitter: e.target.value },
                })
              }
              placeholder="https://twitter.com/cervicalpro"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Youtube className="h-4 w-4 text-red-600" />
              YouTube URL
            </label>
            <input
              type="url"
              value={formData.social_links?.youtube || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  social_links: { ...formData.social_links, youtube: e.target.value },
                })
              }
              placeholder="https://youtube.com/@cervicalpro"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Linkedin className="h-4 w-4 text-blue-700" />
              LinkedIn URL
            </label>
            <input
              type="url"
              value={formData.social_links?.linkedin || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  social_links: { ...formData.social_links, linkedin: e.target.value },
                })
              }
              placeholder="https://linkedin.com/company/cervicalpro"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Bookmark className="h-4 w-4 text-red-500" />
              Pinterest URL
            </label>
            <input
              type="url"
              value={formData.social_links?.pinterest || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  social_links: { ...formData.social_links, pinterest: e.target.value },
                })
              }
              placeholder="https://pinterest.com/cervicalpro"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden font-mono"
            />
          </div>
        </div>
      </div>

      {/* ── SECTION 5: Business Hours, Currency & Locale ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
          <Clock className="h-4 w-4 text-emerald-600" />
          Operating Hours, Currency & Localization
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              Business Hours
            </label>
            <input
              type="text"
              value={formData.business_hours}
              onChange={(e) => setFormData({ ...formData, business_hours: e.target.value })}
              placeholder="Mon-Sat, 9 AM - 7 PM IST"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
              <DollarSign className="h-3.5 w-3.5 text-slate-400" />
              Currency Code
            </label>
            <input
              type="text"
              value={formData.currency}
              onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
              placeholder="INR"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-mono font-bold uppercase text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
              <DollarSign className="h-3.5 w-3.5 text-slate-400" />
              Currency Symbol
            </label>
            <input
              type="text"
              value={formData.currency_symbol}
              onChange={(e) => setFormData({ ...formData, currency_symbol: e.target.value })}
              placeholder="₹"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-mono font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Globe2 className="h-3.5 w-3.5 text-slate-400" />
              Default Locale
            </label>
            <input
              type="text"
              value={formData.locale}
              onChange={(e) => setFormData({ ...formData, locale: e.target.value })}
              placeholder="en-IN"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>
        </div>
      </div>

      {/* ── Bottom Floating/Action Bar ── */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Reset Defaults</span>
        </button>

        <button
          type="submit"
          disabled={updateSettingMutation.isPending}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 text-xs font-bold text-white shadow-md shadow-emerald-700/20 hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
        >
          {updateSettingMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Saving Changes...</span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              <span>Save Store Information</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}

