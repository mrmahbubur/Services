import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Tv,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
  Monitor,
  Flame,
  Headphones,
  ExternalLink,
  ChevronDown,
  Award,
} from 'lucide-react';
import { IptvSupportAssistant } from '../components/IptvSupportAssistant';
import { CATALOG_LAST_UPDATED_ISO, CATALOG_LAST_UPDATED_DISPLAY } from '../data/siteMetadata';

type DeviceTabId = 'smart-tv' | 'firestick' | 'android' | 'ios' | 'desktop';

const DEVICE_GUIDES: Record<
  DeviceTabId,
  {
    label: string;
    apps: string;
    steps: string[];
  }
> = {
  'smart-tv': {
    label: 'Smart TV',
    apps: 'IPTV Smarters Pro, SmartOne IPTV, or Set IPTV (Samsung Tizen / LG webOS)',
    steps: [
      'Open your Smart TV app store and install IPTV Smarters Pro or SmartOne IPTV.',
      'Complete your chosen pass on https://shahin-iptv.ai.studio/ and retrieve your Xtream Codes or M3U credentials from your account/portal.',
      'Open the player, select "Login with Xtream Codes API", and paste your Server URL, Username, and Password.',
      'Wait for the EPG and playlist channels to sync cleanly, then add favorite groups.',
    ],
  },
  firestick: {
    label: 'Firestick',
    apps: 'TiviMate or IPTV Smarters Pro via Downloader',
    steps: [
      'On Amazon Firestick, go to Settings > My Fire TV > Developer Options and allow Apps from Unknown Sources if installing TiviMate or Smarters directly.',
      'Install Downloader from the Amazon Appstore and fetch TiviMate or IPTV Smarters Pro.',
      'Select Add Playlist > Xtream Codes and enter the Server URL, Username, and Password issued after activation.',
      'Enable automatic EPG update on launch inside TiviMate settings for accurate channel schedules.',
    ],
  },
  android: {
    label: 'Android',
    apps: 'TiviMate (Android TV), XCIPTV, or IPTV Smarters Pro',
    steps: [
      'Install XCIPTV or IPTV Smarters Pro from Google Play on your Android phone or Android TV box.',
      'Launch the app and select the Xtream Codes API login option.',
      'Paste the Server URL, Username, and Password received after payment confirmation.',
      'Set hardware decoder if streaming 4K channels on mobile Wi-Fi or fiber.',
    ],
  },
  ios: {
    label: 'iOS',
    apps: 'GSE Smart IPTV, Smarters Player Lite, or UHF (iPhone / iPad / Apple TV)',
    steps: [
      'Install Smarters Player Lite or GSE Smart IPTV from the Apple App Store.',
      'Open the app, accept the EULA, and choose "Add User" with Xtream Codes API.',
      'Enter the Server URL, Username, and Password from your Client Portal under IPTV Pass.',
      'Allow local network access if prompted so AirPlay and playlist loading work smoothly.',
    ],
  },
  desktop: {
    label: 'Desktop',
    apps: 'VLC Media Player, SFVIP Player (Windows), or IINA (macOS)',
    steps: [
      'Download VLC Media Player (Windows/macOS/Linux) or SFVIP Player on Windows.',
      'In VLC, press Ctrl+N (Windows) or Cmd+N (Mac) to open a Network Stream, or import the M3U playlist link directly.',
      'For Xtream Codes EPG support on Windows, use SFVIP Player and paste your Server URL, Username, and Password.',
      'Use an Ethernet connection or 5 GHz Wi-Fi for buffer-free HD playback.',
    ],
  },
};

