import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ExternalLink, HeartHandshake } from 'lucide-react';
import { SPONSOR_SUPPORT_LINKS, SponsorAdItem } from '../data/sponsorsData';
import { useApp } from '../context/AppContext';
import { trackAdEvent } from '../utils/analytics';

interface SponsorSupportPanelProps {
  placement?: 'free_tools' | 'about' | 'all';
  compact?: boolean;
  slimStrip?: boolean;
  title?: string;
  subtitle?: string;
}

export const SponsorSupportPanel: React.FC<SponsorSupportPanelProps> = ({
  placement = 'all',
  compact = false,
  slimStrip = false,
  title,
  subtitle,
}) => {
  const { t } = useApp();
  const resolvedTitle = title || t.sponsors.defaultTitle;
  const resolvedSubtitle = subtitle || t.sponsors.defaultSubtitle;

  const fallbackItems: SponsorAdItem[] =
    placement === 'all'
      ? SPONSOR_SUPPORT_LINKS
      : SPONSOR_SUPPORT_LINKS.filter(
          (s) => s.placement === placement || (placement === 'free_tools' && s.placement === 'about')
        );

  const [liveAds, setLiveAds] = useState<SponsorAdItem[]>(fallbackItems);
  const [compactExpanded, setCompactExpanded] = useState(false);
  const trackedImpressionsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    fetch(`/api/ads/active?placement=${encodeURIComponent(placement)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !Array.isArray(data.ads)) return;
        setLiveAds(data.ads);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [placement]);

  useEffect(() => {
    for (const ad of liveAds) {
      if (trackedImpressionsRef.current.has(ad.id)) continue;
      trackedImpressionsRef.current.add(ad.id);
      trackAdEvent('ad_impression', ad);
      fetch('/api/ads/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adId: ad.id, eventType: 'impression' }),
      }).catch(() => {});
    }
  }, [liveAds]);

  const handleAdClick = (ad: SponsorAdItem) => {
    trackAdEvent('ad_click', ad);
    try {
      const payload = JSON.stringify({ adId: ad.id, eventType: 'click' });
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon('/api/ads/track', blob);
        return;
      }
      fetch('/api/ads/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: payload,
      }).catch(() => {});
    } catch {
      // Non-blocking
    }
  };

  if (liveAds.length === 0) return null;

  if (slimStrip) {
    return (
      <section
        aria-label={t.sponsors.sectionAriaLabel}
        className="mrs-card px-4 py-2.5 min-h-[56px] max-h-[80px] overflow-hidden flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2.5 min-w-0 overflow-x-auto custom-scrollbar">
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-[#EEF2F6] dark:bg-[#172033] text-[#475569] dark:text-[#9AA7BD] border border-[#E2E8F0] dark:border-[#1F2A3D] shrink-0">
            {t.sponsors.sponsoredTag}
          </span>
          <div className="flex items-center gap-2 min-w-0">
            {liveAds.slice(0, 4).map((ad) => (
              <a
                key={ad.id}
                href={ad.url}
                target="_blank"
                rel="sponsored noopener noreferrer"
                onClick={() => handleAdClick(ad)}
                className="min-h-[36px] px-2.5 py-1 rounded-[10px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033]/70 hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] text-xs font-medium text-[#0F172A] dark:text-[#E8EEF7] whitespace-nowrap inline-flex items-center gap-1.5 shrink-0 transition-colors"
              >
                <span>{ad.title}</span>
                <ExternalLink className="w-3 h-3 text-[#0E7C86] dark:text-[#2CC4CF]" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
        <Link
          to="/disclosure"
          className="text-xs font-medium text-[#0E7C86] dark:text-[#2CC4CF] hover:underline whitespace-nowrap shrink-0"
        >
          {t.sponsors.disclosureLink}
        </Link>
      </section>
    );
  }

  if (compact) {
    return (
      <div className="pt-4 mt-4 border-t border-[#E2E8F0] dark:border-[#1F2A3D]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setCompactExpanded((prev) => !prev)}
            aria-expanded={compactExpanded}
            className="inline-flex items-center gap-2 min-h-[44px] text-xs font-medium text-[#475569] dark:text-[#9AA7BD] hover:text-[#0F172A] dark:hover:text-[#E8EEF7]"
          >
            <HeartHandshake className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" aria-hidden="true" />
            <span>{t.sponsors.compactHeading}</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform ${compactExpanded ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          <Link
            to="/disclosure"
            className="min-h-[44px] inline-flex items-center text-xs font-medium text-[#0E7C86] dark:text-[#2CC4CF] hover:underline"
          >
            {t.sponsors.disclosureLink}
          </Link>
        </div>

        {compactExpanded && (
          <div className="flex flex-wrap gap-2 pt-2">
            {liveAds.map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="sponsored noopener noreferrer"
                onClick={() => handleAdClick(item)}
                className="px-3 py-1.5 rounded-[10px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] text-xs text-[#0F172A] dark:text-[#E8EEF7] hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] transition-colors inline-flex items-center gap-1.5"
              >
                <span>{item.title}</span>
                <ExternalLink className="w-3 h-3 text-[#475569] dark:text-[#9AA7BD]" aria-hidden="true" />
              </a>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <section
      aria-label={t.sponsors.sectionAriaLabel}
      className="mrs-card p-4 sm:p-5 space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#1F2A3D]">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-[#EEF2F6] dark:bg-[#172033] text-[#475569] dark:text-[#9AA7BD] border border-[#E2E8F0] dark:border-[#1F2A3D]">
              {t.sponsors.sponsoredTag}
            </span>
            <h3 className="font-heading font-semibold text-sm sm:text-base text-[#0F172A] dark:text-[#E8EEF7]">
              {resolvedTitle}
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#9AA7BD] mt-1">
            {resolvedSubtitle}{' '}
            <Link to="/disclosure" className="text-[#0E7C86] dark:text-[#2CC4CF] hover:underline font-medium">
              {t.sponsors.readDisclosureLink}
            </Link>
            .
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {liveAds.map((ad) => (
          <a
            key={ad.id}
            href={ad.url}
            target="_blank"
            rel="sponsored noopener noreferrer"
            onClick={() => handleAdClick(ad)}
            className="group p-3.5 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/50 dark:bg-[#172033]/60 hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] flex flex-col justify-between gap-2 transition-colors"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#9AA7BD]">
                <span>{ad.category}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </div>
              <h4 className="font-heading font-semibold text-sm text-[#0F172A] dark:text-[#E8EEF7] group-hover:text-[#0E7C86] dark:group-hover:text-[#2CC4CF] transition-colors">
                {ad.title}
              </h4>
              <p className="text-xs text-[#475569] dark:text-[#9AA7BD] line-clamp-2">{ad.description}</p>
            </div>
            <div className="flex items-center justify-between text-xs font-medium text-[#0E7C86] dark:text-[#2CC4CF]">
              <span>{ad.ctaLabel}</span>
              <span className="text-[#475569] dark:text-[#9AA7BD]">{t.sponsors.sponsoredTag}</span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
};
