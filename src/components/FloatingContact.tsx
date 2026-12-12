import React, { useState, useEffect } from 'react';
import { MessageSquare, Mail, Phone, Calendar, X, ExternalLink } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CamelliaAvatar } from '../services/camelliaService';
import { COOKIE_VISIBILITY_EVENT } from './CookieNotice';

export const FloatingContact: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [cookieOpen, setCookieOpen] = useState(false);
  const { settings, openConcierge } = useApp();

  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<{ visible?: boolean }>;
      setCookieOpen(Boolean(custom.detail?.visible));
    };
    window.addEventListener(COOKIE_VISIBILITY_EVENT, handler);
    return () => window.removeEventListener(COOKIE_VISIBILITY_EVENT, handler);
  }, []);

  const itemCls =
    'flex items-center justify-between p-2.5 min-h-[44px] rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033] hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] text-[#0F172A] dark:text-[#E8EEF7] transition-colors';

  return (
    <div
      className={`fixed right-4 lg:bottom-6 lg:right-6 z-40 flex flex-col items-end transition-all ${
        cookieOpen ? 'bottom-[228px] lg:bottom-6' : 'bottom-[80px] lg:bottom-6'
      }`}
    >
      {open && (
        <div className="mrs-card mb-3 w-72 max-w-[calc(100vw-2rem)] max-h-[70dvh] overflow-y-auto p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1F2A3D] pb-2.5">
            <span className="text-sm font-heading font-semibold text-[#0F172A] dark:text-[#E8EEF7]">
              Direct Channels
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D] dark:text-[#34D399]">
              <span className="w-2 h-2 rounded-full bg-[#15803D] dark:bg-[#34D399]" aria-hidden="true" />
              Available
            </span>
          </div>

          <div className="space-y-2 text-sm">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                openConcierge();
              }}
              className="w-full flex items-center justify-between p-2.5 min-h-[44px] rounded-[12px] border border-[#6D4AE8]/35 dark:border-[#A78BFA]/35 bg-[#6D4AE8]/10 dark:bg-[#A78BFA]/15 text-[#6D4AE8] dark:text-[#A78BFA] hover:bg-[#6D4AE8]/15 transition-colors font-semibold"
            >
              <div className="flex items-center gap-2">
                <CamelliaAvatar size={20} />
                <span>Start with Camellia</span>
              </div>
              <span className="text-xs font-medium">AI</span>
            </button>

            <a
              href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=Hello%20MRS%20team,%20I%20have%20an%20inquiry.`}
              target="_blank"
              rel="noopener noreferrer"
              className={itemCls}
            >
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#15803D] dark:text-[#34D399]" aria-hidden="true" />
                <span>WhatsApp Desk</span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-[#475569] dark:text-[#9AA7BD]" aria-hidden="true" />
            </a>

            <a
              href="https://t.me/mrxshahin"
              target="_blank"
              rel="noopener noreferrer"
              className={itemCls}
            >
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" aria-hidden="true" />
                <span>Telegram Desk</span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-[#475569] dark:text-[#9AA7BD]" aria-hidden="true" />
            </a>

            <a
              href={`mailto:${settings.ownerEmail}?subject=Project%20Inquiry%20via%20MRS%20Platform`}
              className={itemCls}
            >
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" aria-hidden="true" />
                <span>Email Owner</span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-[#475569] dark:text-[#9AA7BD]" aria-hidden="true" />
            </a>

            <a
              href={settings.calendlyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={itemCls}
            >
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#6D4AE8] dark:text-[#A78BFA]" aria-hidden="true" />
                <span>Book 15m Call</span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-[#475569] dark:text-[#9AA7BD]" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}

      {/* 56px Camellia Violet Round FAB */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-14 h-14 rounded-full bg-[#6D4AE8] hover:bg-[#5B38D6] dark:bg-[#A78BFA] dark:hover:bg-[#B79EFC] text-white dark:text-[#0A0F1A] shadow-lg flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
        aria-label={open ? 'Close Camellia & Contact menu' : 'Open Camellia AI & Contact channels'}
      >
        {open ? (
          <X className="w-6 h-6" aria-hidden="true" />
        ) : (
          <MessageSquare className="w-6 h-6" aria-hidden="true" />
        )}
      </button>
    </div>
  );
};