const IPTV_FAQS = [
  {
    q: 'Where are IPTV orders paid and activated?',
    a: 'All M R S IPTV VIP Pass orders and activations take place directly on https://shahin-iptv.ai.studio/. Selecting any plan button below opens that plan directly on the IPTV portal.',
  },
  {
    q: 'Which devices and player apps are supported?',
    a: 'You receive standard Xtream Codes API credentials and an M3U playlist URL compatible with TiviMate, IPTV Smarters Pro, XCIPTV, GSE Smart IPTV, SmartOne, and VLC across Smart TV, Firestick, Android, iOS, Windows, and macOS.',
  },
  {
    q: 'Can I switch devices later?',
    a: 'Yes. Because credentials use standard Xtream Codes or M3U format, you can sign in on another compatible device anytime within your subscription window.',
  },
  {
    q: 'What if I experience buffering or ISP throttling?',
    a: 'Our setup guide and 24/7 troubleshooting assistant help match player buffer settings, hardware decoding, or DNS configuration. Direct WhatsApp support is also available for live AnyDesk setup help.',
  },
  {
    q: 'How do activation codes work in the Client Portal?',
    a: 'If you receive an M R S activation code matching your paid duration (1, 2, 6, or 12 months), sign in to the Client Portal under the IPTV Pass tab to redeem it once.',
  },
];

