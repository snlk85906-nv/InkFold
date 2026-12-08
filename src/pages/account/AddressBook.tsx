import React, { useState } from "react";
import { SEOHead } from "@/components/common/SEOHead";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import {
  MapPin,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  Home,
  Building,
  Phone,
  User,
  X,
  Loader2,
  Star,
} from "lucide-react";
import {
  useUserAddresses,
  useAddAddress,
  useUpdateAddress,
  useDeleteAddress,
  useSetDefaultAddress,
  type AddressInput,
} from "@/hooks/useUserAddresses";
import { AccountLayout } from "@/components/account/AccountLayout";
import { ErrorState } from "@/components/common/ErrorState";
import { sanitizeMobileNumber } from "@/lib/utils";
import type { Address } from "@/types/database";


const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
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
  "Delhi",
  "Jammu & Kashmir",
  "Ladakh",
  "Puducherry",
  "Chandigarh",
];

const addressSchema = z.object({
  label: z.string().min(1, "Label is required"),
  full_name: z.string().min(2, "Full name must be at least 2 characters"),
  phone: z
    .string()
    .min(10, "Please enter a valid 10-digit phone number")
    .regex(/^[6-9]\d{9}$/, "Please enter a valid Indian mobile number"),
  address_line_1: z.string().min(5, "Address Line 1 is required"),
  address_line_2: z.string().optional(),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required"),
  pin_code: z.string().regex(/^\d{6}$/, "PIN Code must be 6 digits"),
  country: z.string().default("India"),
  is_default: z.boolean().default(false),
});

type AddressFormValues = z.infer<typeof addressSchema>;

