import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ArrowRight, Calendar, User, FileText } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GUIDE_TEMPLATES } from '../data/guidesData';
import { CATALOG_LAST_UPDATED_DISPLAY, CATALOG_LAST_UPDATED_ISO } from '../data/siteMetadata';

export const GuidesPage: React.FC = () => {
  const { theme } = useApp();
  const isDark = theme === 'dark';

  return (
    <div
      className={`min-h-screen py-10 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-10 ${
        isDark ? 'text-[#E6EDF7]' : 'text-[#0B1220]'
      }`}
    >
      <header className={`border-b pb-6 space-y-2 ${isDark ? 'border-slate-800/60' : 'border-slate-200'}`}>
        <span className="text-xs font-mono font-bold text-cyan-500 uppercase tracking-wider block">
          Practical Documentation &amp; Templates
        </span>
        <h1 className="font-heading font-extrabold text-2xl sm:text-4xl tracking-tight">
          M R S Guides &amp; Technical Resources ({GUIDE_TEMPLATES.length})
        </h1>
        <p className={`text-xs sm:text-sm max-w-2xl ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          Reusable checklists and comparison templates across AI workflows, ATS resumes, and DNS setup. Designed for clear verification before launching a project.
        </p>
        <div className="text-[11px] font-mono text-slate-500 pt-1">
          Last updated: <time dateTime={CATALOG_LAST_UPDATED_ISO}>{CATALOG_LAST_UPDATED_DISPLAY}</time>
        </div>
      </header>

      <section aria-label="Resource templates" className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {GUIDE_TEMPLATES.map((guide) => (
          <article
            key={guide.slug}
            className={`p-6 rounded-2xl border flex flex-col justify-between transition-all ${
              isDark
                ? 'bg-[#111B2E] border-[#22314D] hover:border-cyan-500/40'
                : 'bg-white border-slate-200 hover:border-cyan-500/40 shadow-sm'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-cyan-500 font-semibold">{guide.category}</span>
                {guide.isTemplate && (
                  <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                    Template
                  </span>
                )}
              </div>

              <h2 className="font-heading font-bold text-lg text-inherit leading-snug">
                <Link to={`/guides/${guide.slug}`} className="hover:text-cyan-400 transition-colors">
                  {guide.title}
                </Link>
              </h2>

              <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {guide.directAnswer}
              </p>
            </div>

            <div className={`pt-4 mt-5 border-t space-y-3 text-[11px] ${isDark ? 'border-slate-800/60' : 'border-slate-200'}`}>
              <div className="flex items-center justify-between text-slate-500 font-mono">
                <span className="inline-flex items-center gap-1">
                  <User className="w-3.5 h-3.5" />
                  <span>{guide.author}</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <time dateTime={guide.updatedAt}>{guide.updatedAt}</time>
                </span>
              </div>

              <Link
                to={`/guides/${guide.slug}`}
                className="w-full py-2.5 px-4 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Read {guide.title}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </section>

      <section
        className={`p-6 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs ${
          isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-200'
        }`}
      >
        <div className="flex items-start gap-3">
          <FileText className="w-5 h-5 text-cyan-500 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-heading font-bold text-sm text-inherit">About These Resource Templates</h2>
            <p className="text-slate-400 mt-1">
              Sections labeled [ADD YOUR OWN EXPERIENCE HERE] are structured for owner field notes, screenshots, and verified metrics prior to editorial sign-off.
            </p>
          </div>
        </div>
        <Link
          to="/services"
          className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shrink-0 text-center"
        >
          Browse Catalog Services
        </Link>
      </section>
    </div>
  );
};
