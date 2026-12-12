import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  Sun,
  Moon,
  Menu,
  X,
  Key,
  LogOut,
  Tv,
  SlidersHorizontal,
  Wrench,
  BookOpen,
  ChevronDown,
  ShieldCheck,
} from 'lucide-react';
import { CamelliaAvatar } from '../services/camelliaService';
import { BrandLogo } from './BrandLogo';

export const Navbar: React.FC = () => {
  const {
    theme,
    toggleTheme,
    currency,
    toggleCurrency,
    language,
    toggleLanguage,
    t,
    services,
    currentClient,
    logoutClient,
    isAdmin,
    openConcierge,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  const isDark = theme === 'dark';
  const activeCount = services.filter((s) => s.active).length;
  const isActive = (path: string) =>
    path === '/'
      ? location.pathname === '/'
      : location.pathname === path || location.pathname.startsWith(`${path}/`);

  useEffect(() => {
    setMobileMenuOpen(false);
    setMoreMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navLinkClass = (active: boolean) =>
    `whitespace-nowrap shrink-0 px-2.5 py-2 rounded-[10px] text-sm font-medium transition-colors ${
      active
        ? 'text-[#0E7C86] dark:text-[#2CC4CF] bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 font-semibold'
        : 'text-[#475569] dark:text-[#9AA7BD] hover:text-[#0F172A] dark:hover:text-[#E8EEF7] hover:bg-[#EEF2F6] dark:hover:bg-[#172033]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF]/95 dark:bg-[#0A0F1A]/95 backdrop-blur-md text-[#0F172A] dark:text-[#E8EEF7] transition-colors">
      <div className="mrs-container h-16 lg:h-[72px] flex items-center justify-between gap-3">
        {/* Left: Wordmark "MRS" + "Ops" */}
        <Link
          to="/"
          className="inline-flex items-center shrink-0 min-h-[44px] pr-1"
          aria-label="M R S Home"
        >
          <BrandLogo variant="wordmark" size="sm" />
        </Link>

        {/* Desktop Nav (>=1024px) */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1 min-w-0">
          <Link to="/" className={navLinkClass(isActive('/'))}>
            {t.nav.home}
          </Link>
          <Link to="/services" className={navLinkClass(isActive('/services'))}>
            {t.nav.services} ({activeCount})
          </Link>
          <Link to="/tools" className={`${navLinkClass(isActive('/tools'))} inline-flex items-center gap-1.5`}>
            <Wrench className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.nav.tools}</span>
          </Link>
          <Link to="/iptv" className={`${navLinkClass(isActive('/iptv'))} inline-flex items-center gap-1.5`}>
            <Tv className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.nav.iptv}</span>
          </Link>

          {/* Show Guides, About & Contact, FAQ inline at 1280px+ (xl) and in "More" at 1024–1279px */}
          <Link to="/guides" className={`hidden xl:inline-flex items-center gap-1.5 ${navLinkClass(isActive('/guides'))}`}>
            <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.nav.guides}</span>
          </Link>
          <Link to="/about" className={`hidden xl:inline-flex ${navLinkClass(isActive('/about') || isActive('/contact'))}`}>
            {t.nav.about}
          </Link>
          <Link to="/faq" className={`hidden xl:inline-flex ${navLinkClass(isActive('/faq'))}`}>
            {t.nav.faq}
          </Link>

          {/* "More" overflow dropdown (visible at 1024–1279px, or when Status/Admin access needed) */}
          <div className="relative xl:hidden" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMoreMenuOpen((prev) => !prev)}
              aria-expanded={moreMenuOpen}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-[10px] text-sm font-medium text-[#475569] dark:text-[#9AA7BD] hover:text-[#0F172A] dark:hover:text-[#E8EEF7] hover:bg-[#EEF2F6] dark:hover:bg-[#172033] whitespace-nowrap"
            >
              <span>{language === 'bn' ? 'আরও' : 'More'}</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${moreMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {moreMenuOpen && (
              <div className="absolute left-0 mt-2 w-52 rounded-2xl border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] shadow-lg p-1.5 space-y-0.5 z-50">
                <Link
                  to="/guides"
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm text-[#0F172A] dark:text-[#E8EEF7] hover:bg-[#EEF2F6] dark:hover:bg-[#172033]"
                >
                  <BookOpen className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" />
                  <span>{t.nav.guides}</span>
                </Link>
                <Link
                  to="/about"
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm text-[#0F172A] dark:text-[#E8EEF7] hover:bg-[#EEF2F6] dark:hover:bg-[#172033]"
                >
                  <span>{t.nav.about}</span>
                </Link>
                <Link
                  to="/faq"
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm text-[#0F172A] dark:text-[#E8EEF7] hover:bg-[#EEF2F6] dark:hover:bg-[#172033]"
                >
                  <span>{t.nav.faq}</span>
                </Link>
                <Link
                  to="/status"
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm text-[#0F172A] dark:text-[#E8EEF7] hover:bg-[#EEF2F6] dark:hover:bg-[#172033]"
                >
                  <span>{t.nav.status}</span>
                </Link>
              </div>
            )}
          </div>
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Currency Switcher (Visible on both Mobile & Desktop per spec) */}
          <button
            type="button"
            onClick={toggleCurrency}
            className="inline-flex items-center justify-center px-3 min-h-[44px] rounded-[12px] text-xs font-semibold border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6] dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] transition-colors whitespace-nowrap shrink-0 tabular-nums"
            title="Toggle Currency (BDT / USD)"
            aria-label={`Switch currency, currently ${currency}`}
          >
            {currency === 'USD' ? '$ USD' : '৳ BDT'}
          </button>

          {/* Desktop-only utility buttons */}
          <button
            type="button"
            onClick={toggleLanguage}
            className="hidden lg:inline-flex items-center justify-center px-3 min-h-[44px] rounded-[12px] text-xs font-semibold border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6] dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] transition-colors whitespace-nowrap shrink-0"
            title="Toggle Language (English / বাংলা)"
          >
            {language === 'en' ? 'EN' : 'বাং'}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="hidden lg:inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6] dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] transition-colors shrink-0"
            aria-label="Toggle Light / Dark Theme"
            title="Toggle Light / Dark Theme"
          >
            {isDark ? <Sun className="w-4 h-4 text-[#F5B544]" /> : <Moon className="w-4 h-4 text-[#0F172A]" />}
          </button>

          {isAdmin && (
            <Link
              to="/admin"
              className="hidden lg:inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-[12px] bg-[#15803D]/10 dark:bg-[#34D399]/10 border border-[#15803D]/30 dark:border-[#34D399]/30 text-[#15803D] dark:text-[#34D399] text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.nav.admin}</span>
            </Link>
          )}

          {/* Client Portal Desktop CTA */}
          {currentClient ? (
            <div className="hidden lg:flex items-center gap-1.5">
              <Link
                to="/portal"
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-[12px] bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/15 border border-[#0E7C86]/35 dark:border-[#2CC4CF]/40 text-[#0E7C86] dark:text-[#2CC4CF] font-semibold font-mono text-xs whitespace-nowrap shrink-0"
              >
                <Key className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{currentClient.clientId}</span>
              </Link>
              <button
                type="button"
                onClick={logoutClient}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] text-[#475569] dark:text-[#9AA7BD] hover:text-[#B91C1C] dark:hover:text-[#FB7185] transition-colors"
                title="Log Out Client"
                aria-label="Log Out Client"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/portal"
              className="hidden lg:inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-[12px] bg-[#0E7C86] hover:bg-[#0B656D] dark:bg-[#2CC4CF] dark:hover:bg-[#38D2DD] text-white dark:text-[#0A0F1A] font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
            >
              <Key className="w-4 h-4" aria-hidden="true" />
              <span>{t.clientPortal}</span>
            </Link>
          )}

          {/* Mobile Menu Button (<1024px) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6] dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer (<1024px) */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] px-4 py-4 space-y-4 max-h-[calc(100dvh-4rem)] overflow-y-auto">
          <div className="grid grid-cols-2 gap-2 text-sm font-medium">
            {[
              { to: '/tools', label: t.nav.tools },
              { to: '/guides', label: t.nav.guides },
              { to: '/about', label: t.nav.about },
              { to: '/faq', label: t.nav.faq },
              { to: '/status', label: t.nav.status },
              { to: '/payment', label: t.nav.pay },
              { to: '/admin', label: t.nav.admin },
              { to: '/portal', label: currentClient ? currentClient.clientId : t.clientPortal },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2.5 rounded-[12px] border min-h-[44px] flex items-center ${
                  isActive(item.to)
                    ? 'border-[#0E7C86] dark:border-[#2CC4CF] bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 text-[#0E7C86] dark:text-[#2CC4CF] font-semibold'
                    : 'border-[#E2E8F0] dark:border-[#1F2A3D] text-[#0F172A] dark:text-[#E8EEF7]'
                }`}
              >
                <span className="truncate">{item.label}</span>
              </Link>
            ))}
          </div>

          <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#1F2A3D]">
            <p className="text-xs font-medium text-[#475569] dark:text-[#9AA7BD] mb-2">
              {t.footer.infoHeading}
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <Link to="/terms" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-[10px] bg-[#EEF2F6] dark:bg-[#172033] min-h-[44px] flex items-center">
                {t.footer.termsLink}
              </Link>
              <Link to="/privacy" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-[10px] bg-[#EEF2F6] dark:bg-[#172033] min-h-[44px] flex items-center">
                {t.footer.privacyLink}
              </Link>
              <Link to="/refund" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-[10px] bg-[#EEF2F6] dark:bg-[#172033] min-h-[44px] flex items-center">
                {t.footer.refundLink}
              </Link>
              <Link to="/disclosure" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-[10px] bg-[#EEF2F6] dark:bg-[#172033] min-h-[44px] flex items-center">
                {t.footer.disclosureLink}
              </Link>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#1F2A3D] flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex-1 flex items-center justify-center gap-2 px-3 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6] dark:bg-[#172033] text-sm font-medium min-h-[44px]"
            >
              {isDark ? <Sun className="w-4 h-4 text-[#F5B544]" /> : <Moon className="w-4 h-4 text-[#0F172A]" />}
              <span>{isDark ? 'Dark Mode' : 'Light Mode'}</span>
            </button>

            <button
              type="button"
              onClick={toggleLanguage}
              className="px-4 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6] dark:bg-[#172033] text-sm font-semibold min-h-[44px]"
            >
              {language === 'en' ? 'EN / বাংলা' : 'বাংলা / EN'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              openConcierge();
            }}
            className="inline-flex items-center justify-center gap-2 px-4 rounded-[12px] border border-[#6D4AE8]/40 dark:border-[#A78BFA]/40 bg-[#6D4AE8]/10 dark:bg-[#A78BFA]/15 text-[#6D4AE8] dark:text-[#A78BFA] text-sm font-semibold w-full min-h-[48px]"
          >
            <CamelliaAvatar size={20} />
            <span>{t.askAi}</span>
            <ShieldCheck className="w-4 h-4 opacity-75" aria-hidden="true" />
          </button>
        </div>
      )}
    </header>
  );
};
