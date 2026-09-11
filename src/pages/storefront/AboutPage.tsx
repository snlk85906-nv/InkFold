import React from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Award,
  Sparkles,
  HeartHandshake,
  Activity,
  CheckCircle2,
  Users,
  Star,
  ArrowRight,
  TrendingUp,
  RotateCcw,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { SEOHead } from "@/components/common/SEOHead";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { usePageContent } from "@/hooks/usePageContent";
import { sanitizeHtml } from "@/utils/sanitize";

export const AboutPage: React.FC = () => {
  const { data: pageData, isLoading } = usePageContent("about");

  return (
    <div className="min-h-screen bg-slate-50/60 pb-20 pt-4 sm:pt-6">
      <SEOHead
        title={pageData?.meta_title || "About Cervical Pro — Clinical Spine & Neck Wellness"}
        description={
          pageData?.meta_description ||
          "Learn how Cervical Pro collaborates with orthopedic physical therapists to engineer doctor-approved cervical traction and posture wellness solutions."
        }
        canonicalUrl="https://cervicalpro.com/about"
      />

      <Container>
        {/* Breadcrumb Navigation */}
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "About Us", current: true },
          ]}
          className="mb-4 sm:mb-6"
        />

        {/* Hero Banner */}
        <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 text-white p-8 sm:p-16 mb-12 shadow-sm relative">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-emerald-500/20 via-transparent to-transparent pointer-events-none" />

          <div className="relative z-10 max-w-2xl space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300 backdrop-blur-xs border border-emerald-500/30">
              <Sparkles className="h-3.5 w-3.5" />
              Our Mission & Heritage
            </span>

            <h1 className="font-heading text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Re-engineering Spine Wellness for Modern Life
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              We started Cervical Pro with a single uncompromising belief: chronic neck stiffness, tech-neck slouching, and spinal tension should not be an accepted part of your daily life.
            </p>
          </div>
        </div>

        {/* Dynamic CMS or Curated Narrative Body */}
        {pageData?.body ? (
          <div className="rounded-3xl border border-slate-200/80 bg-white p-8 sm:p-12 shadow-xs mb-12">
            <div
              className="prose prose-slate max-w-none prose-headings:font-heading prose-headings:font-bold prose-a:text-emerald-600 prose-img:rounded-2xl"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(pageData.body) }}
            />
          </div>
        ) : (
          <div className="space-y-12 mb-12">
            {/* The Brand Story Section */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center rounded-3xl border border-slate-200/80 bg-white p-8 sm:p-12 shadow-xs">
              <div className="space-y-4 lg:col-span-7">
                <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-600 font-mono">
                  Origin Story
                </span>
                <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">
                  Engineered in Collaboration with Orthopedic Specialists
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  In an era dominated by hours of forward-head desk posture and smartphone scrolling, cervical spine compression has reached epidemic levels across India. Traditional physiotherapy clinics offer effective traction machines, but regular clinic visits are time-consuming and expensive.
                </p>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Cervical Pro was born out of biomedical collaboration with practicing physical therapists. Our mission was to miniaturize clinical cervical decompression mechanics into safe, ergonomic, and durable home-use devices that anyone can operate in 15 minutes a day.
                </p>
              </div>

              <div className="lg:col-span-5 rounded-2xl bg-emerald-50/80 border border-emerald-100 p-6 space-y-4 text-emerald-950">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                    <Activity className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-heading text-base font-bold">Clinical Decompression</h3>
                    <p className="text-xs text-emerald-700">Gentle vertical spine elongation</p>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Every Cervical Pro product undergoes rigorous structural stress testing and pressure distribution mapping to ensure it cradles the occiput and restores the natural 20–40 degree lordotic curve safely.
                </p>
              </div>
            </div>

            {/* Impact Metrics Grid */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-xs space-y-1">
                <div className="font-heading text-3xl sm:text-4xl font-extrabold text-emerald-600">
                  50,000+
                </div>
                <p className="text-xs font-bold text-slate-900">Necks Relieved Across India</p>
                <p className="text-[11px] text-slate-400">Verified customers</p>
              </div>

              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-xs space-y-1">
                <div className="font-heading text-3xl sm:text-4xl font-extrabold text-emerald-600 flex items-center justify-center gap-1">
                  4.8 <Star className="h-5 w-5 fill-amber-400 text-amber-400 inline" />
                </div>
                <p className="text-xs font-bold text-slate-900">Average Customer Rating</p>
                <p className="text-[11px] text-slate-400">Over 3,400+ reviews</p>
              </div>

              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-xs space-y-1">
                <div className="font-heading text-3xl sm:text-4xl font-extrabold text-emerald-600">
                  98%
                </div>
                <p className="text-xs font-bold text-slate-900">Report Noticeable Relief</p>
                <p className="text-[11px] text-slate-400">Within 14 days of use</p>
              </div>

              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-xs space-y-1">
                <div className="font-heading text-3xl sm:text-4xl font-extrabold text-emerald-600">
                  30 Days
                </div>
                <p className="text-xs font-bold text-slate-900">Risk-Free Home Trial</p>
                <p className="text-[11px] text-slate-400">100% money-back guarantee</p>
              </div>
            </div>

            {/* Core Values & Pillars */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-8 sm:p-12 shadow-xs space-y-8">
              <div className="text-center max-w-xl mx-auto space-y-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-600 font-mono">
                  Our Guiding Principles
                </span>
                <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900">
                  The Cervical Pro Standard
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Four non-negotiable promises built into every device and customer relationship.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl bg-slate-50/70 border border-slate-100 p-5 space-y-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <h3 className="font-heading text-sm font-bold text-slate-900">Physician-Vetted</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    We develop ergonomic angles alongside orthopedic physical therapists to guarantee anatomic safety.
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50/70 border border-slate-100 p-5 space-y-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <RotateCcw className="h-5 w-5" />
                  </div>
                  <h3 className="font-heading text-sm font-bold text-slate-900">Risk-Free Trial</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Test your device for 30 full days at home. If your neck doesn't feel substantially better, get a 100% refund.
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50/70 border border-slate-100 p-5 space-y-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <HeartHandshake className="h-5 w-5" />
                  </div>
                  <h3 className="font-heading text-sm font-bold text-slate-900">Direct Support</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Reach real ergonomic product specialists anytime via WhatsApp or email for sizing and setup guidance.
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50/70 border border-slate-100 p-5 space-y-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <Award className="h-5 w-5" />
                  </div>
                  <h3 className="font-heading text-sm font-bold text-slate-900">Premium Materials</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Medical-grade TPU inflation bladders, breathable bamboo velvet covers, and heavy-duty brass valves.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CTA Bottom Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-700 p-8 sm:p-12 text-center text-white shadow-sm space-y-4">
          <h2 className="font-heading text-2xl sm:text-3xl font-extrabold">
            Ready to Experience Daily Cervical Comfort?
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100 max-w-lg mx-auto leading-relaxed">
            Join 50,000+ satisfied customers who have reclaimed headache-free focus and relaxed neck posture.
          </p>
          <div className="pt-2">
            <Link to="/products">
              <Button
                variant="secondary"
                size="lg"
                rightIcon={<ArrowRight className="h-4 w-4 text-emerald-700" />}
                className="bg-white text-emerald-800 font-bold hover:bg-emerald-50 border-0 shadow-md"
              >
                Shop Doctor-Approved Products
              </Button>
            </Link>
          </div>
        </div>
      </Container>
    </div>
  );
};

export default AboutPage;
