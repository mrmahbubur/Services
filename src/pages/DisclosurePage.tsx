import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, HeartHandshake, ShieldCheck, ExternalLink, Mail } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATALOG_LAST_UPDATED_DISPLAY, CATALOG_LAST_UPDATED_ISO, OWNER_EMAIL } from '../data/siteMetadata';
import { SPONSOR_SUPPORT_LINKS } from '../data/sponsorsData';

export const DisclosurePage: React.FC = () => {
  const { theme, t } = useApp();
  const isDark = theme === 'dark';

  return (
    <div
      className={`min-h-screen py-10 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-8 ${
        isDark ? 'text-[#E6EDF7]' : 'text-[#0B1220]'
      }`}
    >
      <Link
        to="/"
        className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors ${
          isDark ? 'text-slate-400 hover:text-cyan-400' : 'text-slate-600 hover:text-cyan-700'
        }`}
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.disclosure.backHome}</span>
      </Link>

      <header className="space-y-2">
        <span className="text-xs font-mono font-bold text-pink-500 uppercase tracking-wider block">
          {t.disclosure.eyebrow}
        </span>
        <h1 className="font-heading font-extrabold text-2xl sm:text-4xl tracking-tight">
          {t.disclosure.title}
        </h1>
        <p className={`text-xs sm:text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          {t.disclosure.subtitle}
        </p>
      </header>

      <article
        className={`p-6 sm:p-8 rounded-2xl border space-y-6 text-xs sm:text-sm leading-relaxed ${
          isDark
            ? 'bg-[#111B2E] border-[#22314D] text-slate-300'
            : 'bg-white border-slate-200 text-slate-700 shadow-sm'
        }`}
      >
        <section className="space-y-2">
          <h2 className={`font-heading font-bold text-base flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <HeartHandshake className="w-4 h-4 text-pink-500 shrink-0" />
            <span>{t.disclosure.section1Title}</span>
          </h2>
          <p>
            {t.disclosure.section1BodyPrefix}{' '}
            <Link to="/tools" className="text-cyan-500 hover:underline font-semibold">
              {t.disclosure.section1ToolsLabel}
            </Link>{' '}
            {t.disclosure.section1BodySuffix}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className={`font-heading font-bold text-base flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>{t.disclosure.section2Title}</span>
          </h2>
          <p>{t.disclosure.section2Body1}</p>
          <p>{t.disclosure.section2Body2}</p>
        </section>

        <section className="space-y-3">
          <h2 className={`font-heading font-bold text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {t.disclosure.section3Title} ({SPONSOR_SUPPORT_LINKS.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {SPONSOR_SUPPORT_LINKS.map((ad) => (
              <div
                key={ad.id}
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                  isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-bold text-inherit truncate">{ad.title}</div>
                  <div className="text-[11px] text-slate-500 truncate">{ad.category}</div>
                </div>
                <a
                  href={ad.url}
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  className="inline-flex items-center gap-1 text-cyan-500 hover:underline font-mono text-[11px] shrink-0"
                >
                  <span>{t.sponsors.visitPartner}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-2">
          <h2 className={`font-heading font-bold text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {t.disclosure.section4Title}
          </h2>
          <p>
            {t.disclosure.section4BodyPrefix}{' '}
            <a href={`mailto:${OWNER_EMAIL}`} className="text-cyan-500 hover:underline inline-flex items-center gap-1 font-mono">
              <Mail className="w-3.5 h-3.5" />
              <span>{OWNER_EMAIL}</span>
            </a>.
          </p>
        </section>

        <div className={`pt-4 border-t text-[11px] ${isDark ? 'border-slate-800 text-slate-500' : 'border-slate-200 text-slate-500'}`}>
          {t.disclosure.lastUpdated}: <time dateTime={CATALOG_LAST_UPDATED_ISO}>{CATALOG_LAST_UPDATED_DISPLAY}</time> · {t.disclosure.deskFooter} ({OWNER_EMAIL})
        </div>
      </article>
    </div>
  );
};
