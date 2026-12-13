import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Zap,
  HelpCircle,
  ArrowRight,
  Copy,
  Check,
  Share2,
  QrCode,
  Layers,
  Star,
  CheckSquare,
  XCircle,
  ChevronDown,
  Bot,
} from 'lucide-react';
import {
  getServicePageUrl,
  getQrCodeUrl,
  getShareUrls,
} from '../utils/serviceLinks';
import {
  CATALOG_LAST_UPDATED_ISO,
  CATALOG_LAST_UPDATED_DISPLAY,
  getCategorySlug,
} from '../data/siteMetadata';
import { getGuideForService } from '../data/guidesData';
import { getServiceWorkflowContent } from '../data/serviceWorkflows';
import { PriceDisplay } from '../components/PriceDisplay';
import { ServiceCard } from '../components/ServiceCard';

export const ServiceDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { services, settings, currency, t, showToast, reviews } = useApp();

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  React.useEffect(() => {
    if (!showShareModal && !showQrModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowShareModal(false);
        setShowQrModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showShareModal, showQrModal]);

  const service = services.find(
    (s) =>
      s.id === id ||
      s.slug === id ||
      (s.serviceId && id && s.serviceId.toUpperCase() === id.toUpperCase())
  );

  if (!service) {
    return (
      <div className="mrs-container py-20 text-center space-y-4">
        <h1 className="font-heading font-bold text-2xl text-[#0F172A] dark:text-[#E8EEF7]">
          {t.serviceDetail.notFoundTitle}
        </h1>
        <p className="text-sm text-[#475569] dark:text-[#9AA7BD]">
          {t.serviceDetail.notFoundPrefix} "{id}" {t.serviceDetail.notFoundSuffix}
        </p>
        <Link
          to="/services"
          className="min-h-[48px] px-6 rounded-[12px] bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] font-semibold text-sm inline-flex items-center justify-center"
        >
          {t.serviceDetail.returnAllPrefix} {services.length} {t.serviceDetail.servicesSuffix}
        </Link>
      </div>
    );
  }

  const siteBase =
    settings.siteBaseUrl || (typeof window !== 'undefined' ? window.location.origin : '');
  const pageUrl = getServicePageUrl(siteBase, service.slug);
  const qrCodeUrl = getQrCodeUrl(pageUrl, 260);
  const shareUrls = getShareUrls(service.name, pageUrl);

  const serviceReviews = reviews.filter((r) => r.serviceId === service.serviceId && r.visible);
  const matchingGuide = getGuideForService(service.serviceId || service.slug);
  const workflowContent = getServiceWorkflowContent(service);

  const relatedServices = services
    .filter((s) => s.active !== false && s.id !== service.id && s.category === service.category)
    .slice(0, 3);
  const fallbackRelated =
    relatedServices.length > 0
      ? relatedServices
      : services.filter((s) => s.active !== false && s.id !== service.id).slice(0, 3);

  const isDirectBuy = service.priceType === 'fixed' || service.priceType === 'plan';
  const orderHref =
    service.priceType === 'plan' ? '/iptv' : `/order/${service.serviceId || service.id}`;
  const primaryCtaLabel = isDirectBuy ? t.buyNow : t.requestQuote;

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast(t.serviceDetail.copiedToastTitle, text, 'info');
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const getTimingModeInfo = () => {
    const mode = service.paymentTimingNewClient;
    if (mode === 'A') {
      return {
        label: t.serviceDetail.modeALabel,
        desc: t.serviceDetail.modeADesc,
        cls: 'text-[#0E7C86] dark:text-[#2CC4CF] bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/15 border-[#0E7C86]/30 dark:border-[#2CC4CF]/30',
      };
    }
    if (mode === 'B') {
      return {
        label: `${t.serviceDetail.modeBPrefix} ${service.depositPercent || 50}% ${t.serviceDetail.modeBSuffix}`,
        desc: t.serviceDetail.modeBDesc,
        cls: 'text-[#B45309] dark:text-[#F5B544] bg-[#F5A524]/15 border-[#F5A524]/30',
      };
    }
    return {
      label: t.serviceDetail.modeCLabel,
      desc: t.serviceDetail.modeCDesc,
      cls: 'text-[#15803D] dark:text-[#34D399] bg-[#15803D]/10 dark:bg-[#34D399]/15 border-[#15803D]/30 dark:border-[#34D399]/30',
    };
  };

  const timingInfo = getTimingModeInfo();

  return (
    <div className="mrs-container py-8 lg:py-12 pb-28 lg:pb-16 space-y-8">
      {/* Breadcrumb & Back */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="text-sm text-[#475569] dark:text-[#9AA7BD] flex flex-wrap items-center gap-1.5">
          <Link to="/" className="hover:text-[#0E7C86] dark:hover:text-[#2CC4CF]">
            {t.nav.home}
          </Link>
          <span>/</span>
          <Link to="/services" className="hover:text-[#0E7C86] dark:hover:text-[#2CC4CF]">
            {t.nav.services}
          </Link>
          <span>/</span>
          <Link
            to={`/services/category/${getCategorySlug(service.category)}`}
            className="hover:text-[#0E7C86] dark:hover:text-[#2CC4CF]"
          >
            {service.category}
          </Link>
          <span>/</span>
          <span className="text-[#0F172A] dark:text-[#E8EEF7] font-medium">{service.name}</span>
        </nav>

        <Link
          to="/services"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] dark:text-[#9AA7BD] hover:text-[#0E7C86] dark:hover:text-[#2CC4CF]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>
            {t.serviceDetail.backToAllPrefix} {services.length} {t.serviceDetail.servicesSuffix}
          </span>
        </Link>
      </div>

      {/* Main 2-Column Layout (Left Details / Right Sticky Summary Card) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-8 space-y-6">
          {/* Hero Header Card */}
          <div className="mrs-card p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="px-3 py-1 rounded-lg bg-[#EEF2F6] dark:bg-[#172033] text-[#0E7C86] dark:text-[#2CC4CF] font-medium">
                {service.category}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#EEF2F6] dark:bg-[#172033] text-[#475569] dark:text-[#9AA7BD]">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{service.typicalTurnaround}</span>
              </span>
              <span className={`px-3 py-1 rounded-lg border text-xs sm:text-sm font-medium ${timingInfo.cls}`}>
                {timingInfo.label}
              </span>
              <span className="font-mono text-xs px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#1F2A3D] text-[#475569] dark:text-[#9AA7BD]">
                {service.serviceId}
              </span>
            </div>

            <h1 className="font-heading font-bold text-2xl sm:text-4xl text-[#0F172A] dark:text-[#E8EEF7]">
              {service.name}
            </h1>

            <p className="text-base text-[#475569] dark:text-[#9AA7BD] leading-relaxed">
              {service.shortDescription}
            </p>

            {/* Reviews count */}
            <div className="flex items-center gap-2 text-sm">
              <div className="flex items-center gap-0.5 text-[#F5A524]">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      serviceReviews.length > 0 &&
                      i <
                        Math.round(
                          serviceReviews.reduce((s, r) => s + r.rating, 0) / serviceReviews.length
                        )
                        ? 'fill-[#F5A524] text-[#F5A524]'
                        : 'text-[#CBD5E1] dark:text-[#334155]'
                    }`}
                  />
                ))}
              </div>
              {serviceReviews.length > 0 ? (
                <span className="text-[#475569] dark:text-[#9AA7BD]">
                  {(
                    serviceReviews.reduce((s, r) => s + r.rating, 0) / serviceReviews.length
                  ).toFixed(1)}{' '}
                  ({serviceReviews.length}{' '}
                  {serviceReviews.length === 1
                    ? t.serviceDetail.verifiedReviewSingular
                    : t.serviceDetail.verifiedReviewPlural}
                  )
                </span>
              ) : (
                <span className="text-[#475569] dark:text-[#9AA7BD]">
                  {t.serviceDetail.noReviewsYet}
                </span>
              )}
            </div>

            {/* Who this service is for */}
            <div className="p-4 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033]/60 space-y-1">
              <h2 className="font-heading font-semibold text-base text-[#0F172A] dark:text-[#E8EEF7]">
                {t.serviceDetail.whoForTitle}
              </h2>
              <p className="text-sm text-[#475569] dark:text-[#9AA7BD] leading-relaxed">
                {workflowContent.audienceSummary}
              </p>
            </div>
          </div>

          {/* What's Included vs Not Included */}
          <div className="mrs-card p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <h2 className="font-heading font-semibold text-lg text-[#0F172A] dark:text-[#E8EEF7] flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#15803D] dark:text-[#34D399]" aria-hidden="true" />
                <span>{t.serviceDetail.includedTitle}</span>
              </h2>
              <ul className="space-y-3 text-sm text-[#0F172A] dark:text-[#E8EEF7]">
                {service.inclusions.map((inc, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF] shrink-0 mt-1" aria-hidden="true" />
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-4">
              <h2 className="font-heading font-semibold text-lg text-[#0F172A] dark:text-[#E8EEF7] flex items-center gap-2">
                <XCircle className="w-5 h-5 text-[#B91C1C] dark:text-[#FB7185]" aria-hidden="true" />
                <span>{t.serviceDetail.notIncludedTitle}</span>
              </h2>
              <ul className="space-y-3 text-sm text-[#475569] dark:text-[#9AA7BD]">
                {(service.notIncluded || t.serviceDetail.defaultNotIncluded).map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <XCircle className="w-4 h-4 text-[#B91C1C] dark:text-[#FB7185] shrink-0 mt-1" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* What the Client Provides */}
          <div className="mrs-card p-6 sm:p-8 space-y-4">
            <div>
              <h2 className="font-heading font-semibold text-lg text-[#0F172A] dark:text-[#E8EEF7] flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-[#0E7C86] dark:text-[#2CC4CF]" aria-hidden="true" />
                <span>{t.serviceDetail.kickoffTitle}</span>
              </h2>
              <p className="text-sm text-[#475569] dark:text-[#9AA7BD] mt-1">
                {t.serviceDetail.kickoffSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(service.clientMustProvide || t.serviceDetail.defaultClientMustProvide).map((req, i) => (
                <div
                  key={i}
                  className="p-4 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/50 dark:bg-[#172033]/50 flex items-start gap-3 text-sm"
                >
                  <span className="w-6 h-6 rounded-full bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] font-semibold text-xs flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <span className="text-[#0F172A] dark:text-[#E8EEF7]">{req}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Process Steps for this Service */}
          <div className="mrs-card p-6 sm:p-8 space-y-4">
            <h2 className="font-heading font-semibold text-lg text-[#0F172A] dark:text-[#E8EEF7]">
              {t.serviceDetail.workflowTitle}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {workflowContent.workflowSteps.map((ws, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/50 dark:bg-[#172033]/50 space-y-1.5"
                >
                  <h3 className="font-heading font-semibold text-sm sm:text-base text-[#0E7C86] dark:text-[#2CC4CF]">
                    {ws.title}
                  </h3>
                  <p className="text-sm text-[#475569] dark:text-[#9AA7BD] leading-relaxed">
                    {ws.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Portfolio / Sample Outcome */}
          <div className="mrs-card p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="font-heading font-semibold text-lg text-[#0F172A] dark:text-[#E8EEF7] flex items-center gap-2">
                <Layers className="w-5 h-5 text-[#0E7C86] dark:text-[#2CC4CF]" aria-hidden="true" />
                <span>{t.serviceDetail.anonymisedTitle}</span>
              </h2>
              <span className="text-xs text-[#475569] dark:text-[#9AA7BD]">
                {t.serviceDetail.verifiedDeliverables}
              </span>
            </div>

            {service.samples && service.samples.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {service.samples.map((sample) => (
                  <div
                    key={sample.id}
                    className="p-4 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/50 dark:bg-[#172033]/50 space-y-2 text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0F172A] dark:text-[#E8EEF7]">
                        {sample.title}
                      </span>
                      {sample.watermark && (
                        <span className="text-xs px-2 py-0.5 rounded bg-[#EEF2F6] dark:bg-[#172033] text-[#0E7C86] dark:text-[#2CC4CF]">
                          {t.serviceDetail.watermarkedBadge}
                        </span>
                      )}
                    </div>
                    <p className="text-[#475569] dark:text-[#9AA7BD]">{sample.description}</p>
                    {sample.results && (
                      <div className="text-xs sm:text-sm font-medium p-2.5 rounded-lg bg-[#15803D]/10 dark:bg-[#34D399]/10 text-[#15803D] dark:text-[#34D399]">
                        ✓ {sample.results}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/50 dark:bg-[#172033]/50 space-y-2 text-sm">
                <div className="font-semibold text-[#0F172A] dark:text-[#E8EEF7]">
                  {workflowContent.anonymisedExample.title}
                </div>
                <p className="text-[#475569] dark:text-[#9AA7BD]">
                  <strong>{t.serviceDetail.briefLabel}</strong>{' '}
                  {workflowContent.anonymisedExample.scenario}
                </p>
                <div className="p-2.5 rounded-lg bg-[#15803D]/10 dark:bg-[#34D399]/10 text-[#15803D] dark:text-[#34D399] font-medium">
                  ✓ {t.serviceDetail.outcomeLabel} {workflowContent.anonymisedExample.outcome}
                </div>
              </div>
            )}
          </div>

          {/* Guide & AI Disclosure */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="mrs-card p-5 space-y-2">
              <p className="text-sm font-medium text-[#0E7C86] dark:text-[#2CC4CF]">
                {t.serviceDetail.guideEyebrow}
              </p>
              <h3 className="font-heading font-semibold text-base text-[#0F172A] dark:text-[#E8EEF7]">
                {matchingGuide.title}
              </h3>
              <p className="text-sm text-[#475569] dark:text-[#9AA7BD]">
                {matchingGuide.directAnswer}
              </p>
              <Link
                to={`/guides/${matchingGuide.slug}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E7C86] dark:text-[#2CC4CF] hover:underline pt-1"
              >
                <span>{t.serviceDetail.readGuideCta}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="mrs-card p-5 space-y-2">
              <p className="text-sm font-medium text-[#15803D] dark:text-[#34D399] flex items-center gap-1.5">
                <Bot className="w-4 h-4" aria-hidden="true" />
                <span>{t.serviceDetail.aiDisclosureTitle}</span>
              </p>
              <p className="text-sm text-[#475569] dark:text-[#9AA7BD] leading-relaxed">
                {workflowContent.aiDisclosure}
              </p>
              <Link
                to="/terms"
                className="inline-block text-sm font-semibold text-[#0E7C86] dark:text-[#2CC4CF] hover:underline pt-1"
              >
                {t.serviceDetail.reviewTermsLink}
              </Link>
            </div>
          </div>

          {/* Verified Reviews */}
          {serviceReviews.length > 0 && (
            <div className="mrs-card p-6 sm:p-8 space-y-4">
              <h2 className="font-heading font-semibold text-lg text-[#0F172A] dark:text-[#E8EEF7] flex items-center gap-2">
                <Star className="w-5 h-5 text-[#F5A524] fill-[#F5A524]" />
                <span>
                  {t.serviceDetail.verifiedReviewsTitle} ({serviceReviews.length})
                </span>
              </h2>
              <div className="space-y-3">
                {serviceReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-4 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/50 dark:bg-[#172033]/50 space-y-1.5 text-sm"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-semibold text-[#0F172A] dark:text-[#E8EEF7]">
                        {rev.clientName} · {t.serviceDetail.verifiedClientBadge}
                      </span>
                      <div className="flex items-center gap-0.5 text-[#F5A524]">
                        {[...Array(rev.rating)].map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-[#F5A524]" />
                        ))}
                      </div>
                    </div>
                    <p className="text-[#475569] dark:text-[#9AA7BD]">"{rev.comment}"</p>
                    <span className="text-xs text-[#475569] dark:text-[#9AA7BD] block">
                      {new Date(rev.createdAt).toLocaleDateString()} · {service.serviceId}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Short FAQ Accordion */}
          {service.faq && service.faq.length > 0 && (
            <div className="mrs-card p-6 sm:p-8 space-y-4">
              <h2 className="font-heading font-semibold text-lg text-[#0F172A] dark:text-[#E8EEF7] flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-[#0E7C86] dark:text-[#2CC4CF]" aria-hidden="true" />
                <span>{t.serviceDetail.serviceFaqTitle}</span>
              </h2>
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#1F2A3D]">
                {service.faq.map((item, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={idx} className="py-3 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="w-full min-h-[44px] flex items-center justify-between gap-3 text-left font-heading font-semibold text-sm sm:text-base text-[#0F172A] dark:text-[#E8EEF7]"
                      >
                        <span>{item.question}</span>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 transition-transform ${
                            isOpen ? 'rotate-180 text-[#0E7C86] dark:text-[#2CC4CF]' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="text-sm text-[#475569] dark:text-[#9AA7BD] pt-2 leading-relaxed">
                          {item.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN (Sticky Summary Card on Desktop) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
          <div className="mrs-card p-6 space-y-5">
            <div className="space-y-2 pb-4 border-b border-[#E2E8F0] dark:border-[#1F2A3D]">
              <p className="text-sm font-medium text-[#475569] dark:text-[#9AA7BD]">
                {t.serviceDetail.quotedRateLabel}
              </p>
              <PriceDisplay service={service} currency={currency} size="lg" />
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#475569] dark:text-[#9AA7BD] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" />
                  <span>{t.serviceDetail.turnaroundSlaLabel}</span>
                </span>
                <span className="font-semibold text-[#0F172A] dark:text-[#E8EEF7]">
                  {service.typicalTurnaround}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[#475569] dark:text-[#9AA7BD] flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" />
                  <span>{t.serviceDetail.revisionsLabel}</span>
                </span>
                <span className="font-semibold text-[#0F172A] dark:text-[#E8EEF7]">
                  {service.revisionsIncluded ?? 2} included
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[#475569] dark:text-[#9AA7BD] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#15803D] dark:text-[#34D399]" />
                  <span>{t.serviceDetail.specLastVerified}</span>
                </span>
                <span className="text-[#0F172A] dark:text-[#E8EEF7]">
                  <time dateTime={CATALOG_LAST_UPDATED_ISO}>{CATALOG_LAST_UPDATED_DISPLAY}</time>
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-[12px] bg-[#15803D]/10 dark:bg-[#34D399]/10 text-xs sm:text-sm text-[#15803D] dark:text-[#34D399]">
              <span className="font-semibold block">{t.serviceDetail.guaranteeTitle}</span>
              <span className="opacity-90">
                {service.guarantee || t.serviceDetail.guaranteeFallback}
              </span>
            </div>

            <div className="space-y-2.5 pt-1">
              <Link
                to={orderHref}
                className="w-full min-h-[48px] px-5 rounded-[12px] bg-[#0E7C86] hover:bg-[#0B656D] dark:bg-[#2CC4CF] dark:hover:bg-[#38D2DD] text-white dark:text-[#0A0F1A] font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>{primaryCtaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                to="/portal"
                className="w-full min-h-[48px] px-4 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6] dark:bg-[#172033] hover:bg-[#E2E8F0] dark:hover:bg-[#1F2A3D] text-[#0F172A] dark:text-[#E8EEF7] font-semibold text-sm inline-flex items-center justify-center transition-colors"
              >
                {t.serviceDetail.launchWorkspace}
              </Link>
            </div>

            {/* Share & QR Row */}
            <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#1F2A3D] flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(pageUrl, 'page-url')}
                className="flex-1 min-h-[44px] px-3 rounded-[10px] border border-[#E2E8F0] dark:border-[#1F2A3D] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#EEF2F6] dark:hover:bg-[#172033]"
              >
                {copiedKey === 'page-url' ? (
                  <Check className="w-3.5 h-3.5 text-[#15803D] dark:text-[#34D399]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{t.serviceDetail.copyLink}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowShareModal(true)}
                className="flex-1 min-h-[44px] px-3 rounded-[10px] border border-[#E2E8F0] dark:border-[#1F2A3D] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#EEF2F6] dark:hover:bg-[#172033]"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{t.serviceDetail.shareButton}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                aria-label={t.serviceDetail.showQrTitle}
                className="min-h-[44px] min-w-[44px] rounded-[10px] border border-[#E2E8F0] dark:border-[#1F2A3D] inline-flex items-center justify-center hover:bg-[#EEF2F6] dark:hover:bg-[#172033]"
              >
                <QrCode className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Related Services */}
      {fallbackRelated.length > 0 && (
        <section className="pt-8 border-t border-[#E2E8F0] dark:border-[#1F2A3D] space-y-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-heading font-bold text-xl sm:text-2xl text-[#0F172A] dark:text-[#E8EEF7]">
              Related services
            </h2>
            <Link
              to="/services"
              className="text-sm font-semibold text-[#0E7C86] dark:text-[#2CC4CF] hover:underline"
            >
              View all services →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {fallbackRelated.map((svc) => (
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
      )}

      {/* Mobile Sticky Bottom Action Bar (Above 64px tab bar) */}
      <div className="lg:hidden fixed bottom-16 left-0 right-0 z-30 border-t border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF]/95 dark:bg-[#111827]/95 backdrop-blur-md px-4 py-2.5 flex items-center justify-between gap-3">
        <PriceDisplay service={service} currency={currency} size="sm" />
        <Link
          to={orderHref}
          className="min-h-[48px] px-5 rounded-[12px] bg-[#0E7C86] hover:bg-[#0B656D] dark:bg-[#2CC4CF] dark:hover:bg-[#38D2DD] text-white dark:text-[#0A0F1A] font-semibold text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <span>{primaryCtaLabel}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="mrs-card w-full max-w-sm p-6 text-center space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#1F2A3D]">
              <span className="font-heading font-semibold text-base text-[#0F172A] dark:text-[#E8EEF7]">
                {t.serviceDetail.shareButton} {service.serviceId}
              </span>
              <button
                type="button"
                aria-label={t.serviceDetail.shareModalCloseAria}
                onClick={() => setShowShareModal(false)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[#475569] dark:text-[#9AA7BD]"
              >
                ✕
              </button>
            </div>
            <p className="text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7]">{service.name}</p>
            <div className="grid grid-cols-2 gap-2.5 text-sm">
              <a
                href={shareUrls.whatsapp}
                target="_blank"
                rel="noreferrer"
                className="min-h-[44px] px-3 rounded-[12px] bg-[#15803D] text-white font-semibold flex items-center justify-center"
              >
                WhatsApp
              </a>
              <a
                href={shareUrls.linkedin}
                target="_blank"
                rel="noreferrer"
                className="min-h-[44px] px-3 rounded-[12px] bg-[#0E7C86] text-white font-semibold flex items-center justify-center"
              >
                LinkedIn
              </a>
              <a
                href={shareUrls.email}
                className="min-h-[44px] px-3 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] font-semibold flex items-center justify-center"
              >
                {t.serviceDetail.shareEmail}
              </a>
              <button
                type="button"
                onClick={() => handleCopy(pageUrl, 'share-copy')}
                className="min-h-[44px] px-3 rounded-[12px] bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] font-semibold flex items-center justify-center"
              >
                {copiedKey === 'share-copy'
                  ? t.serviceDetail.copiedLabel
                  : t.serviceDetail.copyLink}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QR Modal */}
      {showQrModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="mrs-card w-full max-w-xs p-6 text-center space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#1F2A3D]">
              <span className="font-heading font-semibold text-base text-[#0F172A] dark:text-[#E8EEF7]">
                {service.serviceId} {t.serviceDetail.qrCodeSuffix}
              </span>
              <button
                type="button"
                aria-label={t.serviceDetail.qrModalCloseAria}
                onClick={() => setShowQrModal(false)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[#475569] dark:text-[#9AA7BD]"
              >
                ✕
              </button>
            </div>
            <img
              src={qrCodeUrl}
              alt={`${t.serviceDetail.qrAltPrefix} ${service.name}`}
              width={208}
              height={208}
              loading="lazy"
              className="w-52 h-52 mx-auto rounded-[12px] bg-white p-3 border border-[#E2E8F0]"
            />
            <p className="text-xs font-mono text-[#475569] dark:text-[#9AA7BD] select-all break-all">
              {pageUrl}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
