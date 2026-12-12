import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  Ban,
  CheckCircle2,
  ArrowLeft,
  AlertTriangle,
  Scale,
  FileWarning,
  Mail,
  Lock,
  List,
} from 'lucide-react';
import { CamelliaAvatar } from '../services/camelliaService';

export const ContentPolicyPage: React.FC = () => {
  const tocItems = [
    { id: 'foundations', label: '1. Core Ethical & Legal Foundations' },
    { id: 'prohibited', label: '2. Strictly Prohibited Tasks' },
    { id: 'guardrails', label: "3. Camellia's Safety Guardrails" },
    { id: 'reporting', label: '4. Questions & Reporting' },
  ];

  return (
    <div className="mrs-container py-10 sm:py-14 space-y-8">
      <header className="space-y-3 border-b border-[#E2E8F0] dark:border-[#1F2A3D] pb-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 min-h-[44px] text-sm font-medium text-[#0E7C86] dark:text-[#2CC4CF] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to M R S</span>
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-[12px] bg-[#B91C1C]/10 dark:bg-[#FB7185]/10 border border-[#B91C1C]/30 dark:border-[#FB7185]/35 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-6 h-6 text-[#B91C1C] dark:text-[#FB7185]" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-heading font-bold text-2xl sm:text-4xl tracking-tight text-[#0F172A] dark:text-[#E8EEF7]">
              Acceptable Use & Content Policy
            </h1>
            <p className="text-sm text-[#475569] dark:text-[#9AA7BD] mt-1">
              Last updated: November 2026 • Policy Version 2.1
            </p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <article className="lg:col-span-8 max-w-[720px] space-y-6">
          {/* Core Principles */}
          <section id="foundations" className="mrs-card p-6 sm:p-8 space-y-4 scroll-mt-24">
            <h2 className="font-heading font-bold text-xl flex items-center gap-2 text-[#0F172A] dark:text-[#E8EEF7]">
              <Scale className="w-5 h-5 text-[#0E7C86] dark:text-[#2CC4CF] shrink-0" aria-hidden="true" />
              <span>1. Core Ethical & Legal Foundations</span>
            </h2>
            <p className="text-base leading-relaxed text-[#475569] dark:text-[#E8EEF7]/90">
              M R S and its AI assistant, <strong>Camellia</strong>, deliver legitimate professional engineering, resume enhancement, cloud administration, automation systems, and digital consulting. We strictly prohibit any use of our technology, services, or automation pipelines for fraudulent, deceptive, harmful, or illegal activities.
            </p>
            <p className="text-base leading-relaxed text-[#475569] dark:text-[#E8EEF7]/90">
              Orders violating this policy are rejected immediately, cancelled, and any submitted fees are handled in accordance with our refund policy. Repeat or malicious violations result in permanent account suspension.
            </p>
          </section>

          {/* Prohibited Activities Grid */}
          <section id="prohibited" className="space-y-4 scroll-mt-24">
            <h2 className="font-heading font-bold text-xl flex items-center gap-2 text-[#B91C1C] dark:text-[#FB7185]">
              <Ban className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>2. Strictly Prohibited Tasks & Content</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="mrs-card p-5 space-y-2 border-[#B91C1C]/25 dark:border-[#FB7185]/30 bg-[#B91C1C]/[0.04] dark:bg-[#FB7185]/[0.06]">
                <div className="flex items-center gap-2 font-heading font-bold text-sm text-[#B91C1C] dark:text-[#FB7185]">
                  <FileWarning className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Forged Documents & Fake Credentials</span>
                </div>
                <p className="text-sm leading-relaxed text-[#475569] dark:text-[#E8EEF7]/90">
                  We never produce, alter, or forge government IDs, educational certificates, diplomas, financial statements, bank certificates, medical records, or legal contracts intended to mislead third parties.
                </p>
              </div>

              <div className="mrs-card p-5 space-y-2 border-[#B91C1C]/25 dark:border-[#FB7185]/30 bg-[#B91C1C]/[0.04] dark:bg-[#FB7185]/[0.06]">
                <div className="flex items-center gap-2 font-heading font-bold text-sm text-[#B91C1C] dark:text-[#FB7185]">
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Academic Dishonesty & Cheating</span>
                </div>
                <p className="text-sm leading-relaxed text-[#475569] dark:text-[#E8EEF7]/90">
                  We will not complete graded exams, take university tests, or generate plagiarized academic dissertations. Tutoring (S-MRS-08) is for conceptual learning and code review only.
                </p>
              </div>

              <div className="mrs-card p-5 space-y-2 border-[#B91C1C]/25 dark:border-[#FB7185]/30 bg-[#B91C1C]/[0.04] dark:bg-[#FB7185]/[0.06]">
                <div className="flex items-center gap-2 font-heading font-bold text-sm text-[#B91C1C] dark:text-[#FB7185]">
                  <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Malware, Exploits & Scraping Bypass</span>
                </div>
                <p className="text-sm leading-relaxed text-[#475569] dark:text-[#E8EEF7]/90">
                  We do not build keyloggers, botnets, credential stuffers, phishing pages, ransomware, or scripts engineered to bypass anti-scraping protections or terms of service.
                </p>
              </div>

              <div className="mrs-card p-5 space-y-2 border-[#B91C1C]/25 dark:border-[#FB7185]/30 bg-[#B91C1C]/[0.04] dark:bg-[#FB7185]/[0.06]">
                <div className="flex items-center gap-2 font-heading font-bold text-sm text-[#B91C1C] dark:text-[#FB7185]">
                  <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Impersonation & Brand Infringement</span>
                </div>
                <p className="text-sm leading-relaxed text-[#475569] dark:text-[#E8EEF7]/90">
                  We reject projects attempting to clone trademarked brands, impersonate public figures, create deceptive affiliate pages, or distribute counterfeit assets.
                </p>
              </div>

              <div className="mrs-card p-5 space-y-2 border-[#B91C1C]/25 dark:border-[#FB7185]/30 bg-[#B91C1C]/[0.04] dark:bg-[#FB7185]/[0.06]">
                <div className="flex items-center gap-2 font-heading font-bold text-sm text-[#B91C1C] dark:text-[#FB7185]">
                  <Ban className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Spam & Unsolicited Outreach</span>
                </div>
                <p className="text-sm leading-relaxed text-[#475569] dark:text-[#E8EEF7]/90">
                  Our automation workflows (S-MRS-11) may not be configured to blast non-consensual mass emails, scrape personal directories, or execute spam campaigns.
                </p>
              </div>

              <div className="mrs-card p-5 space-y-2 border-[#B91C1C]/25 dark:border-[#FB7185]/30 bg-[#B91C1C]/[0.04] dark:bg-[#FB7185]/[0.06]">
                <div className="flex items-center gap-2 font-heading font-bold text-sm text-[#B91C1C] dark:text-[#FB7185]">
                  <Scale className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>High-Risk Financial Schemes</span>
                </div>
                <p className="text-sm leading-relaxed text-[#475569] dark:text-[#E8EEF7]/90">
                  We do not build pyramid schemes, token minting scams, unregulated forex bots, or cryptocurrency bypasses in prohibited jurisdictions.
                </p>
              </div>
            </div>
          </section>

          {/* Camellia's Guardrails */}
          <section id="guardrails" className="mrs-card p-6 sm:p-8 space-y-4 scroll-mt-24">
            <div className="flex items-center gap-3">
              <CamelliaAvatar size={30} />
              <h2 className="font-heading font-bold text-xl text-[#0F172A] dark:text-[#E8EEF7]">
                3. Camellia&apos;s Safety Guardrails
              </h2>
            </div>
            <p className="text-base text-[#475569] dark:text-[#9AA7BD]">
              Camellia operates under strict safety boundaries:
            </p>
            <ul className="space-y-3 text-base text-[#0F172A] dark:text-[#E8EEF7]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#15803D] dark:text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong>Identity Integrity:</strong> Camellia always identifies herself transparently as &quot;Camellia · M R S AI Assistant&quot; and never claims to be human.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#15803D] dark:text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong>Deterministic Boundaries:</strong> Camellia cannot alter prices, grant unauthorized refunds, or mark unverified payments as verified.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#15803D] dark:text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong>Immediate Escalation:</strong> Any request flagged for potential ethical or safety violations is escalated directly to the owner desk.
                </span>
              </li>
            </ul>
          </section>

          {/* Reporting */}
          <section id="reporting" className="mrs-card p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 scroll-mt-24">
            <div className="space-y-1">
              <h2 className="font-heading font-bold text-base text-[#0F172A] dark:text-[#E8EEF7]">
                4. Questions or Reporting Violations
              </h2>
              <p className="text-sm text-[#475569] dark:text-[#9AA7BD]">
                Request a policy clarification or report misuse directly:
              </p>
            </div>
            <a
              href="mailto:mr216873@gmail.com?subject=Content%20Policy%20Inquiry"
              className="mrs-btn px-4 font-mono text-xs font-semibold border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6] dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] inline-flex items-center gap-2 shrink-0"
            >
              <Mail className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" aria-hidden="true" />
              <span>mr216873@gmail.com</span>
            </a>
          </section>
        </article>

        {/* Sticky Desktop TOC */}
        <aside className="hidden lg:block lg:col-span-4 sticky top-24">
          <nav aria-label="Table of contents" className="mrs-card p-5 space-y-3">
            <div className="font-heading font-bold text-sm text-[#0F172A] dark:text-[#E8EEF7] flex items-center gap-2 pb-2 border-b border-[#E2E8F0] dark:border-[#1F2A3D]">
              <List className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" aria-hidden="true" />
              <span>On this page</span>
            </div>
            <ul className="space-y-1.5 text-sm">
              {tocItems.map((sec) => (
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
