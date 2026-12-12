import React, { useState, useEffect } from 'react';
import { Shield, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { updateConsentState } from '../utils/analytics';

export const COOKIE_VISIBILITY_EVENT = 'mrs-cookie-visibility';

export const CookieNotice: React.FC = () => {
  const [visible, setVisible] = useState(false);

  const notifyVisibility = (isShown: boolean) => {
    try {
      window.dispatchEvent(new CustomEvent(COOKIE_VISIBILITY_EVENT, { detail: { visible: isShown } }));
    } catch {
      // Non-blocking
    }
  };

  useEffect(() => {
    const consent = localStorage.getItem('mrs_cookie_consent');
    if (consent === 'all' || consent === 'essential') {
      updateConsentState(consent);
      notifyVisibility(false);
    } else {
      const timer = setTimeout(() => {
        setVisible(true);
        notifyVisibility(true);
      }, 900);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = (type: 'all' | 'essential') => {
    localStorage.setItem('mrs_cookie_consent', type);
    updateConsentState(type);
    setVisible(false);
    notifyVisibility(false);
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Cookie and privacy preference"
      className="fixed bottom-[76px] left-4 right-4 lg:bottom-6 lg:left-6 lg:right-auto lg:max-w-[380px] z-30"
    >
      <div className="mrs-card p-4 space-y-3 text-sm bg-[#FFFFFF] dark:bg-[#111827]">
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-[10px] bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/15 text-[#0E7C86] dark:text-[#2CC4CF] flex items-center justify-center shrink-0 mt-0.5">
            <Shield className="w-4 h-4" aria-hidden="true" />
          </div>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#9AA7BD] leading-snug line-clamp-3">
            We use essential portal session cookies and privacy-safe analytics to improve service delivery.{' '}
            <Link to="/privacy" className="text-[#0E7C86] dark:text-[#2CC4CF] font-medium hover:underline">
              Privacy Policy
            </Link>
            .
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleAccept('all')}
            className="flex-1 min-h-[44px] px-3 rounded-[12px] bg-[#0E7C86] hover:bg-[#0B656D] dark:bg-[#2CC4CF] dark:hover:bg-[#38D2DD] text-white dark:text-[#0A0F1A] font-semibold text-xs sm:text-sm transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Accept All</span>
          </button>
          <button
            type="button"
            onClick={() => handleAccept('essential')}
            className="flex-1 min-h-[44px] px-3 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6] dark:bg-[#172033] hover:bg-[#E2E8F0] dark:hover:bg-[#1F2A3D] text-[#0F172A] dark:text-[#E8EEF7] font-medium text-xs sm:text-sm transition-colors"
          >
            Accept Essential
          </button>
        </div>
      </div>
    </div>
  );
};
