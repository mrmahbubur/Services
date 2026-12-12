import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  ShieldCheck,
  Mail,
  Calendar,
  Github,
  Linkedin,
  Lock,
  Globe,
  ExternalLink,
  ChevronDown,
} from 'lucide-react';
import { SponsorSupportPanel } from './SponsorSupportPanel';
import { BrandLogo } from './BrandLogo';
import {
  getCatalogStats,
  VERIFIED_SOCIAL_PROFILES,
  CATALOG_LAST_UPDATED_ISO,
  CATALOG_LAST_UPDATED_DISPLAY,
} from '../data/siteMetadata';

export const Footer: React.FC = () => {
  const { settings, t, services } = useApp();
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const stats = getCatalogStats(services);
  const mrsCount = stats.categoryCounts.find((c) => c.slug === 'mrs-services')?.count ?? 0;
  const grvCount = stats.categoryCounts.find((c) => c.slug === 'gravatar-services')?.count ?? 0;

  const toggleGroup = (key: string) => {
    setOpenGroup((prev) => (prev === key ? null : key));
  };

  const paymentChips = [
    t.footer.paymentMethods.bkash,
    t.footer.paymentMethods.nagad,
    t.footer.paymentMethods.payoneer,
    t.footer.paymentMethods.skrill,
    ...(settings.cryptoEnabled ? [t.footer.paymentMethods.binance] : []),
  ];

  return (
    <footer className="border-t border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] text-[#475569] dark:text-[#9AA7BD] transition-colors mt-auto pb-20 lg:pb-0">
      <div className="mrs-container py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
          {/* Brand Block (Tagline shown once here per spec) */}
          <div className="space-y-3">
            <Link to="/" className="inline-flex items-center">
              <BrandLogo variant="wordmark" size="md" />
            </Link>
            <p className="text-sm font-semibold text-[#0E7C86] dark:text-[#2CC4CF]">
              {t.tagline}
            </p>
            <p className="text-sm leading-relaxed text-[#475569] dark:text-[#9AA7BD]">
              {t.footer.brandSummary}
            </p>
            <div className="flex items-center gap-2 text-sm text-[#15803D] dark:text-[#34D399] font-medium">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.footer.verifiedBadge}</span>
            </div>
            <p className="text-xs text-[#475569] dark:text-[#9AA7BD]">
              {t.footer.catalogUpdated}:{' '}
              <time dateTime={CATALOG_LAST_UPDATED_ISO}>{CATALOG_LAST_UPDATED_DISPLAY}</time>
            </p>
          </div>

          {/* Group 1: Solutions (Accordion on mobile, column on md+) */}
          <div className="border-t border-[#E2E8F0] dark:border-[#1F2A3D] md:border-t-0 pt-3 md:pt-0">
            <button
              type="button"
              onClick={() => toggleGroup('solutions')}
              aria-expanded={openGroup === 'solutions'}
              className="md:hidden w-full flex items-center justify-between min-h-[44px] text-sm font-heading font-semibold text-[#0F172A] dark:text-[#E8EEF7]"
            >
              <span>{t.footer.solutionsHeading}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${openGroup === 'solutions' ? 'rotate-180' : ''}`}
              />
            </button>
            <h4 className="hidden md:block text-sm font-heading font-semibold mb-3 text-[#0F172A] dark:text-[#E8EEF7]">
              {t.footer.solutionsHeading}
            </h4>
            <ul className={`${openGroup === 'solutions' ? 'block' : 'hidden'} md:block space-y-2.5 text-sm pb-2 md:pb-0`}>
              <li>
                <Link to="/services/category/mrs-services" className="hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] transition-colors">
                  {t.footer.mrsServicesLink} ({mrsCount})
                </Link>
              </li>
              <li>
                <Link to="/services/category/gravatar-services" className="hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] transition-colors">
                  {t.footer.gravatarLink} ({grvCount})
                </Link>
              </li>
              <li>
                <Link to="/iptv" className="hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] transition-colors">
                  {t.footer.iptvLink}
                </Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] transition-colors">
                  {t.footer.allSolutions} ({stats.totalServices})
                </Link>
              </li>
              <li>
                <Link to="/guides" className="hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] transition-colors">
                  {t.footer.guidesLink}
                </Link>
              </li>
            </ul>
          </div>

          {/* Group 2: Information & Legal */}
          <div className="border-t border-[#E2E8F0] dark:border-[#1F2A3D] md:border-t-0 pt-3 md:pt-0">
            <button
              type="button"
              onClick={() => toggleGroup('info')}
              aria-expanded={openGroup === 'info'}
              className="md:hidden w-full flex items-center justify-between min-h-[44px] text-sm font-heading font-semibold text-[#0F172A] dark:text-[#E8EEF7]"
            >
              <span>{t.footer.infoHeading}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${openGroup === 'info' ? 'rotate-180' : ''}`}
              />
            </button>
            <h4 className="hidden md:block text-sm font-heading font-semibold mb-3 text-[#0F172A] dark:text-[#E8EEF7]">
              {t.footer.infoHeading}
            </h4>
            <ul className={`${openGroup === 'info' ? 'block' : 'hidden'} md:block space-y-2.5 text-sm pb-2 md:pb-0`}>
              <li>
                <Link to="/about" className="hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] transition-colors">
                  {t.footer.aboutLink}
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] transition-colors">
                  {t.footer.faqLink}
                </Link>
              </li>
              <li>
                <Link to="/tools" className="hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] transition-colors">
                  {t.footer.toolsLink}
                </Link>
              </li>
              <li>
                <Link to="/status" className="hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] transition-colors">
                  {t.footer.statusLink}
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] transition-colors">
                  {t.footer.termsLink}
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] transition-colors">
                  {t.footer.privacyLink}
                </Link>
              </li>
              <li>
                <Link to="/refund" className="hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] transition-colors">
                  {t.footer.refundLink}
                </Link>
              </li>
              <li>
                <Link to="/content-policy" className="hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] transition-colors">
                  {t.footer.contentPolicyLink}
                </Link>
              </li>
              <li>
                <Link to="/disclosure" className="hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] transition-colors">
                  {t.footer.disclosureLink}
                </Link>
              </li>
            </ul>
          </div>

          {/* Group 3: Direct Desk */}
          <div className="border-t border-[#E2E8F0] dark:border-[#1F2A3D] md:border-t-0 pt-3 md:pt-0">
            <button
              type="button"
              onClick={() => toggleGroup('desk')}
              aria-expanded={openGroup === 'desk'}
              className="md:hidden w-full flex items-center justify-between min-h-[44px] text-sm font-heading font-semibold text-[#0F172A] dark:text-[#E8EEF7]"
            >
              <span>{t.footer.deskHeading}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${openGroup === 'desk' ? 'rotate-180' : ''}`}
              />
            </button>
            <h4 className="hidden md:block text-sm font-heading font-semibold mb-3 text-[#0F172A] dark:text-[#E8EEF7]">
              {t.footer.deskHeading}
            </h4>
            <div className={`${openGroup === 'desk' ? 'block' : 'hidden'} md:block space-y-2.5 text-sm pb-2 md:pb-0`}>
              <a
                href={`mailto:${settings.ownerEmail}`}
                className="flex items-center gap-2 hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] transition-colors"
              >
                <Mail className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF] shrink-0" aria-hidden="true" />
                <span className="truncate">{settings.ownerEmail}</span>
              </a>
              <a
                href={settings.calendlyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] transition-colors"
              >
                <Calendar className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF] shrink-0" aria-hidden="true" />
                <span>{t.bookCall}</span>
              </a>
              {VERIFIED_SOCIAL_PROFILES.map((profile) => {
                const Icon =
                  profile.shortname === 'github'
                    ? Github
                    : profile.shortname === 'linkedin'
                    ? Linkedin
                    : profile.shortname === 'gravatar'
                    ? Globe
                    : ExternalLink;
                return (
                  <a
                    key={profile.shortname}
                    href={profile.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 hover:text-[#0E7C86] dark:hover:text-[#2CC4CF] transition-colors"
                  >
                    <Icon className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF] shrink-0" aria-hidden="true" />
                    <span>
                      {profile.label} ({profile.handle})
                    </span>
                  </a>
                );
              })}

              <div className="pt-2">
                <Link
                  to="/portal"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E7C86] dark:text-[#2CC4CF] hover:underline"
                >
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.footer.portalLink}</span>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Payment Methods as Chips & Attribution */}
        <div className="pt-6 border-t border-[#E2E8F0] dark:border-[#1F2A3D] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 text-xs sm:text-sm">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-[#0F172A] dark:text-[#E8EEF7]">
              {t.footer.paymentMethodsLabel}:
            </span>
            {paymentChips.map((method) => (
              <span
                key={method}
                className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6] dark:bg-[#172033] text-xs font-medium text-[#0F172A] dark:text-[#E8EEF7]"
              >
                {method}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569] dark:text-[#9AA7BD]">
            <span>{t.footer.coordinatedBy}</span>
            <span aria-hidden="true">·</span>
            <p>© {new Date().getFullYear()} M R S. {t.footerRights}</p>
          </div>
        </div>

        {/* Compact collapsible sponsored links row */}
        <SponsorSupportPanel compact />
      </div>
    </footer>
  );
};
