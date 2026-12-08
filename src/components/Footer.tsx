import React from 'react';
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
  const { theme, settings, t, services } = useApp();
  const isDark = theme === 'dark';
  const stats = getCatalogStats(services);
  const mrsCount = stats.categoryCounts.find((c) => c.slug === 'mrs-services')?.count ?? 0;
  const grvCount = stats.categoryCounts.find((c) => c.slug === 'gravatar-services')?.count ?? 0;

  return (
    <footer
      className={`border-t transition-colors mt-auto pb-20 md:pb-0 ${
        isDark
          ? 'bg-[#0B1220] border-[#22314D] text-[#8FA3C0]'
          : 'bg-[#F6F8FC] border-[#CBD5E1] text-[#475569]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
          {/* Official Brand Logo & Summary */}
          <div className="space-y-3">
            <Link to="/" className="inline-block">
              <BrandLogo size="md" />
            </Link>
            <p className="text-xs font-semibold text-[var(--color-accent)] tracking-wide">
              {t.tagline}
            </p>
            <p className="text-xs leading-relaxed text-[var(--color-muted)]">
              {t.footer.brandSummary}
            </p>
            <div className="flex items-center gap-2 text-xs text-[var(--color-success)] font-medium">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.footer.verifiedBadge}</span>
            </div>
            <p className="text-[11px] font-mono text-[var(--color-muted)]">
              {t.footer.catalogUpdated}: <time dateTime={CATALOG_LAST_UPDATED_ISO}>{CATALOG_LAST_UPDATED_DISPLAY}</time>
            </p>
          </div>

          {/* Solution Categories */}
          <nav aria-label={t.footer.solutionsHeading}>
            <h4 className="text-xs font-bold uppercase tracking-wider mb-3 text-[var(--color-text)]">
              {t.footer.solutionsHeading}
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/services/category/mrs-services" className="hover:text-[var(--color-accent)] transition-colors">
                  {t.footer.mrsServicesLink} ({mrsCount} {t.footer.solutionsUnit})
                </Link>
              </li>
              <li>
                <Link to="/services/category/gravatar-services" className="hover:text-[var(--color-accent)] transition-colors">
                  {t.footer.gravatarLink} ({grvCount} {t.footer.solutionsUnit})
                </Link>
              </li>
              <li>
                <Link to="/iptv" className="hover:text-[var(--color-accent)] transition-colors">
                  {t.footer.iptvLink}
                </Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-[var(--color-accent)] transition-colors">
                  {t.footer.allSolutions} ({stats.totalServices})
                </Link>
              </li>
              <li>
                <Link to="/guides" className="hover:text-[var(--color-accent)] transition-colors">
                  {t.footer.guidesLink}
                </Link>
              </li>
            </ul>
          </nav>

          {/* Information & Legal */}
          <nav aria-label={t.footer.infoHeading}>
            <h4 className="text-xs font-bold uppercase tracking-wider mb-3 text-[var(--color-text)]">
              {t.footer.infoHeading}
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/about" className="hover:text-[var(--color-accent)] transition-colors">
                  {t.footer.aboutLink}
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-[var(--color-accent)] transition-colors">
                  {t.footer.faqLink}
                </Link>
              </li>
              <li>
                <Link to="/tools" className="font-medium hover:text-pink-400 transition-colors">
                  {t.footer.toolsLink}
                </Link>
              </li>
              <li>
                <Link to="/disclosure" className="hover:text-[var(--color-accent)] transition-colors">
                  {t.footer.disclosureLink}
                </Link>
              </li>
              <li>
                <Link to="/status" className="hover:text-[var(--color-accent)] transition-colors">
                  {t.footer.statusLink}
                </Link>
              </li>
              <li>
                <Link to="/content-policy" className="hover:text-[var(--color-accent)] transition-colors">
                  {t.footer.contentPolicyLink}
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-[var(--color-accent)] transition-colors">
                  {t.footer.termsLink}
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-[var(--color-accent)] transition-colors">
                  {t.footer.privacyLink}
                </Link>
              </li>
              <li>
                <Link to="/refund" className="hover:text-[var(--color-accent)] transition-colors">
                  {t.footer.refundLink}
                </Link>
              </li>
            </ul>
          </nav>

          {/* Direct Operations Desk & Verified Profiles */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider mb-3 text-[var(--color-text)]">
              {t.footer.deskHeading}
            </h4>
            <div className="space-y-2 text-xs">
              <a
                href={`mailto:${settings.ownerEmail}`}
                className="flex items-center gap-2 hover:text-[var(--color-accent)] transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-[var(--color-accent)] shrink-0" aria-hidden="true" />
                <span>{settings.ownerEmail}</span>
              </a>
              <a
                href={settings.calendlyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-[var(--color-accent)] transition-colors"
              >
                <Calendar className="w-3.5 h-3.5 text-[var(--color-accent)] shrink-0" aria-hidden="true" />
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
                    className="flex items-center gap-2 hover:text-[var(--color-accent)] transition-colors"
                  >
                    <Icon className="w-3.5 h-3.5 text-[var(--color-accent)] shrink-0" aria-hidden="true" />
                    <span>
                      {profile.label} ({profile.handle})
                    </span>
                  </a>
                );
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-[var(--color-border)]">
              <Link
                to="/portal"
                className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[var(--color-accent)] hover:underline"
              >
                <Lock className="w-3 h-3" aria-hidden="true" />
                <span>{t.footer.portalLink}</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Accepted Payment Methods & Legal Attribution */}
        <div className="pt-6 border-t border-[var(--color-border)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-[var(--color-text)]">{t.footer.paymentMethodsLabel}:</span>
            <span>{t.footer.paymentMethods.bkash}</span>
            <span aria-hidden="true">·</span>
            <span>{t.footer.paymentMethods.nagad}</span>
            <span aria-hidden="true">·</span>
            <span>{t.footer.paymentMethods.payoneer}</span>
            <span aria-hidden="true">·</span>
            <span>{t.footer.paymentMethods.skrill}</span>
            {settings.cryptoEnabled && (
              <>
                <span aria-hidden="true">·</span>
                <span>{t.footer.paymentMethods.binance}</span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--color-muted)]">
            <span>{t.footer.coordinatedBy}</span>
            <span aria-hidden="true">·</span>
            <p>© {new Date().getFullYear()} M R S. {t.footerRights}</p>
          </div>
        </div>

        <SponsorSupportPanel compact />
      </div>
    </footer>
  );
};
