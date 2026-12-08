import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  MessageCircle,
  Headphones,
  CheckCircle2,
  ShieldCheck,
  ExternalLink,
  HelpCircle,
  ChevronDown,
  Sparkles,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/Accordion";
import { SEOHead } from "@/components/common/SEOHead";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { WhatsAppBrandIcon } from "@/components/icons";
import { DEFAULT_SUPPORT_INFO } from "@/config/constants";
import { useAuth } from "@/hooks/useAuth";
import { usePageContent } from "@/hooks/usePageContent";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useOrderNumberSettings } from "@/hooks/useOrderNumberingSettings";
import { previewOrderNumber } from "@/lib/orderNumbering";
import { sanitizeMobileNumber } from "@/lib/utils";
import type { StoreInfo } from "@/types/storeSettings";

const contactSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z
    .string()
    .min(10, "Please enter a valid 10-digit mobile number")
    .regex(/^[6-9]\d{9}$/, "Please enter a valid 10-digit Indian mobile number"),
  subject: z.string().min(1, "Please select a inquiry subject"),
  orderNumber: z.string().optional(),
  message: z.string().min(10, "Please write at least 10 characters describing your inquiry"),
});

export type ContactFormData = z.infer<typeof contactSchema>;

export const ContactPage: React.FC = () => {
  const { user, profile } = useAuth();
  const { data: pageData } = usePageContent("contact");
  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");
  const { data: orderNumberSettings } = useOrderNumberSettings();
  const sampleOrderPlaceholder = orderNumberSettings
    ? previewOrderNumber(orderNumberSettings, { seqValue: orderNumberSettings.start_number || 1 })
    : "INK-2627-00001";
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Dynamic store info with Tier 2 constants fallback
  const supportEmail = storeInfo?.contact_email || storeInfo?.support_email || DEFAULT_SUPPORT_INFO.email;
  const supportPhone = storeInfo?.contact_phone || DEFAULT_SUPPORT_INFO.phone;
  const whatsappUrl = storeInfo?.whatsapp_number
    ? `https://wa.me/${storeInfo.whatsapp_number.replace(/\D/g, "")}?text=${encodeURIComponent(
        storeInfo.whatsapp_prefilled_message || "Hi! I need help with my order"
      )}`
    : DEFAULT_SUPPORT_INFO.whatsappUrl;
  const businessHours = storeInfo?.business_hours || DEFAULT_SUPPORT_INFO.hours;
  const addressString = storeInfo?.address
    ? `${storeInfo.address.line1}${storeInfo.address.line2 ? `, ${storeInfo.address.line2}` : ""}, ${storeInfo.address.city}, ${storeInfo.address.state} ${storeInfo.address.pincode}, ${storeInfo.address.country}`
    : DEFAULT_SUPPORT_INFO.address;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      fullName: profile?.full_name || "",
      email: user?.email || "",
      phone: sanitizeMobileNumber(profile?.phone),
      subject: "Order Tracking & Delivery",
      orderNumber: "",
      message: "",
    },
  });

  const phoneRegister = register("phone");

  const onSubmit = async (data: ContactFormData) => {
    setIsSubmitting(true);

    try {
      // Simulate submission (or persist to database / edge function)
      await new Promise((resolve) => setTimeout(resolve, 800));

      setIsSubmitted(true);
      toast.success("Message received!", {
        description: "Our stationery support team will reply within 4 business hours.",
      });
      reset();
    } catch {
      toast.error("Failed to send message. Please reach out via WhatsApp or email directly.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-bg-secondary)]/60 pb-20 pt-4 sm:pt-6">
      <SEOHead
        title={pageData?.meta_title || "Contact Us & Customer Support"}
        description={
          pageData?.meta_description ||
          "Get in touch with our team for orders, paper advice, bulk school kits, and general stationery inquiries."
        }
        canonicalPath="/contact"
      />

      <Container>
        {/* Breadcrumb Navigation */}
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Contact Us", current: true },
          ]}
          className="mb-4 sm:mb-6"
        />

        {/* Page Header */}
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <div className="inline-flex items-center justify-center gap-3 sm:gap-4 mb-2">
            <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-primary)]/15 text-[var(--color-primary-dark)] shadow-2xs">
              <Headphones className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <h1 className="font-heading text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--color-text-primary)] text-left">
              Questions? Talk to us — we love stationery.
            </h1>
          </div>
          <p className="mt-2 text-xs sm:text-sm text-[var(--color-text-secondary)] leading-relaxed">
            Questions about an order, bulk purchase, school kits, or finding the perfect pen? Reach out to our friendly stationery team.
          </p>
        </div>

        {/* Two-Column Layout: Form (Left) + Contact Info & WhatsApp (Right) */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start mb-16">
          {/* Left Form Card (60% / col-span-7) */}
          <div className="lg:col-span-7 rounded-[var(--radius-card)] border border-slate-200/80 bg-white p-6 sm:p-10 shadow-[var(--shadow-card)] space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="font-heading text-lg sm:text-xl font-extrabold text-[var(--color-text-primary)]">
                Send Us a Direct Message
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                Fill out the form below and we'll respond via email within 4–6 business hours.
              </p>
            </div>

            {isSubmitted ? (
              <div className="rounded-[var(--radius-card)] bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20 p-8 text-center space-y-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[var(--radius-badge)] bg-[var(--color-primary)] text-white shadow-md">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="font-heading text-lg font-bold text-[var(--color-text-primary)]">
                  Message Sent Successfully!
                </h3>
                <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] max-w-md mx-auto leading-relaxed">
                  Thank you for reaching out. A ticket has been created and assigned to our stationery support team.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsSubmitted(false)}
                  className="mt-2 bg-white"
                >
                  Send Another Inquiry
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="Your Full Name"
                    placeholder="e.g. Rahul Sharma"
                    required
                    error={errors.fullName?.message}
                    {...register("fullName")}
                  />

                  <Input
                    label="Email Address"
                    type="email"
                    placeholder="e.g. rahul@example.com"
                    required
                    error={errors.email?.message}
                    {...register("email")}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="Mobile Phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="10-digit mobile number"
                    required
                    error={errors.phone?.message}
                    {...phoneRegister}
                    onChange={(e) => {
                      e.target.value = sanitizeMobileNumber(e.target.value);
                      phoneRegister.onChange(e);
                    }}
                  />

                  <Select
                    label="Inquiry Subject"
                    required
                    error={errors.subject?.message}
                    {...register("subject")}
                  >
                    <option value="Order Tracking & Delivery">Order Tracking & Delivery</option>
                    <option value="Product Advice & Recommendations">Product Advice & Recommendations</option>
                    <option value="Returns & Exchanges">Returns & Exchanges</option>
                    <option value="Payment / Invoice Inquiry">Payment / Invoice Inquiry</option>
                    <option value="Bulk / School / Corporate Orders">Bulk / School / Corporate Orders</option>
                    <option value="Other Questions">Other Questions</option>
                  </Select>
                </div>

                <Input
                  label="Order Number (Optional)"
                  placeholder={`e.g. ${sampleOrderPlaceholder} (if applicable)`}
                  error={errors.orderNumber?.message}
                  {...register("orderNumber")}
                />

                <Textarea
                  label="Your Message"
                  placeholder="How can we assist you with your notebook selection, paper weight, or order delivery?"
                  rows={4}
                  required
                  error={errors.message?.message}
                  {...register("message")}
                />

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={isSubmitting}
                  rightIcon={<Send className="h-4 w-4" />}
                  className="py-3.5 text-base font-bold shadow-md shadow-[var(--color-primary)]/20 rounded-[var(--radius-button)]"
                >
                  Submit Inquiry
                </Button>
              </form>
            )}
          </div>

          {/* Right Sidebar: Direct Support Details & WhatsApp (40% / col-span-5) */}
          <div className="lg:col-span-5 space-y-6">
            {/* WhatsApp Priority Card */}
            <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-primary)]/30 bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary-dark)] p-6 sm:p-7 text-white shadow-[var(--shadow-card)] space-y-4">
              <div className="flex items-center gap-2 text-white/80 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="h-4 w-4 text-white" />
                Instant Response
              </div>

              <div>
                <h3 className="font-heading text-xl font-extrabold leading-snug">
                  Need an Immediate Answer?
                </h3>
                <p className="text-xs text-white/90 mt-1 leading-relaxed">
                  Chat directly with our stationery experts on WhatsApp for paper advice, bulk orders, and tracking help.
                </p>
              </div>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block"
              >
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  fullWidth
                  leftIcon={<WhatsAppBrandIcon size={18} className="fill-[#25D366]" />}
                  rightIcon={<ExternalLink className="h-3.5 w-3.5 text-slate-400" />}
                  className="bg-white text-[var(--color-primary-dark)] font-bold hover:bg-[var(--color-primary)]/10 border-0 shadow-md rounded-[var(--radius-button)]"
                >
                  Chat with us on WhatsApp
                </Button>
              </a>
            </div>

            {/* Contact Details Card */}
            <div className="rounded-[var(--radius-card)] border border-slate-200/80 bg-white p-6 sm:p-7 shadow-[var(--shadow-card)] space-y-5">
              <h3 className="font-heading text-base font-bold text-[var(--color-text-primary)] border-b border-slate-100 pb-3">
                Customer Support Information
              </h3>

              <div className="space-y-4 text-xs sm:text-sm text-slate-600">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-button)] bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div>
                    <span className="font-bold text-[var(--color-text-primary)] block text-xs">Email Support</span>
                    <a
                      href={`mailto:${supportEmail}`}
                      className="text-[var(--color-primary)] font-semibold hover:underline"
                    >
                      {supportEmail}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-button)] bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20">
                    <Phone className="h-4 w-4" />
                  </div>
                  <div>
                    <span className="font-bold text-[var(--color-text-primary)] block text-xs">Support Helpline</span>
                    <a
                      href={`tel:${supportPhone}`}
                      className="text-slate-800 font-semibold hover:underline"
                    >
                      {supportPhone}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-button)] bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20">
                    <Clock className="h-4 w-4" />
                  </div>
                  <div>
                    <span className="font-bold text-[var(--color-text-primary)] block text-xs">Operating Hours</span>
                    <span className="text-slate-700">{businessHours}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-button)] bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div>
                    <span className="font-bold text-[var(--color-text-primary)] block text-xs">Registered Address</span>
                    <span className="text-slate-700 leading-relaxed block text-xs">
                      {addressString}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick FAQ Section */}
        <div className="rounded-[var(--radius-card)] border border-slate-200/80 bg-white p-6 sm:p-10 shadow-[var(--shadow-card)] space-y-6">
          <div className="text-center max-w-xl mx-auto mb-4">
            <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-[var(--color-text-primary)]">
              Frequently Asked Questions
            </h2>
            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] mt-1">
              Find quick solutions to common inquiries before submitting a ticket.
            </p>
          </div>

          <Accordion type="single" defaultValue="item-1" className="space-y-3 max-w-3xl mx-auto border-0 divide-y-0">
            <AccordionItem value="item-1" className="rounded-2xl border border-slate-200 bg-[var(--color-bg-secondary)]/50 px-5 py-1">
              <AccordionTrigger>How do I track my order shipment?</AccordionTrigger>
              <AccordionContent>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  As soon as your order is dispatched from our Mumbai hub (within 24 hours), you will receive an automated SMS and email containing your Courier AWB tracking number. You can also track your shipment live on our <Link to="/track" className="text-[var(--color-primary)] font-bold underline">Track Order page</Link>.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="item-2" className="rounded-2xl border border-slate-200 bg-[var(--color-bg-secondary)]/50 px-5 py-1">
              <AccordionTrigger>What is your return policy?</AccordionTrigger>
              <AccordionContent>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  We offer a 7-day hassle-free return window for all unused stationery in original packaging. If your notebook arrived damaged or with a printing defect, we will ship a replacement immediately.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="item-3" className="rounded-2xl border border-slate-200 bg-[var(--color-bg-secondary)]/50 px-5 py-1">
              <AccordionTrigger>Will fountain pen ink bleed through the 160 GSM pages?</AccordionTrigger>
              <AccordionContent>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  No! Our 160 GSM ultra-thick paper is fountain-pen friendly, archival grade, and acid-free. It handles wet inks, water-based brush markers, and gouache with zero ghosting or bleed-through.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="item-4" className="rounded-2xl border border-slate-200 bg-[var(--color-bg-secondary)]/50 px-5 py-1">
              <AccordionTrigger>What payment methods do you accept?</AccordionTrigger>
              <AccordionContent>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  We accept all major UPI apps (Google Pay, PhonePe, Paytm, BHIM), Credit & Debit Cards (Visa, MasterCard, RuPay), NetBanking from 50+ Indian banks, and Cash on Delivery (COD).
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </Container>
    </div>
  );
};

export default ContactPage;
