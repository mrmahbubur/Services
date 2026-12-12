import React, { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  Search,
  X,
  RotateCcw,
} from 'lucide-react';
import { CamelliaAvatar } from '../services/camelliaService';
import {
  CATEGORY_DEFINITIONS,
  CATALOG_LAST_UPDATED_ISO,
  CATALOG_LAST_UPDATED_DISPLAY,
  getCategoryBySlug,
} from '../data/siteMetadata';
import { ServiceCard } from '../components/ServiceCard';

function parseTurnaroundHours(turnaround: string): number {
  const str = String(turnaround || '').toLowerCase();
  const numMatch = str.match(/(\d+)/);
  const val = numMatch ? Number(numMatch[1]) : 48;
  if (str.includes('min')) return val / 60;
  if (str.includes('day')) return val * 24;
  return val;
}

export const ServicesPage: React.FC = () => {
  const { services, currency, openConcierge, t } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categorySlug } = useParams<{ categorySlug?: string }>();

  const activeCategoryMeta = useMemo(() => getCategoryBySlug(categorySlug), [categorySlug]);
  const catFromSlug = activeCategoryMeta?.name || null;

  const initialCat = catFromSlug || searchParams.get('cat') || 'all';
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCat);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'price-desc' | 'turnaround-asc'>('default');

  useEffect(() => {
    if (catFromSlug) {
      setSelectedCategory(catFromSlug);
    } else if (!searchParams.get('cat')) {
      setSelectedCategory('all');
    } else {
      setSelectedCategory(searchParams.get('cat') || 'all');
    }
  }, [catFromSlug, searchParams]);

  const activeServices = useMemo(() => services.filter((s) => s.active !== false), [services]);

  const filteredServices = useMemo(() => {
    return activeServices
      .filter((svc) => {
        if (selectedCategory !== 'all' && svc.category !== selectedCategory) {
          return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.trim().toLowerCase();
          const matchId = svc.id.toLowerCase().includes(q) || svc.serviceId?.toLowerCase().includes(q);
          const matchSlug = svc.slug?.toLowerCase().includes(q);
          const matchName = svc.name.toLowerCase().includes(q);
          const matchDesc = svc.shortDescription.toLowerCase().includes(q);
          if (!matchId && !matchSlug && !matchName && !matchDesc) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const priceA = a.fixedPriceUSD || a.minPriceUSD || 0;
        const priceB = b.fixedPriceUSD || b.minPriceUSD || 0;
        if (sortBy === 'price-asc') return priceA - priceB;
        if (sortBy === 'price-desc') return priceB - priceA;
        if (sortBy === 'turnaround-asc') {
          return parseTurnaroundHours(a.typicalTurnaround) - parseTurnaroundHours(b.typicalTurnaround);
        }
        return a.sortOrder - b.sortOrder;
      });
  }, [activeServices, selectedCategory, searchQuery, sortBy]);

  const handleCategorySelect = (cat: string) => {
    setSelectedCategory(cat);
    if (cat === 'all') {
      searchParams.delete('cat');
      setSearchParams(searchParams);
    } else {
      setSearchParams({ cat });
    }
  };

  const resetAll = () => {
    setSearchQuery('');
    setSortBy('default');
    handleCategorySelect('all');
  };

  const categoryChips = [
    { key: 'all', label: 'All', count: activeServices.length },
    {
      key: 'M R S Services',
      label: 'M R S Services',
      count: activeServices.filter((s) => s.category === 'M R S Services').length,
    },
    {
      key: 'Gravatar Services',
      label: 'Gravatar',
      count: activeServices.filter((s) => s.category === 'Gravatar Services').length,
    },
    {
      key: 'M R S IPTV',
      label: 'IPTV',
      count: activeServices.filter((s) => s.category === 'M R S IPTV').length,
    },
  ];

  return (
    <div className="mrs-container py-10 lg:py-14 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E2E8F0] dark:border-[#1F2A3D]">
        <div className="space-y-2">
          <p className="text-sm font-medium text-[#0E7C86] dark:text-[#2CC4CF]">
            {activeCategoryMeta ? `${activeCategoryMeta.name} Category` : 'Service Catalog'}
          </p>
          <h1 className="font-heading font-bold text-2xl sm:text-4xl text-[#0F172A] dark:text-[#E8EEF7]">
            {activeCategoryMeta
              ? `${activeCategoryMeta.name} (${filteredServices.length})`
              : `${activeServices.length} Digital & Technical Solutions`}
          </h1>
          <p className="text-sm sm:text-base text-[#475569] dark:text-[#9AA7BD] max-w-2xl">
            {activeCategoryMeta
              ? activeCategoryMeta.directAnswer
              : 'Browse fixed-price setups, hourly consulting, Gravatar identity packages, and IPTV passes.'}
          </p>
          <p className="text-xs text-[#475569] dark:text-[#9AA7BD]">
            Catalog updated:{' '}
            <time dateTime={CATALOG_LAST_UPDATED_ISO}>{CATALOG_LAST_UPDATED_DISPLAY}</time>
          </p>
        </div>

        <button
          type="button"
          onClick={() => openConcierge()}
          className="self-start md:self-auto min-h-[48px] px-5 rounded-[12px] border border-[#6D4AE8]/40 dark:border-[#A78BFA]/40 bg-[#6D4AE8]/8 dark:bg-[#A78BFA]/12 text-[#6D4AE8] dark:text-[#A78BFA] font-semibold text-sm inline-flex items-center gap-2 transition-colors hover:bg-[#6D4AE8]/15"
        >
          <CamelliaAvatar size={20} />
          <span>Ask Camellia for a match</span>
        </button>
      </div>

      {/* Category Summary (when viewing category route) */}
      {activeCategoryMeta && (
        <section className="mrs-card p-6 grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div className="space-y-1">
            <h2 className="font-heading font-semibold text-base text-[#0E7C86] dark:text-[#2CC4CF]">
              Who this category is for
            </h2>
            <p className="text-[#475569] dark:text-[#9AA7BD] leading-relaxed">
              {activeCategoryMeta.audience}
            </p>
          </div>
          <div className="space-y-1">
            <h2 className="font-heading font-semibold text-base text-[#15803D] dark:text-[#34D399]">
              How to choose the right option
            </h2>
            <p className="text-[#475569] dark:text-[#9AA7BD] leading-relaxed">
              {activeCategoryMeta.selectionTip}
            </p>
          </div>
        </section>
      )}

      {/* Sticky Filter Bar */}
      <div className="sticky top-16 lg:top-[72px] z-20 py-3 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 bg-[#F6F8FA]/95 dark:bg-[#0A0F1A]/95 backdrop-blur-md border-b border-[#E2E8F0] dark:border-[#1F2A3D] space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Category Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
            {categoryChips.map((chip) => {
              const active = selectedCategory === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => handleCategorySelect(chip.key)}
                  className={`min-h-[44px] px-4 rounded-[12px] border text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] border-[#0E7C86] dark:border-[#2CC4CF] font-semibold'
                      : 'bg-[#FFFFFF] dark:bg-[#111827] border-[#E2E8F0] dark:border-[#1F2A3D] text-[#0F172A] dark:text-[#E8EEF7] hover:bg-[#EEF2F6] dark:hover:bg-[#172033]'
                  }`}
                >
                  {chip.label} ({chip.count})
                </button>
              );
            })}
          </div>

          {/* Search + Sort */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 lg:w-[460px]">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#475569] dark:text-[#9AA7BD]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search service or ID (e.g. S-MRS-03)"
                aria-label="Search services"
                className="w-full min-h-[48px] pl-10 pr-10 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] text-sm text-[#0F172A] dark:text-[#E8EEF7] placeholder-[#475569]/70 dark:placeholder-[#9AA7BD]/70"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-[#475569] dark:text-[#9AA7BD] hover:text-[#0F172A] dark:hover:text-[#E8EEF7]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              aria-label="Sort services"
              className="min-h-[48px] px-3.5 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] text-sm text-[#0F172A] dark:text-[#E8EEF7]"
            >
              <option value="default">Sort: Catalog order</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="turnaround-asc">Turnaround: Fastest</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-sm text-[#475569] dark:text-[#9AA7BD]">
          <span>
            Showing <strong className="text-[#0F172A] dark:text-[#E8EEF7]">{filteredServices.length}</strong> of{' '}
            {activeServices.length} services
          </span>
          {(selectedCategory !== 'all' || searchQuery || sortBy !== 'default') && (
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0E7C86] dark:text-[#2CC4CF] hover:underline"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Results Grid (1 / 2 / 3 Columns using shared ServiceCard) */}
      {filteredServices.length === 0 ? (
        <div className="mrs-card p-10 text-center space-y-4">
          <h2 className="font-heading font-semibold text-xl text-[#0F172A] dark:text-[#E8EEF7]">
            No matching services found
          </h2>
          <p className="text-sm text-[#475569] dark:text-[#9AA7BD] max-w-md mx-auto">
            No catalog items matched "{searchQuery || selectedCategory}". Try clearing your search or choosing another category.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={resetAll}
              className="min-h-[48px] px-6 rounded-[12px] bg-[#0E7C86] hover:bg-[#0B656D] dark:bg-[#2CC4CF] dark:hover:bg-[#38D2DD] text-white dark:text-[#0A0F1A] font-semibold text-sm"
            >
              Show all services
            </button>
            <button
              type="button"
              onClick={() => openConcierge()}
              className="min-h-[48px] px-5 rounded-[12px] border border-[#6D4AE8] dark:border-[#A78BFA] text-[#6D4AE8] dark:text-[#A78BFA] font-semibold text-sm"
            >
              Ask Camellia
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredServices.map((svc) => (
            <ServiceCard
              key={svc.id}
              service={svc}
              currency={currency}
              buyNowLabel={t.buyNow}
              requestQuoteLabel={t.requestQuote}
            />
          ))}
        </div>
      )}

      {/* Comparison Table */}
      {filteredServices.length > 0 && (
        <section
          aria-label="Service pricing and turnaround comparison"
          className="mrs-card p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading font-semibold text-lg text-[#0F172A] dark:text-[#E8EEF7]">
              Quick comparison table ({filteredServices.length})
            </h2>
            <span className="text-sm text-[#475569] dark:text-[#9AA7BD]">
              USD &amp; BDT rates
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-[#1F2A3D] text-[#475569] dark:text-[#9AA7BD]">
                  <th className="py-3 pr-4 font-semibold">ID</th>
                  <th className="py-3 pr-4 font-semibold">Service</th>
                  <th className="py-3 pr-4 font-semibold">Rate</th>
                  <th className="py-3 pr-4 font-semibold">Turnaround</th>
                  <th className="py-3 pr-4 font-semibold">Payment policy</th>
                  <th className="py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1F2A3D]">
                {filteredServices.map((svc) => (
                  <tr key={`cmp-${svc.id}`}>
                    <td className="py-3 pr-4 font-mono text-xs text-[#0E7C86] dark:text-[#2CC4CF] font-semibold whitespace-nowrap">
                      {svc.serviceId || svc.id}
                    </td>
                    <td className="py-3 pr-4 font-medium text-[#0F172A] dark:text-[#E8EEF7]">
                      {svc.name}
                    </td>
                    <td className="py-3 pr-4 tabular-nums whitespace-nowrap text-[#0F172A] dark:text-[#E8EEF7]">
                      <span className="font-semibold">{currency === 'USD' ? svc.rateUSD : svc.rateBDT}</span>
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap text-[#475569] dark:text-[#9AA7BD]">
                      {svc.typicalTurnaround}
                    </td>
                    <td className="py-3 pr-4 text-[#475569] dark:text-[#9AA7BD] whitespace-nowrap">
                      {svc.paymentTimingNewClient === 'C'
                        ? 'Prepaid (Mode C)'
                        : svc.paymentTimingNewClient === 'B'
                        ? `${svc.depositPercent || 50}% Deposit (Mode B)`
                        : 'Pay after preview (Mode A)'}
                    </td>
                    <td className="py-3 whitespace-nowrap">
                      <Link
                        to={`/services/${svc.slug || svc.id}`}
                        className="text-[#0E7C86] dark:text-[#2CC4CF] font-semibold hover:underline"
                      >
                        View details →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Category FAQs */}
      {activeCategoryMeta && activeCategoryMeta.faqs.length > 0 && (
        <section className="mrs-card p-6 space-y-4">
          <h2 className="font-heading font-semibold text-lg text-[#0F172A] dark:text-[#E8EEF7]">
            {activeCategoryMeta.name} — Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {activeCategoryMeta.faqs.map((faq, idx) => (
              <div
                key={idx}
                className="p-4 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/50 dark:bg-[#172033]/60 space-y-1"
              >
                <h3 className="font-heading font-semibold text-sm sm:text-base text-[#0F172A] dark:text-[#E8EEF7]">
                  {faq.question}
                </h3>
                <p className="text-sm text-[#475569] dark:text-[#9AA7BD] leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
