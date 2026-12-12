import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, HeartHandshake, ShieldCheck, ExternalLink, Mail, List } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATALOG_LAST_UPDATED_DISPLAY, CATALOG_LAST_UPDATED_ISO, OWNER_EMAIL } from '../data/siteMetadata';
import { SPONSOR_SUPPORT_LINKS } from '../data/sponsorsData';

export const DisclosurePage: React.FC = () => {
  const { t } = useApp();

  const tocItems = [
    { id: 'disc-1', label: t.disclosure.section1Title },
    { id: 'disc-2', label: t.disclosure.section2Title },
    { id: 'disc-3', label: t.disclosure.section3Title },
    { id: 'disc-4', label: t.disclosure.section4Title },
  ];

  return (
    <div className="mrs-container py-10 sm:py-14 space-y-8">
      <div className="space-y-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 min-h-[44px] text-sm font-medium text-[#0E7C86] dark:text-[#2CC4CF] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.disclosure.backHome}</span>
        </Link>

        <header className="space-y-2 max-w-[720px]">
          <span className="text-sm font-medium text-[#0E7C86] dark:text-[#2CC4CF] block">
            {t.disclosure.eyebrow}
          </span>
          <h1 className="font-heading font-bold text-3xl sm:text-4xl tracking-tight text-[#0F172A] dark:text-[#E8EEF7]">
            {t.disclosure.title}
          </h1>
          <p className="text-base text-[#475569] dark:text-[#9AA7BD]">
            {t.disclosure.subtitle}
          </p>
        </header>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <article className="lg:col-span-8 max-w-[720px] mrs-card p-6 sm:p-8 space-y-6 text-base leading-relaxed text-[#475569] dark:text-[#E8EEF7]/90">
          <section id="disc-1" className="space-y-2 scroll-mt-24">
            <h2 className="font-heading font-bold text-lg flex items-center gap-2 text-[#0F172A] dark:text-[#E8EEF7]">
              <HeartHandshake className="w-5 h-5 text-[#0E7C86] dark:text-[#2CC4CF] shrink-0" aria-hidden="true" />
              <span>{t.disclosure.section1Title}</span>
            </h2>
            <p>
              {t.disclosure.section1BodyPrefix}{' '}
              <Link to="/tools" className="text-[#0E7C86] dark:text-[#2CC4CF] hover:underline font-semibold">
                {t.disclosure.section1ToolsLabel}
              </Link>{' '}
              {t.disclosure.section1BodySuffix}
            </p>
          </section>

          <section id="disc-2" className="space-y-2 scroll-mt-24">
            <h2 className="font-heading font-bold text-lg flex items-center gap-2 text-[#0F172A] dark:text-[#E8EEF7]">
              <ShieldCheck className="w-5 h-5 text-[#15803D] dark:text-[#34D399] shrink-0" aria-hidden="true" />
              <span>{t.disclosure.section2Title}</span>
            </h2>
            <p>{t.disclosure.section2Body1}</p>
            <p>{t.disclosure.section2Body2}</p>
          </section>

          <section id="disc-3" className="space-y-3 scroll-mt-24">
            <h2 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7]">
              {t.disclosure.section3Title} ({SPONSOR_SUPPORT_LINKS.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {SPONSOR_SUPPORT_LINKS.map((ad) => (
                <div
                  key={ad.id}
                  className="p-3.5 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033]/70 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#0F172A] dark:text-[#E8EEF7] truncate">{ad.title}</div>
                    <div className="text-xs text-[#475569] dark:text-[#9AA7BD] truncate">{ad.category}</div>
                  </div>
                  <a
                    href={ad.url}
                    target="_blank"
                    rel="sponsored noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#0E7C86] dark:text-[#2CC4CF] hover:underline font-medium text-xs shrink-0 min-h-[36px]"
                  >
                    <span>{t.sponsors.visitPartner}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              ))}
            </div>
          </section>

          <section id="disc-4" className="space-y-2 scroll-mt-24">
            <h2 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7]">
              {t.disclosure.section4Title}
            </h2>
            <p>
              {t.disclosure.section4BodyPrefix}{' '}
              <a
                href={`mailto:${OWNER_EMAIL}`}
                className="text-[#0E7C86] dark:text-[#2CC4CF] hover:underline inline-flex items-center gap-1.5 font-mono text-sm"
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
                <span>{OWNER_EMAIL}</span>
              </a>
              .
            </p>
          </section>

          <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#1F2A3D] text-xs text-[#475569] dark:text-[#9AA7BD]">
            {t.disclosure.lastUpdated}: <time dateTime={CATALOG_LAST_UPDATED_ISO}>{CATALOG_LAST_UPDATED_DISPLAY}</time> · {t.disclosure.deskFooter} ({OWNER_EMAIL})
          </div>
        </article>

        {/* Sticky Desktop TOC */}
        <aside className="hidden lg:block lg:col-span-4 sticky top-24">
          <nav aria-label="Table of contents" className="mrs-card p-5 space-y-3">
            <div className="font-heading font-bold text-sm text-[#0F172A] dark:text-[#E8EEF7] flex items-center gap-2 pb-2 border-b border-[#E2E8F0] dark:border-[#1F2A3D]">
              <List className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" aria-hidden="true" />
              <span>On this page</span>
            </div>
            <ul className="space-y-1.5 text-sm">
              {tocItems.map((sec) => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.id}`}
                    className="block py-1.5 px-2.5 rounded-[10px] text-[#475569] dark:text-[#9AA7BD] hover:text-[#0F172A] dark:hover:text-[#E8EEF7] hover:bg-[#EEF2F6] dark:hover:bg-[#172033] transition-colors"
                  >
                    {sec.label}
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
