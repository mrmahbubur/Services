import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import { CamelliaAvatar } from '../services/camelliaService';
import { CATALOG_LAST_UPDATED_ISO, CATALOG_LAST_UPDATED_DISPLAY } from '../data/siteMetadata';

interface FAQItem {
  question: string;
  answer: string;
  category: 'General' | 'Payments' | 'Client ID & Portal' | 'IPTV & Tech';
}

const FAQ_DATA: FAQItem[] = [
  {
    category: 'Client ID & Portal',
    question: 'How do I obtain a Client ID and PIN to access the portal?',
    answer: 'There is no public open registration. When you submit your first order or quote request, our system server-side generates a unique Client ID in the format MRS-YYMM-XXXX along with a one-time 6-digit access PIN. Save these credentials to log in at /portal anytime.',
  },
  {
    category: 'Client ID & Portal',
    question: 'What happens if I lose my 6-digit access PIN?',
    answer: 'Because PINs are cryptographically hashed using SHA-256 for zero-trust client isolation, plain PINs cannot be viewed by anyone. If lost, you can contact the owner desk (mr216873@gmail.com) to request an authorized PIN reset.',
  },
  {
    category: 'Payments',
    question: 'Why does bKash / Nagad state "Send Money only"?',
    answer: 'Our bKash account (01810853282) and Nagad account (01792322734) are official personal accounts. Using "Make Payment" or merchant counters will fail. You must use "Send Money" from your mobile app and enter your Order ID in the reference or note field.',
  },
  {
    category: 'Payments',
    question: 'How long does payment verification take?',
    answer: 'Payments are personally audited by the owner against incoming statement ledgers. Typical verification takes 15–45 minutes during operational hours (SLA up to 4 hours). Once verified, your order status changes to "In progress" and deliverables unlock upon final settlement.',
  },
  {
    category: 'Payments',
    question: 'How do international clients outside Bangladesh pay?',
    answer: 'For clients outside Bangladesh, quotes are in USD and we accept Binance (UID: 38927942 / ID: mrxshahn via internal Binance Pay), Payoneer (Customer ID: 108003450), and Skrill (Customer ID: 407108385). Official accounts are shown on your payment screen after quote acceptance.',
  },
  {
    category: 'IPTV & Tech',
    question: 'What devices are compatible with M R S IPTV VIP Pass?',
    answer: 'Virtually all devices: Smart TVs (Samsung, LG, Sony), Firestick, Android TV boxes, Apple TV, iPhone/iPad, Android mobile, MAG boxes, and Windows/Mac using TiviMate, IPTV Smarters, or VLC.',
  },
  {
    category: 'IPTV & Tech',
    question: 'Where do I find my IPTV M3U link and Xtream credentials after purchase?',
    answer: 'As soon as your payment is verified by the owner, your private credentials (Server URL, Username, Password, and M3U Plus URL) will appear in your Client Portal under the "IPTV Pass" tab with a secure reveal toggle.',
  },
  {
    category: 'General',
    question: 'Can I request a custom SLA or volume discount?',
    answer: 'Yes. For multi-service bundles, ongoing monthly retainers, or enterprise scopes, schedule a consultation on Calendly (calendly.com/mrxshahin) or message the owner desk directly.',
  },
];

export const FAQPage: React.FC = () => {
  const { openConcierge } = useApp();
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = ['All', 'Client ID & Portal', 'Payments', 'IPTV & Tech', 'General'];

  const filteredFaq = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FAQ_DATA.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedCategory]);

  const toggleAccordion = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <div className="mrs-container py-10 sm:py-14 space-y-8">
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Title */}
        <header className="space-y-2.5 text-center">
          <span className="text-sm font-medium text-[#0E7C86] dark:text-[#2CC4CF] block">
            Knowledge Base & Operational Answers
          </span>
          <h1 className="font-heading font-bold text-3xl sm:text-4xl tracking-tight text-[#0F172A] dark:text-[#E8EEF7]">
            Frequently Asked Questions
          </h1>
          <p className="text-base text-[#475569] dark:text-[#9AA7BD]">
            Clear answers regarding client onboarding, payment verification, and service delivery.
          </p>
          <p className="text-xs text-[#475569] dark:text-[#9AA7BD]">
            Last updated: <time dateTime={CATALOG_LAST_UPDATED_ISO}>{CATALOG_LAST_UPDATED_DISPLAY}</time>
          </p>
        </header>

        {/* Search & Category Filter */}
        <div className="space-y-3">
          <div className="relative">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#475569] dark:text-[#9AA7BD]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setOpenIndex(0);
              }}
              placeholder="Search questions (e.g. bKash, PIN, Binance, IPTV)..."
              aria-label="Search frequently asked questions"
              className="mrs-control w-full min-h-[48px] pl-10 pr-4 text-sm border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] text-[#0F172A] dark:text-[#E8EEF7]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setOpenIndex(0);
                  }}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-[10px] border text-xs font-medium transition-colors cursor-pointer ${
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
        </div>

        {/* Accordion List (Only one open at a time) */}
        {filteredFaq.length === 0 ? (
          <div className="mrs-card p-8 text-center space-y-3">
            <p className="text-base font-semibold text-[#0F172A] dark:text-[#E8EEF7]">
              No matching questions found
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              className="mrs-btn px-5 border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6] dark:bg-[#172033] text-sm font-semibold"
            >
              Show All Questions
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredFaq.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={item.question} className="mrs-card overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleAccordion(idx)}
                    className="w-full p-5 min-h-[56px] text-left flex items-center justify-between gap-4 font-heading font-semibold text-base text-[#0F172A] dark:text-[#E8EEF7] cursor-pointer"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 min-w-0">
                      <span className="self-start text-xs font-medium px-2.5 py-0.5 rounded-full bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 text-[#0E7C86] dark:text-[#2CC4CF] border border-[#0E7C86]/25 dark:border-[#2CC4CF]/25 shrink-0">
                        {item.category}
                      </span>
                      <span>{item.question}</span>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-5 h-5 text-[#0E7C86] dark:text-[#2CC4CF] shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-[#475569] dark:text-[#9AA7BD] shrink-0" aria-hidden="true" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-3 text-sm sm:text-base leading-relaxed text-[#475569] dark:text-[#9AA7BD] border-t border-[#E2E8F0] dark:border-[#1F2A3D]">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Bottom Advisor Strip (Camellia Violet) */}
        <div className="mrs-card p-6 border-[#6D4AE8]/30 dark:border-[#A78BFA]/30 bg-[#6D4AE8]/[0.06] dark:bg-[#A78BFA]/[0.08] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <CamelliaAvatar size={40} />
            <div>
              <h2 className="font-heading font-bold text-base text-[#0F172A] dark:text-[#E8EEF7]">
                Have a question not listed here?
              </h2>
              <p className="text-sm text-[#475569] dark:text-[#9AA7BD] mt-0.5">
                Ask Camellia · M R S AI Assistant for instant catalog or onboarding help.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openConcierge()}
            className="mrs-btn px-5 bg-[#6D4AE8] hover:bg-[#5B3BD4] dark:bg-[#A78BFA] dark:hover:bg-[#B8A2FC] text-white dark:text-[#0A0F1A] font-semibold text-sm flex items-center gap-2 shrink-0 w-full sm:w-auto justify-center"
          >
            <CamelliaAvatar size={18} />
            <span>Ask Camellia</span>
          </button>
        </div>
      </div>
    </div>
  );
};
