import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Grid, CreditCard, Key, Tv } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const MobileBottomNav: React.FC = () => {
  const location = useLocation();
  const { t } = useApp();

  const items = [
    { path: '/', label: t.nav.home, Icon: Home },
    { path: '/services', label: t.nav.services, Icon: Grid },
    { path: '/payment', label: t.nav.pay, Icon: CreditCard },
    { path: '/iptv', label: t.nav.iptv, Icon: Tv },
    { path: '/portal', label: t.nav.workspace, Icon: Key },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF]/95 dark:bg-[#111827]/95 backdrop-blur-md text-[#475569] dark:text-[#9AA7BD]"
    >
      <div className="grid grid-cols-5 h-full max-w-full">
        {items.map(({ path, label, Icon }) => {
          const active =
            path === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(path) ||
                (path === '/payment' && location.pathname.startsWith('/pay'));
          return (
            <Link
              key={path}
              to={path}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 text-xs font-medium whitespace-nowrap transition-colors relative ${
                active
                  ? 'text-[#0E7C86] dark:text-[#2CC4CF] font-semibold'
                  : 'hover:text-[#0F172A] dark:hover:text-[#E8EEF7]'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-[#0E7C86] dark:bg-[#2CC4CF]"
                />
              )}
              <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-[68px]">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
