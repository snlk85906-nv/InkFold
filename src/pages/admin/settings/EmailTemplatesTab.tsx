import React, { useState, useEffect, useRef, useMemo } from "react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useUpdateStoreSetting } from "@/hooks/useAdminSettings";
import { supabase } from "@/lib/supabase";
import type {
  BrandAssets,
  CustomEmailTemplate,
  EmailEventType,
  EmailHeaderStyle,
  EmailTemplatesConfig,
  StoreInfo,
} from "@/types/storeSettings";
import {
  DEFAULT_EMAIL_TEMPLATES,
  DEFAULT_STORE_INFO,
} from "@/config/defaultStoreSettings";
import { BrandLogo } from "@/components/common/BrandLogo";
import { uploadBrandAsset } from "@/utils/supabaseStorage";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Mail,
  Save,
  Loader2,
  CheckCircle2,
  Truck,
  ShoppingCart,
  PackageCheck,
  Star,
  Sparkles,
  Palette,
  Upload,
  Trash2,
  Monitor,
  Smartphone,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Plus,
  Copy,
  Send,
  Code2,
  Eye,
  Search,
  Check,
  SlidersHorizontal,
  X,
  FilePlus2,
  AlertCircle,
} from "lucide-react";

type SystemTemplateKey =
  | "order_confirmation"
  | "shipping_notification"
  | "delivery_confirmation"
  | "review_request"
  | "abandoned_cart"
  | "welcome";

interface SamplePreviewData {
  customer_name: string;
  order_number: string;
  tracking_number: string;
  courier: string;
  coupon_code: string;
}

const DEFAULT_SAMPLE_DATA: SamplePreviewData = {
  customer_name: "Aarav Sharma",
  order_number: "IF-98241",
  tracking_number: "DLV-781923812",
  courier: "Delhivery Express",
  coupon_code: "INK15",
};

const LEGACY_PRIMARY_HEXES = new Set(["#00B67A", "#059669", "#047857", "#065F46"]);

function normalizePrimaryColor(color?: string): string {
  if (!color || LEGACY_PRIMARY_HEXES.has(color.trim().toUpperCase())) {
    return "#4F46E5";
  }
  return color;
}

function mergeEmailTemplates(dbEmails?: Partial<EmailTemplatesConfig> | null): EmailTemplatesConfig {
  const legacyPrimary = dbEmails?.order_confirmation?.primary_color;
  const resolvedPrimary = normalizePrimaryColor(
    dbEmails?.branding?.primary_color ||
      legacyPrimary ||
      DEFAULT_EMAIL_TEMPLATES.branding?.primary_color
  );
  const resolvedShowLogo =
    dbEmails?.branding?.show_logo ??
    dbEmails?.order_confirmation?.show_logo ??
    DEFAULT_EMAIL_TEMPLATES.branding?.show_logo ??
    true;
  const resolvedFooter =
    dbEmails?.branding?.footer_text ||
    dbEmails?.order_confirmation?.footer_text ||
    DEFAULT_EMAIL_TEMPLATES.branding?.footer_text ||
    "";

  return {
    branding: {
      ...DEFAULT_EMAIL_TEMPLATES.branding!,
      ...(dbEmails?.branding || {}),
      show_logo: resolvedShowLogo,
      primary_color: resolvedPrimary,
      footer_text: resolvedFooter,
    },
    active_variants: {
      ...(dbEmails?.active_variants || {}),
    },
    custom_templates: Array.isArray(dbEmails?.custom_templates)
      ? dbEmails!.custom_templates
      : [],
    order_confirmation: {
      ...DEFAULT_EMAIL_TEMPLATES.order_confirmation,
      ...(dbEmails?.order_confirmation || {}),
      show_logo: resolvedShowLogo,
      primary_color: resolvedPrimary,
      footer_text: resolvedFooter,
    },
    shipping_notification: {
      ...DEFAULT_EMAIL_TEMPLATES.shipping_notification,
      ...(dbEmails?.shipping_notification || {}),
    },
    delivery_confirmation: {
      ...DEFAULT_EMAIL_TEMPLATES.delivery_confirmation!,
      ...(dbEmails?.delivery_confirmation || {}),
    },
    review_request: {
      ...DEFAULT_EMAIL_TEMPLATES.review_request!,
      ...(dbEmails?.review_request || {}),
    },
    abandoned_cart: {
      ...DEFAULT_EMAIL_TEMPLATES.abandoned_cart,
      ...(dbEmails?.abandoned_cart || {}),
    },
    welcome: {
      ...DEFAULT_EMAIL_TEMPLATES.welcome!,
      ...(dbEmails?.welcome || {}),
    },
  };
}

function interpolatePreview(
  text: string | undefined,
  storeName: string,
  tagline: string,
  sample: SamplePreviewData
): string {
  return (text || "")
    .replace(/#\{order_id\}/gi, `#${sample.order_number}`)
    .replace(/\{order_id\}/gi, sample.order_number)
    .replace(/\{order_number\}/gi, sample.order_number)
    .replace(/\{customer_name\}/gi, sample.customer_name)
    .replace(/\{tracking_number\}/gi, sample.tracking_number)
    .replace(/\{store_name\}/gi, storeName)
    .replace(/\{tagline\}/gi, tagline);
}

function systemKeyToEvent(key: SystemTemplateKey): Exclude<EmailEventType, "custom"> {
  return key === "shipping_notification" ? "shipping_update" : key;
}

const SYSTEM_TEMPLATES_META: {
  key: SystemTemplateKey;
  event: Exclude<EmailEventType, "custom">;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    key: "order_confirmation",
    event: "order_confirmation",
    label: "Order Confirmation",
    description: "Sent on checkout / payment",
    icon: CheckCircle2,
  },
  {
    key: "shipping_notification",
    event: "shipping_update",
    label: "Shipping Update",
    description: "Sent with AWB & courier",
    icon: Truck,
  },
  {
    key: "delivery_confirmation",
    event: "delivery_confirmation",
    label: "Delivery Confirmation",
    description: "Sent when parcel arrives",
    icon: PackageCheck,
  },
  {
    key: "review_request",
    event: "review_request",
    label: "Review Request",
    description: "Post-delivery feedback",
    icon: Star,
  },
  {
    key: "abandoned_cart",
    event: "abandoned_cart",
    label: "Abandoned Cart",
    description: "Cart recovery sequence",
    icon: ShoppingCart,
  },
  {
    key: "welcome",
    event: "welcome",
    label: "Welcome Email",
    description: "New customer onboarding",
    icon: Sparkles,
  },
];

const EVENT_LABELS: Record<EmailEventType, string> = {
  order_confirmation: "Order Confirmation",
  shipping_update: "Shipping Update",
  delivery_confirmation: "Delivery Confirmation",
  review_request: "Review Request",
  abandoned_cart: "Abandoned Cart",
  welcome: "Welcome Email",
  custom: "Campaign / Manual",
};

const VARIABLE_TOKENS = [
  "#{order_id}",
  "{customer_name}",
  "{store_name}",
  "{tracking_number}",
  "{tagline}",
];

const STARTER_PRESETS: {
  id: string;
  title: string;
  subtitle: string;
  build: () => Omit<CustomEmailTemplate, "id" | "updated_at">;
}[] = [
  {
    id: "festive_order",
    title: "Festive Order Confirmation",
    subtitle: "Override order confirmation during seasonal sales",
    build: () => ({
      name: "Festive Edition — Order Confirmation",
      description: "Warm seasonal greeting with order summary and dispatch notice",
      trigger_event: "order_confirmation",
      status: "active",
      subject: "Festive Order Confirmed — #{order_id} | {store_name}",
      preheader: "Your {store_name} festive stationery parcel #{order_id} is being gift-packed!",
      badge_text: "Festive Dispatch",
      header_text: "Celebrate creativity, {customer_name}!",
      body_text:
        "Thank you for shopping with {store_name} this season! We have received order #{order_id} and our studio team is packing your stationery picks with extra care.\n\nKeep an eye on your inbox for your live tracking link once your parcel ships.",
      callout_title: "Complimentary Gift Note",
      callout_text: "Every festive order includes a collectible 160 GSM bookmark card inside the box.",
      coupon_code: "",
      cta_text: "Track Your Order",
      cta_url: "/track",
      footer_note: "",
      show_order_summary: true,
      show_shipping_box: true,
      show_tracking_box: false,
    }),
  },
  {
    id: "flash_sale",
    title: "Stationery Drop / Flash Sale",
    subtitle: "Promotional announcement with cut-out coupon card",
    build: () => ({
      name: "New Stationery Drop — 15% Off",
      description: "Campaign template for seasonal drops or VIP promo blasts",
      trigger_event: "custom",
      status: "active",
      subject: "Fresh on the desk: 15% OFF new {store_name} arrivals",
      preheader: "New 160 GSM dot-grid journals & archival pens just landed.",
      badge_text: "Limited Drop",
      header_text: "Meet our newest desk arrivals, {customer_name}",
      body_text:
        "Fresh off the press — our latest batch of fountain-pen friendly notebooks, brass desk organizers, and archival gel pens has landed.\n\nUse your subscriber code below before Sunday midnight.",
      callout_title: "Subscriber Exclusive",
      callout_text: "Apply this code at checkout for 15% OFF orders above ₹699:",
      coupon_code: "DESK15",
      cta_text: "Shop New Arrivals",
      cta_url: "/products?sort=newest",
      footer_note: "Free express shipping on all orders above ₹499.",
      show_order_summary: false,
      show_shipping_box: false,
      show_tracking_box: false,
    }),
  },
  {
    id: "vip_thank_you",
    title: "VIP Customer Thank You",
    subtitle: "Delight repeat buyers with an exclusive thank-you voucher",
    build: () => ({
      name: "VIP Repeat Buyer Thank You",
      description: "Send after a customer's 2nd or 3rd order to build loyalty",
      trigger_event: "custom",
      status: "active",
      subject: "A little thank you from {store_name}, {customer_name}",
      preheader: "Because great ideas deserve great paper — here is a VIP gift inside.",
      badge_text: "VIP Desk Club",
      header_text: "Thank you for creating with us, {customer_name}",
      body_text:
        "We noticed you've stocked your desk with {store_name} more than once — and that means the world to our small stationery studio.\n\nAs a token of appreciation, enjoy ₹150 off your next refill or journal.",
      callout_title: "VIP Gift Voucher",
      callout_text: "Valid on notebooks, pens, and gift sets:",
      coupon_code: "VIPINK150",
      cta_text: "Redeem My Gift",
      cta_url: "/products",
      footer_note: "",
      show_order_summary: false,
      show_shipping_box: false,
      show_tracking_box: false,
    }),
  },
  {
    id: "blank",
    title: "Blank Custom Template",
    subtitle: "Start fresh with customizable blocks and triggers",
    build: () => ({
      name: "Untitled Email Template",
      description: "",
      trigger_event: "custom",
      status: "draft",
      subject: "Update from {store_name}",
      preheader: "",
      badge_text: "Studio Note",
      header_text: "Hello {customer_name},",
      body_text: "Write your message here. Separate paragraphs with a blank line.",
      callout_title: "",
      callout_text: "",
      coupon_code: "",
      cta_text: "Visit Store",
      cta_url: "/products",
      footer_note: "",
      show_order_summary: false,
      show_shipping_box: false,
      show_tracking_box: false,
    }),
  },
];

