import React from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  User,
  CheckCircle2,
  Image as ImageIcon,
  HelpCircle,
  ArrowRight,
  AlertTriangle,
  List,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GUIDE_TEMPLATES } from '../data/guidesData';
import { PriceDisplay } from '../components/PriceDisplay';

export const GuideDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { services, t, currency } = useApp();

  const guide = GUIDE_TEMPLATES.find((g) => g.slug === slug) || GUIDE_TEMPLATES[0];
  const relatedServices = services.filter((s) => guide.relatedServiceIds.includes(s.serviceId || s.id));
  const relatedGuides = GUIDE_TEMPLATES.filter((g) => g.slug !== guide.slug).slice(0, 3);

  const tocItems = [
    { id: 'quick-answer', label: t.guides.quickAnswer },
    ...guide.sections.map((s, idx) => ({ id: `section-${idx}`, label: s.heading })),
    ...(guide.comparisonRows?.length ? [{ id: 'comparison', label: t.guides.comparisonTitle }] : []),
    ...(guide.faqs.length ? [{ id: 'guide-faq', label: t.guides.faqTitle }] : []),
  ];

  return (
    <div className="mrs-container py-10 sm:py-14 space-y-8">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-[#475569] dark:text-[#9AA7BD]">
        <Link to="/" className="hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] transition-colors">
          {t.guides.homeLabel}
        </Link>
        <span>/</span>
        <Link to="/guides" className="hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] transition-colors">
          {t.guides.guidesBreadcrumb}
        </Link>
        <span>/</span>
        <span className="text-[#0E7C86] dark:text-[#2CC4CF] font-semibold">{guide.title}</span>
      </nav>

      {/* Desktop 2-column layout: 720px reading column + sticky TOC */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <article className="lg:col-span-8 max-w-[720px] space-y-8">
          <header className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-3 py-1 rounded-full bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 border border-[#0E7C86]/30 dark:border-[#2CC4CF]/30 text-[#0E7C86] dark:text-[#2CC4CF] font-medium">
                {guide.category}
              </span>
              {guide.isTemplate && (
                <span className="px-3 py-1 rounded-full bg-[#F5A524]/15 border border-[#F5A524]/35 text-[#B45309] dark:text-[#F5B544] font-medium">
                  {t.guides.templateFullBadge}
                </span>
              )}
            </div>

            <h1 className="font-heading font-bold text-3xl sm:text-4xl tracking-tight text-[#0F172A] dark:text-[#E8EEF7] leading-tight">
              {guide.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-sm text-[#475569] dark:text-[#9AA7BD]">
              <span className="inline-flex items-center gap-1.5">
                <User className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" aria-hidden="true" />
                <span>{t.guides.authorLabel}: {guide.author}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#15803D] dark:text-[#34D399]" aria-hidden="true" />
                <span>
                  {t.guides.publishedLabel}: <time dateTime={guide.publishedAt}>{guide.publishedAt}</time>
                </span>
              </span>
              <span>
                {t.guides.lastUpdated}: <time dateTime={guide.updatedAt}>{guide.updatedAt}</time>
              </span>
            </div>
          </header>

          {/* Mobile TOC */}
          <nav
            aria-label="Table of contents"
            className="lg:hidden mrs-card p-4 space-y-2"
          >
            <div className="font-heading font-semibold text-sm text-[#0F172A] dark:text-[#E8EEF7] flex items-center gap-2">
              <List className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" aria-hidden="true" />
              <span>On this page</span>
            </div>
            <ul className="space-y-1.5 text-sm">
              {tocItems.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="text-[#475569] dark:text-[#9AA7BD] hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] block py-1"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Direct summary */}
          <section
            id="quick-answer"
            aria-label="Direct summary"
            className="mrs-card p-6 border-[#0E7C86]/35 dark:border-[#2CC4CF]/35 bg-[#0E7C86]/[0.05] dark:bg-[#2CC4CF]/[0.07] space-y-2"
          >
            <h2 className="font-heading font-bold text-base text-[#0E7C86] dark:text-[#2CC4CF]">
              {t.guides.quickAnswer}
            </h2>
            <p className="text-base sm:text-lg leading-relaxed text-[#0F172A] dark:text-[#E8EEF7]">
              {guide.directAnswer}
            </p>
          </section>

          {/* Visual Diagram Placeholder */}
          <figure className="mrs-card p-6 border-dashed text-center space-y-2 bg-[#EEF2F6]/60 dark:bg-[#172033]/60">
            <div className="mx-auto w-12 h-12 rounded-[12px] bg-[#F5A524]/15 border border-[#F5A524]/35 text-[#B45309] dark:text-[#F5B544] flex items-center justify-center">
              <ImageIcon className="w-6 h-6" aria-hidden="true" />
            </div>
            <p className="font-mono text-xs font-bold text-[#B45309] dark:text-[#F5B544]">
              {guide.photoPlaceholder.caption}
            </p>
            <figcaption className="text-sm text-[#475569] dark:text-[#9AA7BD]">
              Recommended dimensions: {guide.photoPlaceholder.width}×{guide.photoPlaceholder.height} WebP/PNG — {guide.photoPlaceholder.alt}
            </figcaption>
          </figure>

          {/* Reading Sections (18px body prose) */}
          <div className="space-y-6">
            {guide.sections.map((sec, idx) => (
              <section
                id={`section-${idx}`}
                key={idx}
                className="mrs-card p-6 space-y-4 scroll-mt-24"
              >
                <h2 className="font-heading font-bold text-xl text-[#0F172A] dark:text-[#E8EEF7]">
                  {sec.heading}
                </h2>
                <p className="text-base sm:text-lg leading-relaxed text-[#475569] dark:text-[#E8EEF7]/90">
                  {sec.body}
                </p>

                {sec.steps && sec.steps.length > 0 && (
                  <ul className="space-y-2.5 text-base">
                    {sec.steps.map((step, sIdx) => (
                      <li key={sIdx} className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-5 h-5 text-[#15803D] dark:text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                        <span className="text-[#0F172A] dark:text-[#E8EEF7]">{step}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {sec.experienceNotePlaceholder && (
                  <div className="p-4 rounded-[12px] border border-[#F5A524]/40 bg-[#F5A524]/10 text-sm flex items-start gap-2.5 text-[#B45309] dark:text-[#F5B544]">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{sec.experienceNotePlaceholder}</span>
                  </div>
                )}
              </section>
            ))}
          </div>

          {/* Comparison Table */}
          {guide.comparisonRows && guide.comparisonRows.length > 0 && (
            <section id="comparison" aria-label="Option comparison" className="mrs-card p-6 space-y-4 scroll-mt-24">
              <h2 className="font-heading font-bold text-xl text-[#0F172A] dark:text-[#E8EEF7]">
                {t.guides.comparisonTitle}
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] dark:border-[#1F2A3D] text-[#475569] dark:text-[#9AA7BD]">
                      <th className="py-2.5 pr-4 font-semibold">{t.guides.colApproach}</th>
                      <th className="py-2.5 pr-4 font-semibold">{t.guides.colBestFor}</th>
                      <th className="py-2.5 pr-4 font-semibold">{t.guides.colScope}</th>
                      <th className="py-2.5 font-semibold">{t.guides.colServiceLink}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1F2A3D]">
                    {guide.comparisonRows.map((row, idx) => (
                      <tr key={idx}>
                        <td className="py-3 pr-4 font-semibold text-[#0F172A] dark:text-[#E8EEF7]">{row.option}</td>
                        <td className="py-3 pr-4 text-[#475569] dark:text-[#9AA7BD]">{row.bestFor}</td>
                        <td className="py-3 pr-4 text-[#15803D] dark:text-[#34D399] font-medium">{row.typicalScope}</td>
                        <td className="py-3 font-mono">
                          <Link to={`/services/${row.recommendedServiceId}`} className="text-[#0E7C86] dark:text-[#2CC4CF] hover:underline font-semibold">
                            {row.recommendedServiceId}
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* FAQ */}
          {guide.faqs.length > 0 && (
            <section id="guide-faq" aria-label="Guide FAQ" className="mrs-card p-6 space-y-4 scroll-mt-24">
              <h2 className="font-heading font-bold text-xl text-[#0F172A] dark:text-[#E8EEF7] flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-[#0E7C86] dark:text-[#2CC4CF]" aria-hidden="true" />
                <span>{t.guides.faqTitle}</span>
              </h2>
              <div className="space-y-4">
                {guide.faqs.map((faq, idx) => (
                  <div key={idx} className="space-y-1.5">
                    <h3 className="font-heading font-semibold text-base text-[#0F172A] dark:text-[#E8EEF7]">
                      {faq.question}
                    </h3>
                    <p className="text-base text-[#475569] dark:text-[#9AA7BD] leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Related Catalog Services */}
          {relatedServices.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-heading font-bold text-xl text-[#0F172A] dark:text-[#E8EEF7]">
                {t.guides.relatedTitle}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {relatedServices.map((svc) => (
                  <div
                    key={svc.id}
                    className="mrs-card p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="text-xs font-mono text-[#0E7C86] dark:text-[#2CC4CF] font-semibold">
                        {svc.serviceId}
                      </div>
                      <h3 className="font-heading font-bold text-base text-[#0F172A] dark:text-[#E8EEF7]">
                        {svc.name}
                      </h3>
                      <PriceDisplay service={svc} currency={currency} size="sm" />
                    </div>
                    <Link
                      to={`/services/${svc.slug}`}
                      className="mrs-btn-primary px-4 text-sm inline-flex items-center justify-center gap-1.5"
                    >
                      <span>{t.guides.viewService}</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Related Guides */}
          <section className="space-y-3">
            <h2 className="font-heading font-bold text-xl text-[#0F172A] dark:text-[#E8EEF7]">
              Related Guides
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {relatedGuides.map((rg) => (
                <Link
                  key={rg.slug}
                  to={`/guides/${rg.slug}`}
                  className="mrs-card p-4 space-y-2 hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] transition-colors flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-[#0E7C86] dark:text-[#2CC4CF]">
                      {rg.category}
                    </span>
                    <h3 className="font-heading font-semibold text-sm text-[#0F172A] dark:text-[#E8EEF7] leading-snug">
                      {rg.title}
                    </h3>
                  </div>
                  <span className="text-xs font-semibold text-[#0E7C86] dark:text-[#2CC4CF] inline-flex items-center gap-1">
                    <span>Read guide</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <Link
            to="/guides"
            className="inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-[#0E7C86] dark:text-[#2CC4CF] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t.guides.allGuides}</span>
          </Link>
        </article>

        {/* Desktop Sticky Table of Contents */}
        <aside className="hidden lg:block lg:col-span-4 sticky top-24 space-y-4">
          <nav aria-label="Table of contents" className="mrs-card p-5 space-y-3">
            <div className="font-heading font-bold text-sm text-[#0F172A] dark:text-[#E8EEF7] flex items-center gap-2 pb-2 border-b border-[#E2E8F0] dark:border-[#1F2A3D]">
              <List className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" aria-hidden="true" />
              <span>Table of contents</span>
            </div>
            <ul className="space-y-1.5 text-sm">
              {tocItems.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="block py-1.5 px-2.5 rounded-[10px] text-[#475569] dark:text-[#9AA7BD] hover:text-[#0F172A] dark:hover:text-[#E8EEF7] hover:bg-[#EEF2F6] dark:hover:bg-[#172033] transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>
      </div>
    </div>
  );
};
