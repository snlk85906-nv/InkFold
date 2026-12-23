import React, { useState, useEffect, useMemo, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import {
  ShieldCheck,
  Lock,
  Truck,
  CheckCircle2,
  CreditCard,
  Banknote,
  ArrowLeft,
  ShoppingBag,
  Sparkles,
  AlertCircle,
  AlertTriangle,
  HelpCircle,
  MapPin,
  Mail,
  Phone,
  User,
  Building,
  RotateCcw,
  Check,
  Zap,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Checkbox } from "@/components/ui/Checkbox";
import { SEOHead } from "@/components/common/SEOHead";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { ImageWithFallback } from "@/components/common/ImageWithFallback";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { useCartRtoValidation } from "@/hooks/useCartRtoValidation";
import {
  RtoValidationStep,
  OtpVerificationModal,
  PrepaidIncentiveBanner,
  PartialDepositFlow,
  CodRestrictionNotice,
} from "@/components/checkout";
import { useCheckoutSettings, useStoreSettings } from "@/hooks/useStoreSettings";
import type { IntegrationsConfig } from "@/types/storeSettings";
import { supabase } from "@/lib/supabase";
import { integrationManager, getPaymentProvider } from "@/integrations";
import {
  formatPrice,
  cn,
  generateId,
  sanitizeMobileNumber,
  sanitizeCheckoutPhoneInput,
  isValidWhatsAppPhone,
  isIndianPhoneInput,
} from "@/lib/utils";

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
] as const;

const checkoutSchema = z.object({
  email: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      "Please enter a valid email address"
    ),
  phone: z
    .string()
    .min(8, "WhatsApp / mobile number is required")
    .refine(
      (val) => isValidWhatsAppPhone(val),
      "Enter a valid 10-digit Indian mobile number or +E.164 international number (e.g. +14155552671)"
    ),
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  addressLine1: z.string().min(5, "Address must be at least 5 characters"),
  addressLine2: z.string().optional(),
  city: z.string().min(2, "City is required"),
  state: z.string().min(1, "Please select a state"),
  pinCode: z
    .string()
    .min(6, "PIN Code is required")
    .regex(/^\d{6}$/, "Please enter a valid 6-digit Indian PIN code"),
  country: z.string().default("India"),
  saveToAddressBook: z.boolean().default(false),
  whatsappOptIn: z.boolean().default(true),
  paymentMethod: z.enum(["razorpay", "cod"]).default("razorpay"),
});