export function EmailTemplatesTab() {
  const { data: dbEmails, isLoading } =
    useStoreSettings<EmailTemplatesConfig>("email_templates");
  const { data: brandAssets } = useStoreSettings<BrandAssets>("brand_assets");
  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");
  const updateSettingMutation = useUpdateStoreSetting("email_templates");

  const [templates, setTemplates] = useState<EmailTemplatesConfig>(() =>
    mergeEmailTemplates(dbEmails)
  );
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() =>
    JSON.stringify(mergeEmailTemplates(dbEmails))
  );

  // Selection: either a SystemTemplateKey or a custom template ID
  const [selectedId, setSelectedId] = useState<string>("order_confirmation");
  const [searchQuery, setSearchQuery] = useState("");
  const [showBrandingPanel, setShowBrandingPanel] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);
  const [showSampleEditor, setShowSampleEditor] = useState(false);

  // Preview & Test state
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [previewMode, setPreviewMode] = useState<"visual" | "html">("visual");
  const [serverHtml, setServerHtml] = useState<string>("");
  const [isLoadingServerHtml, setIsLoadingServerHtml] = useState(false);
  const [sampleData, setSampleData] = useState<SamplePreviewData>(DEFAULT_SAMPLE_DATA);

  const [testEmailAddress, setTestEmailAddress] = useState<string>("");
  const [prefixTestSubject, setPrefixTestSubject] = useState<boolean>(true);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [lastTestResult, setLastTestResult] = useState<{
    ok: boolean;
    message: string;
    simulated?: boolean;
  } | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const prevSerializedRef = useRef<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (dbEmails) {
      const serialized = JSON.stringify(dbEmails);
      if (prevSerializedRef.current !== serialized) {
        prevSerializedRef.current = serialized;
        const merged = mergeEmailTemplates(dbEmails);
        setTemplates(merged);
        setSavedSnapshot(JSON.stringify(merged));
      }
    }
  }, [dbEmails]);

  const rawStoreName = storeInfo?.store_name?.trim();
  const storeName =
    !rawStoreName ||
    rawStoreName.toUpperCase() === "NETRAVA" ||
    rawStoreName.toLowerCase() === "cervical pro"
      ? DEFAULT_STORE_INFO.store_name
      : rawStoreName;

  const rawTagline = storeInfo?.tagline?.trim();
  const tagline =
    !rawTagline || rawTagline.toUpperCase() === "THE TECH OF BUYING"
      ? DEFAULT_STORE_INFO.tagline
      : rawTagline;

  const branding = templates.branding || DEFAULT_EMAIL_TEMPLATES.branding!;
  const primaryColor = normalizePrimaryColor(branding.primary_color);
  const accentColor = branding.accent_color || "#FDE047";
  const headerStyle: EmailHeaderStyle = branding.header_style || "dark_ink";
  const showLogo = branding.show_logo !== false;
  const showTagline = branding.show_tagline !== false;
  const supportEmail =
    branding.support_email?.trim() ||
    storeInfo?.support_email ||
    storeInfo?.contact_email ||
    "support@inkfold.in";

  useEffect(() => {
    if (!testEmailAddress && supportEmail) {
      setTestEmailAddress(supportEmail);
    }
  }, [supportEmail, testEmailAddress]);

  const isDirty = useMemo(
    () => JSON.stringify(templates) !== savedSnapshot,
    [templates, savedSnapshot]
  );

  const customTemplates = templates.custom_templates || [];
  const activeVariants = templates.active_variants || {};

  const selectedCustomTemplate = useMemo(
    () => customTemplates.find((t) => t.id === selectedId) || null,
    [customTemplates, selectedId]
  );

  const isSystemSelected = !selectedCustomTemplate;
  const selectedSystemKey: SystemTemplateKey = isSystemSelected
    ? ((SYSTEM_TEMPLATES_META.some((m) => m.key === selectedId)
        ? selectedId
        : "order_confirmation") as SystemTemplateKey)
    : "order_confirmation";

  const filteredSystemTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SYSTEM_TEMPLATES_META;
    return SYSTEM_TEMPLATES_META.filter(
      (m) =>
        m.label.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const filteredCustomTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customTemplates;
    return customTemplates.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        (t.description || "").toLowerCase().includes(q) ||
        EVENT_LABELS[t.trigger_event].toLowerCase().includes(q)
    );
  }, [customTemplates, searchQuery]);

  const updateBranding = (patch: Partial<NonNullable<EmailTemplatesConfig["branding"]>>) => {
    setTemplates((prev) => {
      const nextBranding = {
        ...DEFAULT_EMAIL_TEMPLATES.branding!,
        ...(prev.branding || {}),
        ...patch,
      };
      return {
        ...prev,
        branding: nextBranding,
        order_confirmation: {
          ...prev.order_confirmation,
          show_logo: nextBranding.show_logo,
          primary_color: nextBranding.primary_color,
          footer_text: nextBranding.footer_text,
        },
      };
    });
  };

  const updateCustomTemplate = (id: string, patch: Partial<CustomEmailTemplate>) => {
    setTemplates((prev) => ({
      ...prev,
      custom_templates: (prev.custom_templates || []).map((t) =>
        t.id === id ? { ...t, ...patch, updated_at: new Date().toISOString() } : t
      ),
    }));
  };

  const handleCreateFromPreset = (presetId: string) => {
    const preset = STARTER_PRESETS.find((p) => p.id === presetId) || STARTER_PRESETS[3];
    const base = preset.build();
    const newId = `tpl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const created: CustomEmailTemplate = {
      ...base,
      id: newId,
      updated_at: new Date().toISOString(),
    };
    setTemplates((prev) => ({
      ...prev,
      custom_templates: [created, ...(prev.custom_templates || [])],
    }));
    setSelectedId(newId);
    setShowNewModal(false);
    toast.success(`Created "${created.name}". Customize and save when ready.`);
  };

  const handleDuplicateTemplate = (sourceId: string) => {
    let base: Omit<CustomEmailTemplate, "id" | "updated_at">;
    const existingCustom = customTemplates.find((t) => t.id === sourceId);

    if (existingCustom) {
      const { id: _id, updated_at: _u, ...rest } = existingCustom;
      base = {
        ...rest,
        name: `${existingCustom.name} (Copy)`,
        status: "draft",
      };
    } else if (sourceId === "order_confirmation") {
      const t = templates.order_confirmation;
      base = {
        name: "Order Confirmation (Custom Variant)",
        description: "Duplicated from system Order Confirmation template",
        trigger_event: "order_confirmation",
        status: "draft",
        subject: t.subject,
        preheader: t.preheader || "",
        badge_text: t.badge_text || "Order Confirmed",
        header_text: t.header_text,
        body_text: t.body_text || "",
        cta_text: t.cta_text || "Track Your Order",
        cta_url: "/track",
        show_order_summary: true,
        show_shipping_box: true,
        show_tracking_box: false,
      };
    } else if (sourceId === "shipping_notification") {
      const t = templates.shipping_notification;
      base = {
        name: "Shipping Update (Custom Variant)",
        description: "Duplicated from system Shipping Update template",
        trigger_event: "shipping_update",
        status: "draft",
        subject: t.subject,
        preheader: t.preheader || "",
        badge_text: t.badge_text || "In Transit",
        header_text: t.header_text,
        body_text: t.body_text || "",
        cta_text: t.cta_text || "Track Package Live",
        footer_note: t.footer_note || "",
        show_tracking_box: true,
        show_order_summary: false,
        show_shipping_box: false,
      };
    } else if (sourceId === "delivery_confirmation") {
      const t = templates.delivery_confirmation || DEFAULT_EMAIL_TEMPLATES.delivery_confirmation!;
      base = {
        name: "Delivery Confirmation (Custom Variant)",
        description: "Duplicated from system Delivery Confirmation template",
        trigger_event: "delivery_confirmation",
        status: "draft",
        subject: t.subject,
        preheader: t.preheader || "",
        badge_text: t.badge_text || "Delivered",
        header_text: t.header_text,
        body_text: t.body_text || "",
        callout_title: "Share Feedback",
        callout_text: t.review_prompt_text || "",
        cta_text: t.cta_text || "Write a Review",
        cta_url: t.cta_url || "/products",
      };
    } else if (sourceId === "review_request") {
      const t = templates.review_request || DEFAULT_EMAIL_TEMPLATES.review_request!;
      base = {
        name: "Review Request (Custom Variant)",
        description: "Duplicated from system Review Request template",
        trigger_event: "review_request",
        status: "draft",
        subject: t.subject,
        preheader: t.preheader || "",
        badge_text: t.badge_text || "Share Your Thoughts",
        header_text: t.header_text,
        body_text: t.body_text || "",
        callout_title: "Quick Review",
        callout_text: t.prompt_text || "",
        cta_text: t.cta_text || "Leave a Verified Review",
        cta_url: t.cta_url || "/products",
      };
    } else if (sourceId === "abandoned_cart") {
      const t = templates.abandoned_cart;
      base = {
        name: "Abandoned Cart (Custom Variant)",
        description: "Duplicated from system Abandoned Cart template",
        trigger_event: "abandoned_cart",
        status: "draft",
        subject: t.subject,
        preheader: t.preheader || "",
        badge_text: t.badge_text || "Waiting in Your Cart",
        header_text: t.header_text || "",
        body_text: t.body_text,
        callout_title: "Special Offer",
        callout_text: "Apply this code at checkout to complete your order:",
        coupon_code: t.coupon_code || "",
        cta_text: t.cta_text || "Complete Your Order",
        cta_url: "/checkout",
        show_order_summary: true,
      };
    } else {
      const t = templates.welcome || DEFAULT_EMAIL_TEMPLATES.welcome!;
      base = {
        name: "Welcome Email (Custom Variant)",
        description: "Duplicated from system Welcome Email template",
        trigger_event: "welcome",
        status: "draft",
        subject: t.subject,
        preheader: t.preheader || "",
        badge_text: t.badge_text || "Your Welcome Gift",
        header_text: t.header_text,
        body_text: t.body_text || "",
        callout_title: t.badge_text || "Your Welcome Gift",
        callout_text: t.offer_text || "",
        coupon_code: t.coupon_code || "WELCOME10",
        cta_text: t.cta_text || "Explore Stationery",
        cta_url: t.cta_url || "/products",
      };
    }

    const newId = `tpl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const created: CustomEmailTemplate = {
      ...base,
      id: newId,
      updated_at: new Date().toISOString(),
    };

    setTemplates((prev) => ({
      ...prev,
      custom_templates: [created, ...(prev.custom_templates || [])],
    }));
    setSelectedId(newId);
    toast.success(`Duplicated as "${created.name}"`);
  };

  const handleDeleteCustomTemplate = (id: string) => {
    const target = customTemplates.find((t) => t.id === id);
    setTemplates((prev) => {
      const nextActive = { ...(prev.active_variants || {}) };
      for (const [evt, val] of Object.entries(nextActive)) {
        if (val === id) delete nextActive[evt as Exclude<EmailEventType, "custom">];
      }
      return {
        ...prev,
        active_variants: nextActive,
        custom_templates: (prev.custom_templates || []).filter((t) => t.id !== id),
      };
    });
    if (selectedId === id) {
      setSelectedId("order_confirmation");
    }
    toast.success(`Deleted "${target?.name || "template"}"`);
  };

  const handleSetActiveVariant = (
    event: Exclude<EmailEventType, "custom">,
    customTemplateId: string | null
  ) => {
    setTemplates((prev) => {
      const nextActive = { ...(prev.active_variants || {}) };
      if (!customTemplateId) {
        delete nextActive[event];
      } else {
        nextActive[event] = customTemplateId;
      }
      return {
        ...prev,
        active_variants: nextActive,
        custom_templates: customTemplateId
          ? (prev.custom_templates || []).map((t) =>
              t.id === customTemplateId ? { ...t, status: "active" } : t
            )
          : prev.custom_templates,
      };
    });
    toast.success(
      customTemplateId
        ? `Set as active template for "${EVENT_LABELS[event]}". Save to publish.`
        : `Restored built-in default for "${EVENT_LABELS[event]}".`
    );
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingLogo(true);
    try {
      const { url, error } = await uploadBrandAsset(file, "email-logos");
      if (error || !url) {
        toast.error(error || "Failed to upload email logo");
        return;
      }
      updateBranding({ logo_url: url, show_logo: true });
      toast.success("Email logo uploaded! Save templates to apply.");
    } finally {
      setIsUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = "";
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateSettingMutation.mutateAsync(templates);
      setSavedSnapshot(JSON.stringify(templates));
      toast.success("Email templates saved & published!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save email templates");
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetDefaults = () => {
    const next = mergeEmailTemplates({
      ...DEFAULT_EMAIL_TEMPLATES,
      custom_templates: templates.custom_templates || [],
      active_variants: {},
    });
    setTemplates(next);
    toast.info("System templates reset to InkFold defaults. Click Save to persist.");
  };

  const buildEdgeInvokePayload = (extra: Record<string, any> = {}) => {
    const templateType = selectedCustomTemplate
      ? selectedCustomTemplate.trigger_event === "custom"
        ? "welcome"
        : selectedCustomTemplate.trigger_event
      : systemKeyToEvent(selectedSystemKey);

    return {
      template_type: templateType,
      template_id: selectedId,
      draft_templates: templates,
      data: {
        customer_name: sampleData.customer_name,
        order_number: sampleData.order_number,
        awb: sampleData.tracking_number,
        courier: sampleData.courier,
        coupon_code:
          selectedCustomTemplate?.coupon_code ||
          (selectedSystemKey === "abandoned_cart"
            ? templates.abandoned_cart.coupon_code || sampleData.coupon_code
            : sampleData.coupon_code),
        total: 1298,
        subtotal: 1298,
        shipping: 0,
        items: [
          {
            product_name: "Archival Dot-Grid Notebook (A5, 160 GSM)",
            variant_name: "Indigo Linen Cover",
            quantity: 1,
            unit_price: 549,
            total_price: 549,
          },
          {
            product_name: "Fine-Tip Archival Gel Pen Set (0.5mm)",
            variant_name: "Pack of 6 • Midnight Ink",
            quantity: 1,
            unit_price: 749,
            total_price: 749,
          },
        ],
        shipping_address: {
          full_name: sampleData.customer_name,
          address_line_1: "42, 12th Main Road, Indiranagar",
          city: "Bengaluru",
          state: "Karnataka",
          pin_code: "560038",
          phone: "+91 98765 43210",
        },
      },
      ...extra,
    };
  };

  const handleFetchServerHtml = async () => {
    setIsLoadingServerHtml(true);
    try {
      const { data, error } = await supabase.functions.invoke("send-order-email", {
        body: buildEdgeInvokePayload({ preview_only: true }),
      });
      if (error || !data?.success) {
        throw new Error(error?.message || data?.error || "Could not render server HTML");
      }
      setServerHtml(data.html || "");
    } catch (err: any) {
      toast.error(err.message || "Failed to fetch rendered HTML from Edge Function");
    } finally {
      setIsLoadingServerHtml(false);
    }
  };

  useEffect(() => {
    if (previewMode === "html") {
      handleFetchServerHtml();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewMode, selectedId]);

  const handleSendTestEmail = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const targetEmail = testEmailAddress.trim();
    if (!targetEmail || !targetEmail.includes("@")) {
      toast.error("Please enter a valid recipient email address.");
      return;
    }

    setIsSendingTest(true);
    setLastTestResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("send-order-email", {
        body: buildEdgeInvokePayload({
          to: targetEmail,
          is_test: true,
          prefix_test_subject: prefixTestSubject,
        }),
      });

      if (error || !data?.success) {
        const errMsg = error?.message || data?.error || "Test email dispatch failed";
        setLastTestResult({ ok: false, message: errMsg });
        toast.error(errMsg);
        return;
      }

      const simulated = Boolean(data.simulated);
      const msg = simulated
        ? `Simulated test for "${targetEmail}" (configure Resend API key in Integrations to send live emails). ID: ${data.id}`
        : `Test email sent to "${targetEmail}" via Resend! (ID: ${data.id})`;

      setLastTestResult({ ok: true, message: msg, simulated });
      if (simulated) {
        toast.info("Test email simulated — add Resend API key in Integrations for live delivery.");
      } else {
        toast.success(`Test email sent to ${targetEmail}!`);
      }
    } catch (err: any) {
      const errMsg = err?.message || "Failed to invoke send-order-email";
      setLastTestResult({ ok: false, message: errMsg });
      toast.error(errMsg);
    } finally {
      setIsSendingTest(false);
    }
  };

  const handleCopyToken = (token: string) => {
    navigator.clipboard?.writeText(token).then(
      () => toast.success(`Copied ${token}`),
      () => toast.info(`Token: ${token}`)
    );
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        <p className="text-xs text-slate-500 font-medium">Loading email studio...</p>
      </div>
    );
  }

  // Resolve header background & logo for visual preview
  const customEmailLogoUrl = branding.logo_url?.trim();
  const storeLogoUrl =
    headerStyle === "paper"
      ? brandAssets?.logo?.dark_url || brandAssets?.logo?.primary_url || brandAssets?.logo?.white_url
      : brandAssets?.logo?.white_url || brandAssets?.logo?.primary_url || brandAssets?.logo?.dark_url;
  const resolvedPreviewLogoUrl = customEmailLogoUrl || storeLogoUrl?.trim() || "";

  const headerStyleCss: React.CSSProperties =
    headerStyle === "paper"
      ? { backgroundColor: "#FAF9F5", borderBottom: "1px solid #E8E6DD" }
      : headerStyle === "indigo"
        ? { background: `linear-gradient(135deg, ${primaryColor} 0%, #3730A3 100%)` }
        : { background: "linear-gradient(135deg, #1B1B33 0%, #2A2A48 60%, #3730A3 100%)" };

  const getActiveSubjectAndPreheader = (): { subject: string; preheader: string } => {
    if (selectedCustomTemplate) {
      return {
        subject: interpolatePreview(selectedCustomTemplate.subject, storeName, tagline, sampleData),
        preheader: interpolatePreview(
          selectedCustomTemplate.preheader,
          storeName,
          tagline,
          sampleData
        ),
      };
    }

    switch (selectedSystemKey) {
      case "order_confirmation":
        return {
          subject: interpolatePreview(
            templates.order_confirmation.subject,
            storeName,
            tagline,
            sampleData
          ),
          preheader: interpolatePreview(
            templates.order_confirmation.preheader,
            storeName,
            tagline,
            sampleData
          ),
        };
      case "shipping_notification":
        return {
          subject: interpolatePreview(
            templates.shipping_notification.subject,
            storeName,
            tagline,
            sampleData
          ),
          preheader: interpolatePreview(
            templates.shipping_notification.preheader,
            storeName,
            tagline,
            sampleData
          ),
        };
      case "delivery_confirmation":
        return {
          subject: interpolatePreview(
            templates.delivery_confirmation?.subject,
            storeName,
            tagline,
            sampleData
          ),
          preheader: interpolatePreview(
            templates.delivery_confirmation?.preheader,
            storeName,
            tagline,
            sampleData
          ),
        };
      case "review_request":
        return {
          subject: interpolatePreview(
            templates.review_request?.subject,
            storeName,
            tagline,
            sampleData
          ),
          preheader: interpolatePreview(
            templates.review_request?.preheader,
            storeName,
            tagline,
            sampleData
          ),
        };
      case "abandoned_cart":
        return {
          subject: interpolatePreview(
            templates.abandoned_cart.subject,
            storeName,
            tagline,
            sampleData
          ),
          preheader: interpolatePreview(
            templates.abandoned_cart.preheader,
            storeName,
            tagline,
            sampleData
          ),
        };
      case "welcome":
        return {
          subject: interpolatePreview(
            templates.welcome?.subject,
            storeName,
            tagline,
            sampleData
          ),
          preheader: interpolatePreview(
            templates.welcome?.preheader,
            storeName,
            tagline,
            sampleData
          ),
        };
    }
  };

  const { subject: previewSubject, preheader: previewPreheader } =
    getActiveSubjectAndPreheader();

  return (
    <div className="@container space-y-5 min-w-0">
      {/* ── Top Action Header ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base font-bold font-heading text-slate-900 flex items-center gap-2">
              <Mail className="h-5 w-5 text-indigo-600" />
              Email Template Studio
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
              6 System &bull; {customTemplates.length} Custom
            </span>
            {isDirty && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                Unsaved changes
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Create multiple template variants, assign active event overrides, inspect HTML, and send live test emails.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowBrandingPanel((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer",
              showBrandingPanel
                ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            )}
          >
            <Palette className="h-3.5 w-3.5" />
            <span>Brand &amp; Logo</span>
            {showBrandingPanel ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Template</span>
          </button>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || updateSettingMutation.isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-indigo-700/20 hover:bg-indigo-700 transition cursor-pointer disabled:opacity-50"
          >
            {isSaving || updateSettingMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Save All</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── Collapsible Global Brand Logo & Email Theme Card ── */}
      {showBrandingPanel && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Column 1: Brand Main Logo Controls */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Brand Main Logo
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showLogo}
                  onChange={(e) => updateBranding({ show_logo: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
                <span className="text-xs font-semibold text-slate-700">Show Logo</span>
              </label>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                {customEmailLogoUrl ? (
                  <img
                    src={customEmailLogoUrl}
                    alt={storeName}
                    className="h-8 w-auto max-w-[140px] object-contain"
                  />
                ) : (
                  <BrandLogo variant="dark" showTagline={false} className="scale-90 origin-left" />
                )}
                <span className="text-[10px] text-slate-500 block mt-1">
                  {customEmailLogoUrl
                    ? "Custom Email Logo Override"
                    : "Synced with Store Brand Main Logo"}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  disabled={isUploadingLogo}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  {isUploadingLogo ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>Upload</span>
                </button>
                {customEmailLogoUrl && (
                  <button
                    type="button"
                    onClick={() => updateBranding({ logo_url: "" })}
                    title="Revert to Store Main Logo"
                    className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 transition cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Logo Max Width (px)
                </label>
                <input
                  type="number"
                  min={60}
                  max={280}
                  value={branding.logo_width || 160}
                  onChange={(e) =>
                    updateBranding({ logo_width: Number(e.target.value) || 160 })
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-hidden"
                />
              </div>
              <div className="flex items-end pb-1">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showTagline}
                    onChange={(e) => updateBranding({ show_tagline: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-slate-700">Show Tagline</span>
                </label>
              </div>
            </div>
          </div>

          {/* Column 2: Header Style & Colors */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Header Banner Style
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "dark_ink", label: "Dark Ink", swatch: "bg-[#1B1B33]" },
                    { id: "indigo", label: "Indigo", swatch: "bg-[#4F46E5]" },
                    {
                      id: "paper",
                      label: "Warm Paper",
                      swatch: "bg-[#FAF9F5] border border-[#CFCBBE]",
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateBranding({ header_style: opt.id })}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-bold transition cursor-pointer",
                      headerStyle === opt.id
                        ? "border-indigo-600 bg-indigo-50/60 text-indigo-900"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    <span className={cn("h-3 w-8 rounded-full", opt.swatch)} />
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Primary Brand Color
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => updateBranding({ primary_color: e.target.value })}
                    className="h-8 w-9 cursor-pointer rounded-lg border border-slate-200 bg-transparent p-0.5"
                  />
                  <input
                    type="text"
                    value={primaryColor}
                    onChange={(e) => updateBranding({ primary_color: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs font-mono text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Highlighter Accent
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => updateBranding({ accent_color: e.target.value })}
                    className="h-8 w-9 cursor-pointer rounded-lg border border-slate-200 bg-transparent p-0.5"
                  />
                  <input
                    type="text"
                    value={accentColor}
                    onChange={(e) => updateBranding({ accent_color: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs font-mono text-slate-800"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Column 3: Shared Footer & Support */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Shared Footer Text
              </label>
              <textarea
                rows={2}
                value={branding.footer_text}
                onChange={(e) => updateBranding({ footer_text: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Support Email Override (Optional)
              </label>
              <input
                type="email"
                placeholder={storeInfo?.support_email || "support@inkfold.in"}
                value={branding.support_email || ""}
                onChange={(e) => updateBranding({ support_email: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-hidden"
              />
            </div>
          </div>
        </div>
      )}

      {/* ── Template Library Strip (Full-Width Responsive Bar) ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-4">
        <div className="flex flex-col gap-3 @xl:flex-row @xl:items-center @xl:justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Template Library
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
              {filteredSystemTemplates.length} System &bull; {filteredCustomTemplates.length} Custom
            </span>
          </div>

          <div className="relative w-full @xl:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
            />
          </div>
        </div>

        {/* System Event Templates (Wrap Cleanly) */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            System Event Templates
          </div>
          <div className="flex flex-wrap gap-2">
            {filteredSystemTemplates.map((item) => {
              const Icon = item.icon;
              const isSelected = selectedId === item.key;
              const overridingId = activeVariants[item.event];
              const overridingTpl = overridingId
                ? customTemplates.find((t) => t.id === overridingId)
                : null;

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setSelectedId(item.key)}
                  title={overridingTpl ? `Overridden by ${overridingTpl.name}` : item.description}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer whitespace-nowrap",
                    isSelected
                      ? "border-[#1B1B33] bg-[#1B1B33] text-white shadow-xs"
                      : "border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-3.5 w-3.5 shrink-0",
                      isSelected ? "text-indigo-300" : "text-slate-400"
                    )}
                  />
                  <span>{item.label}</span>
                  {overridingTpl ? (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[9px] font-bold",
                        isSelected
                          ? "bg-amber-400/20 text-amber-200"
                          : "bg-amber-100 text-amber-800"
                      )}
                    >
                      Custom
                    </span>
                  ) : (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[9px] font-bold",
                        isSelected
                          ? "bg-emerald-400/20 text-emerald-200"
                          : "bg-emerald-50 text-emerald-700"
                      )}
                    >
                      Live
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom & Variant Templates */}
        <div className="space-y-2 pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Custom &amp; Variant Templates ({customTemplates.length})
            </span>
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>Create Variant / Custom</span>
            </button>
          </div>

          {filteredCustomTemplates.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-2">
              <p className="text-xs text-slate-500">
                {customTemplates.length === 0
                  ? "No custom templates yet. Create seasonal variants, promo drops, or VIP emails."
                  : "No custom templates match your search."}
              </p>
              {customTemplates.length === 0 && (
                <button
                  type="button"
                  onClick={() => setShowNewModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-indigo-700 transition cursor-pointer shrink-0"
                >
                  <Plus className="h-3 w-3" />
                  <span>New Template</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 @lg:grid-cols-2 @3xl:grid-cols-3 gap-2.5">
              {filteredCustomTemplates.map((tpl) => {
                const isSelected = selectedId === tpl.id;
                const isActiveForEvent =
                  tpl.trigger_event !== "custom" &&
                  activeVariants[tpl.trigger_event] === tpl.id;

                return (
                  <div
                    key={tpl.id}
                    className={cn(
                      "rounded-xl border p-3 transition flex flex-col justify-between gap-2",
                      isSelected
                        ? "border-[#1B1B33] bg-[#1B1B33] text-white shadow-xs"
                        : "border-slate-200/80 bg-white hover:border-slate-300 text-slate-700"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(tpl.id)}
                      className="w-full text-left cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold truncate">{tpl.name}</span>
                        {isActiveForEvent ? (
                          <span
                            className={cn(
                              "rounded-full px-1.5 py-0.5 text-[9px] font-bold shrink-0",
                              isSelected
                                ? "bg-emerald-400/20 text-emerald-200"
                                : "bg-emerald-100 text-emerald-800"
                            )}
                          >
                            Active
                          </span>
                        ) : (
                          <span
                            className={cn(
                              "rounded-full px-1.5 py-0.5 text-[9px] font-bold shrink-0",
                              isSelected
                                ? "bg-white/10 text-slate-200"
                                : "bg-slate-100 text-slate-500"
                            )}
                          >
                            {tpl.status === "draft" ? "Draft" : "Saved"}
                          </span>
                        )}
                      </div>
                      <span
                        className={cn(
                          "text-[10px] block truncate mt-0.5",
                          isSelected ? "text-indigo-200" : "text-slate-400"
                        )}
                      >
                        Trigger: {EVENT_LABELS[tpl.trigger_event]}
                      </span>
                    </button>

                    <div
                      className={cn(
                        "pt-2 border-t flex items-center justify-between gap-2",
                        isSelected ? "border-white/10" : "border-slate-100"
                      )}
                    >
                      {tpl.trigger_event !== "custom" ? (
                        <button
                          type="button"
                          onClick={() =>
                            handleSetActiveVariant(
                              tpl.trigger_event as Exclude<EmailEventType, "custom">,
                              isActiveForEvent ? null : tpl.id
                            )
                          }
                          className={cn(
                            "text-[10px] font-bold cursor-pointer hover:underline",
                            isSelected ? "text-amber-300" : "text-indigo-600"
                          )}
                        >
                          {isActiveForEvent ? "Unset Default" : "Set as Active"}
                        </button>
                      ) : (
                        <span
                          className={cn(
                            "text-[10px] font-mono",
                            isSelected ? "text-slate-400" : "text-slate-400"
                          )}
                        >
                          {tpl.id.slice(0, 12)}
                        </span>
                      )}

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDuplicateTemplate(tpl.id)}
                          title="Duplicate template"
                          className={cn(
                            "p-1 rounded-md transition cursor-pointer",
                            isSelected
                              ? "hover:bg-white/10 text-slate-200"
                              : "hover:bg-slate-100 text-slate-500"
                          )}
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomTemplate(tpl.id)}
                          title="Delete template"
                          className={cn(
                            "p-1 rounded-md transition cursor-pointer",
                            isSelected
                              ? "hover:bg-rose-500/20 text-rose-300"
                              : "hover:bg-rose-50 text-rose-500"
                          )}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── 2-Column Studio Workspace: Editor | Preview & Test ── */}
      <div className="grid grid-cols-1 gap-5 @4xl:grid-cols-12 items-start">
        {/* 1. LEFT: Template Content Editor */}
        <div className="@4xl:col-span-6 min-w-0 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
          {/* Editor Header */}
          <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {selectedCustomTemplate
                  ? selectedCustomTemplate.name || "Custom Template"
                  : SYSTEM_TEMPLATES_META.find((m) => m.key === selectedSystemKey)?.label}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {selectedCustomTemplate
                  ? `Custom Template • Trigger: ${EVENT_LABELS[selectedCustomTemplate.trigger_event]}`
                  : "System Event Template"}
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleDuplicateTemplate(selectedId)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer shrink-0"
            >
              <Copy className="h-3 w-3" />
              <span>Duplicate</span>
            </button>
          </div>

          {/* Active override notice on system template */}
          {isSystemSelected &&
            activeVariants[systemKeyToEvent(selectedSystemKey)] && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex items-center justify-between gap-2">
                <div className="text-[11px] text-amber-900">
                  <strong>Overridden live</strong> by{" "}
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedId(activeVariants[systemKeyToEvent(selectedSystemKey)]!)
                    }
                    className="underline font-bold cursor-pointer"
                  >
                    {customTemplates.find(
                      (t) => t.id === activeVariants[systemKeyToEvent(selectedSystemKey)]
                    )?.name || "Custom Variant"}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleSetActiveVariant(systemKeyToEvent(selectedSystemKey), null)
                  }
                  className="text-[10px] font-bold text-amber-800 hover:underline shrink-0 cursor-pointer"
                >
                  Restore Default
                </button>
              </div>
            )}

          {/* Token Reference Bar */}
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
              Click to copy variable token
            </span>
            <div className="flex flex-wrap gap-1.5">
              {VARIABLE_TOKENS.map((token) => (
                <button
                  key={token}
                  type="button"
                  onClick={() => handleCopyToken(token)}
                  className="rounded-md border border-indigo-200 bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-indigo-700 hover:bg-indigo-50 transition cursor-pointer"
                >
                  {token}
                </button>
              ))}
            </div>
          </div>

          {/* System Template Forms */}
          {isSystemSelected && selectedSystemKey === "order_confirmation" && (
            <div className="space-y-3.5">
              <FieldInput
                label="Email Subject Line"
                value={templates.order_confirmation.subject}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    order_confirmation: { ...prev.order_confirmation, subject: val },
                  }))
                }
              />
              <FieldInput
                label="Inbox Preheader Snippet"
                value={templates.order_confirmation.preheader || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    order_confirmation: { ...prev.order_confirmation, preheader: val },
                  }))
                }
                hint={`${(templates.order_confirmation.preheader || "").length}/90 chars recommended`}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldInput
                  label="Badge Text"
                  value={templates.order_confirmation.badge_text || ""}
                  onChange={(val) =>
                    setTemplates((prev) => ({
                      ...prev,
                      order_confirmation: { ...prev.order_confirmation, badge_text: val },
                    }))
                  }
                />
                <FieldInput
                  label="CTA Button"
                  value={templates.order_confirmation.cta_text || ""}
                  onChange={(val) =>
                    setTemplates((prev) => ({
                      ...prev,
                      order_confirmation: { ...prev.order_confirmation, cta_text: val },
                    }))
                  }
                />
              </div>
              <FieldInput
                label="Header Headline"
                value={templates.order_confirmation.header_text}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    order_confirmation: { ...prev.order_confirmation, header_text: val },
                  }))
                }
              />
              <FieldTextarea
                label="Body Copy"
                rows={3}
                value={templates.order_confirmation.body_text || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    order_confirmation: { ...prev.order_confirmation, body_text: val },
                  }))
                }
              />
            </div>
          )}

          {isSystemSelected && selectedSystemKey === "shipping_notification" && (
            <div className="space-y-3.5">
              <FieldInput
                label="Email Subject Line"
                value={templates.shipping_notification.subject}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    shipping_notification: { ...prev.shipping_notification, subject: val },
                  }))
                }
              />
              <FieldInput
                label="Inbox Preheader Snippet"
                value={templates.shipping_notification.preheader || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    shipping_notification: { ...prev.shipping_notification, preheader: val },
                  }))
                }
                hint={`${(templates.shipping_notification.preheader || "").length}/90 chars recommended`}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldInput
                  label="Badge Text"
                  value={templates.shipping_notification.badge_text || ""}
                  onChange={(val) =>
                    setTemplates((prev) => ({
                      ...prev,
                      shipping_notification: { ...prev.shipping_notification, badge_text: val },
                    }))
                  }
                />
                <FieldInput
                  label="CTA Button"
                  value={templates.shipping_notification.cta_text || ""}
                  onChange={(val) =>
                    setTemplates((prev) => ({
                      ...prev,
                      shipping_notification: { ...prev.shipping_notification, cta_text: val },
                    }))
                  }
                />
              </div>
              <FieldInput
                label="Header Headline"
                value={templates.shipping_notification.header_text}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    shipping_notification: { ...prev.shipping_notification, header_text: val },
                  }))
                }
              />
              <FieldTextarea
                label="Body Copy"
                rows={3}
                value={templates.shipping_notification.body_text || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    shipping_notification: { ...prev.shipping_notification, body_text: val },
                  }))
                }
              />
              <FieldInput
                label="Transit Note"
                value={templates.shipping_notification.footer_note || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    shipping_notification: { ...prev.shipping_notification, footer_note: val },
                  }))
                }
              />
            </div>
          )}

          {isSystemSelected && selectedSystemKey === "delivery_confirmation" && (
            <div className="space-y-3.5">
              <FieldInput
                label="Email Subject Line"
                value={templates.delivery_confirmation?.subject || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    delivery_confirmation: {
                      ...DEFAULT_EMAIL_TEMPLATES.delivery_confirmation!,
                      ...(prev.delivery_confirmation || {}),
                      subject: val,
                    },
                  }))
                }
              />
              <FieldInput
                label="Inbox Preheader Snippet"
                value={templates.delivery_confirmation?.preheader || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    delivery_confirmation: {
                      ...DEFAULT_EMAIL_TEMPLATES.delivery_confirmation!,
                      ...(prev.delivery_confirmation || {}),
                      preheader: val,
                    },
                  }))
                }
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldInput
                  label="Badge Text"
                  value={templates.delivery_confirmation?.badge_text || ""}
                  onChange={(val) =>
                    setTemplates((prev) => ({
                      ...prev,
                      delivery_confirmation: {
                        ...DEFAULT_EMAIL_TEMPLATES.delivery_confirmation!,
                        ...(prev.delivery_confirmation || {}),
                        badge_text: val,
                      },
                    }))
                  }
                />
                <FieldInput
                  label="CTA Button"
                  value={templates.delivery_confirmation?.cta_text || ""}
                  onChange={(val) =>
                    setTemplates((prev) => ({
                      ...prev,
                      delivery_confirmation: {
                        ...DEFAULT_EMAIL_TEMPLATES.delivery_confirmation!,
                        ...(prev.delivery_confirmation || {}),
                        cta_text: val,
                      },
                    }))
                  }
                />
              </div>
              <FieldInput
                label="Header Headline"
                value={templates.delivery_confirmation?.header_text || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    delivery_confirmation: {
                      ...DEFAULT_EMAIL_TEMPLATES.delivery_confirmation!,
                      ...(prev.delivery_confirmation || {}),
                      header_text: val,
                    },
                  }))
                }
              />
              <FieldTextarea
                label="Body Copy"
                rows={3}
                value={templates.delivery_confirmation?.body_text || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    delivery_confirmation: {
                      ...DEFAULT_EMAIL_TEMPLATES.delivery_confirmation!,
                      ...(prev.delivery_confirmation || {}),
                      body_text: val,
                    },
                  }))
                }
              />
              <FieldTextarea
                label="Review Callout Copy"
                rows={2}
                value={templates.delivery_confirmation?.review_prompt_text || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    delivery_confirmation: {
                      ...DEFAULT_EMAIL_TEMPLATES.delivery_confirmation!,
                      ...(prev.delivery_confirmation || {}),
                      review_prompt_text: val,
                    },
                  }))
                }
              />
              <FieldInput
                label="CTA Path or URL"
                value={templates.delivery_confirmation?.cta_url || "/products"}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    delivery_confirmation: {
                      ...DEFAULT_EMAIL_TEMPLATES.delivery_confirmation!,
                      ...(prev.delivery_confirmation || {}),
                      cta_url: val,
                    },
                  }))
                }
              />
            </div>
          )}

          {isSystemSelected && selectedSystemKey === "review_request" && (
            <div className="space-y-3.5">
              <FieldInput
                label="Email Subject Line"
                value={templates.review_request?.subject || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    review_request: {
                      ...DEFAULT_EMAIL_TEMPLATES.review_request!,
                      ...(prev.review_request || {}),
                      subject: val,
                    },
                  }))
                }
              />
              <FieldInput
                label="Inbox Preheader Snippet"
                value={templates.review_request?.preheader || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    review_request: {
                      ...DEFAULT_EMAIL_TEMPLATES.review_request!,
                      ...(prev.review_request || {}),
                      preheader: val,
                    },
                  }))
                }
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldInput
                  label="Badge Text"
                  value={templates.review_request?.badge_text || ""}
                  onChange={(val) =>
                    setTemplates((prev) => ({
                      ...prev,
                      review_request: {
                        ...DEFAULT_EMAIL_TEMPLATES.review_request!,
                        ...(prev.review_request || {}),
                        badge_text: val,
                      },
                    }))
                  }
                />
                <FieldInput
                  label="CTA Button"
                  value={templates.review_request?.cta_text || ""}
                  onChange={(val) =>
                    setTemplates((prev) => ({
                      ...prev,
                      review_request: {
                        ...DEFAULT_EMAIL_TEMPLATES.review_request!,
                        ...(prev.review_request || {}),
                        cta_text: val,
                      },
                    }))
                  }
                />
              </div>
              <FieldInput
                label="Header Headline"
                value={templates.review_request?.header_text || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    review_request: {
                      ...DEFAULT_EMAIL_TEMPLATES.review_request!,
                      ...(prev.review_request || {}),
                      header_text: val,
                    },
                  }))
                }
              />
              <FieldTextarea
                label="Body Copy"
                rows={3}
                value={templates.review_request?.body_text || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    review_request: {
                      ...DEFAULT_EMAIL_TEMPLATES.review_request!,
                      ...(prev.review_request || {}),
                      body_text: val,
                    },
                  }))
                }
              />
              <FieldInput
                label="Review Prompt Box Copy"
                value={templates.review_request?.prompt_text || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    review_request: {
                      ...DEFAULT_EMAIL_TEMPLATES.review_request!,
                      ...(prev.review_request || {}),
                      prompt_text: val,
                    },
                  }))
                }
              />
              <FieldInput
                label="CTA Path or URL"
                value={templates.review_request?.cta_url || "/products"}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    review_request: {
                      ...DEFAULT_EMAIL_TEMPLATES.review_request!,
                      ...(prev.review_request || {}),
                      cta_url: val,
                    },
                  }))
                }
              />
            </div>
          )}

          {isSystemSelected && selectedSystemKey === "abandoned_cart" && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">
                    Auto-Trigger Abandoned Cart
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Send recovery email after delay
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={templates.abandoned_cart.enabled}
                    onChange={(e) =>
                      setTemplates((prev) => ({
                        ...prev,
                        abandoned_cart: { ...prev.abandoned_cart, enabled: e.target.checked },
                      }))
                    }
                    className="sr-only peer"
                  />
                  <div className="w-10 h-5 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600" />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Delay (Hours)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={72}
                    value={templates.abandoned_cart.delay_hours}
                    onChange={(e) =>
                      setTemplates((prev) => ({
                        ...prev,
                        abandoned_cart: {
                          ...prev.abandoned_cart,
                          delay_hours: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-900 focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Coupon Code
                  </label>
                  <input
                    type="text"
                    placeholder="COMEBACK10"
                    value={templates.abandoned_cart.coupon_code || ""}
                    onChange={(e) =>
                      setTemplates((prev) => ({
                        ...prev,
                        abandoned_cart: {
                          ...prev.abandoned_cart,
                          coupon_code: e.target.value.toUpperCase(),
                        },
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <FieldInput
                label="Email Subject Line"
                value={templates.abandoned_cart.subject}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    abandoned_cart: { ...prev.abandoned_cart, subject: val },
                  }))
                }
              />
              <FieldInput
                label="Inbox Preheader Snippet"
                value={templates.abandoned_cart.preheader || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    abandoned_cart: { ...prev.abandoned_cart, preheader: val },
                  }))
                }
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldInput
                  label="Badge Text"
                  value={templates.abandoned_cart.badge_text || ""}
                  onChange={(val) =>
                    setTemplates((prev) => ({
                      ...prev,
                      abandoned_cart: { ...prev.abandoned_cart, badge_text: val },
                    }))
                  }
                />
                <FieldInput
                  label="CTA Button"
                  value={templates.abandoned_cart.cta_text || ""}
                  onChange={(val) =>
                    setTemplates((prev) => ({
                      ...prev,
                      abandoned_cart: { ...prev.abandoned_cart, cta_text: val },
                    }))
                  }
                />
              </div>
              <FieldInput
                label="Header Headline"
                value={templates.abandoned_cart.header_text || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    abandoned_cart: { ...prev.abandoned_cart, header_text: val },
                  }))
                }
              />
              <FieldTextarea
                label="Body Copy"
                rows={3}
                value={templates.abandoned_cart.body_text}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    abandoned_cart: { ...prev.abandoned_cart, body_text: val },
                  }))
                }
              />
            </div>
          )}

          {isSystemSelected && selectedSystemKey === "welcome" && (
            <div className="space-y-3.5">
              <FieldInput
                label="Email Subject Line"
                value={templates.welcome?.subject || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    welcome: {
                      ...DEFAULT_EMAIL_TEMPLATES.welcome!,
                      ...(prev.welcome || {}),
                      subject: val,
                    },
                  }))
                }
              />
              <FieldInput
                label="Inbox Preheader Snippet"
                value={templates.welcome?.preheader || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    welcome: {
                      ...DEFAULT_EMAIL_TEMPLATES.welcome!,
                      ...(prev.welcome || {}),
                      preheader: val,
                    },
                  }))
                }
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldInput
                  label="Offer Badge"
                  value={templates.welcome?.badge_text || ""}
                  onChange={(val) =>
                    setTemplates((prev) => ({
                      ...prev,
                      welcome: {
                        ...DEFAULT_EMAIL_TEMPLATES.welcome!,
                        ...(prev.welcome || {}),
                        badge_text: val,
                      },
                    }))
                  }
                />
                <FieldInput
                  label="Welcome Coupon"
                  value={templates.welcome?.coupon_code ?? ""}
                  onChange={(val) =>
                    setTemplates((prev) => ({
                      ...prev,
                      welcome: {
                        ...DEFAULT_EMAIL_TEMPLATES.welcome!,
                        ...(prev.welcome || {}),
                        coupon_code: val.toUpperCase(),
                      },
                    }))
                  }
                />
              </div>
              <FieldInput
                label="Header Headline"
                value={templates.welcome?.header_text || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    welcome: {
                      ...DEFAULT_EMAIL_TEMPLATES.welcome!,
                      ...(prev.welcome || {}),
                      header_text: val,
                    },
                  }))
                }
              />
              <FieldTextarea
                label="Welcome Body Copy"
                rows={3}
                value={templates.welcome?.body_text || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    welcome: {
                      ...DEFAULT_EMAIL_TEMPLATES.welcome!,
                      ...(prev.welcome || {}),
                      body_text: val,
                    },
                  }))
                }
              />
              <FieldInput
                label="Promo Offer Description"
                value={templates.welcome?.offer_text || ""}
                onChange={(val) =>
                  setTemplates((prev) => ({
                    ...prev,
                    welcome: {
                      ...DEFAULT_EMAIL_TEMPLATES.welcome!,
                      ...(prev.welcome || {}),
                      offer_text: val,
                    },
                  }))
                }
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldInput
                  label="CTA Button"
                  value={templates.welcome?.cta_text || ""}
                  onChange={(val) =>
                    setTemplates((prev) => ({
                      ...prev,
                      welcome: {
                        ...DEFAULT_EMAIL_TEMPLATES.welcome!,
                        ...(prev.welcome || {}),
                        cta_text: val,
                      },
                    }))
                  }
                />
                <FieldInput
                  label="CTA Path or URL"
                  value={templates.welcome?.cta_url || "/products"}
                  onChange={(val) =>
                    setTemplates((prev) => ({
                      ...prev,
                      welcome: {
                        ...DEFAULT_EMAIL_TEMPLATES.welcome!,
                        ...(prev.welcome || {}),
                        cta_url: val,
                      },
                    }))
                  }
                />
              </div>
            </div>
          )}

          {/* Custom Template Form */}
          {selectedCustomTemplate && (
            <div className="space-y-3.5">
              <FieldInput
                label="Template Name"
                value={selectedCustomTemplate.name}
                onChange={(val) =>
                  updateCustomTemplate(selectedCustomTemplate.id, { name: val })
                }
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Trigger Event
                  </label>
                  <select
                    value={selectedCustomTemplate.trigger_event}
                    onChange={(e) =>
                      updateCustomTemplate(selectedCustomTemplate.id, {
                        trigger_event: e.target.value as EmailEventType,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-900 bg-white focus:border-indigo-500 focus:outline-hidden"
                  >
                    {Object.entries(EVENT_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Status
                  </label>
                  <select
                    value={selectedCustomTemplate.status || "active"}
                    onChange={(e) =>
                      updateCustomTemplate(selectedCustomTemplate.id, {
                        status: e.target.value as "active" | "draft",
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-900 bg-white focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="active">Active</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>

              {selectedCustomTemplate.trigger_event !== "custom" && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 flex items-center justify-between gap-2">
                  <div className="text-[11px] text-indigo-950">
                    {activeVariants[selectedCustomTemplate.trigger_event] ===
                    selectedCustomTemplate.id
                      ? `Currently live for "${EVENT_LABELS[selectedCustomTemplate.trigger_event]}"`
                      : `Use this template whenever "${EVENT_LABELS[selectedCustomTemplate.trigger_event]}" fires`}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const evt = selectedCustomTemplate.trigger_event as Exclude<
                        EmailEventType,
                        "custom"
                      >;
                      const isCurrent = activeVariants[evt] === selectedCustomTemplate.id;
                      handleSetActiveVariant(evt, isCurrent ? null : selectedCustomTemplate.id);
                    }}
                    className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-indigo-700 transition cursor-pointer shrink-0"
                  >
                    {activeVariants[selectedCustomTemplate.trigger_event] ===
                    selectedCustomTemplate.id
                      ? "Unset"
                      : "Set Active"}
                  </button>
                </div>
              )}

              <FieldInput
                label="Email Subject Line"
                value={selectedCustomTemplate.subject}
                onChange={(val) =>
                  updateCustomTemplate(selectedCustomTemplate.id, { subject: val })
                }
              />
              <FieldInput
                label="Inbox Preheader Snippet"
                value={selectedCustomTemplate.preheader || ""}
                onChange={(val) =>
                  updateCustomTemplate(selectedCustomTemplate.id, { preheader: val })
                }
                hint={`${(selectedCustomTemplate.preheader || "").length}/90 chars recommended`}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldInput
                  label="Badge Text"
                  value={selectedCustomTemplate.badge_text || ""}
                  onChange={(val) =>
                    updateCustomTemplate(selectedCustomTemplate.id, { badge_text: val })
                  }
                />
                <FieldInput
                  label="Coupon Code (Optional)"
                  value={selectedCustomTemplate.coupon_code || ""}
                  onChange={(val) =>
                    updateCustomTemplate(selectedCustomTemplate.id, {
                      coupon_code: val.toUpperCase(),
                    })
                  }
                />
              </div>
              <FieldInput
                label="Header Headline"
                value={selectedCustomTemplate.header_text}
                onChange={(val) =>
                  updateCustomTemplate(selectedCustomTemplate.id, { header_text: val })
                }
              />
              <FieldTextarea
                label="Body Copy (blank line = new paragraph)"
                rows={4}
                value={selectedCustomTemplate.body_text}
                onChange={(val) =>
                  updateCustomTemplate(selectedCustomTemplate.id, { body_text: val })
                }
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldInput
                  label="Callout Title"
                  value={selectedCustomTemplate.callout_title || ""}
                  onChange={(val) =>
                    updateCustomTemplate(selectedCustomTemplate.id, { callout_title: val })
                  }
                />
                <FieldInput
                  label="Callout Text"
                  value={selectedCustomTemplate.callout_text || ""}
                  onChange={(val) =>
                    updateCustomTemplate(selectedCustomTemplate.id, { callout_text: val })
                  }
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldInput
                  label="CTA Label"
                  value={selectedCustomTemplate.cta_text || ""}
                  onChange={(val) =>
                    updateCustomTemplate(selectedCustomTemplate.id, { cta_text: val })
                  }
                />
                <FieldInput
                  label="CTA Path or URL"
                  value={selectedCustomTemplate.cta_url || "/products"}
                  onChange={(val) =>
                    updateCustomTemplate(selectedCustomTemplate.id, { cta_url: val })
                  }
                />
              </div>
              <FieldInput
                label="Footer Note (Optional)"
                value={selectedCustomTemplate.footer_note || ""}
                onChange={(val) =>
                  updateCustomTemplate(selectedCustomTemplate.id, { footer_note: val })
                }
              />

              {/* Dynamic Data Blocks */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Dynamic Order &amp; Logistics Blocks
                </span>
                <div className="flex flex-wrap gap-3">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(selectedCustomTemplate.show_order_summary)}
                      onChange={(e) =>
                        updateCustomTemplate(selectedCustomTemplate.id, {
                          show_order_summary: e.target.checked,
                        })
                      }
                      className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                    />
                    <span>Order Summary</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(selectedCustomTemplate.show_shipping_box)}
                      onChange={(e) =>
                        updateCustomTemplate(selectedCustomTemplate.id, {
                          show_shipping_box: e.target.checked,
                        })
                      }
                      className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                    />
                    <span>Shipping Address</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(selectedCustomTemplate.show_tracking_box)}
                      onChange={(e) =>
                        updateCustomTemplate(selectedCustomTemplate.id, {
                          show_tracking_box: e.target.checked,
                        })
                      }
                      className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                    />
                    <span>Tracking Card</span>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 2. RIGHT: Live Inbox Preview, HTML Inspector & Test Email Dispatch */}
        <div className="@4xl:col-span-6 min-w-0 space-y-4">
          {/* Send Test Email Card */}
          <form
            onSubmit={handleSendTestEmail}
            className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Send className="h-4 w-4 text-indigo-600" />
                <span className="text-xs font-bold text-slate-900">
                  Test Selected Template
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowSampleEditor((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
              >
                <SlidersHorizontal className="h-3 w-3" />
                <span>{showSampleEditor ? "Hide Sample Data" : "Edit Sample Data"}</span>
              </button>
            </div>

            {showSampleEditor && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                    Customer Name
                  </label>
                  <input
                    type="text"
                    value={sampleData.customer_name}
                    onChange={(e) =>
                      setSampleData((s) => ({ ...s, customer_name: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                    Order Number
                  </label>
                  <input
                    type="text"
                    value={sampleData.order_number}
                    onChange={(e) =>
                      setSampleData((s) => ({ ...s, order_number: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                    AWB / Tracking #
                  </label>
                  <input
                    type="text"
                    value={sampleData.tracking_number}
                    onChange={(e) =>
                      setSampleData((s) => ({ ...s, tracking_number: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                    Sample Coupon
                  </label>
                  <input
                    type="text"
                    value={sampleData.coupon_code}
                    onChange={(e) =>
                      setSampleData((s) => ({
                        ...s,
                        coupon_code: e.target.value.toUpperCase(),
                      }))
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-mono"
                  />
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                placeholder="recipient@example.com"
                value={testEmailAddress}
                onChange={(e) => setTestEmailAddress(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-900 focus:border-indigo-500 focus:outline-hidden"
              />
              <button
                type="submit"
                disabled={isSendingTest}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1B1B33] px-4 py-2 text-xs font-bold text-white hover:bg-[#2A2A48] transition cursor-pointer disabled:opacity-50 shrink-0"
              >
                {isSendingTest ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    <span>Send Test</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefixTestSubject}
                  onChange={(e) => setPrefixTestSubject(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                />
                <span>Prefix subject with [TEST]</span>
              </label>
              <span>Tests unsaved draft changes live</span>
            </div>

            {lastTestResult && (
              <div
                className={cn(
                  "rounded-xl border px-3 py-2 text-[11px] flex items-start gap-2",
                  !lastTestResult.ok
                    ? "border-rose-200 bg-rose-50 text-rose-800"
                    : lastTestResult.simulated
                      ? "border-amber-200 bg-amber-50 text-amber-900"
                      : "border-emerald-200 bg-emerald-50 text-emerald-900"
                )}
              >
                {lastTestResult.ok ? (
                  <Check className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                ) : (
                  <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                )}
                <span className="break-words">{lastTestResult.message}</span>
              </div>
            )}
          </form>

          {/* Preview Box */}
          <div className="rounded-2xl border border-[#E8E6DD] bg-[#FAF9F5] p-4 shadow-xs space-y-3">
            {/* Inbox List Metadata Preview */}
            <div className="rounded-xl border border-[#E8E6DD] bg-white p-3 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-[#1B1B33] truncate">
                  From: {storeName} &lt;orders@inkfold.in&gt;
                </span>
                <span className="text-[10px] text-[#5C5C75] shrink-0">Just now</span>
              </div>
              <div className="text-xs font-bold text-[#1B1B33] truncate">
                {previewSubject}
              </div>
              {previewPreheader && (
                <div className="text-[11px] text-[#5C5C75] truncate">
                  {previewPreheader}
                </div>
              )}
            </div>

            {/* Preview Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center rounded-lg border border-[#E8E6DD] bg-white p-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setPreviewMode("visual")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[10px] font-bold transition cursor-pointer whitespace-nowrap",
                    previewMode === "visual"
                      ? "bg-[#1B1B33] text-white"
                      : "text-[#5C5C75] hover:text-[#1B1B33]"
                  )}
                >
                  <Eye className="h-3 w-3 shrink-0" />
                  <span>Visual</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("html")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[10px] font-bold transition cursor-pointer whitespace-nowrap",
                    previewMode === "html"
                      ? "bg-[#1B1B33] text-white"
                      : "text-[#5C5C75] hover:text-[#1B1B33]"
                  )}
                >
                  <Code2 className="h-3 w-3 shrink-0" />
                  <span>Server HTML</span>
                </button>
              </div>

              {previewMode === "visual" ? (
                <div className="inline-flex items-center rounded-lg border border-[#E8E6DD] bg-white p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("desktop")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold transition cursor-pointer whitespace-nowrap",
                      previewDevice === "desktop"
                        ? "bg-[#1B1B33] text-white"
                        : "text-[#5C5C75] hover:text-[#1B1B33]"
                    )}
                  >
                    <Monitor className="h-3 w-3 shrink-0" />
                    <span>Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("mobile")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold transition cursor-pointer whitespace-nowrap",
                      previewDevice === "mobile"
                        ? "bg-[#1B1B33] text-white"
                        : "text-[#5C5C75] hover:text-[#1B1B33]"
                    )}
                  >
                    <Smartphone className="h-3 w-3 shrink-0" />
                    <span>Mobile</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleFetchServerHtml}
                    disabled={isLoadingServerHtml}
                    className="rounded-lg border border-[#E8E6DD] bg-white px-2.5 py-1 text-[10px] font-bold text-[#1B1B33] hover:bg-slate-50 cursor-pointer"
                  >
                    {isLoadingServerHtml ? "Rendering..." : "Refresh"}
                  </button>
                  {serverHtml && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(serverHtml);
                        toast.success("Copied production HTML!");
                      }}
                      className="rounded-lg bg-[#4F46E5] px-2.5 py-1 text-[10px] font-bold text-white cursor-pointer"
                    >
                      Copy HTML
                    </button>
                  )}
                </div>
              )}
            </div>

            {previewMode === "html" ? (
              <div className="rounded-xl border border-[#E8E6DD] bg-[#1B1B33] p-3 text-slate-100">
                {isLoadingServerHtml ? (
                  <div className="flex items-center justify-center py-16 gap-2 text-xs text-indigo-200">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Rendering Edge Function HTML...</span>
                  </div>
                ) : serverHtml ? (
                  <pre className="max-h-[480px] overflow-auto text-[10px] font-mono leading-relaxed whitespace-pre-wrap break-all">
                    {serverHtml}
                  </pre>
                ) : (
                  <div className="py-12 text-center text-xs text-slate-300">
                    Click Refresh to fetch compiled HTML from the send-order-email Edge Function.
                  </div>
                )}
              </div>
            ) : (
              /* Visual Branded Email Frame */
              <div
                className={cn(
                  "mx-auto rounded-2xl border border-[#E8E6DD] bg-white overflow-hidden shadow-sm transition-all",
                  previewDevice === "mobile" ? "max-w-[360px]" : "w-full"
                )}
              >
                {/* Top Primary Ribbon */}
                <div className="h-1" style={{ backgroundColor: primaryColor }} />

                {/* Brand Main Logo Header */}
                <div className="px-6 py-5 text-center" style={headerStyleCss}>
                  {showLogo ? (
                    resolvedPreviewLogoUrl ? (
                      <div className="flex flex-col items-center">
                        <img
                          src={resolvedPreviewLogoUrl}
                          alt={storeName}
                          style={{ maxWidth: `${branding.logo_width || 160}px` }}
                          className="max-h-12 w-auto object-contain"
                        />
                        {showTagline && (
                          <span
                            className={cn(
                              "mt-2 text-[11px] font-medium",
                              headerStyle === "paper" ? "text-[#5C5C75]" : "text-indigo-100"
                            )}
                          >
                            {tagline}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="flex justify-center">
                        <BrandLogo
                          variant={headerStyle === "paper" ? "dark" : "white"}
                          showTagline={showTagline}
                        />
                      </div>
                    )
                  ) : (
                    <div>
                      <div
                        className={cn(
                          "font-heading text-xl font-bold",
                          headerStyle === "paper" ? "text-[#1B1B33]" : "text-white"
                        )}
                      >
                        {storeName}
                      </div>
                      {showTagline && (
                        <div
                          className={cn(
                            "mt-1 text-[11px] font-medium",
                            headerStyle === "paper" ? "text-[#5C5C75]" : "text-indigo-200"
                          )}
                        >
                          {tagline}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Body Preview */}
                <div className="p-6 space-y-4 text-left">
                  {selectedCustomTemplate ? (
                    <CustomTemplateVisualPreview
                      template={selectedCustomTemplate}
                      storeName={storeName}
                      tagline={tagline}
                      sampleData={sampleData}
                      primaryColor={primaryColor}
                      accentColor={accentColor}
                    />
                  ) : (
                    <SystemTemplateVisualPreview
                      systemKey={selectedSystemKey}
                      templates={templates}
                      storeName={storeName}
                      tagline={tagline}
                      sampleData={sampleData}
                      primaryColor={primaryColor}
                      accentColor={accentColor}
                    />
                  )}
                </div>

                {/* Shared Branded Footer */}
                <div className="border-t border-[#E8E6DD] bg-[#F3F2EC] px-6 py-4 text-center space-y-1">
                  <p className="text-[11px] text-[#5C5C75]">{branding.footer_text}</p>
                  <p className="text-[11px] text-[#5C5C75]">
                    Need help? Reach us at{" "}
                    <span className="font-semibold" style={{ color: primaryColor }}>
                      {supportEmail}
                    </span>
                  </p>
                  <p className="text-[10px] text-[#5C5C75]">
                    &copy; {new Date().getFullYear()} {storeName}. All rights reserved.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── New Template Starter Modal ── */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FilePlus2 className="h-5 w-5 text-indigo-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Create New Email Template
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Choose a Paper &amp; Ink starter or begin from scratch.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {STARTER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleCreateFromPreset(preset.id)}
                  className="rounded-xl border border-slate-200 p-3.5 text-left hover:border-indigo-500 hover:bg-indigo-50/40 transition cursor-pointer space-y-1"
                >
                  <span className="text-xs font-bold text-slate-900 block">
                    {preset.title}
                  </span>
                  <span className="text-[11px] text-slate-500 block leading-snug">
                    {preset.subtitle}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SystemTemplateVisualPreview({
  systemKey,
  templates,
  storeName,
  tagline,
  sampleData,
  primaryColor,
  accentColor,
}: {
  systemKey: SystemTemplateKey;
  templates: EmailTemplatesConfig;
  storeName: string;
  tagline: string;
  sampleData: SamplePreviewData;
  primaryColor: string;
  accentColor: string;
}) {
  if (systemKey === "order_confirmation") {
    const t = templates.order_confirmation;
    return (
      <>
        {t.badge_text && (
          <span
            className="inline-block rounded-full border border-indigo-200 bg-[#EEF2FF] px-3 py-1 text-[10px] font-bold uppercase tracking-wider"
            style={{ color: primaryColor }}
          >
            {t.badge_text}
          </span>
        )}
        <div className="space-y-1.5">
          <h4 className="font-heading text-lg font-bold text-[#1B1B33]">
            {interpolatePreview(t.header_text, storeName, tagline, sampleData)}
          </h4>
          <p className="text-xs leading-relaxed text-[#5C5C75] whitespace-pre-line">
            {interpolatePreview(t.body_text, storeName, tagline, sampleData)}
          </p>
        </div>
        <OrderSummaryPreview sampleData={sampleData} primaryColor={primaryColor} />
        <div className="text-center pt-1">
          <span
            className="inline-block rounded-[10px] px-6 py-2.5 text-xs font-bold text-white"
            style={{ backgroundColor: primaryColor }}
          >
            {t.cta_text || "Track Your Order"}
          </span>
        </div>
      </>
    );
  }

  if (systemKey === "shipping_notification") {
    const t = templates.shipping_notification;
    return (
      <>
        {t.badge_text && (
          <span
            className="inline-block rounded-full border border-indigo-200 bg-[#EEF2FF] px-3 py-1 text-[10px] font-bold uppercase tracking-wider"
            style={{ color: primaryColor }}
          >
            {t.badge_text}
          </span>
        )}
        <div className="space-y-1.5">
          <h4 className="font-heading text-lg font-bold text-[#1B1B33]">
            {interpolatePreview(t.header_text, storeName, tagline, sampleData)}
          </h4>
          <p className="text-xs leading-relaxed text-[#5C5C75] whitespace-pre-line">
            {interpolatePreview(t.body_text, storeName, tagline, sampleData)}
          </p>
        </div>
        <TrackingBoxPreview
          sampleData={sampleData}
          ctaText={t.cta_text || "Track Package Live"}
          primaryColor={primaryColor}
        />
        {t.footer_note && (
          <p className="text-[11px] text-[#5C5C75]">
            {interpolatePreview(t.footer_note, storeName, tagline, sampleData)}
          </p>
        )}
      </>
    );
  }

  if (systemKey === "delivery_confirmation") {
    const t = templates.delivery_confirmation || DEFAULT_EMAIL_TEMPLATES.delivery_confirmation!;
    return (
      <>
        {t.badge_text && (
          <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#12805C]">
            {t.badge_text}
          </span>
        )}
        <div className="space-y-1.5">
          <h4 className="font-heading text-lg font-bold text-[#1B1B33]">
            {interpolatePreview(t.header_text, storeName, tagline, sampleData)}
          </h4>
          <p className="text-xs leading-relaxed text-[#5C5C75] whitespace-pre-line">
            {interpolatePreview(t.body_text, storeName, tagline, sampleData)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E8E6DD] bg-[#FAF9F5] p-4 text-center space-y-3">
          <p className="text-xs font-semibold text-[#1B1B33]">
            {interpolatePreview(t.review_prompt_text, storeName, tagline, sampleData)}
          </p>
          <span
            className="inline-block rounded-[10px] px-5 py-2 text-xs font-bold text-white"
            style={{ backgroundColor: primaryColor }}
          >
            {t.cta_text || "Write a Review"}
          </span>
        </div>
      </>
    );
  }

  if (systemKey === "review_request") {
    const t = templates.review_request || DEFAULT_EMAIL_TEMPLATES.review_request!;
    return (
      <>
        {t.badge_text && (
          <span
            className="inline-block rounded-full border border-indigo-200 bg-[#EEF2FF] px-3 py-1 text-[10px] font-bold uppercase tracking-wider"
            style={{ color: primaryColor }}
          >
            {t.badge_text}
          </span>
        )}
        <div className="space-y-1.5">
          <h4 className="font-heading text-lg font-bold text-[#1B1B33]">
            {interpolatePreview(t.header_text, storeName, tagline, sampleData)}
          </h4>
          <p className="text-xs leading-relaxed text-[#5C5C75] whitespace-pre-line">
            {interpolatePreview(t.body_text, storeName, tagline, sampleData)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E8E6DD] bg-[#FAF9F5] p-4 text-center space-y-3">
          <p className="text-xs font-semibold text-[#1B1B33]">
            {interpolatePreview(t.prompt_text, storeName, tagline, sampleData)}
          </p>
          <span
            className="inline-block rounded-[10px] px-5 py-2 text-xs font-bold text-white"
            style={{ backgroundColor: primaryColor }}
          >
            {t.cta_text || "Leave a Verified Review"}
          </span>
        </div>
      </>
    );
  }

  if (systemKey === "abandoned_cart") {
    const t = templates.abandoned_cart;
    return (
      <>
        {t.badge_text && (
          <span
            className="inline-block rounded-full border border-[#CFCBBE] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1B1B33]"
            style={{ backgroundColor: accentColor }}
          >
            {t.badge_text}
          </span>
        )}
        <div className="space-y-1.5">
          <h4 className="font-heading text-lg font-bold text-[#1B1B33]">
            {interpolatePreview(t.header_text, storeName, tagline, sampleData)}
          </h4>
          <p className="text-xs leading-relaxed text-[#5C5C75] whitespace-pre-line">
            {interpolatePreview(t.body_text, storeName, tagline, sampleData)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E8E6DD] bg-[#FAF9F5] p-3 text-xs space-y-1.5">
          <div className="flex justify-between font-semibold text-[#1B1B33]">
            <span>Fine-Tip Gel Pen Set (0.5mm, Pack of 6) &times; 1</span>
            <span>₹749</span>
          </div>
          <div className="flex justify-between font-bold text-[#1B1B33] pt-1 border-t border-[#E8E6DD]">
            <span>Cart Total</span>
            <span style={{ color: primaryColor }}>₹749</span>
          </div>
        </div>
        {t.coupon_code && (
          <CouponCutoutPreview
            badge="Special Offer"
            text="Apply this code at checkout to complete your order:"
            code={t.coupon_code}
            primaryColor={primaryColor}
            accentColor={accentColor}
          />
        )}
        <div className="text-center pt-1">
          <span
            className="inline-block rounded-[10px] px-6 py-2.5 text-xs font-bold text-white"
            style={{ backgroundColor: primaryColor }}
          >
            {t.cta_text || "Complete Your Order"}
          </span>
        </div>
      </>
    );
  }

  const t = templates.welcome || DEFAULT_EMAIL_TEMPLATES.welcome!;
  return (
    <>
      <div className="space-y-1.5">
        <h4 className="font-heading text-lg font-bold text-[#1B1B33]">
          {interpolatePreview(t.header_text, storeName, tagline, sampleData)}
        </h4>
        <p className="text-xs leading-relaxed text-[#5C5C75] whitespace-pre-line">
          {interpolatePreview(t.body_text, storeName, tagline, sampleData)}
        </p>
      </div>
      {t.coupon_code && (
        <CouponCutoutPreview
          badge={t.badge_text || "Your Welcome Gift"}
          text={interpolatePreview(t.offer_text, storeName, tagline, sampleData)}
          code={t.coupon_code}
          primaryColor={primaryColor}
          accentColor={accentColor}
        />
      )}
      <div className="text-center pt-1">
        <span
          className="inline-block rounded-[10px] px-6 py-2.5 text-xs font-bold text-white"
          style={{ backgroundColor: primaryColor }}
        >
          {t.cta_text || "Explore Stationery"}
        </span>
      </div>
    </>
  );
}

function CustomTemplateVisualPreview({
  template,
  storeName,
  tagline,
  sampleData,
  primaryColor,
  accentColor,
}: {
  template: CustomEmailTemplate;
  storeName: string;
  tagline: string;
  sampleData: SamplePreviewData;
  primaryColor: string;
  accentColor: string;
}) {
  return (
    <>
      {template.badge_text && (
        <span
          className="inline-block rounded-full border border-indigo-200 bg-[#EEF2FF] px-3 py-1 text-[10px] font-bold uppercase tracking-wider"
          style={{ color: primaryColor }}
        >
          {template.badge_text}
        </span>
      )}
      <div className="space-y-1.5">
        <h4 className="font-heading text-lg font-bold text-[#1B1B33]">
          {interpolatePreview(template.header_text, storeName, tagline, sampleData)}
        </h4>
        <p className="text-xs leading-relaxed text-[#5C5C75] whitespace-pre-line">
          {interpolatePreview(template.body_text, storeName, tagline, sampleData)}
        </p>
      </div>

      {template.show_tracking_box && (
        <TrackingBoxPreview
          sampleData={sampleData}
          ctaText={template.cta_text || "Track Package Live"}
          primaryColor={primaryColor}
        />
      )}

      {template.show_order_summary && (
        <OrderSummaryPreview sampleData={sampleData} primaryColor={primaryColor} />
      )}

      {template.show_shipping_box && (
        <div className="rounded-xl border border-[#E8E6DD] bg-[#FAF9F5] p-3.5 text-xs space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#1B1B33]">
            Shipping To
          </div>
          <p className="text-[#5C5C75] leading-snug">
            <strong className="text-[#1B1B33]">{sampleData.customer_name}</strong>
            <br />
            42, 12th Main Road, Indiranagar, Bengaluru &ndash; 560038
          </p>
        </div>
      )}

      {template.coupon_code ? (
        <CouponCutoutPreview
          badge={template.callout_title || "Special Offer"}
          text={interpolatePreview(template.callout_text, storeName, tagline, sampleData)}
          code={template.coupon_code}
          primaryColor={primaryColor}
          accentColor={accentColor}
        />
      ) : template.callout_title || template.callout_text ? (
        <div className="rounded-xl border border-[#E8E6DD] bg-[#FAF9F5] p-3.5 space-y-1">
          {template.callout_title && (
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#1B1B33]">
              {interpolatePreview(template.callout_title, storeName, tagline, sampleData)}
            </div>
          )}
          {template.callout_text && (
            <p className="text-xs text-[#5C5C75]">
              {interpolatePreview(template.callout_text, storeName, tagline, sampleData)}
            </p>
          )}
        </div>
      ) : null}

      {!template.show_tracking_box && template.cta_text && (
        <div className="text-center pt-1">
          <span
            className="inline-block rounded-[10px] px-6 py-2.5 text-xs font-bold text-white"
            style={{ backgroundColor: primaryColor }}
          >
            {interpolatePreview(template.cta_text, storeName, tagline, sampleData)}
          </span>
        </div>
      )}

      {template.footer_note && (
        <p className="text-[11px] text-[#5C5C75]">
          {interpolatePreview(template.footer_note, storeName, tagline, sampleData)}
        </p>
      )}
    </>
  );
}

function OrderSummaryPreview({
  sampleData,
  primaryColor,
}: {
  sampleData: SamplePreviewData;
  primaryColor: string;
}) {
  return (
    <div className="rounded-xl border border-[#E8E6DD] bg-[#FAF9F5] p-4 text-xs space-y-2">
      <div className="text-[10px] font-bold uppercase tracking-wider text-[#5C5C75] border-b border-[#E8E6DD] pb-1.5">
        Order Summary &bull;{" "}
        <span style={{ color: primaryColor }}>#{sampleData.order_number}</span>
      </div>
      <div className="flex justify-between font-semibold text-[#1B1B33] border-b border-[#E8E6DD] pb-2">
        <span>Archival Dot-Grid Notebook (A5, 160 GSM) &times; 1</span>
        <span>₹549</span>
      </div>
      <div className="flex justify-between font-semibold text-[#1B1B33] border-b border-[#E8E6DD] pb-2">
        <span>Fine-Tip Archival Gel Pen Set (0.5mm) &times; 1</span>
        <span>₹749</span>
      </div>
      <div className="flex justify-between text-[#5C5C75]">
        <span>Shipping &amp; Handling</span>
        <span className="font-bold text-[#12805C]">FREE</span>
      </div>
      <div className="flex justify-between font-bold text-sm text-[#1B1B33] pt-1 border-t border-[#CFCBBE]">
        <span>Total</span>
        <span style={{ color: primaryColor }}>₹1,298</span>
      </div>
    </div>
  );
}

function TrackingBoxPreview({
  sampleData,
  ctaText,
  primaryColor,
}: {
  sampleData: SamplePreviewData;
  ctaText: string;
  primaryColor: string;
}) {
  return (
    <div className="rounded-xl border border-indigo-200 bg-[#EEF2FF] p-4 text-center space-y-2">
      <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-800">
        Courier Partner
      </div>
      <div className="text-sm font-bold text-[#1B1B33]">{sampleData.courier}</div>
      <div className="text-[11px] text-[#5C5C75]">Air Waybill (AWB)</div>
      <div className="inline-block rounded-lg border border-[#CFCBBE] bg-white px-3 py-1 font-mono text-xs font-bold text-[#1B1B33]">
        {sampleData.tracking_number}
      </div>
      <div className="pt-2">
        <span
          className="inline-block rounded-[10px] px-5 py-2 text-xs font-bold text-white"
          style={{ backgroundColor: primaryColor }}
        >
          {ctaText}
        </span>
      </div>
    </div>
  );
}

function CouponCutoutPreview({
  badge,
  text,
  code,
  primaryColor,
  accentColor,
}: {
  badge?: string;
  text?: string;
  code: string;
  primaryColor: string;
  accentColor: string;
}) {
  return (
    <div
      className="rounded-xl border-2 border-dashed bg-[#EEF2FF] p-4 text-center space-y-2"
      style={{ borderColor: primaryColor }}
    >
      {badge && (
        <span
          className="inline-block rounded-full px-2.5 py-0.5 text-[10px] uppercase font-bold text-[#1B1B33] tracking-wider"
          style={{ backgroundColor: accentColor }}
        >
          {badge}
        </span>
      )}
      {text && <p className="text-xs text-[#1B1B33]">{text}</p>}
      <span
        className="inline-block rounded-lg border border-[#CFCBBE] bg-white px-4 py-1.5 font-mono text-sm font-extrabold tracking-widest"
        style={{ color: primaryColor }}
      >
        {code}
      </span>
    </div>
  );
}

function FieldInput({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
}) {
  return (
    <div>
      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
        {label}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-hidden"
      />
      {hint && <span className="text-[10px] text-slate-400 mt-1 block">{hint}</span>}
    </div>
  );
}

function FieldTextarea({
  label,
  value,
  onChange,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}) {
  return (
    <div>
      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
        {label}
      </label>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-hidden"
      />
    </div>
  );
}

export default EmailTemplatesTab;
