import React, { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Save,
  ShoppingCart,
  Plus,
  Trash2,
  Package,
  User,
  MapPin,
  CreditCard,
  Truck,
  FileText,
  DollarSign,
  Tag,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Search,
  ChevronRight,
  Sparkles,
  Hash,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  useOrderNumberSettings,
  useOrderNumberCounters,
  useNextOrderNumberEstimate,
} from "@/hooks/useOrderNumberingSettings";
import { previewOrderNumber } from "@/lib/orderNumbering";
import {
  useAdminOrderDetail,
  useCreateAdminOrder,
  useUpdateAdminOrder,
  type AdminOrderItemInput,
} from "@/hooks/useAdminOrders";
import { useAdminProducts } from "@/hooks/useAdminProducts";
import { useAdminCustomers } from "@/hooks/useAdminCustomers";
import { formatPrice, cn, sanitizeMobileNumber } from "@/lib/utils";
import type {
  OrderStatus,
  PaymentStatus,
  PaymentMethod,
  OrderAddressJson,
} from "@/types/database";
import { toast } from "sonner";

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
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
];

const CARRIERS = [
  "Shiprocket (Multi-carrier)",
  "Delhivery Express",
  "BlueDart Air",
  "India Post (Speed Post)",
  "DTDC Express",
  "Xpressbees",
  "Shadowfax",
  "Other Carrier",
];

