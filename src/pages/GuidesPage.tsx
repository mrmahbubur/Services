import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ArrowRight, Calendar, User, FileText, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GUIDE_TEMPLATES } from '../data/guidesData';
import { CATALOG_LAST_UPDATED_DISPLAY, CATALOG_LAST_UPDATED_ISO } from '../data/siteMetadata';

export const GuidesPage: React.FC = () => {
  const { t } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(GUIDE_TEMPLATES.map((g) => g.category)))],
    []
  );

  const filteredGuides = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GUIDE_TEMPLATES.filter((guide) => {
      if (selectedCategory !== 'All' && guide.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        guide.title.toLowerCase().includes(q) ||
        guide.directAnswer.toLowerCase().includes(q) ||
        guide.category.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="mrs-container py-10 sm:py-14 space-y-8">
      <header className="border-b border-[#E2E8F0] dark:border-[#1F2A3D] pb-6 space-y-2.5">
        <span className="text-sm font-medium text-[#0E7C86] dark:text-[#2CC4CF] block">
          {t.guides.eyebrow}
        </span>
        <h1 className="font-heading font-bold text-3xl sm:text-4xl tracking-tight text-[#0F172A] dark:text-[#E8EEF7]">
          {t.guides.titlePrefix} ({GUIDE_TEMPLATES.length})
        </h1>
        <p className="text-base text-[#475569] dark:text-[#9AA7BD] max-w-2xl">
          {t.guides.subtitle}
        </p>
        <div className="text-xs text-[#475569] dark:text-[#9AA7BD] pt-1">
          {t.guides.lastUpdated}: <time dateTime={CATALOG_LAST_UPDATED_ISO}>{CATALOG_LAST_UPDATED_DISPLAY}</time>
        </div>
      </header>

      {/* Filter bar: Category chips & 48px search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Guide categories">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[44px] px-4 py-2 rounded-[12px] border text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] border-transparent font-semibold'
                    : 'bg-[#FFFFFF] dark:bg-[#111827] border-[#E2E8F0] dark:border-[#1F2A3D] text-[#475569] dark:text-[#9AA7BD] hover:text-[#0F172A] dark:hover:text-[#E8EEF7]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#475569] dark:text-[#9AA7BD]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search guides..."
            aria-label="Search guides"
            className="mrs-control w-full min-h-[48px] pl-10 pr-4 text-sm border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] text-[#0F172A] dark:text-[#E8EEF7] placeholder:text-[#475569] dark:placeholder:text-[#9AA7BD]"
          />
        </div>
      </div>

      {/* Guides Grid: 1 / 2 / 3 columns */}
      {filteredGuides.length === 0 ? (
        <div className="mrs-card p-8 text-center space-y-3">
          <p className="text-base font-semibold text-[#0F172A] dark:text-[#E8EEF7]">
            No guides match that search
          </p>
          <p className="text-sm text-[#475569] dark:text-[#9AA7BD]">
            Try clearing your filter or browsing all technical checklists.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="mrs-btn px-5 border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6] dark:bg-[#172033] text-sm font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <section aria-label="Resource guides" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredGuides.map((guide, index) => (
            <article
              key={guide.slug}
              className={`mrs-card p-6 flex flex-col justify-between transition-colors hover:border-[#0E7C86]/60 dark:hover:border-[#2CC4CF]/60 ${
                selectedCategory === 'All' && !searchQuery && index === 0 ? 'sm:col-span-2 lg:col-span-2' : ''
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#0E7C86] dark:text-[#2CC4CF]">{guide.category}</span>
                  {guide.isTemplate && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F5A524]/15 text-[#B45309] dark:text-[#F5B544] border border-[#F5A524]/35 font-medium">
                      {t.guides.templateBadge}
                    </span>
                  )}
                </div>

                <h2 className="font-heading font-bold text-xl text-[#0F172A] dark:text-[#E8EEF7] leading-snug">
                  <Link
                    to={`/guides/${guide.slug}`}
                    className="hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] transition-colors"
                  >
                    {guide.title}
                  </Link>
                </h2>

                <p className="text-sm text-[#475569] dark:text-[#9AA7BD] leading-relaxed">
                  {guide.directAnswer}
                </p>
              </div>

              <div className="pt-4 mt-5 border-t border-[#E2E8F0] dark:border-[#1F2A3D] space-y-3 text-xs">
                <div className="flex items-center justify-between text-[#475569] dark:text-[#9AA7BD]">
                  <span className="inline-flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{guide.author}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    <time dateTime={guide.updatedAt}>{guide.updatedAt}</time>
                  </span>
                </div>

                <Link
                  to={`/guides/${guide.slug}`}
                  className="mrs-btn w-full px-4 bg-[#EEF2F6] dark:bg-[#172033] hover:bg-[#0E7C86] hover:text-white dark:hover:bg-[#2CC4CF] dark:hover:text-[#0A0F1A] border border-[#E2E8F0] dark:border-[#1F2A3D] text-[#0F172A] dark:text-[#E8EEF7] font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{t.guides.readPrefix} {guide.title}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Catalog CTA Strip */}
      <section className="mrs-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <FileText className="w-5 h-5 text-[#0E7C86] dark:text-[#2CC4CF] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="font-heading font-bold text-base text-[#0F172A] dark:text-[#E8EEF7]">
              {t.guides.aboutTemplatesHeading}
            </h2>
            <p className="text-sm text-[#475569] dark:text-[#9AA7BD] mt-1">
              {t.guides.aboutTemplatesBody}
            </p>
          </div>
        </div>
        <Link
          to="/services"
          className="mrs-btn-primary px-5 text-sm inline-flex items-center justify-center shrink-0"
        >
          {t.guides.browseCatalog}
        </Link>
      </section>
    </div>
  );
};
