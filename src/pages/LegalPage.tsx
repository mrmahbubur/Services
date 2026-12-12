import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ShieldCheck, Lock, FileText, ArrowLeft, List } from 'lucide-react';

export const LegalPage: React.FC = () => {
  const { pathname } = useLocation();
  const { settings } = useApp();

  let title = 'Terms of Service';
  let subtitle = 'Operational agreements, client obligations, and service milestones.';

  if (pathname === '/privacy') {
    title = 'Privacy Policy & Zero-Trust Isolation';
    subtitle = 'Cryptographic PIN protection and strict zero-leakage client data policy.';
  } else if (pathname === '/refund') {
    title = 'Refund & Cancellation Policy';
    subtitle = 'Transparent terms regarding revision warranties and verification refunds.';
  } else if (pathname === '/acceptable-use') {
    title = 'Acceptable Use Policy';
    subtitle = 'Ethical boundaries, security rules, and prohibited automation use cases.';
  } else if (pathname === '/iptv-terms') {
    title = 'M R S IPTV Service Terms';
    subtitle = 'Subscription provisioning, device slot limits, and fair-use streaming terms.';
  } else if (pathname === '/legal') {
    title = 'Legal Center & Terms of Service';
    subtitle = 'Platform agreements, privacy guarantees, refund rules, and IPTV service terms.';
  }

  const isTermsView = pathname === '/terms' || pathname === '/legal';

  const legalNav = [
    { to: '/terms', label: 'Terms of Service' },
    { to: '/privacy', label: 'Privacy Policy' },
    { to: '/refund', label: 'Refund Policy' },
    { to: '/acceptable-use', label: 'Acceptable Use' },
    { to: '/iptv-terms', label: 'IPTV Terms' },
    { to: '/content-policy', label: 'Content Policy' },
    { to: '/disclosure', label: 'Advertising Disclosure' },
  ];

  const tocSections = isTermsView
    ? [
        { id: 'sec-1', label: '1. Scope of Engagement' },
        { id: 'sec-2', label: '2. Client ID & Access PIN' },
        { id: 'sec-3', label: '3. Remittance & Owner Verification' },
        { id: 'sec-4', label: '4. AI Assistance & Human Review' },
      ]
    : pathname === '/privacy'
    ? [
        { id: 'sec-1', label: '1. Data Minimization' },
        { id: 'sec-2', label: '2. Cryptographic Security' },
        { id: 'sec-3', label: '3. 30-Day Retention & Erasure' },
      ]
    : pathname === '/refund'
    ? [
        { id: 'sec-1', label: '1. Revision Warranty & Remediation' },
        { id: 'sec-2', label: '2. Eligible Refund Conditions' },
        { id: 'sec-3', label: '3. Completed Work & IPTV Passes' },
      ]
    : pathname === '/acceptable-use'
    ? [
        { id: 'sec-1', label: '1. Authorized Technical Engagements' },
        { id: 'sec-2', label: '2. Prohibited Submissions' },
        { id: 'sec-3', label: '3. Portal & Payment Integrity' },
      ]
    : [
        { id: 'sec-1', label: '1. Provisioning & Access Window' },
        { id: 'sec-2', label: '2. Single-Household Fairness' },
        { id: 'sec-3', label: '3. Device & Player Support' },
      ];

  return (
    <div className="mrs-container py-10 sm:py-14 space-y-8">
      <div className="space-y-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 min-h-[44px] text-sm font-medium text-[#0E7C86] dark:text-[#2CC4CF] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Return to Home</span>
        </Link>

        <header className="space-y-2 max-w-[720px]">
          <h1 className="font-heading font-bold text-3xl sm:text-4xl tracking-tight text-[#0F172A] dark:text-[#E8EEF7]">
            {title}
          </h1>
          <p className="text-base text-[#475569] dark:text-[#9AA7BD]">{subtitle}</p>
        </header>

        {/* Policy quick-switcher */}
        <nav aria-label="Legal policies" className="flex flex-wrap gap-2">
          {legalNav.map((item) => {
            const active = pathname === item.to || (pathname === '/legal' && item.to === '/terms');
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`min-h-[40px] px-3.5 py-2 rounded-[10px] text-xs font-semibold border inline-flex items-center transition-colors ${
                  active
                    ? 'bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] border-transparent'
                    : 'bg-[#FFFFFF] dark:bg-[#111827] border-[#E2E8F0] dark:border-[#1F2A3D] text-[#475569] dark:text-[#9AA7BD] hover:text-[#0F172A] dark:hover:text-[#E8EEF7]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* 720px Reading Column */}
        <article className="lg:col-span-8 max-w-[720px] mrs-card p-6 sm:p-8 space-y-6 text-base leading-relaxed text-[#475569] dark:text-[#E8EEF7]/90">
          {isTermsView && (
            <div className="space-y-6">
              <section id="sec-1" className="space-y-2 scroll-mt-24">
                <h2 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7] flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#0E7C86] dark:text-[#2CC4CF] shrink-0" aria-hidden="true" />
                  <span>1. Scope of Engagement</span>
                </h2>
                <p>
                  M R S provides technical consulting, prompt engineering, digital systems administration, and digital service passes. All projects are executed on deterministic milestones agreed upon in the client quote.
                </p>
              </section>

              <section id="sec-2" className="space-y-2 scroll-mt-24">
                <h2 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7]">
                  2. Client ID & Access PIN
                </h2>
                <p>
                  Each client receives an isolated Client ID (format <span className="font-mono">MRS-YYMM-XXXX</span>) and a one-time 6-digit access PIN. Clients are solely responsible for securing their PIN.
                </p>
              </section>

              <section id="sec-3" className="space-y-2 scroll-mt-24">
                <h2 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7]">
                  3. Remittance &amp; Owner Verification
                </h2>
                <p>
                  Payment proofs (bKash Personal Send Money, Nagad Personal Send Money, Payoneer, Skrill, or Binance Pay when enabled) submitted by clients are subject to owner verification against financial statements before final deliverable release or IPTV credentials unlock.
                </p>
              </section>

              <section id="sec-4" className="space-y-2 scroll-mt-24">
                <h2 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7]">
                  4. AI Assistance &amp; Human Review Disclosure
                </h2>
                <p>
                  Select technical workflows (such as intake triage, ATS CV structuring, and proofreading) use AI models to prepare structured drafts constrained strictly to facts you provide. Clients may opt out via the No-AI request option. Every AI-assisted deliverable is reviewed, edited, and approved by Md. Mahbubur Rahman before reaching your Client Portal.
                </p>
              </section>
            </div>
          )}

          {pathname === '/privacy' && (
            <div className="space-y-6">
              <section id="sec-1" className="space-y-2 scroll-mt-24">
                <h2 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7] flex items-center gap-2">
                  <Lock className="w-5 h-5 text-[#15803D] dark:text-[#34D399] shrink-0" aria-hidden="true" />
                  <span>1. Data Minimization</span>
                </h2>
                <p>
                  M R S collects only necessary information required to execute technical orders (name, email, phone/WhatsApp, and project files). We never sell, lease, or distribute client data to any third party.
                </p>
              </section>

              <section id="sec-2" className="space-y-2 scroll-mt-24">
                <h2 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7]">
                  2. Cryptographic Security
                </h2>
                <p>
                  Client PINs are never stored in plain text. They are hashed using cryptographic digests with server peppering before insertion into the ledger. Client portal data is isolated so no client can query or inspect another client’s projects.
                </p>
              </section>

              <section id="sec-3" className="space-y-2 scroll-mt-24">
                <h2 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7]">
                  3. 30-Day File Retention &amp; Right to Erasure
                </h2>
                <p>
                  Client uploaded attachments (including source resumes, briefs, and reference files) are stored in private order storage and automatically deleted after 30 days unless you explicitly request continued retention for an active project. You may also request immediate deletion of your files and records anytime at {settings.ownerEmail}.
                </p>
              </section>
            </div>
          )}

          {pathname === '/refund' && (
            <div className="space-y-6">
              <section id="sec-1" className="space-y-2 scroll-mt-24">
                <h2 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#0E7C86] dark:text-[#2CC4CF] shrink-0" aria-hidden="true" />
                  <span>1. Revision Warranty &amp; Scope Remediation</span>
                </h2>
                <p>
                  For technical writing, resume engineering, and digital setup services, we provide up to 2 rounds of revisions within 14 days of delivery to ensure delivered files match your written agreed brief.
                </p>
              </section>

              <section id="sec-2" className="space-y-2 scroll-mt-24">
                <h2 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7]">
                  2. Eligible Refund Conditions
                </h2>
                <p>
                  Full refunds are issued when: (a) a client cancels a prepaid order before work or live consultation begins; (b) a verified duplicate payment occurs for the same invoice; or (c) finalized deliverables demonstrably fail to satisfy the agreed written scope after the included revision rounds. Approved refunds are returned to the verified sending channel within 3–5 business days.
                </p>
              </section>

              <section id="sec-3" className="space-y-2 scroll-mt-24">
                <h2 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7]">
                  3. Non-Refundable Completed Work &amp; IPTV Passes
                </h2>
                <p>
                  Unlocked bespoke files and completed live consulting sessions are non-refundable once delivered against the approved brief. IPTV VIP passes are non-refundable once Xtream/M3U credentials are activated and delivered; new viewers are encouraged to start with the 1-month pass.
                </p>
              </section>
            </div>
          )}

          {pathname === '/acceptable-use' && (
            <div className="space-y-6">
              <section id="sec-1" className="space-y-2 scroll-mt-24">
                <h2 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#15803D] dark:text-[#34D399] shrink-0" aria-hidden="true" />
                  <span>1. Authorized Technical Engagements Only</span>
                </h2>
                <p>
                  All automation pipelines, cloud setups, code audits, and content services delivered by M R S must be used solely on domains, accounts, and systems you own or have explicit written authorization to operate.
                </p>
              </section>

              <section id="sec-2" className="space-y-2 scroll-mt-24">
                <h2 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7]">
                  2. Prohibited Submissions
                </h2>
                <p>
                  Requests involving credential theft, forged identification or academic documents, non-consensual scraping, unsolicited spam systems, or malware are rejected immediately and flagged in the security ledger.
                </p>
              </section>

              <section id="sec-3" className="space-y-2 scroll-mt-24">
                <h2 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7]">
                  3. Portal & Payment Integrity
                </h2>
                <p>
                  Submitting fabricated Transaction IDs or tampering with Client ID authentication tokens triggers automatic rate limiting and account suspension. See our full{' '}
                  <Link to="/content-policy" className="text-[#0E7C86] dark:text-[#2CC4CF] underline font-semibold">
                    Content Policy
                  </Link>
                  .
                </p>
              </section>
            </div>
          )}

          {pathname === '/iptv-terms' && (
            <div className="space-y-6">
              <section id="sec-1" className="space-y-2 scroll-mt-24">
                <h2 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#B45309] dark:text-[#F5B544] shrink-0" aria-hidden="true" />
                  <span>1. Provisioning & Access Window</span>
                </h2>
                <p>
                  M R S IPTV VIP passes (1-month, 2-month, 6-month, and 12-month) are activated after owner payment verification. Private server URL and Xtream/M3U credentials are published directly inside your isolated Client Portal.
                </p>
              </section>

              <section id="sec-2" className="space-y-2 scroll-mt-24">
                <h2 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7]">
                  2. Single-Household Connection Fairness
                </h2>
                <p>
                  Do not share your private credentials publicly or restream server feeds. Simultaneous connections beyond your pass allocation may result in automatic connection throttling or suspension.
                </p>
              </section>

              <section id="sec-3" className="space-y-2 scroll-mt-24">
                <h2 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7]">
                  3. Device & Player Support
                </h2>
                <p>
                  Supported clients include Smart TVs (IPTV Smarters / TiviMate), Android TV, FireStick, Windows, macOS, and iOS. Use the in-app Support Assistant or submit a portal ticket anytime for server routing help.
                </p>
              </section>
            </div>
          )}

          <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#1F2A3D] text-xs text-[#475569] dark:text-[#9AA7BD]">
            Last revised: November 2026 · M R S Platform Operations Desk ({settings.ownerEmail})
          </div>
        </article>

        {/* Desktop Sticky TOC */}
        <aside className="hidden lg:block lg:col-span-4 sticky top-24">
          <nav aria-label="Table of contents" className="mrs-card p-5 space-y-3">
            <div className="font-heading font-bold text-sm text-[#0F172A] dark:text-[#E8EEF7] flex items-center gap-2 pb-2 border-b border-[#E2E8F0] dark:border-[#1F2A3D]">
              <List className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" aria-hidden="true" />
              <span>On this page</span>
            </div>
            <ul className="space-y-1.5 text-sm">
              {tocSections.map((sec) => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.id}`}
                    className="block py-1.5 px-2.5 rounded-[10px] text-[#475569] dark:text-[#9AA7BD] hover:text-[#0F172A] dark:hover:text-[#E8EEF7] hover:bg-[#EEF2F6] dark:hover:bg-[#172033] transition-colors"
                  >
                    {sec.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>
      </div>
    </div>
  );
};