export type CheckoutFormData = z.infer<typeof checkoutSchema>;

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { items, itemCount, subtotal, savings, total, summary, appliedCoupon, applyCoupon, removeCoupon, clearCart } =
    useCart();
  const { user, profile, isAuthenticated } = useAuth();
  const { checkoutSettings } = useCheckoutSettings();
  const { data: dbIntegrations } = useStoreSettings<IntegrationsConfig>("integrations");

  const isRazorpayEnabled = useMemo(() => {
    const rzp = (dbIntegrations as any)?.razorpay || (dbIntegrations as any)?.payment?.razorpay;
    if (rzp?.enabled !== undefined) return Boolean(rzp.enabled);
    if (checkoutSettings?.gateways?.active_provider) {
      return checkoutSettings.gateways.active_provider === "razorpay";
    }
    return true;
  }, [dbIntegrations, checkoutSettings]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      email: user?.email || "",
      phone: sanitizeCheckoutPhoneInput(profile?.phone),
      fullName: profile?.full_name || "",
      addressLine1: "",
      addressLine2: "",
      city: "",
      state: "Maharashtra",
      pinCode: "",
      country: "India",
      saveToAddressBook: false,
      whatsappOptIn: profile?.whatsapp_opt_in ?? true,
      paymentMethod: "razorpay",
    },
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [verifiedPhone, setVerifiedPhone] = useState<string>("");
  const [verifiedCodPhone, setVerifiedCodPhone] = useState<string>("");
  const [verifiedProof, setVerifiedProof] = useState<{
    verificationId?: string | null;
    verificationProof?: string | null;
  } | null>(null);

  // Switch to COD automatically if Razorpay is disabled in admin
  useEffect(() => {
    if (!isRazorpayEnabled && watch("paymentMethod") === "razorpay") {
      setValue("paymentMethod", "cod");
    }
  }, [isRazorpayEnabled, setValue, watch]);

  // Prepaid Incentive State
  const [isPrepaidDiscountApplied, setIsPrepaidDiscountApplied] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  const handleApplyCoupon = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const code = couponInput.trim();
    if (!code) {
      setCouponError("Please enter a promo code.");
      return;
    }
    setCouponError(null);
    setIsApplyingCoupon(true);
    try {
      const res = await applyCoupon(code);
      if (res.success) {
        toast.success(res.message);
        setCouponInput("");
      } else {
        setCouponError(res.message);
        toast.error(res.message);
      }
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  // Phone OTP & RTO Deposit Modal States
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [pendingFormData, setPendingFormData] = useState<CheckoutFormData | null>(null);

  // Persistent Checkout Session Token so retries update a single abandoned_carts record
  const [checkoutSessionToken, setCheckoutSessionToken] = useState<string>(() => {
    try {
      const existing = sessionStorage.getItem("netrava_checkout_session_token");
      if (existing) return existing;
      const fresh = generateId("chk");
      sessionStorage.setItem("netrava_checkout_session_token", fresh);
      return fresh;
    } catch {
      return generateId("chk");
    }
  });

  const rotateCheckoutSessionToken = () => {
    const fresh = generateId("chk");
    setCheckoutSessionToken(fresh);
    try {
      sessionStorage.setItem("netrava_checkout_session_token", fresh);
    } catch {
      // Ignore storage error
    }
  };

  // Redirect if cart is empty
  useEffect(() => {
    if (items.length === 0) {
      toast.info("Your shopping cart is empty. Please add items before checking out.");
      navigate("/cart", { replace: true });
    } else {
      // Track Begin Checkout event (GA4, Meta Pixel)
      try {
        integrationManager.trackBeginCheckout({
          items: items.map((i) => ({
            id: i.productId,
            sku: i.sku || i.productId,
            name: i.productName,
            productName: i.productName,
            price: i.unitPrice,
            unitPrice: i.unitPrice,
            quantity: i.quantity,
            variantName: i.variantName || undefined,
            bundleName: i.bundleName || undefined,
          })),
          total,
          subtotal,
          itemCount,
          coupon_code: appliedCoupon?.code || null,
        });
      } catch (err) {
        console.warn("[CheckoutPage] trackBeginCheckout error:", err);
      }
    }
  }, []);

  const selectedPaymentMethod = watch("paymentMethod");
  const watchPhone = watch("phone");
  const watchEmail = watch("email");
  const watchFullName = watch("fullName");
  const watchAddressLine1 = watch("addressLine1");
  const watchCity = watch("city");
  const watchPinCode = watch("pinCode");
  const watchState = watch("state");
  const watchWhatsappOptIn = watch("whatsappOptIn");

  const phoneRegister = register("phone");

  const isIndianWatchPhone = isIndianPhoneInput(watchPhone);
  const cleanWatchPhone = isIndianWatchPhone ? sanitizeMobileNumber(watchPhone) : "";
  const isProfilePhoneVerifiedForWatch =
    Boolean(profile?.phone_verified) &&
    sanitizeMobileNumber(profile?.phone) === cleanWatchPhone;
  const isPhoneVerified =
    isIndianWatchPhone
      ? cleanWatchPhone.length === 10 &&
        (verifiedCodPhone === cleanWatchPhone ||
          (selectedPaymentMethod !== "cod" &&
            (verifiedPhone === cleanWatchPhone || isProfilePhoneVerifiedForWatch)))
      : isValidWhatsAppPhone(watchPhone) && selectedPaymentMethod !== "cod";

  // RTO Validation Hook (PRD Section 18.5)
  const rtoValidation = useCartRtoValidation({
    items,
    cartTotal: summary.total,
    phone: cleanWatchPhone,
    pinCode: watchPinCode,
    state: watchState,
    paymentMethod: selectedPaymentMethod,
  });

  // Calculate Prepaid Incentive Discount Amount
  const prepaidDiscountValue = useMemo(() => {
    if (checkoutSettings?.online_discount_enabled) {
      return checkoutSettings.online_discount_amount || 49;
    }
    if (!rtoValidation.prepaidIncentive?.eligible) {
      return 50;
    }
    return rtoValidation.prepaidIncentive.discountAmount || 50;
  }, [checkoutSettings, rtoValidation.prepaidIncentive]);

  // Automatically apply prepaid discount if enabled in admin settings
  useEffect(() => {
    if (checkoutSettings?.online_discount_enabled && selectedPaymentMethod === "razorpay") {
      setIsPrepaidDiscountApplied(true);
    }
  }, [checkoutSettings?.online_discount_enabled, selectedPaymentMethod]);

  // Net payable total factoring in dynamic prepaid discount
  const finalPayableTotal = useMemo(() => {
    const discounted = summary.total - (isPrepaidDiscountApplied && selectedPaymentMethod === "razorpay" ? prepaidDiscountValue : 0);
    return Math.max(0, discounted);
  }, [summary.total, isPrepaidDiscountApplied, selectedPaymentMethod, prepaidDiscountValue]);

  // Pre-fill profile and default address data when authenticated
  useEffect(() => {
    const activeEmail = user?.email || profile?.email;
    if (activeEmail) {
      setValue("email", activeEmail);
    }
    if (profile?.full_name) {
      setValue("fullName", profile.full_name);
    }
    const activePhone = profile?.phone || user?.phone;
    if (activePhone) {
      const clean = sanitizeCheckoutPhoneInput(activePhone);
      setValue("phone", clean);
    }
    if (typeof profile?.whatsapp_opt_in === "boolean") {
      setValue("whatsappOptIn", profile.whatsapp_opt_in);
    }

    // Fetch default saved address for authenticated user
    if (user?.id) {
      async function loadSavedAddress() {
        try {
          const { data, error } = await supabase
            .from("addresses")
            .select("*")
            .eq("user_id", user!.id)
            .order("is_default", { ascending: false })
            .limit(1)
            .maybeSingle();

          if (data && !error) {
            const addr = data as any;
            if (addr.full_name) setValue("fullName", addr.full_name);
            if (addr.phone) {
              const cleanPhone = sanitizeCheckoutPhoneInput(addr.phone);
              setValue("phone", cleanPhone);
            }
            if (addr.address_line_1) setValue("addressLine1", addr.address_line_1);
            if (addr.address_line_2) setValue("addressLine2", addr.address_line_2);
            if (addr.city) setValue("city", addr.city);
            if (addr.state) setValue("state", addr.state);
            if (addr.pin_code) setValue("pinCode", addr.pin_code);
          }
        } catch {
          // Ignore address prefetch error
        }
      }
      loadSavedAddress();
    }
  }, [user, profile, setValue]);

  // Automatically persist cart & contact snapshot in abandoned_carts as soon as shopper enters valid contact details before payment
  const lastAutoCartSignatureRef = useRef<string>("");
  useEffect(() => {
    if (items.length === 0 || isSubmitting || showOtpModal || showDepositModal) {
      return;
    }
    if (!isValidWhatsAppPhone(watchPhone)) {
      return;
    }

    const signature = JSON.stringify({
      token: checkoutSessionToken,
      phone: watchPhone.trim(),
      email: (watchEmail || "").trim().toLowerCase(),
      name: (watchFullName || "").trim(),
      addr1: (watchAddressLine1 || "").trim(),
      city: (watchCity || "").trim(),
      state: watchState,
      pin: (watchPinCode || "").trim(),
      method: selectedPaymentMethod,
      optIn: watchWhatsappOptIn,
      total: finalPayableTotal,
      items: items.map((i) => `${i.id}:${i.quantity}`),
    });

    if (signature === lastAutoCartSignatureRef.current) {
      return;
    }

    const timer = setTimeout(() => {
      lastAutoCartSignatureRef.current = signature;
      void upsertAbandonedCartSnapshot(watch(), "checkout_started");
    }, 1200);

    return () => clearTimeout(timer);
  }, [
    items,
    isSubmitting,
    showOtpModal,
    showDepositModal,
    checkoutSessionToken,
    watchPhone,
    watchEmail,
    watchFullName,
    watchAddressLine1,
    watchCity,
    watchState,
    watchPinCode,
    selectedPaymentMethod,
    watchWhatsappOptIn,
    finalPayableTotal,
  ]);

  // Handle Switch to UPI / Online Prepaid Discount
  const handleSwitchToPrepaid = () => {
    setValue("paymentMethod", "razorpay");
    setIsPrepaidDiscountApplied(true);
    toast.success("Prepaid discount applied!", {
      description: `Saved ₹${prepaidDiscountValue} by choosing online payment.`,
    });
  };

  // Form Submission Handler
  const onSubmit = async (data: CheckoutFormData) => {
    setSubmissionError(null);

    // Enforce Admin Cart Value Limits
    if (checkoutSettings?.min_order_amount && checkoutSettings.min_order_amount > 0 && summary.total < checkoutSettings.min_order_amount) {
      const errMsg = `Minimum order amount is ₹${checkoutSettings.min_order_amount}. Please add more items to checkout.`;
      setSubmissionError(errMsg);
      toast.error("Cart Value Too Low", { description: errMsg });
      return;
    }

    if (checkoutSettings?.max_order_amount && checkoutSettings.max_order_amount > 0 && summary.total > checkoutSettings.max_order_amount) {
      const errMsg = `Maximum allowed order limit is ₹${checkoutSettings.max_order_amount}. Please reduce items or contact support.`;
      setSubmissionError(errMsg);
      toast.error("Order Limit Exceeded", { description: errMsg });
      return;
    }

    // Enforce COD Ceiling Limit
    const maxCodLimit = checkoutSettings?.security?.max_cod_order_limit ?? 10000;
    if (data.paymentMethod === "cod" && summary.total > maxCodLimit) {
      const errMsg = `Cash on Delivery is unavailable for orders above ₹${maxCodLimit}. Please select an online payment option.`;
      setSubmissionError(errMsg);
      toast.error("COD Limit Exceeded", { description: errMsg });
      return;
    }

    // If COD is blocked by RTO validation, reject
    if (data.paymentMethod === "cod" && !rtoValidation.allowed) {
      const errMsg =
        rtoValidation.blockReason ||
        "Cash on Delivery is unavailable for this order. Please select an online payment method.";
      setSubmissionError(errMsg);
      toast.error("COD Restricted", { description: errMsg });
      return;
    }

    // Verify customer's phone number via OTP:
    // - COD_RTO_VERIFICATION: Requires Indian 10-digit mobile + always triggers OTP
    // - CHECKOUT (Prepaid): Indian numbers skip OTP only if authenticated user's own profile phone is verified;
    //   International +E.164 numbers proceed straight to online prepaid payment.
    const isSubmittedIndianPhone = isIndianPhoneInput(data.phone);
    if (data.paymentMethod === "cod" && !isSubmittedIndianPhone) {
      const errMsg =
        "Cash on Delivery is available for 10-digit Indian mobile numbers only. Please choose online payment.";
      setSubmissionError(errMsg);
      toast.error("Indian Mobile Required for COD", { description: errMsg });
      return;
    }

    const cleanSubmittedPhone = isSubmittedIndianPhone ? sanitizeMobileNumber(data.phone) : "";
    const isCodFlow = data.paymentMethod === "cod";
    const isOwnProfilePhoneAlreadyVerified =
      Boolean(isAuthenticated && profile?.phone_verified) &&
      sanitizeMobileNumber(profile?.phone) === cleanSubmittedPhone;

    const needsOtp = isSubmittedIndianPhone
      ? isCodFlow
        ? verifiedCodPhone !== cleanSubmittedPhone
        : verifiedPhone !== cleanSubmittedPhone && !isOwnProfilePhoneAlreadyVerified
      : false;

    if (needsOtp) {
      setPendingFormData(data);
      setShowOtpModal(true);
      return;
    }

    // If COD requires Partial Deposit (Score 51-70 or SKU deposit)
    if (data.paymentMethod === "cod" && rtoValidation.requiresDeposit) {
      setPendingFormData(data);
      await upsertAbandonedCartSnapshot(data, "payment_initiated", "COD advance shipping deposit initiated");
      setShowDepositModal(true);
      return;
    }

    // Standard Order Execution (Prepaid or Verified COD)
    await processOrderExecution(data, {
      isVerifiedCod: data.paymentMethod === "cod",
      isPartialDeposit: false,
      verificationType: data.paymentMethod === "cod" ? "otp_whatsapp" : undefined,
    });
  };

  // Build standardized shipping address & pricing snapshot from form data
  const buildCheckoutSnapshot = (data: CheckoutFormData) => {
    const isCod = data.paymentMethod === "cod";
    const orderShippingAddress = {
      full_name: data.fullName,
      phone: data.phone,
      email: data.email,
      address_line_1: data.addressLine1,
      address_line_2: data.addressLine2 || null,
      city: data.city,
      state: data.state,
      pin_code: data.pinCode,
      country: data.country || "India",
    };

    const isDiscountActive = isPrepaidDiscountApplied && !isCod;
    const finalPayable = isDiscountActive ? finalPayableTotal : summary.total;
    const finalDiscount = summary.discount + (isDiscountActive ? prepaidDiscountValue : 0);
    const couponCode = summary.appliedCoupon?.code || (isDiscountActive ? "PREPAID50" : null);

    const itemsSnapshot = items.map((item) => ({
      product_id: item.productId && item.productId.length === 36 ? item.productId : null,
      variant_id: item.variantId && item.variantId.length === 36 ? item.variantId : null,
      bundle_id: item.bundleId && item.bundleId.length === 36 ? item.bundleId : null,
      product_name: item.productName,
      variant_name: item.variantName || item.bundleName || null,
      sku: item.sku || null,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      total_price: item.unitPrice * item.quantity,
      image_url: item.imageUrl,
    }));

    const serverItemsInput = items.map((item) => ({
      productId: item.productId,
      variantId: item.variantId || null,
      bundleId: item.bundleId || null,
      quantity: item.quantity,
    }));

    return {
      isCod,
      orderShippingAddress,
      finalPayable,
      finalDiscount,
      couponCode,
      itemsSnapshot,
      serverItemsInput,
    };
  };

  // Upsert abandoned cart snapshot before opening online/deposit payment modal
  const upsertAbandonedCartSnapshot = async (
    data: CheckoutFormData,
    status: "checkout_started" | "payment_initiated" | "payment_cancelled" | "payment_failed",
    notes?: string | null
  ): Promise<string | null> => {
    try {
      const snap = buildCheckoutSnapshot(data);
      const isIndian = isIndianPhoneInput(data.phone);
      const cleanPhone = isIndian ? sanitizeMobileNumber(data.phone) : data.phone.trim();
      const checkoutUrl =
        typeof window !== "undefined" ? `${window.location.origin}/checkout` : undefined;
      const { data: cartId, error } = await (supabase.rpc as any)("upsert_abandoned_cart", {
        p_session_token: checkoutSessionToken,
        p_user_id: user?.id || null,
        p_email: data.email || "",
        p_phone: cleanPhone,
        p_customer_name: data.fullName || null,
        p_phone_verified: isIndian ? verifiedPhone === cleanPhone || isProfilePhoneVerifiedForWatch : false,
        p_payment_method: data.paymentMethod,
        p_status: status,
        p_items: snap.itemsSnapshot,
        p_subtotal: summary.subtotal,
        p_discount_amount: snap.finalDiscount,
        p_shipping_amount: summary.shipping,
        p_tax_amount: summary.tax,
        p_total: snap.finalPayable,
        p_currency: "INR",
        p_coupon_code: snap.couponCode,
        p_shipping_address: snap.orderShippingAddress,
        p_billing_address: snap.orderShippingAddress,
        p_notes: notes || null,
        p_whatsapp_opt_in: data.whatsappOptIn ?? true,
        p_checkout_url: checkoutUrl || null,
      });
      if (error) {
        console.warn("[Checkout] upsert_abandoned_cart notice:", error.message);
        return null;
      }
      return typeof cartId === "string" ? cartId : null;
    } catch (err) {
      console.warn("[Checkout] Failed to snapshot abandoned cart:", err);
      return null;
    }
  };

  // Update abandoned cart outcome when payment modal is cancelled or fails
  const markAbandonedCartOutcome = async (
    status: "payment_initiated" | "payment_cancelled" | "payment_failed",
    providerOrderId?: string | null,
    failureReason?: string | null
  ) => {
    try {
      await (supabase.rpc as any)("mark_abandoned_cart_status", {
        p_session_token: checkoutSessionToken,
        p_status: status,
        p_provider_order_id: providerOrderId || null,
        p_failure_reason: failureReason || null,
      });
    } catch (err) {
      console.warn("[Checkout] mark_abandoned_cart_status notice:", err);
    }
  };

  // Core Order Processing Pipeline (Server-Authoritative via create-checkout-order)
  const processOrderExecution = async (
    data: CheckoutFormData,
    options: {
      isVerifiedCod?: boolean;
      isPartialDeposit?: boolean;
      depositAmountPaid?: number;
      depositPaymentId?: string;
      verificationType?: string;
      overrideProof?: {
        verificationId?: string | null;
        verificationProof?: string | null;
      };
    } = {}
  ) => {
    setIsSubmitting(true);
    setSubmissionError(null);

    const snap = buildCheckoutSnapshot(data);
    const isCod = snap.isCod;
    const activeProof = options.overrideProof || verifiedProof;

    try {
      // ── 1. COD Path: Authoritative server-side order creation & coupon redemption ──
      if (isCod) {
        const { data: codResult, error: codErr } = await supabase.functions.invoke(
          "create-checkout-order",
          {
            body: {
              mode: "cod",
              email: data.email,
              phone: data.phone,
              shippingAddress: snap.orderShippingAddress,
              items: snap.serverItemsInput,
              couponCode: appliedCoupon?.code || null,
              sessionToken: checkoutSessionToken,
              verificationId: activeProof?.verificationId || null,
              verificationProof: activeProof?.verificationProof || null,
              saveToAddressBook: data.saveToAddressBook,
              whatsappOptIn: data.whatsappOptIn,
            },
          }
        );

        if (codErr || !codResult?.success || !codResult?.orderId) {
          throw new Error(codResult?.error || codErr?.message || "Unable to place Cash on Delivery order.");
        }

        const completedOrderData = {
          id: codResult.orderId,
          order_number: codResult.orderNumber,
          email: data.email,
          phone: data.phone,
          items: [...items],
          subtotal: codResult.summary?.subtotal ?? summary.subtotal,
          discount: codResult.summary?.discount ?? snap.finalDiscount,
          shipping: codResult.summary?.shipping ?? summary.shipping,
          total: codResult.summary?.total ?? snap.finalPayable,
          payment_method: "cod",
          payment_status: "pending",
          shipping_address: snap.orderShippingAddress,
          created_at: new Date().toISOString(),
        };

        clearCart();
        rotateCheckoutSessionToken();
        setIsSubmitting(false);

        toast.success("Order Placed Successfully!", {
          description: `Order #${codResult.orderNumber} has been received.`,
        });

        navigate("/order-confirmation", {
          state: { order: completedOrderData },
          replace: true,
        });
        return;
      }

      // ── 2. Online Payment (Razorpay) Path: Server creates cart snapshot + Razorpay order ──
      const provider = getPaymentProvider("razorpay");
      if (!provider) {
        throw new Error("Payment gateway is not configured.");
      }

      const { data: sessionData, error: sessionErr } = await supabase.functions.invoke(
        "create-checkout-order",
        {
          body: {
            mode: "online",
            email: data.email,
            phone: data.phone,
            shippingAddress: snap.orderShippingAddress,
            items: snap.serverItemsInput,
            couponCode: appliedCoupon?.code || null,
            applyPrepaidDiscount: isPrepaidDiscountApplied,
            sessionToken: checkoutSessionToken,
            verificationId: activeProof?.verificationId || null,
            verificationProof: activeProof?.verificationProof || null,
            saveToAddressBook: data.saveToAddressBook,
            whatsappOptIn: data.whatsappOptIn,
            checkoutUrl:
              typeof window !== "undefined" ? `${window.location.origin}/checkout` : undefined,
          },
        }
      );

      if (sessionErr || !sessionData?.success || !sessionData?.providerOrderId) {
        throw new Error(sessionData?.error || sessionErr?.message || "Unable to initialize secure payment session.");
      }

      const abandonedCartId = sessionData.abandonedCartId;
      const reservedOrderNumber = sessionData.orderNumber || "";
      const session = {
        sessionId: abandonedCartId,
        abandonedCartId,
        providerOrderId: sessionData.providerOrderId,
        amount: Number(sessionData.amount),
        currency: sessionData.currency || "INR",
        keyId: sessionData.keyId,
        notes: {
          customer_name: data.fullName,
          customer_email: data.email,
          customer_phone: data.phone,
          order_number: reservedOrderNumber,
        },
      };

      await provider.openCheckout(session, {
        onSuccess: async (paymentRes) => {
          try {
            const verification = await provider.verifyPayment({
              ...paymentRes,
              abandonedCartId,
            });
            if (!verification.success || !verification.orderId) {
              throw new Error(verification.message || "Payment signature verification failed.");
            }

            const completedOrderData = {
              id: verification.orderId,
              order_number: verification.orderNumber || reservedOrderNumber,
              email: data.email,
              phone: data.phone,
              items: [...items],
              subtotal: sessionData.summary?.subtotal ?? summary.subtotal,
              discount: sessionData.summary?.discount ?? snap.finalDiscount,
              shipping: sessionData.summary?.shipping ?? summary.shipping,
              total: sessionData.summary?.total ?? snap.finalPayable,
              payment_method: "razorpay",
              payment_status: "paid",
              payment_id: paymentRes.paymentId,
              shipping_address: snap.orderShippingAddress,
              created_at: new Date().toISOString(),
            };

            clearCart();
            rotateCheckoutSessionToken();
            setIsSubmitting(false);

            toast.success("Payment Received & Order Placed!", {
              description: `Order #${completedOrderData.order_number} is confirmed.`,
            });

            navigate("/order-confirmation", {
              state: { order: completedOrderData },
              replace: true,
            });
          } catch (vErr: any) {
            console.error("[Checkout] Verification failure:", vErr);
            await markAbandonedCartOutcome(
              "payment_failed",
              session.providerOrderId,
              vErr.message || "Payment signature verification failed."
            );
            toast.error("Payment Verification Failed", {
              description:
                vErr.message ||
                "Unable to securely verify payment. Please contact support if your account was debited.",
            });
            setIsSubmitting(false);
          }
        },
        onFailure: async (err) => {
          setIsSubmitting(false);
          const errorMsg = err.message || err.description || "Payment was declined or cancelled.";
          await markAbandonedCartOutcome("payment_failed", session.providerOrderId, errorMsg);
          setSubmissionError(errorMsg);
          toast.error("Payment Failed", { description: errorMsg });
        },
        onDismiss: async () => {
          setIsSubmitting(false);
          await markAbandonedCartOutcome(
            "payment_cancelled",
            session.providerOrderId,
            "Customer closed payment window before completing payment."
          );
          toast.info("Payment window closed. You can retry or select another payment option.");
        },
      });
    } catch (err: any) {
      console.error("[Checkout] Error:", err);
      setIsSubmitting(false);
      const errorMsg = err.message || "Failed to process order. Please try again.";
      setSubmissionError(errorMsg);
      toast.error(errorMsg);
    }
  };

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg-secondary)]/60 pb-28 sm:pb-24 pt-2.5 sm:pt-6">
      <SEOHead
        title="Secure Checkout"
        description="Complete your purchase with encrypted SSL checkout. Instant order confirmation for stationery and desk essentials."
        canonicalPath="/checkout"
        noIndex={true}
      />

      <Container>
        {/* Breadcrumb Navigation - hidden on small mobile to maximize visible form area */}
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Cart", href: "/cart" },
            { label: "Checkout", current: true },
          ]}
          className="hidden sm:block mb-4 sm:mb-6"
        />

        {/* Page Header - Compact & sleek on mobile */}
        <div className="mb-3 sm:mb-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/cart"
              className="inline-flex sm:hidden h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 shadow-2xs shrink-0"
              aria-label="Back to Cart"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="hidden sm:inline-flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-primary)]/15 text-[var(--color-primary-dark)] shadow-2xs">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-heading text-lg sm:text-2xl font-extrabold tracking-tight text-[var(--color-text-primary)] leading-tight flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-[var(--color-primary)] sm:hidden shrink-0" />
                Secure Checkout
              </h1>
              <p className="hidden sm:flex mt-0.5 text-xs text-[var(--color-text-secondary)] items-center gap-1.5">
                256-bit SSL encrypted checkout. Your information is safe &amp; confidential.
              </p>
            </div>
          </div>

          <Link
            to="/cart"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Cart
          </Link>
        </div>

        {/* Dynamic Prepaid Conversion Nudge Banner */}
        {selectedPaymentMethod === "cod" && rtoValidation.prepaidIncentive?.eligible && (
          <div className="mb-3 sm:mb-6">
            <PrepaidIncentiveBanner
              discountAmount={prepaidDiscountValue}
              message={rtoValidation.prepaidIncentive.message}
              onSwitchToPrepaid={handleSwitchToPrepaid}
            />
          </div>
        )}

        {/* 3-Step Visual Stepper per PRD §8.5 */}
        <div className="mb-6 rounded-[var(--radius-card)] bg-white border border-[var(--color-border)] p-3 sm:p-4 shadow-2xs">
          <div className="flex items-center justify-between max-w-xl mx-auto text-xs sm:text-sm font-medium">
            <div className="flex items-center gap-2 text-[var(--color-primary-dark)]">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--color-primary)] text-white text-xs font-bold">1</span>
              <span className="font-semibold">Address</span>
            </div>
            <div className="h-0.5 flex-1 mx-2 sm:mx-4 bg-[var(--color-primary)]/40" />
            <div className="flex items-center gap-2 text-[var(--color-primary-dark)]">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--color-primary)] text-white text-xs font-bold">2</span>
              <span className="font-semibold">Delivery</span>
            </div>
            <div className="h-0.5 flex-1 mx-2 sm:mx-4 bg-[var(--color-border)]" />
            <div className="flex items-center gap-2 text-[var(--color-text-secondary)]">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--color-paper)] border border-[var(--color-border)] text-[var(--color-text-secondary)] text-xs font-bold">3</span>
              <span>Payment</span>
            </div>
          </div>
        </div>

        {/* Two-Column Grid: Form (Left 65%) + Order Summary (Right 35%) */}
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-12 lg:items-start">
            {/* Left 65% Column: Steps 1 & 2 */}
            <div className="space-y-4 sm:space-y-6 lg:col-span-7 xl:col-span-8">
              {/* Step 1: Contact & Shipping Address Card */}
              <div className="rounded-[var(--radius-card)] border border-slate-200/80 bg-white p-3.5 sm:p-6 lg:p-8 shadow-xs space-y-4 sm:space-y-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 sm:pb-4">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="flex h-6 w-6 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-[var(--color-primary)] font-heading text-xs sm:text-sm font-bold text-white shadow-xs shrink-0">
                      1
                    </div>
                    <div>
                      <h2 className="font-heading text-sm sm:text-lg font-bold text-[var(--color-text-primary)] leading-tight">
                        Contact &amp; Shipping Details
                      </h2>
                      <p className="text-[10px] sm:text-xs text-[var(--color-text-secondary)]">Where should we deliver your order?</p>
                    </div>
                  </div>
                </div>

                {/* Contact Information Fields */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="Email Address (Optional)"
                    type="email"
                    placeholder="e.g. rahul@example.com"
                    leftIcon={<Mail className="h-4 w-4" />}
                    error={errors.email?.message}
                    {...register("email")}
                  />

                  <Input
                    label="WhatsApp / Mobile Number"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="9876543210 or +14155552671"
                    required
                    leftIcon={<Phone className="h-4 w-4" />}
                    rightIcon={
                      isPhoneVerified ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ) : undefined
                    }
                    error={errors.phone?.message}
                    helperText={
                      isPhoneVerified
                        ? isIndianWatchPhone
                          ? "Phone number verified ✓"
                          : "Valid international WhatsApp number ✓"
                        : "10-digit Indian mobile (OTP verified) or +E.164 international format"
                    }
                    {...phoneRegister}
                    onChange={(e) => {
                      e.target.value = sanitizeCheckoutPhoneInput(e.target.value);
                      phoneRegister.onChange(e);
                    }}
                  />
                </div>

                {/* Non-intrusive WhatsApp Updates Opt-in */}
                <div className="pt-0.5">
                  <Checkbox
                    id="whatsappOptIn"
                    checked={watchWhatsappOptIn}
                    onChange={(e) => setValue("whatsappOptIn", e.target.checked)}
                    label="Send me order confirmations, tracking & cart reminders on WhatsApp"
                    labelClassName="text-xs font-medium text-[var(--color-text-secondary)]"
                  />
                </div>

                {/* Shipping Address Fields */}
                <div className="space-y-4 pt-2 border-t border-slate-100">
                  <Input
                    label="Full Recipient Name"
                    placeholder="e.g. Rahul Sharma"
                    required
                    leftIcon={<User className="h-4 w-4" />}
                    error={errors.fullName?.message}
                    {...register("fullName")}
                  />

                  <Input
                    label="Address Line 1 (Flat, House No., Building, Street)"
                    placeholder="Flat 402, Lotus Apartments, MG Road"
                    required
                    leftIcon={<Building className="h-4 w-4" />}
                    error={errors.addressLine1?.message}
                    {...register("addressLine1")}
                  />

                  <Input
                    label="Address Line 2 (Area, Landmark — Optional)"
                    placeholder="Near City Hospital / Opp. Metro Station"
                    leftIcon={<MapPin className="h-4 w-4" />}
                    error={errors.addressLine2?.message}
                    {...register("addressLine2")}
                  />

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Input
                      label="City"
                      placeholder="e.g. Mumbai"
                      required
                      error={errors.city?.message}
                      {...register("city")}
                    />

                    <Select
                      label="State"
                      required
                      error={errors.state?.message}
                      {...register("state")}
                    >
                      {INDIAN_STATES.map((stateName) => (
                        <option key={stateName} value={stateName}>
                          {stateName}
                        </option>
                      ))}
                    </Select>

                    <Input
                      label="PIN Code"
                      placeholder="e.g. 400001"
                      required
                      error={errors.pinCode?.message}
                      {...register("pinCode")}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Country"
                      value="India 🇮🇳"
                      disabled
                      className="bg-[var(--color-bg-tertiary)]/70 font-semibold"
                    />
                  </div>

                  {isAuthenticated && (
                    <div className="pt-2">
                      <Checkbox
                        id="saveToAddressBook"
                        label="Save this address to my Address Book for future orders"
                        {...register("saveToAddressBook")}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Step 2: Payment Method Card */}
              <div className="rounded-[var(--radius-card)] border border-slate-200/80 bg-white p-4 sm:p-6 lg:p-8 shadow-xs space-y-5 sm:space-y-6">
                <div className="flex items-center gap-2.5 sm:gap-3 border-b border-slate-100 pb-3 sm:pb-4">
                  <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-[var(--color-primary)] font-heading text-xs sm:text-sm font-bold text-white shadow-xs shrink-0">
                    2
                  </div>
                  <div>
                    <h2 className="font-heading text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
                      Payment Method
                    </h2>
                    <p className="text-[11px] sm:text-xs text-[var(--color-text-secondary)]">
                      Choose how you would like to pay for your order
                    </p>
                  </div>
                </div>

                {/* Radio Options Grid */}
                <div className="space-y-3">
                  {/* Option 1: Razorpay / Online Payment (Shown only when enabled in Admin Settings) */}
                  {isRazorpayEnabled && (
                    <label
                      className={cn(
                        "flex cursor-pointer flex-col gap-2.5 sm:gap-3 rounded-2xl border p-3.5 sm:p-4.5 transition-all relative overflow-hidden",
                        selectedPaymentMethod === "razorpay"
                          ? "border-[var(--color-primary)] bg-[var(--color-primary)]/5 ring-2 ring-[var(--color-primary)]/20 shadow-xs"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-start gap-2.5 sm:gap-3 flex-1 min-w-0">
                          {/* Custom Radio Button */}
                          <div className="relative flex items-center justify-center mt-0.5 shrink-0">
                            <input
                              type="radio"
                              value="razorpay"
                              className="sr-only peer"
                              {...register("paymentMethod")}
                            />
                            <div
                              className={cn(
                                "h-4.5 w-4.5 rounded-full border-2 transition-all duration-200 flex items-center justify-center bg-white shadow-2xs",
                                selectedPaymentMethod === "razorpay"
                                  ? "border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/20"
                                  : "border-slate-300 peer-hover:border-slate-400"
                              )}
                            >
                              <div
                                className={cn(
                                  "h-2 w-2 rounded-full bg-[var(--color-primary)] transition-transform duration-200",
                                  selectedPaymentMethod === "razorpay" ? "scale-100" : "scale-0"
                                )}
                              />
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1.5 flex-nowrap">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <img
                                  src="/Payment Option/Razorpay_logo.svg"
                                  alt="Razorpay"
                                  className="h-4 sm:h-5 w-auto max-w-[95px] sm:max-w-[120px] object-contain shrink-0"
                                />
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 shrink-0">
                                  Recommended
                                </span>
                                {isPrepaidDiscountApplied && (
                                  <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-amber-800 shrink-0">
                                    Save ₹{prepaidDiscountValue}
                                  </span>
                                )}
                              </div>
                            </div>
                            <p className="text-[11px] sm:text-xs text-[var(--color-text-secondary)] mt-1 leading-snug">
                              Google Pay, PhonePe, Paytm, UPI, Cards &amp; NetBanking
                            </p>
                          </div>
                        </div>

                        <div className="hidden sm:flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-1 rounded-lg shadow-2xs mt-0.5 shrink-0">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          <span>100% Secure</span>
                        </div>
                      </div>

                      {selectedPaymentMethod === "razorpay" && (
                        <div className="mt-1 rounded-xl bg-emerald-50/80 border border-emerald-200/70 p-2.5 sm:p-3 text-[11px] sm:text-xs text-slate-700 space-y-2">
                          {/* 4 Brand Logos Grid: 100% responsive 4-column layout */}
                          <div className="grid grid-cols-4 gap-1.5 w-full">
                            <span className="bg-white border border-slate-200/90 py-1 px-1 rounded-lg shadow-2xs flex items-center justify-center h-7 sm:h-8 transition-transform hover:scale-105" title="UPI">
                              <img src="/Payment Option/UPI-Logo.svg" alt="UPI" className="h-3.5 sm:h-4 w-auto max-h-3.5 sm:max-h-4 max-w-[40px] sm:max-w-[46px] object-contain" />
                            </span>
                            <span className="bg-white border border-slate-200/90 py-1 px-1 rounded-lg shadow-2xs flex items-center justify-center h-7 sm:h-8 transition-transform hover:scale-105" title="Google Pay">
                              <img src="/Payment Option/Google_PayLogo.svg" alt="Google Pay" className="h-3 sm:h-3.5 w-auto max-h-3 sm:max-h-3.5 max-w-[42px] sm:max-w-[48px] object-contain" />
                            </span>
                            <span className="bg-white border border-slate-200/90 py-1 px-1 rounded-lg shadow-2xs flex items-center justify-center h-7 sm:h-8 transition-transform hover:scale-105" title="PhonePe">
                              <img src="/Payment Option/PhonePe_Logo.svg" alt="PhonePe" className="h-3.5 sm:h-4 w-auto max-h-3.5 sm:max-h-4 max-w-[40px] sm:max-w-[46px] object-contain" />
                            </span>
                            <span className="bg-white border border-slate-200/90 py-1 px-1 rounded-lg shadow-2xs flex items-center justify-center h-7 sm:h-8 transition-transform hover:scale-105" title="Paytm">
                              <img src="/Payment Option/Paytm_Logo.svg" alt="Paytm" className="h-3 sm:h-3.5 w-auto max-h-3 sm:max-h-3.5 max-w-[38px] sm:max-w-[44px] object-contain" />
                            </span>
                          </div>

                          {/* Security Micro-Footer */}
                          <div className="flex items-center gap-1 border-t border-emerald-200/50 pt-1.5 text-[10px] sm:text-[11px] text-emerald-800 font-medium">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                            <span>Instant order dispatch &amp; 100% secure payment</span>
                          </div>
                        </div>
                      )}
                    </label>
                  )}

                  {/* Option 2: Cash on Delivery (COD) - RTO Controlled */}
                  <div className="space-y-2.5">
                    <label
                      className={cn(
                        "flex cursor-pointer flex-col gap-2.5 sm:gap-3 rounded-2xl border p-3.5 sm:p-4.5 transition-all relative overflow-hidden",
                        selectedPaymentMethod === "cod"
                          ? "border-[var(--color-primary)] bg-[var(--color-primary)]/5 ring-2 ring-[var(--color-primary)]/20 shadow-xs"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-start gap-2.5 sm:gap-3 flex-1 min-w-0">
                          {/* Custom Radio Button */}
                          <div className="relative flex items-center justify-center mt-0.5 shrink-0">
                            <input
                              type="radio"
                              value="cod"
                              className="sr-only peer"
                              {...register("paymentMethod")}
                            />
                            <div
                              className={cn(
                                "h-4.5 w-4.5 rounded-full border-2 transition-all duration-200 flex items-center justify-center bg-white shadow-2xs",
                                selectedPaymentMethod === "cod"
                                  ? "border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/20"
                                  : "border-slate-300 peer-hover:border-slate-400"
                              )}
                            >
                              <div
                                className={cn(
                                  "h-2 w-2 rounded-full bg-[var(--color-primary)] transition-transform duration-200",
                                  selectedPaymentMethod === "cod" ? "scale-100" : "scale-0"
                                )}
                              />
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1.5 flex-nowrap">
                              <span className="font-heading text-sm sm:text-base font-bold text-[var(--color-text-primary)] leading-tight truncate">
                                Cash on Delivery (COD)
                              </span>

                              {/* RTO Status Badges */}
                              {rtoValidation.requiresOtp && rtoValidation.allowed && (
                                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-amber-800 flex items-center gap-1 shrink-0">
                                  <AlertTriangle className="h-3 w-3" />
                                  OTP Needed
                                </span>
                              )}

                              {rtoValidation.requiresDeposit && rtoValidation.allowed && (
                                <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-blue-800 shrink-0">
                                  ₹{rtoValidation.depositAmount} Advance
                                </span>
                              )}

                              {!rtoValidation.allowed && (
                                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-rose-700 shrink-0">
                                  Unavailable
                                </span>
                              )}
                            </div>

                            <p className="text-[11px] sm:text-xs text-[var(--color-text-secondary)] mt-0.5 leading-snug">
                              Pay in cash or UPI to delivery executive at your doorstep
                            </p>
                          </div>
                        </div>

                        <Banknote className="h-5 w-5 text-slate-400 shrink-0 hidden sm:block mt-0.5" />
                      </div>
                    </label>

                    {/* RTO Validation Step Container */}
                    {selectedPaymentMethod === "cod" && (
                      <div className="pt-1">
                        <RtoValidationStep
                          cartItems={items}
                          cartTotal={summary.total}
                          phone={watchPhone}
                          pincode={watchPinCode}
                          state={watchState}
                          onSwitchToPrepaid={handleSwitchToPrepaid}
                          onRequestDeposit={async () => {
                            const formSnap = watch();
                            setPendingFormData(formSnap);
                            await upsertAbandonedCartSnapshot(formSnap, "payment_initiated", "COD advance shipping deposit initiated");
                            setShowDepositModal(true);
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Right 35% Column: Sticky Order Summary Sidebar */}
            <div className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24 space-y-4">
              <div className="rounded-[var(--radius-card)] border border-slate-200/80 bg-white p-4 sm:p-6 shadow-[var(--shadow-card)] space-y-4 sm:space-y-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 sm:pb-4">
                  <h2 className="font-heading text-lg font-extrabold text-[var(--color-text-primary)]">
                    Order Summary
                  </h2>
                  <span className="rounded-[var(--radius-badge)] bg-[var(--color-primary)]/10 px-2.5 py-0.5 text-xs font-bold text-[var(--color-primary-dark)]">
                    {itemCount} {itemCount === 1 ? "Item" : "Items"}
                  </span>
                </div>

                {/* Line Items Preview List */}
                <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 pt-2 pb-1 px-1 space-y-3">
                  {items.map((item) => (
                    <div key={item.id} className="flex gap-3.5 pt-3 first:pt-1 items-center">
                      <div className="relative h-14 w-14 shrink-0">
                        <div className="h-full w-full overflow-hidden rounded-[var(--radius-button)] bg-[var(--color-bg-secondary)] border border-slate-200/70">
                          <ImageWithFallback
                            src={item.imageUrl}
                            alt={item.productName}
                            aspectRatio="square"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <span className="absolute -top-2 -right-2 z-10 flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-800 px-1 text-[10px] font-bold text-white shadow-sm ring-2 ring-white">
                          {item.quantity}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <h4 className="font-heading text-xs font-bold text-[var(--color-text-primary)] truncate">
                          {item.productName}
                        </h4>
                        <div className="text-[11px] text-[var(--color-text-muted)]">
                          {item.bundleName || item.variantName || `Qty: ${item.quantity}`}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="font-heading text-xs font-bold text-[var(--color-text-primary)]">
                          {formatPrice(item.unitPrice * item.quantity)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Coupon Code Input / Applied Coupon Tag */}
                {appliedCoupon ? (
                  <div className="flex items-center justify-between rounded-[var(--radius-button)] bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20 px-3 py-2 text-xs font-semibold text-[var(--color-primary-dark)]">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                      Promo Code: <strong className="font-mono">{appliedCoupon.code}</strong>
                    </span>
                    <div className="flex items-center gap-2">
                      <span>-{formatPrice(appliedCoupon.discountAmount)}</span>
                      <button
                        type="button"
                        onClick={() => {
                          removeCoupon();
                          toast.info("Promo code removed.");
                        }}
                        className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => {
                          setCouponInput(e.target.value.toUpperCase());
                          if (couponError) setCouponError(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleApplyCoupon();
                          }
                        }}
                        placeholder="Promo / coupon code"
                        aria-label="Coupon code"
                        className="flex-1 rounded-[var(--radius-button)] border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[var(--color-text-primary)] placeholder:text-slate-400 focus:border-[var(--color-primary)] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleApplyCoupon()}
                        disabled={isApplyingCoupon}
                        className="rounded-[var(--radius-button)] border border-[var(--color-primary)] bg-[var(--color-primary)]/10 px-3.5 py-2 text-xs font-bold text-[var(--color-primary-dark)] hover:bg-[var(--color-primary)] hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {isApplyingCoupon ? "Applying..." : "Apply"}
                      </button>
                    </div>
                    {couponError && (
                      <p className="text-[11px] font-medium text-rose-600">{couponError}</p>
                    )}
                  </div>
                )}

                {/* Prepaid Online Discount Tag */}
                {isPrepaidDiscountApplied && selectedPaymentMethod === "razorpay" && (
                  <div className="flex items-center justify-between rounded-[var(--radius-button)] bg-[var(--color-accent)]/10 border border-[var(--color-accent)]/30 px-3 py-2 text-xs font-semibold text-[var(--color-accent)]">
                    <span className="flex items-center gap-1.5">
                      <Zap className="h-3.5 w-3.5 text-[var(--color-accent)] fill-[var(--color-accent)]" />
                      Prepaid Online Discount:
                    </span>
                    <span>-{formatPrice(prepaidDiscountValue)}</span>
                  </div>
                )}

                {/* Pricing Breakdown */}
                <div className="space-y-2.5 border-t border-slate-100 pt-4 text-xs sm:text-sm text-slate-600">
                  <div className="flex justify-between">
                    <span>Items Subtotal</span>
                    <span className="font-semibold text-[var(--color-text-primary)]">{formatPrice(subtotal)}</span>
                  </div>

                  {savings > 0 && (
                    <div className="flex justify-between text-[var(--color-primary)] font-medium">
                      <span>Total Savings</span>
                      <span>-{formatPrice(savings)}</span>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <span>Shipping Rate</span>
                    <span>
                      {summary.isFreeShippingEligible ? (
                        <span className="rounded-[var(--radius-badge)] bg-[var(--color-primary)]/15 px-2 py-0.5 text-xs font-extrabold uppercase text-[var(--color-primary-dark)]">
                          FREE
                        </span>
                      ) : (
                        <span className="font-semibold text-[var(--color-text-primary)]">{formatPrice(summary.shipping)}</span>
                      )}
                    </span>
                  </div>

                  <div className="flex justify-between text-[var(--color-text-secondary)] text-xs">
                    <span>Taxes & GST (Included)</span>
                    <span className="font-medium text-slate-700">₹0</span>
                  </div>

                  {/* Net Payable Total */}
                  <div className="border-t border-slate-200 pt-3">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <span className="font-heading text-base font-extrabold text-[var(--color-text-primary)]">Total Payable</span>
                        <p className="text-[11px] text-[var(--color-text-muted)]">All taxes included</p>
                      </div>
                      <span className="font-heading text-2xl sm:text-3xl font-extrabold text-[var(--color-primary-dark)]">
                        {formatPrice(finalPayableTotal)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Place Order CTA Button */}
                <div className="space-y-3 pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    fullWidth
                    loading={isSubmitting}
                    disabled={selectedPaymentMethod === "cod" && !rtoValidation.allowed}
                    rightIcon={<Check className="h-5 w-5" />}
                    className="py-4 text-base font-bold shadow-[var(--shadow-card)] rounded-[var(--radius-button)]"
                  >
                    {!isPhoneVerified
                      ? `Verify Phone & Order — ${formatPrice(finalPayableTotal)}`
                      : selectedPaymentMethod === "cod" && rtoValidation.requiresDeposit
                      ? `Pay ₹${rtoValidation.depositAmount} Deposit & Order`
                      : `Place Order — ${formatPrice(finalPayableTotal)}`}
                  </Button>

                  <p className="text-center text-[11px] text-[var(--color-text-muted)] flex items-center justify-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                    Guaranteed Safe & Secure Checkout
                  </p>
                </div>

                {/* Trust Seal Banner */}
                <div className="rounded-[var(--radius-card)] bg-[var(--color-bg-secondary)] p-4 border border-slate-100 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center gap-2 font-bold text-slate-800">
                    <RotateCcw className="h-4 w-4 text-[var(--color-primary)]" />
                    <span>7-Day Easy Returns</span>
                  </div>
                  <p className="text-[11px] text-[var(--color-text-secondary)] leading-relaxed">
                    Unused stationery in original packaging can be returned or exchanged within 7 days of delivery.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </form>
      </Container>

      {/* ─── MODULAR OTP VERIFICATION MODAL ─── */}
      <OtpVerificationModal
        isOpen={showOtpModal}
        flow={
          (pendingFormData?.paymentMethod || selectedPaymentMethod) === "cod"
            ? "COD_RTO_VERIFICATION"
            : "CHECKOUT"
        }
        phone={pendingFormData?.phone || watchPhone}
        subtitle={
          selectedPaymentMethod === "cod" && rtoValidation.requiresDeposit
            ? "Verify your mobile number before advance payment"
            : selectedPaymentMethod === "cod"
            ? "Verify your mobile number to confirm your COD order"
            : "Verify your mobile number to proceed to payment"
        }
        submitLabel={
          selectedPaymentMethod === "cod" && rtoValidation.requiresDeposit
            ? "Verify & Continue"
            : selectedPaymentMethod === "razorpay"
            ? "Verify & Continue to Payment"
            : "Verify & Place Order"
        }
        onClose={() => setShowOtpModal(false)}
        onAlreadyVerified={async (info) => {
          // Only bypass OTP on prepaid CHECKOUT when server confirms phone belongs to the signed-in caller
          const activeData = pendingFormData;
          if (!activeData || activeData.paymentMethod === "cod") return;
          if (!info?.belongsToCaller) {
            toast.error("Verification Required", {
              description:
                info?.message ||
                "This mobile number belongs to an existing account. Please sign in or use your own verified number.",
            });
            setShowOtpModal(false);
            return;
          }
          setShowOtpModal(false);
          const cleanPhone = sanitizeMobileNumber(activeData.phone);
          setVerifiedPhone(cleanPhone);
          await processOrderExecution(activeData, {
            isVerifiedCod: false,
            isPartialDeposit: false,
          });
        }}
        onSuccess={async (verificationData) => {
          setShowOtpModal(false);
          const activeData = pendingFormData;
          if (activeData) {
            const cleanPhone = sanitizeMobileNumber(activeData.phone);
            const proofObj = {
              verificationId: verificationData?.verificationId || null,
              verificationProof: verificationData?.verificationProof || null,
            };
            setVerifiedPhone(cleanPhone);
            setVerifiedProof(proofObj);
            if (activeData.paymentMethod === "cod") {
              setVerifiedCodPhone(cleanPhone);
            }

            if (activeData.paymentMethod === "cod" && rtoValidation.requiresDeposit) {
              setShowDepositModal(true);
              return;
            }

            await processOrderExecution(activeData, {
              isVerifiedCod: activeData.paymentMethod === "cod",
              isPartialDeposit: false,
              verificationType: activeData.paymentMethod === "cod" ? "otp_whatsapp" : undefined,
              overrideProof: proofObj,
            });
          }
        }}
        onSwitchToPrepaid={selectedPaymentMethod === "cod" ? handleSwitchToPrepaid : undefined}
        prepaidDiscount={prepaidDiscountValue}
      />

      {/* ─── MODULAR PARTIAL DEPOSIT MODAL ─── */}
      <PartialDepositFlow
        isOpen={showDepositModal}
        depositAmount={rtoValidation.depositAmount || 99}
        totalPayable={finalPayableTotal}
        phone={pendingFormData?.phone || watchPhone}
        email={pendingFormData?.email || watch("email")}
        fullName={pendingFormData?.fullName || watch("fullName")}
        cartItems={items}
        checkoutPayload={
          pendingFormData
            ? {
                email: pendingFormData.email,
                phone: pendingFormData.phone,
                shippingAddress: buildCheckoutSnapshot(pendingFormData).orderShippingAddress,
                items: buildCheckoutSnapshot(pendingFormData).serverItemsInput,
                couponCode: appliedCoupon?.code || null,
                sessionToken: checkoutSessionToken,
                verificationId: verifiedProof?.verificationId || null,
                verificationProof: verifiedProof?.verificationProof || null,
                saveToAddressBook: pendingFormData.saveToAddressBook,
                whatsappOptIn: pendingFormData.whatsappOptIn,
                checkoutUrl:
                  typeof window !== "undefined" ? `${window.location.origin}/checkout` : undefined,
              }
            : null
        }
        onClose={() => setShowDepositModal(false)}
        onPaymentCancelled={() => {
          markAbandonedCartOutcome("payment_cancelled", null, "Customer cancelled COD advance deposit payment.");
        }}
        onPaymentFailed={(reason) => {
          markAbandonedCartOutcome("payment_failed", null, reason);
        }}
        onDepositSuccess={async (paymentDetails) => {
          setShowDepositModal(false);
          if (pendingFormData && paymentDetails?.orderId) {
            const snap = buildCheckoutSnapshot(pendingFormData);
            const completedOrderData = {
              id: paymentDetails.orderId,
              order_number: paymentDetails.orderNumber,
              email: pendingFormData.email,
              phone: pendingFormData.phone,
              items: [...items],
              subtotal: paymentDetails.summary?.subtotal ?? summary.subtotal,
              discount: paymentDetails.summary?.discount ?? snap.finalDiscount,
              shipping: paymentDetails.summary?.shipping ?? summary.shipping,
              total: paymentDetails.summary?.total ?? snap.finalPayable,
              payment_method: "cod",
              payment_status: "partial",
              payment_id: paymentDetails.paymentId,
              shipping_address: snap.orderShippingAddress,
              created_at: new Date().toISOString(),
            };

            clearCart();
            rotateCheckoutSessionToken();
            toast.success("Advance Deposit Paid & Order Confirmed!", {
              description: `Order #${paymentDetails.orderNumber} is confirmed.`,
            });
            navigate("/order-confirmation", {
              state: { order: completedOrderData },
              replace: true,
            });
          }
        }}
        onSwitchToFullPrepaid={handleSwitchToPrepaid}
        prepaidDiscount={prepaidDiscountValue}
      />
    </div>
  );
};

export default CheckoutPage;