export const IPTVPage: React.FC = () => {
  const { settings, currency, t } = useApp();
  const [activeTab, setActiveTab] = useState<DeviceTabId>('smart-tv');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const rate = settings.exchangeRate || 100;
  const prices = settings.iptvPlanPrices || { '1-month': 12, '2-month': 22, '6-month': 55, '12-month': 99 };

  const plans = [
    {
      id: '1-month',
      duration: '1 Month VIP Pass',
      usd: prices['1-month'],
      bdt: Math.round(prices['1-month'] * rate),
      bestValue: false,
      description: 'Short-term pass suited for checking ISP routing & player setup on your primary screen.',
    },
    {
      id: '2-month',
      duration: '2 Months VIP Pass',
      usd: prices['2-month'],
      bdt: Math.round(prices['2-month'] * rate),
      bestValue: false,
      description: 'Two-month access period with setup support across compatible players.',
    },
    {
      id: '6-month',
      duration: '6 Months VIP Pass',
      usd: prices['6-month'],
      bdt: Math.round(prices['6-month'] * rate),
      bestValue: false,
      description: 'Half-year continuity option with device migration guidance included.',
    },
    {
      id: '12-month',
      duration: '12 Months VIP Pass',
      usd: prices['12-month'],
      bdt: Math.round(prices['12-month'] * rate),
      bestValue: true,
      description: 'Full annual access period with single-invoice billing and maximum savings.',
    },
  ];

  const activeGuide = DEVICE_GUIDES[activeTab];

  return (
    <div className="min-h-screen py-12 md:py-16">
      <div className="mrs-container space-y-16">
        {/* Short Hero */}
        <section className="text-center space-y-5 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[10px] border border-[#15803D]/30 dark:border-[#34D399]/30 bg-[#15803D]/10 dark:bg-[#34D399]/10 text-[#15803D] dark:text-[#34D399] text-sm font-semibold">
            <Tv className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>M R S IPTV VIP Pass &amp; Setup Support</span>
          </div>

          <h1 className="font-heading font-bold text-3xl sm:text-5xl tracking-tight text-[var(--color-ink)]">
            Flexible Multi-Device IPTV Plans &amp; Player Support
          </h1>

          <p className="text-base text-[var(--color-ink-2)] leading-relaxed">
            Structured 1, 2, 6, and 12 month IPTV VIP Pass options compatible with TiviMate, IPTV Smarters Pro, XCIPTV, GSE Smart IPTV, and VLC across Smart TVs, Firestick, Android, iOS, and desktop computers.
          </p>

          <p className="text-xs text-[var(--color-ink-2)]">
            Plans &amp; pricing verified:{' '}
            <time dateTime={CATALOG_LAST_UPDATED_ISO} className="font-medium text-[var(--color-ink)]">
              {CATALOG_LAST_UPDATED_DISPLAY}
            </time>
          </p>

          {/* Fulfillment Notice */}
          <div className="mrs-card p-4 border border-[#15803D]/30 dark:border-[#34D399]/30 bg-[#15803D]/5 dark:bg-[#34D399]/10 text-sm flex items-start sm:items-center justify-center gap-2.5 text-left sm:text-center text-[var(--color-ink)]">
            <ShieldCheck className="w-5 h-5 shrink-0 text-[#15803D] dark:text-[#34D399] mt-0.5 sm:mt-0" aria-hidden="true" />
            <span>
              IPTV orders are completed exclusively on{' '}
              <strong className="font-semibold">https://shahin-iptv.ai.studio/</strong>. Payment and activation take place directly on the IPTV portal.
            </span>
          </div>
        </section>

        {/* 4 Plan Cards (1/2/4 columns, 12-month marked "Best value") */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {plans.map((p) => {
            const primaryPrice =
              currency === 'BDT' ? `${p.bdt.toLocaleString()} TK` : `$${p.usd}`;
            const secondaryPrice =
              currency === 'BDT' ? `$${p.usd} USD` : `~${p.bdt.toLocaleString()} TK`;

            return (
              <div
                key={p.id}
                className={`mrs-card p-6 relative flex flex-col justify-between transition-colors ${
                  p.bestValue
                    ? 'border-[#0E7C86] dark:border-[#2CC4CF] ring-1 ring-[#0E7C86]/30 dark:ring-[#2CC4CF]/30'
                    : 'border-[var(--color-line)]'
                }`}
              >
                {p.bestValue && (
                  <div className="absolute -top-3.5 left-6 px-3 py-1 rounded-[10px] bg-[#F5A524] text-[#0F172A] font-heading font-bold text-xs flex items-center gap-1.5 shadow-sm">
                    <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Best value</span>
                  </div>
                )}

                <div className="space-y-4">
                  <div className="pt-1">
                    <h2 className="font-heading font-bold text-lg text-[var(--color-ink)]">
                      {p.duration}
                    </h2>
                    <div className="mt-2">
                      <div className="text-3xl font-bold text-[var(--color-ink)] tabular-nums whitespace-nowrap">
                        {primaryPrice}
                      </div>
                      <div className="text-xs text-[var(--color-ink-2)] tabular-nums whitespace-nowrap mt-0.5">
                        {secondaryPrice} · one-time pass
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-[var(--color-ink-2)] leading-relaxed">
                    {p.description}
                  </p>

                  <ul className="space-y-2.5 text-sm text-[var(--color-ink)] pt-2 border-t border-[var(--color-line)]">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>Xtream Codes &amp; M3U Playlist</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>Electronic Program Guide (EPG)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>Smart TV, Firestick, iOS &amp; Android</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>Portal Credential Delivery</span>
                    </li>
                  </ul>
                </div>

                <a
                  href={`https://shahin-iptv.ai.studio/?plan=${p.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mrs-btn mt-6 w-full px-4 font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
                    p.bestValue
                      ? 'bg-[#0E7C86] dark:bg-[#2CC4CF] hover:bg-[#0B656D] dark:hover:bg-[#38D2DD] text-white dark:text-[#0A0F1A]'
                      : 'bg-[var(--color-surface-2)] hover:bg-[#0E7C86] hover:text-white dark:hover:bg-[#2CC4CF] dark:hover:text-[#0A0F1A] text-[var(--color-ink)] border border-[var(--color-line)]'
                  }`}
                >
                  <span>Activate on IPTV Portal</span>
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
            );
          })}
        </section>

        {/* Device Setup Section as Tabs */}
        <section className="mrs-card p-6 sm:p-8 space-y-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="font-heading font-bold text-2xl text-[var(--color-ink)]">
              Device Setup Guide
            </h2>
            <p className="text-sm text-[var(--color-ink-2)]">
              Select your streaming platform to view recommended players and setup steps.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="IPTV device setup platforms"
            className="flex items-center gap-2 overflow-x-auto pb-1"
          >
            {(Object.keys(DEVICE_GUIDES) as DeviceTabId[]).map((tabId) => {
              const isSelected = activeTab === tabId;
              const Icon =
                tabId === 'smart-tv'
                  ? Tv
                  : tabId === 'firestick'
                  ? Flame
                  : tabId === 'desktop'
                  ? Monitor
                  : Smartphone;

              return (
                <button
                  key={tabId}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tabId)}
                  className={`min-h-[44px] px-4 py-2 rounded-[12px] border text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] border-transparent'
                      : 'bg-[var(--color-surface-2)] border-[var(--color-line)] text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{DEVICE_GUIDES[tabId].label}</span>
                </button>
              );
            })}
          </div>

          <div
            role="tabpanel"
            aria-label={`${activeGuide.label} setup instructions`}
            className="p-5 sm:p-6 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface-2)] space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--color-line)]">
              <h3 className="font-heading font-bold text-lg text-[var(--color-ink)]">
                {activeGuide.label} Setup Steps
              </h3>
              <span className="text-xs font-medium text-[#0E7C86] dark:text-[#2CC4CF]">
                Recommended: {activeGuide.apps}
              </span>
            </div>

            <ol className="space-y-3">
              {activeGuide.steps.map((stepText, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm text-[var(--color-ink)] leading-relaxed">
                  <span className="w-7 h-7 rounded-full bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] font-semibold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{stepText}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Plan Comparison Table */}
        <section className="mrs-card p-6 sm:p-8 space-y-4">
          <h2 className="font-heading font-bold text-xl text-[var(--color-ink)]">
            Plan Comparison Overview
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-[var(--color-line)] text-xs text-[var(--color-ink-2)]">
                  <th className="py-3 pr-4 font-semibold">Duration</th>
                  <th className="py-3 pr-4 font-semibold">USD Price</th>
                  <th className="py-3 pr-4 font-semibold">BDT Equivalent</th>
                  <th className="py-3 pr-4 font-semibold">Best For</th>
                  <th className="py-3 font-semibold">Billing Policy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-line)] tabular-nums">
                {plans.map((p) => (
                  <tr key={`row-${p.id}`}>
                    <td className="py-3.5 pr-4 font-semibold text-[var(--color-ink)]">
                      {p.duration}
                    </td>
                    <td className="py-3.5 pr-4 font-semibold text-[#0E7C86] dark:text-[#2CC4CF] whitespace-nowrap">
                      ${p.usd} USD
                    </td>
                    <td className="py-3.5 pr-4 text-[var(--color-ink)] whitespace-nowrap">
                      {p.bdt.toLocaleString()} TK
                    </td>
                    <td className="py-3.5 pr-4 text-[var(--color-ink-2)]">{p.description}</td>
                    <td className="py-3.5 text-xs font-medium text-[var(--color-ink)] whitespace-nowrap">
                      Prepaid (Mode C)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* IPTV FAQ Accordion */}
        <section className="space-y-5">
          <div className="space-y-1">
            <h2 className="font-heading font-bold text-2xl text-[var(--color-ink)]">
              IPTV Questions &amp; Answers
            </h2>
            <p className="text-sm text-[var(--color-ink-2)]">
              Common questions on device setup, player credentials, and billing.
            </p>
          </div>

          <div className="space-y-3">
            {IPTV_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="mrs-card overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full min-h-[52px] px-5 py-4 flex items-center justify-between gap-4 text-left font-heading font-semibold text-base text-[var(--color-ink)] hover:bg-[var(--color-surface-2)] transition-colors cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-[var(--color-ink-2)] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-sm text-[var(--color-ink-2)] leading-relaxed border-t border-[var(--color-line)]">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 24/7 Setup Assistant */}
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="font-heading font-bold text-2xl text-[var(--color-ink)]">
              Setup &amp; Connection Troubleshooting
            </h2>
            <p className="text-sm text-[var(--color-ink-2)]">
              Ask any device-specific setup or stream question to receive verified step-by-step guidance.
            </p>
          </div>
          <IptvSupportAssistant />
        </section>

        {/* Support Strip */}
        <section className="mrs-card p-6 border border-[#0E7C86]/30 dark:border-[#2CC4CF]/30 bg-[#0E7C86]/5 dark:bg-[#2CC4CF]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-[12px] bg-[#0E7C86]/15 dark:bg-[#2CC4CF]/15 text-[#0E7C86] dark:text-[#2CC4CF] flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-base text-[var(--color-ink)]">
                Need Live Setup Assistance?
              </h3>
              <p className="text-sm text-[var(--color-ink-2)]">
                Our operations desk assists via WhatsApp and guided remote sessions (Direct Owner Support).
              </p>
            </div>
          </div>

          <a
            href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}`}
            target="_blank"
            rel="noreferrer"
            className="mrs-btn-primary px-6 text-sm flex items-center justify-center shrink-0"
          >
            Message on WhatsApp
          </a>
        </section>
      </div>
    </div>
  );
};
