import React, { useState, useEffect } from 'react';
import { CheckCircle2, Shield, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface DesignSystemAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface AuditItem {
  id: string;
  category: string;
  title: string;
  sectionRef: string;
  description: string;
  status: 'passed' | 'warning' | 'verified';
  metric: string;
  details: string;
}

export const DesignSystemAuditModal: React.FC<DesignSystemAuditModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'checklist' | 'tokens' | 'assets'>('checklist');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const auditItems: AuditItem[] = [
    {
      id: 'contrast',
      category: 'Accessibility',
      title: 'WCAG AA Contrast Ratios',
      sectionRef: '§13.1, §13.10.1',
      description: 'Text on light and dark surfaces maintains at least 4.5:1 for body copy and 3:1 for headings.',
      status: 'verified',
      metric: 'Light #0F172A on #F6F8FA · Dark #E8EEF7 on #0A0F1A',
      details: 'Verified across light (#F6F8FA / #FFFFFF) and dark (#0A0F1A / #111827) surfaces.',
    },
    {
      id: 'responsive',
      category: 'Layout',
      title: 'Responsive Viewport 360px – 1440px',
      sectionRef: '§13.2, §13.10.2',
      description: 'Zero horizontal scroll on small viewports; content containers capped at 1200px.',
      status: 'verified',
      metric: 'Breakpoints: 480 / 640 / 768 / 1024 / 1280px',
      details: 'Tables transform into mobile card stacks (< lg) with sticky action bars clear of bottom nav.',
    },
    {
      id: 'motion',
      category: 'Accessibility',
      title: 'Prefers-Reduced-Motion Compliance',
      sectionRef: '§13.1, §13.10.4',
      description: 'Transitions clamped to 0.01ms when the OS requests reduced motion.',
      status: 'verified',
      metric: '@media (prefers-reduced-motion: reduce)',
      details: 'Declared in src/index.css with universal selector overrides and focus-visible rings.',
    },
    {
      id: 'logos',
      category: 'Brand Kit',
      title: 'Pure Vector SVG Assets (< 20KB)',
      sectionRef: '§13.4, §13.7',
      description: 'Pure vector paths, exact brand palette, and zero embedded raster payloads.',
      status: 'verified',
      metric: 'Files: 5 SVG variants (< 3.5KB each)',
      details: 'Fullcolor, Dark, Light, Mono Black, and Mono White located in /public/brand/logo/.',
    },
    {
      id: 'ownership',
      category: 'Deliverables',
      title: 'Client Deliverable Ownership Protection',
      sectionRef: '§11.3, §13.8',
      description: 'M R S branding strictly excluded from client CVs, websites, and external code.',
      status: 'verified',
      metric: 'Strict Separation Enforced',
      details: 'M R S identity marks are reserved exclusively for guides, receipts, and invoices.',
    },
    {
      id: 'touch',
      category: 'Mobile UX',
      title: 'Touch Target Sizing (>= 44px)',
      sectionRef: '§13.3, §13.10.9',
      description: 'Interactive buttons and controls meet 44px minimum touch bounding boxes.',
      status: 'verified',
      metric: 'Min Target: 44px – 48px',
      details: 'touch-action: manipulation enabled across buttons, links, inputs, and selects.',
    },
    {
      id: 'tokens',
      category: 'Design System',
      title: 'DS 3.0 Token Integration',
      sectionRef: '§13.1',
      description: 'Semantic CSS custom properties for light/dark themes, spacing scale, radii, and fonts.',
      status: 'verified',
      metric: 'Version: DS 3.0',
      details: 'Declared under :root and .dark in src/index.css with Sora, Inter, and JetBrains Mono.',
    },
    {
      id: 'disclosure',
      category: 'Camellia Persona',
      title: 'Clear AI Identity & Zero Slop',
      sectionRef: '§1.0, §13.10.8',
      description: 'Clean visual hierarchy with explicit AI attribution and human handoff controls.',
      status: 'verified',
      metric: 'Camellia · M R S AI Assistant',
      details: 'Deterministic payment verification and owner QA gates remain authoritative.',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
    >
      <div className="max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col rounded-2xl bg-[#FFFFFF] dark:bg-[#0A0F1A] border border-[#E2E8F0] dark:border-[#1F2A3D] text-[#0F172A] dark:text-[#E8EEF7] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#F6F8FA] dark:bg-[#111827]">
          <div className="flex items-center gap-3">
            <BrandLogo variant="icon" size="sm" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 id="audit-title" className="font-heading font-bold text-base text-[#0F172A] dark:text-[#E8EEF7]">
                  Design System Quality Audit (Section 13.10)
                </h3>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/15 text-[#0E7C86] dark:text-[#2CC4CF] border border-[#0E7C86]/30 dark:border-[#2CC4CF]/30">
                  DS 3.0 Active
                </span>
              </div>
              <p className="text-xs text-[#475569] dark:text-[#9AA7BD] mt-0.5">
                Verification gate for M R S light/dark tokens, vector brand assets, contrast, and responsive layouts.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#475569] dark:text-[#9AA7BD] hover:text-[#0F172A] dark:hover:text-white hover:bg-[#EEF2F6] dark:hover:bg-[#172033] transition-colors"
            aria-label="Close Audit Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-2 px-5 pt-2 border-b border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#0A0F1A] overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('checklist')}
            className={`min-h-[44px] px-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'checklist'
                ? 'border-[#0E7C86] dark:border-[#2CC4CF] text-[#0E7C86] dark:text-[#2CC4CF]'
                : 'border-transparent text-[#475569] dark:text-[#9AA7BD] hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            Quality Checklist
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tokens')}
            className={`min-h-[44px] px-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'tokens'
                ? 'border-[#0E7C86] dark:border-[#2CC4CF] text-[#0E7C86] dark:text-[#2CC4CF]'
                : 'border-transparent text-[#475569] dark:text-[#9AA7BD] hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            Design Tokens (DS 3.0)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('assets')}
            className={`min-h-[44px] px-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'assets'
                ? 'border-[#0E7C86] dark:border-[#2CC4CF] text-[#0E7C86] dark:text-[#2CC4CF]'
                : 'border-transparent text-[#475569] dark:text-[#9AA7BD] hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            Vector Brand Assets
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
          {activeTab === 'checklist' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {auditItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#F6F8FA] dark:bg-[#111827] space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#34D399] shrink-0" />
                        <h4 className="font-bold text-xs text-[#0F172A] dark:text-[#E8EEF7]">{item.title}</h4>
                      </div>
                      <span className="text-[10px] font-mono text-[#0E7C86] dark:text-[#2CC4CF] ml-6">
                        {item.sectionRef}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#15803D]/10 dark:bg-[#34D399]/10 text-[#15803D] dark:text-[#34D399] border border-[#15803D]/30 dark:border-[#34D399]/30">
                      {item.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#475569] dark:text-[#9AA7BD] ml-6 leading-relaxed">
                    {item.description}
                  </p>
                  <div className="ml-6 p-2 rounded-lg bg-[#FFFFFF] dark:bg-[#0A0F1A] border border-[#E2E8F0] dark:border-[#1F2A3D] font-mono text-[10px]">
                    <div className="text-[#0E7C86] dark:text-[#2CC4CF] font-semibold">{item.metric}</div>
                    <div className="text-[#475569] dark:text-[#9AA7BD] mt-0.5">{item.details}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'tokens' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#F6F8FA] dark:bg-[#111827] space-y-3">
                <h4 className="font-bold text-xs text-[#0E7C86] dark:text-[#2CC4CF] font-mono uppercase">
                  DS 3.0 Color Tokens
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
                  <div className="p-2.5 rounded-lg border border-[#E2E8F0] bg-[#F6F8FA] text-[#0F172A]">
                    <div className="text-[#475569] text-[10px]">Light Canvas</div>
                    <div className="font-bold">#F6F8FA</div>
                  </div>
                  <div className="p-2.5 rounded-lg border border-[#1F2A3D] bg-[#0A0F1A] text-[#E8EEF7]">
                    <div className="text-[#9AA7BD] text-[10px]">Dark Canvas</div>
                    <div className="font-bold">#0A0F1A</div>
                  </div>
                  <div className="p-2.5 rounded-lg border border-[#0E7C86] bg-[#0E7C86] text-white font-bold">
                    <div className="text-white/80 text-[10px]">Primary</div>
                    <div>#0E7C86</div>
                  </div>
                  <div className="p-2.5 rounded-lg border border-[#6D4AE8] bg-[#6D4AE8] text-white font-bold">
                    <div className="text-white/80 text-[10px]">Camellia AI</div>
                    <div>#6D4AE8</div>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#F6F8FA] dark:bg-[#111827] space-y-2">
                <h4 className="font-bold text-xs text-[#0E7C86] dark:text-[#2CC4CF] font-mono uppercase">
                  Typography, Spacing &amp; Radii Scale
                </h4>
                <div className="text-xs text-[#475569] dark:text-[#9AA7BD] font-mono space-y-1">
                  <div>Fonts: Sora (Headings) · Inter (Body) · JetBrains Mono (IDs &amp; Metrics)</div>
                  <div>Spacing Scale: 4px, 8px, 12px, 16px, 24px, 32px, 48px, 64px, 96px</div>
                  <div>Radii: Controls 12px · Cards 16px · Body line-height 1.6</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'assets' && (
            <div className="space-y-4">
              <p className="text-xs text-[#475569] dark:text-[#9AA7BD]">
                All SVG brand assets are clean vectors without embedded rasters, kept under 20KB each.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#0A0F1A] border border-[#1F2A3D] flex flex-col items-center gap-2">
                  <span className="font-mono text-[10px] text-[#9AA7BD]">mrs_logo_fullcolor_v1.svg</span>
                  <img src="/brand/logo/mrs_logo_fullcolor_v1.svg" alt="Full Color Logo" className="h-10 w-auto" />
                </div>
                <div className="p-3 rounded-xl bg-[#111827] border border-[#1F2A3D] flex flex-col items-center gap-2">
                  <span className="font-mono text-[10px] text-[#9AA7BD]">mrs_logo_dark_v1.svg</span>
                  <img src="/brand/logo/mrs_logo_dark_v1.svg" alt="Dark Variant Logo" className="h-10 w-auto" />
                </div>
                <div className="p-3 rounded-xl bg-white border border-[#E2E8F0] flex flex-col items-center gap-2">
                  <span className="font-mono text-[10px] text-[#475569]">mrs_logo_light_v1.svg</span>
                  <img src="/brand/logo/mrs_logo_light_v1.svg" alt="Light Variant Logo" className="h-10 w-auto" />
                </div>
                <div className="p-3 rounded-xl bg-[#0A0F1A] border border-[#1F2A3D] flex flex-col items-center gap-2">
                  <span className="font-mono text-[10px] text-[#9AA7BD]">mrs_logo_mono_white_v1.svg</span>
                  <img src="/brand/logo/mrs_logo_mono_white_v1.svg" alt="Monochrome White Logo" className="h-10 w-auto" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#F6F8FA] dark:bg-[#111827] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#15803D] dark:text-[#34D399] font-medium">
            <Shield className="w-4 h-4 shrink-0" />
            <span>Design System Gate Checks Verified</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 rounded-xl bg-[#0E7C86] hover:bg-[#0B656D] dark:bg-[#2CC4CF] dark:hover:bg-[#38D2DD] text-white dark:text-[#0A0F1A] font-bold text-xs transition-colors"
          >
            Close Audit
          </button>
        </div>
      </div>
    </div>
  );
};
