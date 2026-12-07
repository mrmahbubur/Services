import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, HeartHandshake, ShieldCheck, ExternalLink, Mail } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATALOG_LAST_UPDATED_DISPLAY, OWNER_EMAIL } from '../data/siteMetadata';
import { SPONSOR_SUPPORT_LINKS } from '../data/sponsorsData';

export const DisclosurePage: React.FC = () => {
  const { theme } = useApp();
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
        <span>Return to Home</span>
      </Link>

      <header className="space-y-2">
        <span className="text-xs font-mono font-bold text-pink-500 uppercase tracking-wider block">
          Transparency &amp; Partner Policy
        </span>
        <h1 className="font-heading font-extrabold text-2xl sm:text-4xl tracking-tight">
          Advertising &amp; Sponsored Links Disclosure
        </h1>
        <p className={`text-xs sm:text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          How M R S funds free public diagnostic tools using clearly labeled sponsored partner links.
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
            <span>1. Why Sponsored Links Appear on M R S</span>
          </h2>
          <p>
            M R S provides free public utilities in our{' '}
            <Link to="/tools" className="text-cyan-500 hover:underline font-semibold">
              Free Tools Hub
            </Link>{' '}
            (including our ATS keyword overlap checker, live DNS &amp; HTTPS resolver, and AI proofreading sampler) without requiring visitor signup or paid subscriptions. To help keep those community utilities free, we display clearly marked{' '}
            <strong>Sponsored</strong> partner placements on Free Tools, About, and the site footer.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className={`font-heading font-bold text-base flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>2. Clear Labeling &amp; Editorial Independence</span>
          </h2>
          <p>
            Every third-party sponsor or affiliate outbound link on M R S is marked with <code>rel="sponsored noopener noreferrer"</code> and placed inside an explicitly labeled <strong>Sponsored Partner</strong> container. Compensation from visiting a partner offer may generate referral or advertising revenue for M R S, at zero extra cost to visitors.
          </p>
          <p>
            Sponsored placements never affect service quotes, ATS keyword scores, live DNS resolver results, technical recommendations, or payment verification workflows.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className={`font-heading font-bold text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>
            3. Active Sponsored Placements ({SPONSOR_SUPPORT_LINKS.length})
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
                  <span>Visit</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-2">
          <h2 className={`font-heading font-bold text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>
            4. Questions Regarding Partnerships
          </h2>
          <p>
            For questions about any partner link, sponsored placement, or advertising compliance, contact the operations desk directly at{' '}
            <a href={`mailto:${OWNER_EMAIL}`} className="text-cyan-500 hover:underline inline-flex items-center gap-1 font-mono">
              <Mail className="w-3.5 h-3.5" />
              <span>{OWNER_EMAIL}</span>
            </a>.
          </p>
        </section>

        <div className={`pt-4 border-t text-[11px] ${isDark ? 'border-slate-800 text-slate-500' : 'border-slate-200 text-slate-500'}`}>
          Last updated: <time dateTime="2026-12-06">{CATALOG_LAST_UPDATED_DISPLAY}</time> · M R S Operations Desk ({OWNER_EMAIL})
        </div>
      </article>
    </div>
  );
};
