import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Globe,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  HelpCircle,
  Search,
  AlertCircle,
  RotateCcw,
  Copy,
  Check,
  Play,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CamelliaAvatar } from '../services/camelliaService';
import { SponsorSupportPanel } from '../components/SponsorSupportPanel';

type ToolId = 'ats' | 'dns' | 'proofread' | 'quiz';

const TOOL_CARDS: Array<{
  id: ToolId;
  title: string;
  description: string;
  tag: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    id: 'ats',
    title: 'ATS CV Keyword Checker',
    description: 'Compare your resume text against a real target job description and uncover missing keywords.',
    tag: 'Resume & Career',
    icon: FileText,
  },
  {
    id: 'dns',
    title: 'Domain & DNS Lookup',
    description: 'Inspect live A, MX, NS records and HTTPS reachability before migrating or mapping DNS.',
    tag: 'Web & Mail Setup',
    icon: Globe,
  },
  {
    id: 'proofread',
    title: 'Proofreading Sample',
    description: 'Polish an email, proposal, or documentation excerpt with Camellia while keeping facts intact.',
    tag: 'Technical Writing',
    icon: CheckCircle2,
  },
  {
    id: 'quiz',
    title: 'Service Matchmaker',
    description: 'Describe your goal in plain language to match directly with the right M R S catalog service.',
    tag: 'Guided Selection',
    icon: HelpCircle,
  },
];