export default function AdminOrderForm() {
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  // Queries & Mutations
  const { data: existingOrder, isLoading: isLoadingOrder } = useAdminOrderDetail(id);
  const { data: productsData } = useAdminProducts({ limit: 100 });
  const { data: customersData } = useAdminCustomers({ limit: 100 });

  const createOrderMutation = useCreateAdminOrder();
  const updateOrderMutation = useUpdateAdminOrder();

  const availableProducts = productsData?.products || [];
  const availableCustomers = customersData?.customers || [];

  // Customer State
  const [customerMode, setCustomerMode] = useState<"existing" | "manual">("manual");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  // Shipping Address State
  const [shippingAddress, setShippingAddress] = useState<OrderAddressJson>({
    full_name: "",
    phone: "",
    email: "",
    address_line_1: "",
    address_line_2: "",
    city: "",
    state: "Delhi",
    pin_code: "",
    country: "India",
  });

  // Billing Address State
  const [sameAsShipping, setSameAsShipping] = useState(true);
  const [billingAddress, setBillingAddress] = useState<OrderAddressJson>({
    full_name: "",
    phone: "",
    email: "",
    address_line_1: "",
    address_line_2: "",
    city: "",
    state: "Delhi",
    pin_code: "",
    country: "India",
  });

  // Items State
  const [items, setItems] = useState<AdminOrderItemInput[]>([]);

  // Item Picker State
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [itemQuantity, setItemQuantity] = useState<number>(1);
  const [itemCustomPrice, setItemCustomPrice] = useState<string>("");

  // Financial State
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [couponCode, setCouponCode] = useState<string>("");
  const [shippingAmount, setShippingAmount] = useState<number>(0);
  const [taxAmount, setTaxAmount] = useState<number>(0);
  const [isTaxAuto, setIsTaxAuto] = useState<boolean>(true);

  // Status & Payment State
  const [orderStatus, setOrderStatus] = useState<OrderStatus>("pending");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("pending");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [paymentId, setPaymentId] = useState<string>("");

  // Courier & Tracking State
  const [carrier, setCarrier] = useState<string>("Shiprocket (Multi-carrier)");
  const [trackingNumber, setTrackingNumber] = useState<string>("");
  const [trackingUrl, setTrackingUrl] = useState<string>("");

  // Notes & Order ID Override State
  const [notes, setNotes] = useState<string>("");
  const [customOrderNumber, setCustomOrderNumber] = useState<string>("");
  const [orderNumberError, setOrderNumberError] = useState<string | null>(null);

  const { data: orderNumberSettings } = useOrderNumberSettings();
  const { data: orderCounters = [] } = useOrderNumberCounters();
  const nextAdminSeq = useNextOrderNumberEstimate(
    orderNumberSettings || ({} as any),
    orderCounters,
    "admin"
  );
  const autoOrderNumberPreview = useMemo(() => {
    if (!orderNumberSettings) return "INK-2627-00001";
    return previewOrderNumber(orderNumberSettings, {
      seqValue: nextAdminSeq,
      channel: "admin",
      paymentMethod: paymentMethod,
    });
  }, [orderNumberSettings, nextAdminSeq, paymentMethod]);

  // Prepopulate form in Edit Mode
  useEffect(() => {
    if (isEditMode && existingOrder) {
      setCustomerName(existingOrder.customer?.full_name || (existingOrder.shipping_address?.full_name ?? ""));
      setCustomerEmail(existingOrder.email || (existingOrder.customer?.email ?? ""));
      setCustomerPhone(sanitizeMobileNumber(existingOrder.phone || existingOrder.customer?.phone));

      if (existingOrder.user_id) {
        setSelectedCustomerId(existingOrder.user_id);
        setCustomerMode("existing");
      }

      if (existingOrder.shipping_address) {
        setShippingAddress({
          full_name: existingOrder.shipping_address.full_name || "",
          phone: sanitizeMobileNumber(existingOrder.shipping_address.phone),
          email: existingOrder.shipping_address.email || existingOrder.email || "",
          address_line_1: existingOrder.shipping_address.address_line_1 || "",
          address_line_2: existingOrder.shipping_address.address_line_2 || "",
          city: existingOrder.shipping_address.city || "",
          state: existingOrder.shipping_address.state || "Delhi",
          pin_code: existingOrder.shipping_address.pin_code || "",
          country: existingOrder.shipping_address.country || "India",
        });
      }

      if (existingOrder.billing_address) {
        setSameAsShipping(false);
        setBillingAddress({
          full_name: existingOrder.billing_address.full_name || "",
          phone: sanitizeMobileNumber(existingOrder.billing_address.phone),
          email: existingOrder.billing_address.email || existingOrder.email || "",
          address_line_1: existingOrder.billing_address.address_line_1 || "",
          address_line_2: existingOrder.billing_address.address_line_2 || "",
          city: existingOrder.billing_address.city || "",
          state: existingOrder.billing_address.state || "Delhi",
          pin_code: existingOrder.billing_address.pin_code || "",
          country: existingOrder.billing_address.country || "India",
        });
      } else {
        setSameAsShipping(true);
      }

      if (existingOrder.order_items && existingOrder.order_items.length > 0) {
        setItems(
          existingOrder.order_items.map((it) => ({
            id: it.id,
            product_id: it.product_id,
            variant_id: it.variant_id,
            product_name: it.product_name,
            variant_name: it.variant_name,
            sku: it.sku,
            unit_price: Number(it.unit_price),
            quantity: Number(it.quantity),
            total_price: Number(it.total_price),
            image_url: it.image_url,
          }))
        );
      }

      setDiscountAmount(Number(existingOrder.discount_amount || 0));
      setCouponCode(existingOrder.coupon_code || "");
      setShippingAmount(Number(existingOrder.shipping_amount || 0));
      setTaxAmount(Number(existingOrder.tax_amount || 0));
      setIsTaxAuto(false);

      setOrderStatus(existingOrder.status);
      setPaymentStatus(existingOrder.payment_status);
      setPaymentMethod(existingOrder.payment_method);
      setPaymentId(existingOrder.payment_id || "");

      setCarrier(existingOrder.carrier || "Shiprocket (Multi-carrier)");
      setTrackingNumber(existingOrder.tracking_number || "");
      setTrackingUrl(existingOrder.tracking_url || "");
      setNotes(existingOrder.notes || "");
      setCustomOrderNumber(existingOrder.order_number || "");
    }
  }, [isEditMode, existingOrder]);

  // Handle selected customer change
  const handleSelectCustomer = (custId: string) => {
    setSelectedCustomerId(custId);
    const cust = availableCustomers.find((c) => c.id === custId);
    if (cust) {
      const cleanCustPhone = sanitizeMobileNumber(cust.phone);
      setCustomerName(cust.full_name || "");
      setCustomerEmail(cust.email || "");
      setCustomerPhone(cleanCustPhone);
      setShippingAddress((prev) => ({
        ...prev,
        full_name: cust.full_name || prev.full_name,
        email: cust.email || prev.email,
        phone: cleanCustPhone || prev.phone,
      }));
    }
  };

  // Currently selected product object
  const selectedProduct = useMemo(() => {
    return availableProducts.find((p) => p.id === selectedProductId);
  }, [availableProducts, selectedProductId]);

  // Reset variant and price when selected product changes
  useEffect(() => {
    if (selectedProduct) {
      setSelectedVariantId("");
      setItemCustomPrice(String(selectedProduct.base_price));
    } else {
      setItemCustomPrice("");
    }
  }, [selectedProduct]);

  // Handle adding an item to order
  const handleAddItem = () => {
    if (!selectedProduct) {
      toast.error("Please choose a product from the catalog.");
      return;
    }

    const price = Number(itemCustomPrice) || selectedProduct.base_price;
    if (price <= 0) {
      toast.error("Please enter a valid unit price.");
      return;
    }

    const qty = Math.max(1, Number(itemQuantity) || 1);

    const newItem: AdminOrderItemInput = {
      product_id: selectedProduct.id,
      variant_id: selectedVariantId || null,
      product_name: selectedProduct.name,
      variant_name: selectedVariantId ? "Standard Variant" : null,
      sku: selectedProduct.sku || null,
      unit_price: price,
      quantity: qty,
      total_price: price * qty,
      image_url: selectedProduct.primary_image || null,
    };

    setItems((prev) => [...prev, newItem]);
    setSelectedProductId("");
    setSelectedVariantId("");
    setItemQuantity(1);
    setItemCustomPrice("");
    toast.success(`Added "${selectedProduct.name}" to order items.`);
  };

  // Handle removing item
  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Handle quantity change for line item
  const handleItemQuantityChange = (index: number, newQty: number) => {
    const qty = Math.max(1, newQty);
    setItems((prev) =>
      prev.map((item, idx) => {
        if (idx === index) {
          return {
            ...item,
            quantity: qty,
            total_price: item.unit_price * qty,
          };
        }
        return item;
      })
    );
  };

  // Handle unit price change for line item
  const handleItemPriceChange = (index: number, newPrice: number) => {
    const price = Math.max(0, newPrice);
    setItems((prev) =>
      prev.map((item, idx) => {
        if (idx === index) {
          return {
            ...item,
            unit_price: price,
            total_price: price * item.quantity,
          };
        }
        return item;
      })
    );
  };

  // Financial Calculations
  const calculatedSubtotal = useMemo(() => {
    return items.reduce((sum, it) => sum + it.total_price, 0);
  }, [items]);

  useEffect(() => {
    if (isTaxAuto) {
      // 18% GST estimate
      const netTaxable = Math.max(0, calculatedSubtotal - discountAmount);
      const estTax = Math.round(netTaxable * 0.18);
      setTaxAmount(estTax);
    }
  }, [calculatedSubtotal, discountAmount, isTaxAuto]);

  const calculatedTotal = useMemo(() => {
    const base = Math.max(0, calculatedSubtotal - discountAmount);
    return base + (Number(shippingAmount) || 0) + (Number(taxAmount) || 0);
  }, [calculatedSubtotal, discountAmount, shippingAmount, taxAmount]);

  // Form Submission
  const isSaving = createOrderMutation.isPending || updateOrderMutation.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!customerEmail.trim()) {
      toast.error("Customer email is required.");
      return;
    }
    if (!customerPhone.trim()) {
      toast.error("Customer phone number is required.");
      return;
    }
    if (items.length === 0) {
      toast.error("Please add at least one line item to the order.");
      return;
    }
    if (!shippingAddress.full_name || !shippingAddress.address_line_1 || !shippingAddress.city || !shippingAddress.pin_code) {
      toast.error("Please fill in complete delivery shipping address fields.");
      return;
    }

    const cleanedOrderNumber = customOrderNumber.trim().replace(/^#/, "");
    if (cleanedOrderNumber && orderNumberSettings?.allow_admin_override) {
      if (cleanedOrderNumber.length > 32) {
        toast.error("Custom Order ID cannot exceed 32 characters.");
        return;
      }
      try {
        const { data: isAvailable } = await (supabase.rpc as any)(
          "check_order_number_available",
          {
            p_order_number: cleanedOrderNumber,
            p_exclude_order_id: isEditMode && id ? id : null,
          }
        );
        if (isAvailable === false) {
          setOrderNumberError(`Order ID "${cleanedOrderNumber}" is already in use.`);
          toast.error(`Order ID "${cleanedOrderNumber}" already exists.`);
          return;
        }
      } catch {
        // Proceed and let DB unique constraint enforce if RPC unavailable
      }
    }

    const payload: any = {
      user_id: selectedCustomerId || null,
      ...(cleanedOrderNumber && orderNumberSettings?.allow_admin_override
        ? { order_number: cleanedOrderNumber }
        : {}),
      email: customerEmail.trim(),
      phone: customerPhone.trim(),
      status: orderStatus,
      payment_status: paymentStatus,
      payment_method: paymentMethod,
      payment_id: paymentId.trim() || null,
      subtotal: calculatedSubtotal,
      discount_amount: Number(discountAmount) || 0,
      shipping_amount: Number(shippingAmount) || 0,
      tax_amount: Number(taxAmount) || 0,
      total: calculatedTotal,
      currency: "INR",
      coupon_code: couponCode.trim() || null,
      shipping_address: {
        ...shippingAddress,
        full_name: shippingAddress.full_name.trim(),
        email: customerEmail.trim(),
        phone: customerPhone.trim(),
      },
      billing_address: sameAsShipping
        ? {
            ...shippingAddress,
            full_name: shippingAddress.full_name.trim(),
            email: customerEmail.trim(),
            phone: customerPhone.trim(),
          }
        : {
            ...billingAddress,
            full_name: (billingAddress.full_name || customerName).trim(),
            email: customerEmail.trim(),
            phone: customerPhone.trim(),
          },
      carrier: carrier.trim() || null,
      tracking_number: trackingNumber.trim() || null,
      tracking_url: trackingUrl.trim() || null,
      notes: notes.trim() || null,
      items,
    };

    try {
      if (isEditMode && id) {
        await updateOrderMutation.mutateAsync({
          id,
          ...payload,
        });
        toast.success("Order updated successfully!");
        navigate(`/admin/orders/${id}`);
      } else {
        const res = await createOrderMutation.mutateAsync(payload);
        toast.success("Order created successfully!");
        navigate(`/admin/orders/${res.id}`);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to save order.");
    }
  };

  if (isEditMode && isLoadingOrder) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="text-xs font-semibold text-slate-500">Loading order for editing...</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-12">
      {/* ── 1. Header Toolbar ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-4">
        <div className="flex items-center gap-3">
          <Link
            to={isEditMode ? `/admin/orders/${id}` : "/admin/orders"}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition shadow-2xs"
            title="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold font-heading text-slate-900 tracking-tight">
                {isEditMode ? `Edit Order ${existingOrder?.order_number || ""}` : "Create New Order"}
              </h1>
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                {isEditMode ? "Edit Mode" : "Manual Order"}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {isEditMode
                ? "Update line items, customer shipping details, pricing, and fulfillment state."
                : "Create an offline phone order, draft order, or manual customer replacement."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={isEditMode ? `/admin/orders/${id}` : "/admin/orders"}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2 text-xs font-bold text-white hover:from-emerald-700 hover:to-teal-700 transition shadow-xs cursor-pointer disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span>{isEditMode ? "Save Changes" : "Create Order"}</span>
          </button>
        </div>
      </div>

      {/* ── 2. Grid Form (Left 2 cols: Items & Addresses; Right 1 col: Financials & Status) ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Customer Information Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-emerald-600" />
                <h2 className="text-sm font-bold font-heading text-slate-900">
                  Customer & Contact Information
                </h2>
              </div>

              {/* Mode Toggle */}
              {!isEditMode && (
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setCustomerMode("manual")}
                    className={cn(
                      "px-2.5 py-1 rounded-lg transition cursor-pointer",
                      customerMode === "manual" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-900"
                    )}
                  >
                    Guest / Manual
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomerMode("existing")}
                    className={cn(
                      "px-2.5 py-1 rounded-lg transition cursor-pointer",
                      customerMode === "existing" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-900"
                    )}
                  >
                    Existing Customer
                  </button>
                </div>
              )}
            </div>

            {customerMode === "existing" && !isEditMode && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Select Registered Customer
                </label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => handleSelectCustomer(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-hidden cursor-pointer"
                >
                  <option value="">-- Choose Customer from Database --</option>
                  {availableCustomers.map((cust) => (
                    <option key={cust.id} value={cust.id}>
                      {cust.full_name || "Customer"} ({cust.email}) - {cust.phone || "No phone"}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setShippingAddress((prev) => ({ ...prev, full_name: e.target.value }));
                  }}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => {
                    setCustomerEmail(e.target.value);
                    setShippingAddress((prev) => ({ ...prev, email: e.target.value }));
                  }}
                  placeholder="aarav@example.com"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Phone Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  value={customerPhone}
                  onChange={(e) => {
                    const cleaned = sanitizeMobileNumber(e.target.value);
                    setCustomerPhone(cleaned);
                    setShippingAddress((prev) => ({ ...prev, phone: cleaned }));
                  }}
                  placeholder="9876543210"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  required
                />
              </div>
            </div>
          </div>

          {/* Order Items Builder Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-emerald-600" />
                <h2 className="text-sm font-bold font-heading text-slate-900">
                  Order Line Items ({items.length})
                </h2>
              </div>
            </div>

            {/* Product Picker */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                Add Products to Order
              </span>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
                {/* Product Select */}
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Select Product
                  </label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                  >
                    <option value="">-- Choose Product --</option>
                    {availableProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (₹{p.base_price})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Unit Price */}
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Unit Price (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={itemCustomPrice}
                    onChange={(e) => setItemCustomPrice(e.target.value)}
                    placeholder="Price"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                {/* Quantity */}
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Qty
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={itemQuantity}
                    onChange={(e) => setItemQuantity(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-center text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                {/* Add Button */}
                <div className="sm:col-span-2">
                  <button
                    type="button"
                    onClick={handleAddItem}
                    disabled={!selectedProductId}
                    className="w-full inline-flex items-center justify-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 transition shadow-2xs cursor-pointer disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Line Items Table */}
            {items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center">
                <ShoppingCart className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                <p className="text-xs font-bold text-slate-600">No items added to this order yet.</p>
                <p className="text-[11px] text-slate-400">
                  Select a product above and click "Add" to include it in this order.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
                {items.map((item, index) => (
                  <div
                    key={item.id || index}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 gap-3 bg-white hover:bg-slate-50/50 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={
                          item.image_url ||
                          "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=400&q=80"
                        }
                        alt={item.product_name}
                        className="h-11 w-11 shrink-0 rounded-xl object-cover border border-slate-200 bg-slate-50"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = "none";
                        }}
                      />
                      <div className="overflow-hidden">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {item.product_name}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] text-slate-400">
                          {item.sku && <span className="font-mono">SKU: {item.sku}</span>}
                          {item.variant_name && <span>{item.variant_name}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      {/* Price input */}
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-slate-400 font-medium">₹</span>
                        <input
                          type="number"
                          min={0}
                          value={item.unit_price}
                          onChange={(e) => handleItemPriceChange(index, Number(e.target.value))}
                          className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-900 text-right focus:border-emerald-500 focus:outline-hidden"
                        />
                      </div>

                      {/* Quantity input */}
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-slate-400 font-medium">×</span>
                        <input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) => handleItemQuantityChange(index, Number(e.target.value))}
                          className="w-14 rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-center text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                        />
                      </div>

                      {/* Total */}
                      <div className="w-24 text-right">
                        <span className="text-xs font-extrabold text-slate-900">
                          {formatPrice(item.total_price)}
                        </span>
                      </div>

                      {/* Remove Button */}
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(index)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                        title="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Shipping & Billing Addresses Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-emerald-600" />
                <h2 className="text-sm font-bold font-heading text-slate-900">
                  Shipping & Delivery Address
                </h2>
              </div>
            </div>

            {/* Shipping Address Inputs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Address Line 1 (Flat, House No, Building, Street) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={shippingAddress.address_line_1}
                  onChange={(e) =>
                    setShippingAddress((prev) => ({ ...prev, address_line_1: e.target.value }))
                  }
                  placeholder="e.g. Flat 402, Sunshine Heights, 18th Main Road"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Address Line 2 (Landmark, Colony, Area)
                </label>
                <input
                  type="text"
                  value={shippingAddress.address_line_2 || ""}
                  onChange={(e) =>
                    setShippingAddress((prev) => ({ ...prev, address_line_2: e.target.value }))
                  }
                  placeholder="Near Indiranagar Metro Station"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  City <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={shippingAddress.city}
                  onChange={(e) =>
                    setShippingAddress((prev) => ({ ...prev, city: e.target.value }))
                  }
                  placeholder="e.g. Bengaluru"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  State <span className="text-rose-500">*</span>
                </label>
                <select
                  value={shippingAddress.state}
                  onChange={(e) =>
                    setShippingAddress((prev) => ({ ...prev, state: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  PIN Code / Postal Code <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={shippingAddress.pin_code}
                  onChange={(e) =>
                    setShippingAddress((prev) => ({ ...prev, pin_code: e.target.value }))
                  }
                  placeholder="e.g. 560038"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Country
                </label>
                <input
                  type="text"
                  value={shippingAddress.country}
                  onChange={(e) =>
                    setShippingAddress((prev) => ({ ...prev, country: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 focus:outline-hidden"
                  readOnly
                />
              </div>
            </div>

            {/* Same as shipping check */}
            <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
              <input
                type="checkbox"
                id="same_billing"
                checked={sameAsShipping}
                onChange={(e) => setSameAsShipping(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
              <label htmlFor="same_billing" className="text-xs font-semibold text-slate-700 cursor-pointer">
                Billing address is identical to shipping address
              </label>
            </div>

            {/* Separate Billing Address if unchecked */}
            {!sameAsShipping && (
              <div className="pt-3 space-y-4 border-t border-slate-100">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-800 block">
                  Separate Billing Address
                </span>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Billing Address Line 1
                    </label>
                    <input
                      type="text"
                      value={billingAddress.address_line_1}
                      onChange={(e) =>
                        setBillingAddress((prev) => ({ ...prev, address_line_1: e.target.value }))
                      }
                      placeholder="Billing street address"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Billing City
                    </label>
                    <input
                      type="text"
                      value={billingAddress.city}
                      onChange={(e) =>
                        setBillingAddress((prev) => ({ ...prev, city: e.target.value }))
                      }
                      placeholder="City"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Billing PIN Code
                    </label>
                    <input
                      type="text"
                      value={billingAddress.pin_code}
                      onChange={(e) =>
                        setBillingAddress((prev) => ({ ...prev, pin_code: e.target.value }))
                      }
                      placeholder="PIN Code"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (1 Col: Financials, Status & Notes) */}
        <div className="space-y-6">
          {/* Financial Breakdown Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Financial Summary
              </h3>
              <span className="text-xs font-extrabold text-emerald-600">
                Total: {formatPrice(calculatedTotal)}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between text-slate-600">
                <span>Items Subtotal</span>
                <span className="font-bold text-slate-900">{formatPrice(calculatedSubtotal)}</span>
              </div>

              {/* Discount Input */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-600 font-medium">Discount Amount (₹)</label>
                  {couponCode && (
                    <span className="text-[10px] font-bold text-emerald-600 uppercase">
                      Code: {couponCode}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(Number(e.target.value))}
                    className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-emerald-700 focus:border-emerald-500 focus:outline-hidden"
                    placeholder="Discount ₹"
                  />
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-mono uppercase text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                    placeholder="Coupon Tag"
                  />
                </div>
              </div>

              {/* Shipping Input */}
              <div>
                <label className="text-slate-600 font-medium block mb-1">Shipping Fee (₹)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    value={shippingAmount}
                    onChange={(e) => setShippingAmount(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={() => setShippingAmount(0)}
                    className="shrink-0 rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50 transition"
                  >
                    Free
                  </button>
                </div>
              </div>

              {/* Tax / GST Input */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-600 font-medium">Estimated GST / Tax (₹)</label>
                  <label className="flex items-center gap-1 text-[10px] text-slate-500 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isTaxAuto}
                      onChange={(e) => setIsTaxAuto(e.target.checked)}
                      className="h-3 w-3 rounded text-emerald-600 cursor-pointer"
                    />
                    <span>Auto 18%</span>
                  </label>
                </div>
                <input
                  type="number"
                  min={0}
                  value={taxAmount}
                  disabled={isTaxAuto}
                  onChange={(e) => setTaxAmount(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden disabled:bg-slate-50 disabled:text-slate-500"
                />
              </div>

              {/* Total Summary Row */}
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                <span className="text-sm font-extrabold text-slate-900">Grand Total</span>
                <span className="text-base font-extrabold text-emerald-600">
                  {formatPrice(calculatedTotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Fulfillment & Payment Settings Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Status & Payment Parameters
              </h3>
            </div>

            <div className="space-y-3">
              {/* Order Number (Auto or Manual Override) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    <Hash className="h-3 w-3 text-emerald-600" />
                    <span>Order ID</span>
                  </label>
                  <Link
                    to="/admin/settings?tab=order_numbering"
                    className="text-[10px] font-semibold text-emerald-600 hover:underline"
                  >
                    Configure Format
                  </Link>
                </div>
                {orderNumberSettings?.allow_admin_override ? (
                  <>
                    <input
                      type="text"
                      maxLength={32}
                      value={customOrderNumber}
                      onChange={(e) => {
                        setCustomOrderNumber(e.target.value.replace(/\s+/g, ""));
                        setOrderNumberError(null);
                      }}
                      placeholder={`Auto: ${autoOrderNumberPreview}`}
                      className={cn(
                        "w-full rounded-xl border px-3 py-1.5 text-xs font-mono font-bold text-slate-900 focus:outline-hidden",
                        orderNumberError
                          ? "border-rose-400 bg-rose-50/40 focus:border-rose-500"
                          : "border-slate-200 focus:border-emerald-500"
                      )}
                    />
                    {orderNumberError ? (
                      <p className="mt-1 text-[10px] font-semibold text-rose-600">
                        {orderNumberError}
                      </p>
                    ) : (
                      <p className="mt-1 text-[10px] text-slate-400">
                        {isEditMode
                          ? "Leave unchanged to keep existing Order ID."
                          : `Leave blank to auto-assign (${autoOrderNumberPreview}).`}
                      </p>
                    )}
                  </>
                ) : (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-mono font-bold text-slate-600">
                    {isEditMode
                      ? existingOrder?.order_number
                      : `Auto: ${autoOrderNumberPreview}`}
                  </div>
                )}
              </div>

              {/* Order Status */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Order Status
                </label>
                <select
                  value={orderStatus}
                  onChange={(e) => setOrderStatus(e.target.value as OrderStatus)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                >
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="processing">Processing</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold uppercase text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                >
                  <option value="cod">Cash on Delivery (COD)</option>
                  <option value="razorpay">Razorpay</option>
                  <option value="stripe">Stripe</option>
                  <option value="cashfree">Cashfree</option>
                </select>
              </div>

              {/* Payment Status */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Payment Status
                </label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold uppercase text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                >
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="failed">Failed</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>

              {/* Gateway Payment ID */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Transaction / Payment Ref ID
                </label>
                <input
                  type="text"
                  value={paymentId}
                  onChange={(e) => setPaymentId(e.target.value)}
                  placeholder="e.g. pay_RzP9910492817"
                  className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-mono text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          {/* Courier & Tracking Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Logistics & Courier
              </h3>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Shipping Carrier
                </label>
                <select
                  value={carrier}
                  onChange={(e) => setCarrier(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                >
                  {CARRIERS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Tracking / AWB Number
                </label>
                <input
                  type="text"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="e.g. SR-892301923"
                  className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-mono text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Tracking Web URL
                </label>
                <input
                  type="url"
                  value={trackingUrl}
                  onChange={(e) => setTrackingUrl(e.target.value)}
                  placeholder="https://shiprocket.co/tracking/..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          {/* Internal Staff Notes Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2">
              Staff Notes (Internal Only)
            </h3>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add staff notes, customer call logs, or special dispatch instructions..."
              className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>
        </div>
      </div>
    </form>
  );
}
