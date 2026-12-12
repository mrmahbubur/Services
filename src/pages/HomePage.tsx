import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Sparkles,
  Calendar,
  Mail,
  ChevronRight,
  Tv,
  Lock,
  Cpu,
  BookOpen,
} from 'lucide-react';
import { CamelliaAvatar } from '../services/camelliaService';
import {
  getCatalogStats,
  CATALOG_LAST_UPDATED_ISO,
  CATALOG_LAST_UPDATED_DISPLAY,
} from '../data/siteMetadata';
import { GUIDE_TEMPLATES } from '../data/guidesData';
import { ServiceCard } from '../components/ServiceCard';
import { PriceDisplay } from '../components/PriceDisplay';

export const HomePage: React.FC = () => {
  const { services, currency, openConcierge, settings, t } = useApp();

  const stats = getCatalogStats(services);
  const mrsCount = stats.categoryCounts.find((c) => c.slug === 'mrs-services')?.count ?? 0;
  const grvCount = stats.categoryCounts.find((c) => c.slug === 'gravatar-services')?.count ?? 0;

  const activeServices = services.filter((s) => s.active !== false);
  const popularServices = activeServices.slice(0, 3);
  const featuredServices = activeServices.slice(0, 6);

  const trustItems = [
    {
      Icon: Clock,
      title: t.trustStrip.speed,
      sub: 'Fast initial scoping',
    },
    {
      Icon: Lock,
      title: t.trustStrip.security,
      sub: 'Isolated client portal',
    },
    {
      Icon: ShieldCheck,
      title: t.trustStrip.verified,
      sub: 'bKash, Nagad, Binance, Payoneer & Skrill',
    },
    {
      Icon: Tv,
      title: t.trustStrip.uptime,
      sub: 'Clear deliverables & SLA',
    },
  ];

  const steps = [
    { num: 1, title: t.step1, desc: t.step1Desc },
    { num: 2, title: t.step2, desc: t.step2Desc },
    { num: 3, title: t.step3, desc: t.step3Desc },
    { num: 4, title: t.step4, desc: t.step4Desc },
    { num: 5, title: t.step5, desc: t.step5Desc },
  ];

  return (
    <div className="bg-[#F6F8FA] dark:bg-[#0A0F1A] text-[#0F172A] dark:text-[#E8EEF7]">
      {/* ===================================================================== */}
      {/* 1. HERO (7 / 5 Desktop Split, Mobile Stacked)                         */}
      {/* ===================================================================== */}
      <section className="mrs-container pt-10 pb-16 lg:pt-16 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Text (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-full border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] text-xs sm:text-sm font-medium text-[#475569] dark:text-[#9AA7BD]">
              <span className="w-2 h-2 rounded-full bg-[#15803D] dark:bg-[#34D399] shrink-0" aria-hidden="true" />
              <span>Professional Operations &amp; Digital Engineering · Owner Verified</span>
            </div>

            <h1 className="font-heading font-bold text-3xl sm:text-4xl lg:text-5xl tracking-tight text-[#0F172A] dark:text-[#E8EEF7] leading-tight">
              Professional technical and digital solutions,{' '}
              <span className="text-[#0E7C86] dark:text-[#2CC4CF]">delivered on time</span>
            </h1>

            <p className="text-base sm:text-lg text-[#475569] dark:text-[#9AA7BD] max-w-2xl leading-relaxed">
              {t.heroSubtitle}
            </p>

            {/* Primary Actions (stack full-width on mobile) */}
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-2">
              <Link
                to="/services"
                className="w-full sm:w-auto min-h-[48px] px-6 rounded-[12px] bg-[#0E7C86] hover:bg-[#0B656D] dark:bg-[#2CC4CF] dark:hover:bg-[#38D2DD] text-white dark:text-[#0A0F1A] font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Explore {activeServices.length} Services</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>

              <Link
                to="/portal"
                className="w-full sm:w-auto min-h-[48px] px-5 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] hover:bg-[#EEF2F6] dark:hover:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Lock className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF] shrink-0" aria-hidden="true" />
                <span>Live Client Workspace Console</span>
              </Link>

              <button
                type="button"
                onClick={() => openConcierge()}
                className="w-full sm:w-auto min-h-[48px] px-5 rounded-[12px] border border-[#6D4AE8] dark:border-[#A78BFA] bg-[#6D4AE8]/5 dark:bg-[#A78BFA]/10 hover:bg-[#6D4AE8]/10 dark:hover:bg-[#A78BFA]/20 text-[#6D4AE8] dark:text-[#A78BFA] font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors"
              >
                <CamelliaAvatar size={18} />
                <span>Start with Camellia</span>
              </button>
            </div>
          </div>

          {/* Right Card (5 cols): Popular right now (real catalog items) */}
          <div className="lg:col-span-5">
            <div className="mrs-card p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#1F2A3D]">
                <h2 className="font-heading font-semibold text-base text-[#0F172A] dark:text-[#E8EEF7]">
                  Popular right now
                </h2>
                <Link
                  to="/services"
                  className="text-sm font-medium text-[#0E7C86] dark:text-[#2CC4CF] hover:underline whitespace-nowrap"
                >
                  All {activeServices.length}
                </Link>
              </div>

              <div className="divide-y divide-[#E2E8F0] dark:divide-[#1F2A3D]">
                {popularServices.map((svc) => (
                  <Link
                    key={svc.id}
                    to={`/services/${svc.slug || svc.id}`}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4 group"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="font-heading font-semibold text-sm sm:text-base text-[#0F172A] dark:text-[#E8EEF7] group-hover:text-[#0E7C86] dark:group-hover:text-[#2CC4CF] transition-colors truncate">
                        {svc.name}
                      </div>
                      <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[#475569] dark:text-[#9AA7BD]">
                        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{svc.typicalTurnaround}</span>
                      </div>
                    </div>
                    <div className="shrink-0">
                      <PriceDisplay service={svc} currency={currency} size="sm" align="right" />
                    </div>
                  </Link>
                ))}
              </div>

              <div className="pt-2">
                <Link
                  to="/services"
                  className="w-full min-h-[48px] px-4 rounded-[12px] bg-[#EEF2F6] dark:bg-[#172033] hover:bg-[#E2E8F0] dark:hover:bg-[#1F2A3D] text-[#0F172A] dark:text-[#E8EEF7] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Compare all services</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 2. TRUST ROW (2x2 mobile, 4-col desktop)                              */}
      {/* ===================================================================== */}
      <section className="mrs-container pb-16 lg:pb-24">
        <div className="mrs-card p-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {trustItems.map(({ Icon, title, sub }) => (
              <div key={title} className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-[12px] bg-[#EEF2F6] dark:bg-[#172033] text-[#0E7C86] dark:text-[#2CC4CF] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="font-heading font-semibold text-sm text-[#0F172A] dark:text-[#E8EEF7]">
                    {title}
                  </div>
                  <div className="text-xs sm:text-sm text-[#475569] dark:text-[#9AA7BD] mt-0.5">
                    {sub}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 3. SOLUTION PILLARS (3 Equal-Height Cards)                            */}
      {/* ===================================================================== */}
      <section className="mrs-container pb-16 lg:pb-24">
        <div className="mb-8 space-y-2">
          <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#0F172A] dark:text-[#E8EEF7]">
            Three Distinct Solution Pillars
          </h2>
          <p className="text-sm sm:text-base text-[#475569] dark:text-[#9AA7BD]">
            Engineered workflows tailored for professionals, founders, and households.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Pillar 1 */}
          <div className="mrs-card p-6 flex flex-col justify-between h-full">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="w-11 h-11 rounded-[12px] bg-[#EEF2F6] dark:bg-[#172033] text-[#0E7C86] dark:text-[#2CC4CF] flex items-center justify-center">
                  <Cpu className="w-5 h-5" aria-hidden="true" />
                </div>
                <span className="px-3 py-1 rounded-full text-xs sm:text-sm font-medium bg-[#EEF2F6] dark:bg-[#172033] text-[#0E7C86] dark:text-[#2CC4CF]">
                  {mrsCount} Services
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="font-heading font-semibold text-xl text-[#0F172A] dark:text-[#E8EEF7]">
                  M R S Services
                </h3>
                <p className="text-sm text-[#475569] dark:text-[#9AA7BD] leading-relaxed">
                  AI workflow automations, technical writing, WordPress management, IT troubleshooting, app publishing, and ATS CV rewrites.
                </p>
              </div>

              <ul className="space-y-2.5 text-sm text-[#0F172A] dark:text-[#E8EEF7]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>AI &amp; Digital Productivity ($50–$100 / hour)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Advanced ATS CV &amp; Resume ($15 / 1,500 TK)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>App Store Publishing ($25 / 2,500 TK)</span>
                </li>
              </ul>
            </div>

            <Link
              to="/services/category/mrs-services"
              className="mt-6 w-full min-h-[48px] px-4 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033] hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] text-[#0F172A] dark:text-[#E8EEF7] font-semibold text-sm inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Explore M R S Services</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Pillar 2 */}
          <div className="mrs-card p-6 flex flex-col justify-between h-full">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="w-11 h-11 rounded-[12px] bg-[#EEF2F6] dark:bg-[#172033] text-[#0E7C86] dark:text-[#2CC4CF] flex items-center justify-center">
                  <Sparkles className="w-5 h-5" aria-hidden="true" />
                </div>
                <span className="px-3 py-1 rounded-full text-xs sm:text-sm font-medium bg-[#EEF2F6] dark:bg-[#172033] text-[#0E7C86] dark:text-[#2CC4CF]">
                  {grvCount} Services
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="font-heading font-semibold text-xl text-[#0F172A] dark:text-[#E8EEF7]">
                  Gravatar Services
                </h3>
                <p className="text-sm text-[#475569] dark:text-[#9AA7BD] leading-relaxed">
                  Global identity optimization, email-avatar hash synchronization, profile personalization, and custom domain mapping.
                </p>
              </div>

              <ul className="space-y-2.5 text-sm text-[#0F172A] dark:text-[#E8EEF7]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Professional Identity Consultation ($25)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Profile Personalization ($10–$20)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Custom Domain Mapping ($15–$30)</span>
                </li>
              </ul>
            </div>

            <Link
              to="/services/category/gravatar-services"
              className="mt-6 w-full min-h-[48px] px-4 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033] hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] text-[#0F172A] dark:text-[#E8EEF7] font-semibold text-sm inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Explore Gravatar Services</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Pillar 3 */}
          <div className="mrs-card p-6 flex flex-col justify-between h-full">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="w-11 h-11 rounded-[12px] bg-[#EEF2F6] dark:bg-[#172033] text-[#0E7C86] dark:text-[#2CC4CF] flex items-center justify-center">
                  <Tv className="w-5 h-5" aria-hidden="true" />
                </div>
                <span className="px-3 py-1 rounded-full text-xs sm:text-sm font-medium bg-[#EEF2F6] dark:bg-[#172033] text-[#0E7C86] dark:text-[#2CC4CF]">
                  VIP Plans
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="font-heading font-semibold text-xl text-[#0F172A] dark:text-[#E8EEF7]">
                  M R S IPTV
                </h3>
                <p className="text-sm text-[#475569] dark:text-[#9AA7BD] leading-relaxed">
                  1, 2, 6, and 12 month streaming pass coordination with device setup guidance across Smart TVs, Firestick, Android, iOS, and desktop.
                </p>
              </div>

              <ul className="space-y-2.5 text-sm text-[#0F172A] dark:text-[#E8EEF7]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>1, 2, 6, or 12 Month Plans</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Smart TV, Firestick, iOS &amp; Android setup</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Private credentials delivered to client portal</span>
                </li>
              </ul>
            </div>

            <Link
              to="/iptv"
              className="mt-6 w-full min-h-[48px] px-4 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033] hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] text-[#0F172A] dark:text-[#E8EEF7] font-semibold text-sm inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Explore VIP Pass Plans</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 4. HOW IT WORKS (5-Step Connected Stepper)                            */}
      {/* ===================================================================== */}
      <section className="mrs-container pb-16 lg:pb-24">
        <div className="mrs-card p-6 sm:p-8 lg:p-10">
          <div className="max-w-2xl mb-10 space-y-2">
            <p className="text-sm font-medium text-[#0E7C86] dark:text-[#2CC4CF]">
              Five transparent stages
            </p>
            <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#0F172A] dark:text-[#E8EEF7]">
              {t.howItWorks}
            </h2>
            <p className="text-sm sm:text-base text-[#475569] dark:text-[#9AA7BD]">
              From requirement intake to portal delivery without guesswork.
            </p>
          </div>

          {/* Desktop horizontal connected stepper */}
          <div className="hidden lg:block relative">
            <div
              aria-hidden="true"
              className="absolute top-5 left-[10%] right-[10%] h-0.5 bg-[#E2E8F0] dark:bg-[#1F2A3D]"
            />
            <div className="grid grid-cols-5 gap-6 relative">
              {steps.map((step) => (
                <div key={step.num} className="flex flex-col items-center text-center">
                  <div className="w-10 h-10 rounded-full bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] font-heading font-bold text-sm flex items-center justify-center ring-4 ring-[#FFFFFF] dark:ring-[#111827] mb-4">
                    {step.num}
                  </div>
                  <h3 className="font-heading font-semibold text-base text-[#0F172A] dark:text-[#E8EEF7]">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#475569] dark:text-[#9AA7BD] mt-1.5 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Mobile / Tablet vertical connected stepper (No orphan step) */}
          <div className="lg:hidden space-y-6 relative">
            <div
              aria-hidden="true"
              className="absolute left-5 top-5 bottom-5 w-0.5 bg-[#E2E8F0] dark:bg-[#1F2A3D]"
            />
            {steps.map((step) => (
              <div key={step.num} className="relative flex items-start gap-4 pl-14">
                <div className="absolute left-0 top-0 w-10 h-10 rounded-full bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] font-heading font-bold text-sm flex items-center justify-center ring-4 ring-[#FFFFFF] dark:ring-[#111827]">
                  {step.num}
                </div>
                <div className="pt-1 space-y-1">
                  <h3 className="font-heading font-semibold text-base text-[#0F172A] dark:text-[#E8EEF7]">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#475569] dark:text-[#9AA7BD] leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 5. FEATURED SOLUTIONS (6 ServiceCard Grid: 1 / 2 / 3 columns)        */}
      {/* ===================================================================== */}
      <section className="mrs-container pb-16 lg:pb-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="space-y-1">
            <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#0F172A] dark:text-[#E8EEF7]">
              {t.featuredServices}
            </h2>
            <p className="text-sm sm:text-base text-[#475569] dark:text-[#9AA7BD]">
              Transparent rates with direct quote or instant purchase options.
            </p>
          </div>

          <Link
            to="/services"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E7C86] dark:text-[#2CC4CF] hover:underline whitespace-nowrap"
          >
            <span>{t.viewAllServices}</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredServices.map((svc) => (
            <ServiceCard
              key={svc.id}
              service={svc}
              currency={currency}
              buyNowLabel={t.buyNow}
              requestQuoteLabel={t.requestQuote}
            />
          ))}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 6. GUIDES (5 Cards: 1st spans 2 cols on sm/lg+ so zero empty slots)   */}
      {/* ===================================================================== */}
      <section className="mrs-container pb-16 lg:pb-24 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#0F172A] dark:text-[#E8EEF7]">
              Technical Guides &amp; Scoping Checklists
            </h2>
            <p className="text-sm sm:text-base text-[#475569] dark:text-[#9AA7BD]">
              Practical documentation, DNS preparation steps, and ATS resume checklists.
            </p>
          </div>
          <Link
            to="/guides"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E7C86] dark:text-[#2CC4CF] hover:underline whitespace-nowrap"
          >
            <span>Browse All {GUIDE_TEMPLATES.length} Guides</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {GUIDE_TEMPLATES.map((guide, idx) => (
            <Link
              key={guide.slug}
              to={`/guides/${guide.slug}`}
              className={`mrs-card p-6 flex flex-col justify-between gap-4 hover:border-[#0E7C86]/60 dark:hover:border-[#2CC4CF]/60 transition-colors ${
                idx === 0 ? 'sm:col-span-2' : ''
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-sm text-[#0E7C86] dark:text-[#2CC4CF] font-medium">
                  <span>{guide.category}</span>
                  <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                </div>
                <h3 className="font-heading font-semibold text-lg text-[#0F172A] dark:text-[#E8EEF7]">
                  {guide.title}
                </h3>
                <p className="text-sm text-[#475569] dark:text-[#9AA7BD] leading-relaxed line-clamp-3">
                  {guide.directAnswer}
                </p>
              </div>
              <span className="text-sm font-semibold text-[#0E7C86] dark:text-[#2CC4CF] inline-flex items-center gap-1.5">
                <span>Read guide</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 7. CAMELLIA BANNER (Violet-Tinted Card)                               */}
      {/* ===================================================================== */}
      <section className="mrs-container pb-16 lg:pb-24">
        <div className="rounded-[16px] border border-[#6D4AE8]/30 dark:border-[#A78BFA]/30 bg-[#6D4AE8]/5 dark:bg-[#A78BFA]/10 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <CamelliaAvatar size={48} />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading font-bold text-xl text-[#0F172A] dark:text-[#E8EEF7]">
                  Meet Camellia · M R S AI Assistant
                </h2>
                <span className="text-xs sm:text-sm font-medium px-2.5 py-0.5 rounded-full bg-[#6D4AE8]/10 dark:bg-[#A78BFA]/20 text-[#6D4AE8] dark:text-[#A78BFA]">
                  AI Service Coordinator
                </span>
              </div>
              <p className="text-sm sm:text-base text-[#475569] dark:text-[#9AA7BD] max-w-2xl leading-relaxed">
                Need scoping advice or custom requirements? Camellia reviews your brief, checks catalog rates, clarifies payment options, and prepares your order.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openConcierge()}
            className="w-full md:w-auto min-h-[48px] px-6 rounded-[12px] bg-[#6D4AE8] hover:bg-[#5B38D6] dark:bg-[#A78BFA] dark:hover:bg-[#B79EFC] text-white dark:text-[#0A0F1A] font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors shrink-0"
          >
            <CamelliaAvatar size={20} />
            <span>Start with Camellia</span>
          </button>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 8. FINAL CTA                                                          */}
      {/* ===================================================================== */}
      <section className="mrs-container pb-16 lg:pb-24 text-center">
        <div className="max-w-2xl mx-auto space-y-5">
          <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#0F172A] dark:text-[#E8EEF7]">
            Ready to streamline your technical operations?
          </h2>
          <p className="text-sm sm:text-base text-[#475569] dark:text-[#9AA7BD]">
            Book an introductory scoping call or send your requirements directly to the owner desk.
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <a
              href={settings.calendlyUrl}
              target="_blank"
              rel="noreferrer"
              className="min-h-[48px] px-6 rounded-[12px] bg-[#0E7C86] hover:bg-[#0B656D] dark:bg-[#2CC4CF] dark:hover:bg-[#38D2DD] text-white dark:text-[#0A0F1A] font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.bookCall}</span>
            </a>

            <a
              href={`mailto:${settings.ownerEmail}`}
              className="min-h-[48px] px-6 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] hover:bg-[#EEF2F6] dark:hover:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Mail className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF] shrink-0" aria-hidden="true" />
              <span>Direct Email ({settings.ownerEmail})</span>
            </a>
          </div>

          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#9AA7BD] pt-2">
            Catalog verified &amp; last updated:{' '}
            <time dateTime={CATALOG_LAST_UPDATED_ISO}>{CATALOG_LAST_UPDATED_DISPLAY}</time> ·{' '}
            <Link to="/disclosure" className="text-[#0E7C86] dark:text-[#2CC4CF] font-medium hover:underline">
              Advertising Disclosure
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
};