export const FreeToolsPage: React.FC = () => {
  const { showToast } = useApp();

  const [activeTool, setActiveTool] = useState<ToolId>('ats');
  const [copiedResult, setCopiedResult] = useState(false);

  // Tool 1: ATS CV Checker State
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [atsResult, setAtsResult] = useState<any | null>(null);
  const [atsLoading, setAtsLoading] = useState(false);

  // Tool 2: Domain & DNS Checker State
  const [domainInput, setDomainInput] = useState('');
  const [dnsResult, setDnsResult] = useState<any | null>(null);
  const [dnsLoading, setDnsLoading] = useState(false);

  // Tool 3: Proofreading Sample State
  const [proofText, setProofText] = useState('');
  const [proofResult, setProofResult] = useState<any | null>(null);
  const [proofLoading, setProofLoading] = useState(false);

  // Tool 4: Service Matchmaker State
  const [goalInput, setGoalInput] = useState('');
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizResult, setQuizResult] = useState<{ serviceId: string; name: string; reason: string } | null>(null);

  const handleRunAtsCheck = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!resumeText.trim() || !jobDescription.trim()) {
      showToast('Inputs Required', 'Paste both your CV/resume text and the target job description.', 'warning');
      return;
    }
    setAtsLoading(true);
    setAtsResult(null);

    try {
      const res = await fetch('/api/tools/ats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText: resumeText.trim(), jobDescription: jobDescription.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast('ATS Check Failed', data.error || 'Server rejected ATS analysis.', 'error');
        return;
      }
      setAtsResult({
        score: data.score,
        matchedCount: data.matchedCount,
        totalJdKeywords: data.totalJdKeywords,
        matchedKeywords: data.matchedKeywords || [],
        missingKeywords: data.missingKeywords || [],
        aiAdvice: data.aiAdvice,
        targetServiceId: 'S-MRS-06',
        targetServiceName: 'Advanced ATS CV & Resume',
      });
      showToast('Audit Complete', `ATS Keyword score calculated: ${data.score}%`, 'success');
    } catch (err: any) {
      showToast('Network Error', err?.message || 'Could not reach ATS checker API.', 'error');
    } finally {
      setAtsLoading(false);
    }
  };

  const handleRunDnsCheck = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!domainInput.trim()) {
      showToast('Domain Required', 'Enter a domain name such as example.com.', 'warning');
      return;
    }
    setDnsLoading(true);
    setDnsResult(null);

    try {
      const res = await fetch('/api/tools/dns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: domainInput.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast('DNS Lookup Failed', data.error || 'Invalid domain or DNS lookup error.', 'error');
        return;
      }
      setDnsResult({
        ...data,
        targetServiceId: 'S-GRV-02',
        targetServiceName: 'Domain Mapping & Gravatar Identity Setup',
      });
      showToast('DNS Lookup Complete', `Queried live records for ${data.domain}`, data.healthy ? 'success' : 'warning');
    } catch (err: any) {
      showToast('Network Error', err?.message || 'Could not reach DNS resolver API.', 'error');
    } finally {
      setDnsLoading(false);
    }
  };

  const handleRunProofread = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!proofText.trim()) {
      showToast('Text Required', 'Paste text to proofread first.', 'warning');
      return;
    }
    setProofLoading(true);
    setProofResult(null);

    try {
      const res = await fetch('/api/tools/proofread', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: proofText.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast('Proofread Unavailable', data.error || 'Proofreading API unavailable.', 'error');
        return;
      }
      setProofResult({
        wordCount: data.wordCount,
        correctedText: data.correctedText,
        clarityNotes: data.clarityNotes || [],
        targetServiceId: 'S-MRS-02',
        targetServiceName: 'Technical Writing & Proofreading',
      });
      showToast('Proofreading Complete', 'Sample evaluated by Camellia · AI assistant.', 'success');
    } catch (err: any) {
      showToast('Network Error', err?.message || 'Could not reach proofreading API.', 'error');
    } finally {
      setProofLoading(false);
    }
  };

  const handleRunQuiz = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!goalInput.trim()) {
      showToast('Project Description Required', 'Describe what you want to accomplish.', 'warning');
      return;
    }
    setQuizLoading(true);
    setQuizResult(null);

    try {
      const res = await fetch('/api/tools/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal: goalInput.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast('Matcher Unavailable', data.error || 'Recommendation engine unavailable.', 'error');
        return;
      }
      setQuizResult({
        serviceId: data.service?.serviceId || data.service?.id || 'S-MRS-01',
        name: data.service?.name || 'M R S Service',
        reason: data.reason || data.service?.description || '',
      });
    } catch (err: any) {
      showToast('Network Error', err?.message || 'Could not reach service matcher API.', 'error');
    } finally {
      setQuizLoading(false);
    }
  };

  const handleResetActiveTool = () => {
    setCopiedResult(false);
    if (activeTool === 'ats') {
      setResumeText('');
      setJobDescription('');
      setAtsResult(null);
    } else if (activeTool === 'dns') {
      setDomainInput('');
      setDnsResult(null);
    } else if (activeTool === 'proofread') {
      setProofText('');
      setProofResult(null);
    } else {
      setGoalInput('');
      setQuizResult(null);
    }
  };

  const getCopyableResultText = (): string => {
    if (activeTool === 'ats' && atsResult) {
      return [
        `ATS Keyword Score: ${atsResult.score}/100 (${atsResult.matchedCount}/${atsResult.totalJdKeywords} terms)`,
        `Matched: ${(atsResult.matchedKeywords || []).join(', ') || 'None'}`,
        `Missing: ${(atsResult.missingKeywords || []).join(', ') || 'None'}`,
        atsResult.aiAdvice ? `\nAdvice:\n${atsResult.aiAdvice}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    }
    if (activeTool === 'dns' && dnsResult) {
      return [
        `Domain: ${dnsResult.domain}`,
        `A Records: ${(dnsResult.aRecords || []).join(', ') || 'None'}`,
        `MX Records: ${(dnsResult.mxRecords || []).map((m: any) => `${m.priority} ${m.exchange}`).join(', ') || 'None'}`,
        `HTTPS: ${dnsResult.httpsReachable ? `Reachable (HTTP ${dnsResult.httpStatus})` : 'Unreachable'}`,
        dnsResult.issues?.length ? `Issues:\n- ${dnsResult.issues.join('\n- ')}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    }
    if (activeTool === 'proofread' && proofResult) {
      return [
        proofResult.correctedText || '',
        proofResult.clarityNotes?.length ? `\nNotes:\n- ${proofResult.clarityNotes.join('\n- ')}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    }
    if (activeTool === 'quiz' && quizResult) {
      return `Recommended: ${quizResult.name} (${quizResult.serviceId})\n${quizResult.reason}`;
    }
    return '';
  };

  const handleCopyResult = async () => {
    const text = getCopyableResultText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedResult(true);
      showToast('Copied', 'Tool output copied to clipboard.', 'success');
      setTimeout(() => setCopiedResult(false), 2000);
    } catch {
      showToast('Copy Failed', 'Could not access clipboard.', 'error');
    }
  };

  const hasResult = Boolean(
    (activeTool === 'ats' && atsResult) ||
      (activeTool === 'dns' && dnsResult) ||
      (activeTool === 'proofread' && proofResult) ||
      (activeTool === 'quiz' && quizResult)
  );

  const isRunning = atsLoading || dnsLoading || proofLoading || quizLoading;

  const currentToolMeta = TOOL_CARDS.find((c) => c.id === activeTool)!;

  return (
    <div className="mrs-container py-10 sm:py-14 space-y-8">
      {/* Header */}
      <header className="space-y-3 max-w-2xl">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#6D4AE8]/25 dark:border-[#A78BFA]/30 bg-[#6D4AE8]/10 dark:bg-[#A78BFA]/10 text-[#6D4AE8] dark:text-[#A78BFA] text-xs font-medium">
          <CamelliaAvatar size={18} />
          <span>Live server utilities · No signup required</span>
        </div>
        <h1 className="font-heading font-bold text-3xl sm:text-4xl tracking-tight text-[#0F172A] dark:text-[#E8EEF7]">
          Free Tools Hub
        </h1>
        <p className="text-base text-[#475569] dark:text-[#9AA7BD]">
          Check CV keyword overlap, inspect live DNS and HTTPS records, run AI proofreading, or match your project to the right M R S service.
        </p>
      </header>

      {/* Tool Cards in a 1 / 2 / 3 Column Grid */}
      <section aria-label="Select a free tool" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {TOOL_CARDS.map((tool) => {
          const Icon = tool.icon;
          const isActive = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => {
                setActiveTool(tool.id);
                setCopiedResult(false);
              }}
              aria-pressed={isActive}
              className={`mrs-card p-5 text-left flex flex-col justify-between gap-3 transition-colors cursor-pointer ${
                isActive
                  ? 'border-[#0E7C86] dark:border-[#2CC4CF] ring-1 ring-[#0E7C86]/30 dark:ring-[#2CC4CF]/30 bg-[#0E7C86]/[0.04] dark:bg-[#2CC4CF]/[0.06]'
                  : 'hover:border-[#0E7C86]/50 dark:hover:border-[#2CC4CF]/50'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`w-10 h-10 rounded-[12px] flex items-center justify-center border ${
                      isActive
                        ? 'bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] border-transparent'
                        : 'bg-[#EEF2F6] dark:bg-[#172033] text-[#0E7C86] dark:text-[#2CC4CF] border-[#E2E8F0] dark:border-[#1F2A3D]'
                    }`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#EEF2F6] dark:bg-[#172033] text-[#475569] dark:text-[#9AA7BD] border border-[#E2E8F0] dark:border-[#1F2A3D]">
                    {tool.tag}
                  </span>
                </div>
                <h2 className="font-heading font-semibold text-base text-[#0F172A] dark:text-[#E8EEF7]">
                  {tool.title}
                </h2>
                <p className="text-sm text-[#475569] dark:text-[#9AA7BD] leading-relaxed">
                  {tool.description}
                </p>
              </div>
              <div className="text-xs font-semibold text-[#0E7C86] dark:text-[#2CC4CF] inline-flex items-center gap-1.5">
                <span>{isActive ? 'Active tool' : 'Open tool'}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
            </button>
          );
        })}
      </section>

      {/* Slim Sponsored Strip (<= 80px height, labeled Sponsored) */}
      <SponsorSupportPanel placement="free_tools" slimStrip />

      {/* Active Tool Workspace: Input Panel + Result Panel (stacked on mobile, side-by-side on desktop) */}
      <section aria-label={currentToolMeta.title} className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* LEFT: Input Panel */}
        <div className="mrs-card p-5 sm:p-6 space-y-5">
          <div className="space-y-1 border-b border-[#E2E8F0] dark:border-[#1F2A3D] pb-4">
            <span className="text-xs font-medium text-[#0E7C86] dark:text-[#2CC4CF]">Input</span>
            <h2 className="font-heading font-bold text-xl text-[#0F172A] dark:text-[#E8EEF7]">
              {currentToolMeta.title}
            </h2>
            <p className="text-sm text-[#475569] dark:text-[#9AA7BD]">{currentToolMeta.description}</p>
          </div>

          {activeTool === 'ats' && (
            <form onSubmit={handleRunAtsCheck} className="space-y-4">
              <div>
                <label htmlFor="ats-resume" className="block text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7] mb-1.5">
                  Resume / CV Text *
                </label>
                <textarea
                  id="ats-resume"
                  rows={5}
                  required
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  placeholder="Paste your plain resume text here..."
                  className="mrs-control w-full p-3.5 text-sm border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] placeholder:text-[#475569] dark:placeholder:text-[#9AA7BD]"
                />
              </div>

              <div>
                <label htmlFor="ats-jd" className="block text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7] mb-1.5">
                  Target Job Description *
                </label>
                <textarea
                  id="ats-jd"
                  rows={4}
                  required
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the job description to measure real keyword overlap..."
                  className="mrs-control w-full p-3.5 text-sm border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] placeholder:text-[#475569] dark:placeholder:text-[#9AA7BD]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={atsLoading || !resumeText.trim() || !jobDescription.trim()}
                  className="mrs-btn-primary px-5 flex-1 sm:flex-none inline-flex items-center justify-center gap-2 text-sm disabled:opacity-50"
                >
                  <Play className="w-4 h-4" aria-hidden="true" />
                  <span>{atsLoading ? 'Running...' : 'Run'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetActiveTool}
                  className="mrs-btn px-4 border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6] dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            </form>
          )}

          {activeTool === 'dns' && (
            <form onSubmit={handleRunDnsCheck} className="space-y-4">
              <div>
                <label htmlFor="dns-domain" className="block text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7] mb-1.5">
                  Domain Name *
                </label>
                <input
                  id="dns-domain"
                  type="text"
                  required
                  value={domainInput}
                  onChange={(e) => setDomainInput(e.target.value)}
                  placeholder="e.g. google.com or yourcompany.com"
                  className="mrs-control w-full min-h-[48px] px-3.5 py-2.5 text-sm font-mono border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7]"
                />
                <p className="text-xs text-[#475569] dark:text-[#9AA7BD] mt-1.5">
                  Queries live A, MX, NS, SPF/DMARC TXT records and checks HTTPS reachability from the server.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={dnsLoading || !domainInput.trim()}
                  className="mrs-btn-primary px-5 flex-1 sm:flex-none inline-flex items-center justify-center gap-2 text-sm disabled:opacity-50"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                  <span>{dnsLoading ? 'Running...' : 'Run'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetActiveTool}
                  className="mrs-btn px-4 border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6] dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            </form>
          )}

          {activeTool === 'proofread' && (
            <form onSubmit={handleRunProofread} className="space-y-4">
              <div>
                <label htmlFor="proof-text" className="block text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7] mb-1.5">
                  Draft Text to Proofread *
                </label>
                <textarea
                  id="proof-text"
                  rows={6}
                  required
                  value={proofText}
                  onChange={(e) => setProofText(e.target.value)}
                  placeholder="Paste technical writing, an email draft, or a proposal..."
                  className="mrs-control w-full p-3.5 text-sm border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={proofLoading || !proofText.trim()}
                  className="mrs-btn-primary px-5 flex-1 sm:flex-none inline-flex items-center justify-center gap-2 text-sm disabled:opacity-50"
                >
                  <Play className="w-4 h-4" aria-hidden="true" />
                  <span>{proofLoading ? 'Running...' : 'Run'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetActiveTool}
                  className="mrs-btn px-4 border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6] dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            </form>
          )}

          {activeTool === 'quiz' && (
            <form onSubmit={handleRunQuiz} className="space-y-4">
              <div className="space-y-2">
                <span className="block text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7]">
                  Quick examples
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    'I need an ATS-safe resume rewrite for senior engineering roles',
                    'I need help setting up an IPTV VIP Pass subscription',
                    'Fix Windows/Android driver errors or system performance issues',
                    'Automate spreadsheet pipelines and repetitive workflows with AI',
                  ].map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setGoalInput(preset);
                        setQuizResult(null);
                      }}
                      className={`p-3 rounded-[12px] border text-left text-xs transition-colors min-h-[44px] ${
                        goalInput === preset
                          ? 'border-[#0E7C86] dark:border-[#2CC4CF] bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 text-[#0F172A] dark:text-[#E8EEF7] font-semibold'
                          : 'border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033] text-[#475569] dark:text-[#9AA7BD] hover:text-[#0F172A] dark:hover:text-[#E8EEF7]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="quiz-goal" className="block text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7] mb-1.5">
                  Describe Your Project Goal *
                </label>
                <textarea
                  id="quiz-goal"
                  rows={4}
                  required
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  placeholder="Or describe your requirements in your own words..."
                  className="mrs-control w-full p-3.5 text-sm border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={quizLoading || !goalInput.trim()}
                  className="mrs-btn-primary px-5 flex-1 sm:flex-none inline-flex items-center justify-center gap-2 text-sm disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>{quizLoading ? 'Running...' : 'Run'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetActiveTool}
                  className="mrs-btn px-4 border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6] dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* RIGHT: Result Panel */}
        <div className="mrs-card p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#1F2A3D] pb-4">
            <div>
              <span className="text-xs font-medium text-[#0E7C86] dark:text-[#2CC4CF]">Output</span>
              <h2 className="font-heading font-bold text-xl text-[#0F172A] dark:text-[#E8EEF7]">
                Result Panel
              </h2>
            </div>
            <button
              type="button"
              onClick={handleCopyResult}
              disabled={!hasResult}
              className="mrs-btn px-4 border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6] dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-45"
            >
              {copiedResult ? (
                <Check className="w-4 h-4 text-[#15803D] dark:text-[#34D399]" aria-hidden="true" />
              ) : (
                <Copy className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{copiedResult ? 'Copied' : 'Copy result'}</span>
            </button>
          </div>

          {!hasResult && !isRunning && (
            <div className="py-12 px-4 text-center space-y-2 border border-dashed border-[#E2E8F0] dark:border-[#1F2A3D] rounded-[12px]">
              <p className="text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7]">
                Ready to evaluate your input
              </p>
              <p className="text-sm text-[#475569] dark:text-[#9AA7BD] max-w-sm mx-auto">
                Fill in the form on the left and press Run to inspect live server results here.
              </p>
            </div>
          )}

          {isRunning && (
            <div className="py-12 px-4 text-center space-y-2 border border-dashed border-[#E2E8F0] dark:border-[#1F2A3D] rounded-[12px]">
              <p className="text-sm font-semibold text-[#0E7C86] dark:text-[#2CC4CF]">
                Running live server check...
              </p>
              <p className="text-xs text-[#475569] dark:text-[#9AA7BD]">
                This usually finishes in 1–3 seconds.
              </p>
            </div>
          )}

          {/* ATS Result */}
          {activeTool === 'ats' && atsResult && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#1F2A3D]">
                <span className="text-sm text-[#475569] dark:text-[#9AA7BD]">
                  ATS Keyword Overlap ({atsResult.matchedCount}/{atsResult.totalJdKeywords} terms)
                </span>
                <span className="font-heading font-bold text-2xl text-[#0E7C86] dark:text-[#2CC4CF] tabular-nums">
                  {atsResult.score} / 100
                </span>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-[#0F172A] dark:text-[#E8EEF7] block">Matched keywords</span>
                <div className="flex flex-wrap gap-1.5">
                  {atsResult.matchedKeywords.length > 0 ? (
                    atsResult.matchedKeywords.map((k: string, i: number) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-[10px] border text-xs bg-[#15803D]/10 dark:bg-[#34D399]/10 text-[#15803D] dark:text-[#34D399] border-[#15803D]/30 dark:border-[#34D399]/30"
                      >
                        ✓ {k}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-[#475569] dark:text-[#9AA7BD]">No overlapping JD terms found.</span>
                  )}
                </div>
              </div>

              {atsResult.missingKeywords?.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-[#0F172A] dark:text-[#E8EEF7] block">Missing job description keywords</span>
                  <div className="flex flex-wrap gap-1.5">
                    {atsResult.missingKeywords.map((k: string, i: number) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-[10px] border text-xs bg-[#F5A524]/15 text-[#B45309] dark:text-[#F5B544] border-[#F5A524]/40"
                      >
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {atsResult.aiAdvice && (
                <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#1F2A3D] space-y-1">
                  <span className="text-xs font-semibold text-[#6D4AE8] dark:text-[#A78BFA] block">Camellia AI Analysis</span>
                  <p className="text-sm whitespace-pre-wrap leading-relaxed text-[#0F172A] dark:text-[#E8EEF7]">
                    {atsResult.aiAdvice}
                  </p>
                </div>
              )}

              <div className="p-4 rounded-[12px] border border-[#0E7C86]/30 dark:border-[#2CC4CF]/30 bg-[#0E7C86]/[0.06] dark:bg-[#2CC4CF]/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-[#0E7C86] dark:text-[#2CC4CF] block">Need a complete rewrite?</span>
                  <span className="font-heading font-bold text-sm text-[#0F172A] dark:text-[#E8EEF7]">
                    {atsResult.targetServiceName}
                  </span>
                </div>
                <Link
                  to={`/request/${atsResult.targetServiceId}`}
                  className="mrs-btn-primary px-4 text-sm inline-flex items-center justify-center gap-1.5 shrink-0"
                >
                  <span>Request Full Rewrite</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}

          {/* DNS Result */}
          {activeTool === 'dns' && dnsResult && (
            <div className="space-y-4">
              <div className="space-y-2.5 text-sm">
                <div className="flex flex-wrap justify-between gap-2 py-2 border-b border-[#E2E8F0] dark:border-[#1F2A3D]">
                  <span className="text-[#475569] dark:text-[#9AA7BD]">Target Host</span>
                  <span className="font-mono font-semibold break-all text-[#0F172A] dark:text-[#E8EEF7]">{dnsResult.domain}</span>
                </div>
                <div className="flex flex-wrap justify-between gap-2 py-2 border-b border-[#E2E8F0] dark:border-[#1F2A3D]">
                  <span className="text-[#475569] dark:text-[#9AA7BD]">IPv4 (A) Records</span>
                  <span className="font-mono text-[#15803D] dark:text-[#34D399] break-all">
                    {dnsResult.aRecords?.length ? dnsResult.aRecords.join(', ') : 'None found'}
                  </span>
                </div>
                <div className="flex flex-wrap justify-between gap-2 py-2 border-b border-[#E2E8F0] dark:border-[#1F2A3D]">
                  <span className="text-[#475569] dark:text-[#9AA7BD]">MX Mail Records</span>
                  <span className="font-mono text-[#0F172A] dark:text-[#E8EEF7] break-all">
                    {dnsResult.mxRecords?.length
                      ? dnsResult.mxRecords.map((m: any) => `${m.priority} ${m.exchange}`).join(', ')
                      : 'None found'}
                  </span>
                </div>
                <div className="flex flex-wrap justify-between gap-2 py-2">
                  <span className="text-[#475569] dark:text-[#9AA7BD]">HTTPS Reachable</span>
                  <span className={`font-semibold ${dnsResult.httpsReachable ? 'text-[#15803D] dark:text-[#34D399]' : 'text-[#B91C1C] dark:text-[#FB7185]'}`}>
                    {dnsResult.httpsReachable ? `Yes (HTTP ${dnsResult.httpStatus})` : 'Unreachable / Timeout'}
                  </span>
                </div>
              </div>

              {dnsResult.issues?.length > 0 && (
                <div className="p-3.5 rounded-[12px] border border-[#F5A524]/40 bg-[#F5A524]/15 space-y-1">
                  <div className="font-semibold text-sm flex items-center gap-1.5 text-[#B45309] dark:text-[#F5B544]">
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Detected configuration issues</span>
                  </div>
                  {dnsResult.issues.map((iss: string, i: number) => (
                    <p key={i} className="text-xs text-[#0F172A] dark:text-[#E8EEF7]">• {iss}</p>
                  ))}
                </div>
              )}

              <div className="p-4 rounded-[12px] border border-[#0E7C86]/30 dark:border-[#2CC4CF]/30 bg-[#0E7C86]/[0.06] dark:bg-[#2CC4CF]/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-[#0E7C86] dark:text-[#2CC4CF] block">Need DNS or domain setup?</span>
                  <span className="font-heading font-bold text-sm text-[#0F172A] dark:text-[#E8EEF7]">
                    {dnsResult.targetServiceName}
                  </span>
                </div>
                <Link
                  to={`/request/${dnsResult.targetServiceId}`}
                  className="mrs-btn-primary px-4 text-sm inline-flex items-center justify-center gap-1.5 shrink-0"
                >
                  <span>Order DNS Setup</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}

          {/* Proofread Result */}
          {activeTool === 'proofread' && proofResult && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm pb-3 border-b border-[#E2E8F0] dark:border-[#1F2A3D]">
                <span className="text-[#475569] dark:text-[#9AA7BD]">Word count evaluated</span>
                <span className="font-semibold text-[#6D4AE8] dark:text-[#A78BFA] tabular-nums">
                  {proofResult.wordCount} words
                </span>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-[#0F172A] dark:text-[#E8EEF7] block">Polished output</span>
                <div className="p-4 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033] text-sm whitespace-pre-wrap text-[#0F172A] dark:text-[#E8EEF7] leading-relaxed">
                  {proofResult.correctedText}
                </div>
              </div>

              {proofResult.clarityNotes?.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-[#0F172A] dark:text-[#E8EEF7] block">Editorial notes</span>
                  <ul className="space-y-1 text-sm text-[#475569] dark:text-[#9AA7BD]">
                    {proofResult.clarityNotes.map((s: string, i: number) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="p-4 rounded-[12px] border border-[#0E7C86]/30 dark:border-[#2CC4CF]/30 bg-[#0E7C86]/[0.06] dark:bg-[#2CC4CF]/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-[#0E7C86] dark:text-[#2CC4CF] block">Full document editing</span>
                  <span className="font-heading font-bold text-sm text-[#0F172A] dark:text-[#E8EEF7]">
                    {proofResult.targetServiceName}
                  </span>
                </div>
                <Link
                  to={`/request/${proofResult.targetServiceId}`}
                  className="mrs-btn-primary px-4 text-sm inline-flex items-center justify-center gap-1.5 shrink-0"
                >
                  <span>Book Proofreading</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}

          {/* Quiz Result */}
          {activeTool === 'quiz' && quizResult && (
            <div className="space-y-4">
              <div className="p-5 rounded-[12px] border border-[#0E7C86]/30 dark:border-[#2CC4CF]/30 bg-[#0E7C86]/[0.06] dark:bg-[#2CC4CF]/[0.08] space-y-3">
                <span className="text-xs font-semibold text-[#0E7C86] dark:text-[#2CC4CF] block">Recommended match</span>
                <h3 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7]">
                  {quizResult.name}
                </h3>
                <p className="text-sm text-[#475569] dark:text-[#9AA7BD] leading-relaxed">{quizResult.reason}</p>
                <div className="pt-2">
                  <Link
                    to={`/request/${quizResult.serviceId}`}
                    className="mrs-btn-primary px-5 text-sm inline-flex items-center gap-2"
                  >
                    <span>Start Order ({quizResult.serviceId})</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
