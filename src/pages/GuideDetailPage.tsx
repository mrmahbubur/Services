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
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GUIDE_TEMPLATES } from '../data/guidesData';

export const GuideDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { theme, services, t } = useApp();
  const isDark = theme === 'dark';

  const guide = GUIDE_TEMPLATES.find((g) => g.slug === slug) || GUIDE_TEMPLATES[0];

  const relatedServices = services.filter((s) => guide.relatedServiceIds.includes(s.serviceId || s.id));

  return (
    <div
      className={`min-h-screen py-10 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-8 ${
        isDark ? 'text-[#E6EDF7]' : 'text-[#0B1220]'
      }`}
    >
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-400">
        <Link to="/" className="hover:text-cyan-400 transition-colors">
          {t.guides.homeLabel}
        </Link>
        <span>/</span>
        <Link to="/guides" className="hover:text-cyan-400 transition-colors">
          {t.guides.guidesBreadcrumb}
        </Link>
        <span>/</span>
        <span className="text-cyan-400 font-semibold truncate">{guide.title}</span>
      </nav>

      <article className="space-y-8">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 font-semibold">
              {guide.category}
            </span>
            {guide.isTemplate && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 font-semibold">
                {t.guides.templateFullBadge}
              </span>
            )}
          </div>

          <h1 className="font-heading font-extrabold text-2xl sm:text-4xl tracking-tight leading-tight">
            {guide.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 font-mono">
            <span className="inline-flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-cyan-500" />
              <span>{t.guides.authorLabel}: {guide.author}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-500" />
              <span>
                {t.guides.publishedLabel}: <time dateTime={guide.publishedAt}>{guide.publishedAt}</time>
              </span>
            </span>
            <span>
              {t.guides.lastUpdated}: <time dateTime={guide.updatedAt}>{guide.updatedAt}</time>
            </span>
          </div>
        </header>

        {/* Direct 2-3 sentence answer box */}
        <section
          aria-label="Direct summary"
          className={`p-5 rounded-2xl border space-y-1.5 ${
            isDark ? 'bg-cyan-500/10 border-cyan-500/30' : 'bg-cyan-50 border-cyan-200'
          }`}
        >
          <h2 className={`font-heading font-bold text-sm uppercase tracking-wider ${isDark ? 'text-cyan-300' : 'text-cyan-900'}`}>
            {t.guides.quickAnswer}
          </h2>
          <p className={`text-sm leading-relaxed ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
            {guide.directAnswer}
          </p>
        </section>

        {/* Owner Original Photo Placeholder */}
        <figure
          className={`p-6 rounded-2xl border border-dashed text-center space-y-2 ${
            isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'
          }`}
        >
          <div className="mx-auto w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center">
            <ImageIcon className="w-6 h-6" />
          </div>
          <p className="font-mono text-xs font-bold text-amber-400">
            {guide.photoPlaceholder.caption}
          </p>
          <figcaption className="text-xs text-slate-400">
            Recommended dimensions: {guide.photoPlaceholder.width}×{guide.photoPlaceholder.height} WebP/PNG — {guide.photoPlaceholder.alt}
          </figcaption>
        </figure>

        {/* Step-by-step Sections */}
        <div className="space-y-6">
          {guide.sections.map((sec, idx) => (
            <section
              key={idx}
              className={`p-6 rounded-2xl border space-y-4 ${
                isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <h2 className="font-heading font-bold text-lg text-inherit">{sec.heading}</h2>
              <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {sec.body}
              </p>

              {sec.steps && sec.steps.length > 0 && (
                <ul className="space-y-2 text-xs">
                  {sec.steps.map((step, sIdx) => (
                    <li key={sIdx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>{step}</span>
                    </li>
                  ))}
                </ul>
              )}

              {sec.experienceNotePlaceholder && (
                <div
                  className={`p-3.5 rounded-xl border text-xs flex items-start gap-2 font-mono ${
                    isDark
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                  <span>{sec.experienceNotePlaceholder}</span>
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Comparison Table */}
        {guide.comparisonRows && guide.comparisonRows.length > 0 && (
          <section
            aria-label="Option comparison"
            className={`p-6 rounded-2xl border space-y-4 ${
              isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <h2 className="font-heading font-bold text-lg">{t.guides.comparisonTitle}</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className={`border-b ${isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-600'}`}>
                    <th className="py-2 pr-4 font-semibold">{t.guides.colApproach}</th>
                    <th className="py-2 pr-4 font-semibold">{t.guides.colBestFor}</th>
                    <th className="py-2 pr-4 font-semibold">{t.guides.colScope}</th>
                    <th className="py-2 font-semibold">{t.guides.colServiceLink}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40">
                  {guide.comparisonRows.map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-3 pr-4 font-semibold">{row.option}</td>
                      <td className="py-3 pr-4 text-slate-400">{row.bestFor}</td>
                      <td className="py-3 pr-4 font-mono text-emerald-400">{row.typicalScope}</td>
                      <td className="py-3 font-mono">
                        <Link to={`/services/${row.recommendedServiceId}`} className="text-cyan-400 hover:underline">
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
          <section
            aria-label="Guide FAQ"
            className={`p-6 rounded-2xl border space-y-3 ${
              isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <h2 className="font-heading font-bold text-base flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-cyan-500" />
              <span>{t.guides.faqTitle}</span>
            </h2>
            {guide.faqs.map((faq, idx) => (
              <div key={idx} className="space-y-1 text-xs">
                <h3 className="font-bold text-cyan-400">{faq.question}</h3>
                <p className={isDark ? 'text-slate-300' : 'text-slate-700'}>{faq.answer}</p>
              </div>
            ))}
          </section>
        )}

        {/* Related Catalog Services */}
        {relatedServices.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-heading font-bold text-base">{t.guides.relatedTitle}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {relatedServices.map((svc) => (
                <div
                  key={svc.id}
                  className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
                    isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200'
                  }`}
                >
                  <div>
                    <div className="text-[11px] font-mono text-cyan-400">{svc.serviceId}</div>
                    <div className="font-bold text-sm">{svc.name}</div>
                    <div className="text-xs font-mono text-emerald-400">{svc.rateUSD}</div>
                  </div>
                  <Link
                    to={`/services/${svc.slug}`}
                    className="px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1 shrink-0"
                  >
                    <span>{t.guides.viewService}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}
      </article>

      <Link to="/guides" className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>{t.guides.allGuides}</span>
      </Link>
    </div>
  );
};