export default function AddressBook() {
  const { data: addresses = [], isLoading, isPending, isError, refetch } = useUserAddresses();
  const { mutateAsync: addAddress, isPending: isAdding } = useAddAddress();

  const { mutateAsync: updateAddress, isPending: isUpdating } = useUpdateAddress();
  const { mutateAsync: deleteAddress, isPending: isDeleting } = useDeleteAddress();
  const { mutateAsync: setDefaultAddress } = useSetDefaultAddress();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<AddressFormValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      label: "Home",
      full_name: "",
      phone: "",
      address_line_1: "",
      address_line_2: "",
      city: "",
      state: "Maharashtra",
      pin_code: "",
      country: "India",
      is_default: false,
    },
  });

  const phoneRegister = register("phone");

  const openAddModal = () => {
    setEditingAddress(null);
    reset({
      label: "Home",
      full_name: "",
      phone: "",
      address_line_1: "",
      address_line_2: "",
      city: "",
      state: "Maharashtra",
      pin_code: "",
      country: "India",
      is_default: addresses.length === 0, // auto default if first address
    });
    setIsModalOpen(true);
  };

  const openEditModal = (addr: Address) => {
    setEditingAddress(addr);
    reset({
      label: addr.label || "Home",
      full_name: addr.full_name,
      phone: sanitizeMobileNumber(addr.phone),
      address_line_1: addr.address_line_1,
      address_line_2: addr.address_line_2 || "",
      city: addr.city,
      state: addr.state,
      pin_code: addr.pin_code,
      country: addr.country || "India",
      is_default: addr.is_default,
    });
    setIsModalOpen(true);
  };

  const onSubmit = async (values: AddressFormValues) => {
    const sanitizedValues = {
      ...values,
      phone: sanitizeMobileNumber(values.phone),
      address_line_2: values.address_line_2 || null,
    };
    try {
      if (editingAddress) {
        await updateAddress({
          id: editingAddress.id,
          ...sanitizedValues,
        });
        toast.success("Address updated successfully!");
      } else {
        await addAddress(sanitizedValues);
        toast.success("New address added successfully!");
      }
      setIsModalOpen(false);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save address."
      );
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this address?")) return;
    try {
      setDeletingId(id);
      await deleteAddress(id);
      toast.success("Address deleted.");
    } catch {
      toast.error("Failed to delete address.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      await setDefaultAddress(id);
      toast.success("Default address updated.");
    } catch {
      toast.error("Failed to update default address.");
    }
  };

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "My Account", href: "/account" },
    { label: "Saved Addresses", current: true },
  ];

  const actionButton = (
    <button
      type="button"
      onClick={openAddModal}
      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md shadow-emerald-600/25 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer"
    >
      <Plus className="h-4 w-4" />
      <span>Add New Address</span>
    </button>
  );

  return (
    <AccountLayout
      activeTab="addresses"
      pageTitle="Saved Addresses"
      pageSubtitle="Manage your home, office, and studio delivery locations"
      breadcrumbItems={breadcrumbs}
      action={actionButton}
    >
      <SEOHead
        title="Saved Addresses"
        description="Manage your shipping addresses for fast 1-click checkout."
        canonicalPath="/account/addresses"
        noIndex={true}
      />

      <div>
        {isLoading || (isPending && addresses.length === 0) ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4"
              >
                <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                  <div className="h-5 w-24 bg-slate-200 rounded-md" />
                  <div className="h-5 w-16 bg-slate-200 rounded-full" />
                </div>
                <div className="space-y-2">
                  <div className="h-4 w-3/4 bg-slate-200 rounded" />
                  <div className="h-4 w-full bg-slate-200 rounded" />
                  <div className="h-4 w-1/2 bg-slate-200 rounded" />
                </div>
                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <div className="h-8 w-20 bg-slate-200 rounded-lg" />
                  <div className="h-8 w-20 bg-slate-200 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-3xl border border-slate-200/80 bg-white py-12 px-4 shadow-xs">
            <ErrorState
              title="Failed to Load Addresses"
              message="We were unable to retrieve your saved address book. Please check your connection and try again."
              onRetry={() => refetch()}
            />
          </div>
        ) : addresses.length === 0 ? (
          /* Empty State */
          <div className="rounded-3xl border border-slate-200/80 bg-white py-16 px-4 text-center shadow-xs">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 mb-4">
              <MapPin className="h-8 w-8" />
            </div>
            <h3 className="font-heading text-lg font-bold text-slate-900">

              No saved addresses yet
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto mt-1 mb-6 leading-relaxed">
              Add your primary delivery address to enjoy 1-click checkout on your next stationery purchase.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] px-6 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md hover:-translate-y-0.5 transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Your First Address</span>
            </button>
          </div>
        ) : (
          /* Address Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className={`group relative rounded-3xl border bg-white p-5 sm:p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between ${
                  addr.is_default
                    ? "border-emerald-500 ring-2 ring-emerald-500/10"
                    : "border-slate-200/80 hover:border-slate-300"
                }`}
              >
                <div>
                  {/* Top Bar: Label + Default Badge */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                        {addr.label?.toLowerCase() === "office" ||
                        addr.label?.toLowerCase() === "work" ? (
                          <Building className="h-3.5 w-3.5" />
                        ) : (
                          <Home className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <span className="font-heading text-sm font-bold text-slate-900 capitalize">
                        {addr.label || "Address"}
                      </span>
                    </div>

                    {addr.is_default && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Default</span>
                      </span>
                    )}
                  </div>

                  {/* Address Body */}
                  <div className="text-xs sm:text-sm text-slate-700 space-y-1 mt-2">
                    <p className="font-bold text-slate-900">{addr.full_name}</p>
                    <p>{addr.address_line_1}</p>
                    {addr.address_line_2 && <p>{addr.address_line_2}</p>}
                    <p>
                      {addr.city}, {addr.state} - <span className="font-mono font-semibold">{addr.pin_code}</span>
                    </p>
                    <p className="text-slate-500 font-medium pt-1.5 flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      <span>{addr.phone}</span>
                    </p>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  {!addr.is_default ? (
                    <button
                      type="button"
                      onClick={() => handleSetDefault(addr.id)}
                      className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline transition cursor-pointer"
                    >
                      Set as Default
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-400">
                      Primary Delivery Address
                    </span>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(addr)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === addr.id}
                      onClick={() => handleDelete(addr.id)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 transition cursor-pointer"
                    >
                      {deletingId === addr.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ─── ADD / EDIT ADDRESS MODAL ─── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-100 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-heading text-lg font-bold text-slate-900">
                {editingAddress ? "Edit Address" : "Add New Address"}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
              {/* Address Label Pills */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Address Type
                </label>
                <div className="flex items-center gap-2">
                  {["Home", "Office", "Studio / Other"].map((lbl) => (
                    <label
                      key={lbl}
                      className="flex items-center gap-1.5 cursor-pointer"
                    >
                      <input
                        type="radio"
                        value={lbl}
                        className="sr-only"
                        {...register("label")}
                      />
                      <span
                        onClick={() => setValue("label", lbl)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                          register("label") && lbl === "Home"
                            ? "bg-emerald-50 border-emerald-500 text-emerald-700"
                            : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {lbl}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Full Name & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Recipient's Name"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
                    {...register("full_name")}
                  />
                  {errors.full_name && (
                    <p className="text-xs text-red-600 mt-1 font-medium">
                      {errors.full_name.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Phone Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="10-digit mobile"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
                    {...phoneRegister}
                    onChange={(e) => {
                      e.target.value = sanitizeMobileNumber(e.target.value);
                      phoneRegister.onChange(e);
                    }}
                  />
                  {errors.phone && (
                    <p className="text-xs text-red-600 mt-1 font-medium">
                      {errors.phone.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Address Line 1 */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Flat / House / Building / Street <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Flat 402, Lotus Residency, MG Road"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
                  {...register("address_line_1")}
                />
                {errors.address_line_1 && (
                  <p className="text-xs text-red-600 mt-1 font-medium">
                    {errors.address_line_1.message}
                  </p>
                )}
              </div>

              {/* Address Line 2 */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Landmark / Area (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Near City Metro Station"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
                  {...register("address_line_2")}
                />
              </div>

              {/* City, State & PIN Code */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    City <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Mumbai"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
                    {...register("city")}
                  />
                  {errors.city && (
                    <p className="text-xs text-red-600 mt-1 font-medium">
                      {errors.city.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    State <span className="text-red-500">*</span>
                  </label>
                  <select
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
                    {...register("state")}
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    PIN Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="400001"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white font-mono"
                    {...register("pin_code")}
                  />
                  {errors.pin_code && (
                    <p className="text-xs text-red-600 mt-1 font-medium">
                      {errors.pin_code.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Set as default checkbox */}
              <div className="pt-2">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500/20"
                    {...register("is_default")}
                  />
                  <span className="text-xs text-slate-700 font-semibold">
                    Set as primary default delivery address
                  </span>
                </label>
              </div>

              {/* Actions */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAdding || isUpdating}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-md hover:shadow-lg disabled:opacity-60"
                >
                  {isAdding || isUpdating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  <span>{editingAddress ? "Update Address" : "Save Address"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AccountLayout>
  );
}
