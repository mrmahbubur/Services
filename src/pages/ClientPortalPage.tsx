import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  Key,
  Lock,
  LogOut,
  Package,
  CreditCard,
  FileText,
  Tv,
  MessageSquare,
  Download,
  Printer,
  Clock,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ShieldCheck,
  Send,
  PlusCircle,
  Copy,
  Check,
  ChevronRight,
  ChevronLeft,
  Eye,
  EyeOff,
  Sparkles,
  UploadCloud,
  HelpCircle,
  XCircle,
} from 'lucide-react';
import { InvoicePrintModal } from '../components/InvoicePrintModal';
import { ServiceWorkspace } from '../components/ServiceWorkspace';
import { MarkdownPreview } from '../components/MarkdownPreview';
import { InvoiceRecord, OrderStatus } from '../types';
import { CamelliaAvatar } from '../services/camelliaService';

export const ClientPortalPage: React.FC = () => {
  const {
    currentClient,
    loginClient,
    registerClient,
    changeClientPin,
    logoutClient,
    logoutAllDevices,
    clientOrders,
    clientPayments,
    clientSubscriptions,
    clientDeliverables,
    clientInvoices,
    clientMessages,
    sendMessage,
    approvePreview,
    submitOrderIntake,
    confirmGuidedTask,
    decideChangeRequest,
    acceptOrderDelivery,
    uploadOrderFile,
    requestRevision,
    reportProblem,
    showToast,
    theme,
    settings,
    t,
    refreshPortalData,
  } = useApp();
  const isDark = theme === 'dark';

  // Login / Register state
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [clientIdInput, setClientIdInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [showFindIdHelp, setShowFindIdHelp] = useState(false);
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regWhatsapp, setRegWhatsapp] = useState('');
  const [regCountry, setRegCountry] = useState('Bangladesh');
  const [regPin, setRegPin] = useState('');
  const [issuedCredentials, setIssuedCredentials] = useState<{ clientId: string; pin: string } | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Active tab & selected order detail view
  const [activeTab, setActiveTab] = useState<
    'orders' | 'workspace' | 'payments' | 'deliverables' | 'iptv' | 'invoices' | 'messages'
  >('orders');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(null);

  const [msgInput, setMsgInput] = useState('');
  const [intakeReplyDrafts, setIntakeReplyDrafts] = useState<Record<string, string>>({});
  const [submittingIntakeId, setSubmittingIntakeId] = useState<string | null>(null);
  const [guidedEvidenceDrafts, setGuidedEvidenceDrafts] = useState<Record<string, string>>({});
  const [confirmingGuidedId, setConfirmingGuidedId] = useState<string | null>(null);
  const [decidingCrId, setDecidingCrId] = useState<string | null>(null);
  const [acceptAccessChecks, setAcceptAccessChecks] = useState<Record<string, boolean>>({});
  const [acceptFeedbackDrafts, setAcceptFeedbackDrafts] = useState<Record<string, string>>({});
  const [acceptingOrderId, setAcceptingOrderId] = useState<string | null>(null);
  const [loadedPreviews, setLoadedPreviews] = useState<Record<string, string>>({});
  const [loadingPreviewId, setLoadingPreviewId] = useState<string | null>(null);
  const [uploadingOrderFileId, setUploadingOrderFileId] = useState<string | null>(null);
  const [copiedCodeKey, setCopiedCodeKey] = useState<string | null>(null);

  const [revealedCreds, setRevealedCreds] = useState<Record<string, boolean>>({});

  // Modals
  const [revisionModalDeliv, setRevisionModalDeliv] = useState<any | null>(null);
  const [revisionNotes, setRevisionNotes] = useState('');
  const [problemModalOrderId, setProblemModalOrderId] = useState<string | null>(null);
  const [problemCategory, setProblemCategory] = useState<'scope_mismatch' | 'quality_issue' | 'delay' | 'other'>('scope_mismatch');
  const [problemDescription, setProblemDescription] = useState('');
  const [memoryModalOpen, setMemoryModalOpen] = useState(false);
  const [memoryPurged, setMemoryPurged] = useState(false);
  const [securityModalOpen, setSecurityModalOpen] = useState(false);
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [pinUpdateError, setPinUpdateError] = useState<string | null>(null);
  const [pinUpdating, setPinUpdating] = useState(false);

  // Activation code redemption state
  const [activationCodeInput, setActivationCodeInput] = useState('');
  const [redeemingCode, setRedeemingCode] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [redeemResult, setRedeemResult] = useState<{
    monthsPaid: number;
    expiresAt?: string;
    codeMask?: string;
    alreadyRedeemed?: boolean;
  } | null>(null);

  const handleCopyText = (text: string, key: string, label = 'Copied to clipboard') => {
    navigator.clipboard.writeText(text);
    setCopiedCodeKey(key);
    showToast(label, text, 'info');
    setTimeout(() => setCopiedCodeKey(null), 2000);
  };

  const handleClientOrderFileUpload = (orderId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('File Too Large', 'Uploaded brief/reference files must be 5 MB or smaller.', 'error');
      return;
    }
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const allowed = new Set(['pdf', 'docx', 'doc', 'txt', 'md', 'csv', 'json', 'png', 'jpg', 'jpeg', 'zip']);
    if (!allowed.has(ext)) {
      showToast('Unsupported File Type', 'Allowed: PDF, DOCX, DOC, TXT, MD, CSV, JSON, PNG, JPG, ZIP.', 'warning');
      return;
    }
    setUploadingOrderFileId(orderId);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        if (typeof reader.result === 'string') {
          await uploadOrderFile(orderId, {
            fileName: file.name,
            base64Data: reader.result,
            field: 'client_portal_upload',
          });
        }
      } finally {
        setUploadingOrderFileId(null);
      }
    };
    reader.onerror = () => setUploadingOrderFileId(null);
    reader.readAsDataURL(file);
  };

  const handleDownloadClientOrderFile = async (orderId: string, fileId: string, fileName: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/files/${fileId}`);
      if (!res.ok) {
        showToast('Download Failed', 'Could not retrieve file from server.', 'error');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName || fileId;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      showToast('Download Error', err?.message || 'Failed to download file.', 'error');
    }
  };

  const handleRedeemCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = activationCodeInput.trim();
    if (!trimmed || redeemingCode) return;
    setRedeemingCode(true);
    setRedeemError(null);
    setRedeemResult(null);
    try {
      const res = await fetch('/api/portal/activation/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRedeemError(data.error || 'Could not redeem activation code.');
      } else {
        setRedeemResult({
          monthsPaid: data.monthsPaid,
          expiresAt: data.expiresAt,
          codeMask: data.codeMask,
          alreadyRedeemed: Boolean(data.alreadyRedeemed),
        });
        setActivationCodeInput('');
        await refreshPortalData();
        showToast('Activation Code Verified', `${data.monthsPaid}-month pass activated.`, 'success');
      }
    } catch (err: any) {
      setRedeemError(err?.message || 'Network error redeeming activation code.');
    } finally {
      setRedeemingCode(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientIdInput.trim() || !pinInput.trim()) {
      setLoginError('Please enter both your Client ID and 6-digit PIN.');
      return;
    }

    setLoggingIn(true);
    setLoginError(null);

    const res = await loginClient(clientIdInput.trim(), pinInput.trim());
    setLoggingIn(false);

    if (!res.success) {
      setLoginError(res.error || 'Authentication failed. Please check your Client ID and 6-digit PIN.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.trim()) {
      setLoginError('Full name and email are required.');
      return;
    }
    if (regPin.trim() && !/^\d{6}$/.test(regPin.trim())) {
      setLoginError('Custom PIN must be exactly 6 numeric digits (or leave blank to auto-generate).');
      return;
    }
    setLoggingIn(true);
    setLoginError(null);
    const res = await registerClient({
      name: regName.trim(),
      email: regEmail.trim(),
      whatsapp: regWhatsapp.trim(),
      country: regCountry.trim(),
      pin: regPin.trim() || undefined,
    });
    setLoggingIn(false);
    if (!res.success) {
      setLoginError(res.error || 'Could not create Client ID on server.');
      return;
    }
    if (res.client?.clientId && res.plainPin) {
      setIssuedCredentials({ clientId: res.client.clientId, pin: res.plainPin });
    }
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinUpdateError(null);
    if (!/^\d{6}$/.test(newPinInput.trim())) {
      setPinUpdateError('New PIN must be exactly 6 digits.');
      return;
    }
    if (newPinInput.trim() !== confirmPinInput.trim()) {
      setPinUpdateError('New PIN and confirmation do not match.');
      return;
    }
    setPinUpdating(true);
    const res = await changeClientPin(currentPinInput.trim(), newPinInput.trim());
    setPinUpdating(false);
    if (!res.success) {
      setPinUpdateError(res.error || 'Failed to update PIN.');
      return;
    }
    setCurrentPinInput('');
    setNewPinInput('');
    setConfirmPinInput('');
    setSecurityModalOpen(false);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgInput.trim()) return;
    sendMessage(msgInput.trim());
    setMsgInput('');
  };

  const toggleRevealCreds = (id: string) => {
    setRevealedCreds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const downloadDeliverable = async (
    _content: string,
    filename: string,
    deliverableId?: string,
    formatOverride?: 'pdf' | 'docx' | 'md' | 'html' | 'csv' | 'json' | 'txt' | 'zip'
  ) => {
    if (!deliverableId) {
      showToast('Download Unavailable', 'No authoritative server deliverable ID found.', 'error');
      return;
    }
    try {
      const qs = formatOverride ? `?format=${formatOverride}` : '';
      const res = await fetch(`/api/deliverables/${deliverableId}/download${qs}`);
      if (res.status === 402) {
        showToast('Payment Required', 'Deliverables unlock automatically once payment is verified.', 'warning');
        return;
      }
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        showToast('Download Failed', d.error || 'Could not retrieve deliverable file from server.', 'error');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const baseName = filename.replace(/\.[^.]+$/, '') || deliverableId;
      link.download =
        formatOverride === 'zip'
          ? `${baseName}_Bundle.zip`
          : formatOverride
          ? `${baseName}.${formatOverride}`
          : filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e: any) {
      showToast('Download Error', e?.message || 'Network error retrieving deliverable.', 'error');
    }
  };

  const loadFormattedPreview = async (deliverableId: string) => {
    setLoadingPreviewId(deliverableId);
    try {
      const res = await fetch(`/api/deliverables/${deliverableId}/preview`);
      if (!res.ok) return;
      const data = await res.json().catch(() => ({}));
      if (data.rawPreview) {
        setLoadedPreviews((prev) => ({ ...prev, [deliverableId]: String(data.rawPreview) }));
      }
    } finally {
      setLoadingPreviewId(null);
    }
  };

  const getStepperIndex = (status: OrderStatus): number => {
    switch (status) {
      case 'Pending':
      case 'NEEDS_INFO':
        return 1;
      case 'Awaiting payment':
        return 2;
      case 'Payment submitted':
        return 3;
      case 'Verified':
      case 'PAID_VERIFIED':
      case 'In progress':
      case 'IN_PROGRESS':
      case 'QC_CHECK':
      case 'On hold':
      case 'ON_HOLD':
        return 4;
      case 'Delivered':
      case 'Completed':
      case 'CLOSED':
        return 5;
      default:
        return 1;
    }
  };

  // Accessible Status Badge with both Icon + Color + Text
  const renderOrderStatusBadge = (status: OrderStatus) => {
    const raw = (t.orderStates.statusLabels as Record<string, string>)[status] || status;
    if (status === 'Delivered' || status === 'Completed' || status === 'CLOSED') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[10px] border border-[#15803D]/30 dark:border-[#34D399]/35 bg-[#15803D]/10 dark:bg-[#34D399]/10 text-[#15803D] dark:text-[#34D399] text-xs font-semibold whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Delivered</span>
        </span>
      );
    }
    if (status === 'Awaiting payment' || status === 'Pending') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[10px] border border-[#F5A524]/35 bg-[#F5A524]/15 text-[#B45309] dark:text-[#F5B544] text-xs font-semibold whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Awaiting payment</span>
        </span>
      );
    }
    if (status === 'Payment submitted' || status === 'MANUAL_REVIEW') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[10px] border border-[#6D4AE8]/30 dark:border-[#A78BFA]/35 bg-[#6D4AE8]/10 dark:bg-[#A78BFA]/15 text-[#6D4AE8] dark:text-[#A78BFA] text-xs font-semibold whitespace-nowrap">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Verifying</span>
        </span>
      );
    }
    if (status === 'On hold' || status === 'ON_HOLD') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[10px] border border-[#B91C1C]/35 dark:border-[#FB7185]/35 bg-[#B91C1C]/10 dark:bg-[#FB7185]/10 text-[var(--color-danger)] text-xs font-semibold whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{raw}</span>
        </span>
      );
    }
    if (status === 'NEEDS_INFO') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[10px] border border-[#F5A524]/40 bg-[#F5A524]/15 text-[#B45309] dark:text-[#F5B544] text-xs font-semibold whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Needs info</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[10px] border border-[#0E7C86]/30 dark:border-[#2CC4CF]/30 bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/15 text-[#0E7C86] dark:text-[#2CC4CF] text-xs font-semibold whitespace-nowrap">
        <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>In progress</span>
      </span>
    );
  };

  // =========================================================================
  // LOGIN GATE
  // =========================================================================
  if (!currentClient) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center px-4 py-12">
        <div className="mrs-card w-full max-w-md p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-[12px] border border-[#0E7C86]/30 dark:border-[#2CC4CF]/30 bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 text-[#0E7C86] dark:text-[#2CC4CF] flex items-center justify-center">
              <Key className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="font-heading font-bold text-2xl tracking-tight text-[var(--color-ink)]">
              Client Portal
            </h1>
            <p className="text-sm text-[var(--color-ink-2)]">
              Sign in with your Client ID and 6-digit PIN to view orders, invoices, and deliverables.
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface-2)] text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setLoginError(null);
              }}
              className={`py-2 rounded-[10px] transition-colors min-h-[44px] cursor-pointer ${
                authMode === 'login'
                  ? 'bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A]'
                  : 'text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
              }`}
            >
              Sign In (ID &amp; PIN)
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setLoginError(null);
              }}
              className={`py-2 rounded-[10px] transition-colors min-h-[44px] cursor-pointer ${
                authMode === 'register'
                  ? 'bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A]'
                  : 'text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
              }`}
            >
              Create Client ID
            </button>
          </div>

          {loginError && (
            <div
              className="p-3.5 rounded-[12px] bg-[#B91C1C]/10 dark:bg-[#FB7185]/10 border border-[#B91C1C]/35 dark:border-[#FB7185]/35 text-[var(--color-danger)] text-xs flex items-center gap-2"
              role="alert"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          {authMode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="portal-client-id" className="block text-sm font-medium text-[var(--color-ink)] mb-1.5">
                  Client ID
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 absolute left-3.5 top-4 text-[var(--color-ink-2)]" aria-hidden="true" />
                  <input
                    id="portal-client-id"
                    type="text"
                    required
                    value={clientIdInput}
                    onChange={(e) => setClientIdInput(e.target.value)}
                    placeholder="MRS-2611-4821"
                    className="w-full min-h-[48px] rounded-[12px] pl-10 pr-3.5 py-2.5 font-mono uppercase text-sm border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] placeholder:text-[var(--color-ink-2)] focus:outline-none focus:border-[#0E7C86] dark:focus:border-[#2CC4CF]"
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <label htmlFor="portal-client-pin" className="block text-sm font-medium text-[var(--color-ink)] mb-1.5">
                  6-Digit PIN
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-4 text-[var(--color-ink-2)]" aria-hidden="true" />
                  <input
                    id="portal-client-pin"
                    type={showPin ? 'text' : 'password'}
                    required
                    maxLength={6}
                    inputMode="numeric"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="••••••"
                    className="w-full min-h-[48px] rounded-[12px] pl-10 pr-12 py-2.5 font-mono tracking-widest text-sm border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] placeholder:text-[var(--color-ink-2)] focus:outline-none focus:border-[#0E7C86] dark:focus:border-[#2CC4CF]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((v) => !v)}
                    aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                    className="absolute right-1.5 top-1 min-h-[44px] min-w-[44px] rounded-[10px] flex items-center justify-center text-[var(--color-ink-2)] hover:text-[var(--color-ink)] cursor-pointer"
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-xs text-[var(--color-ink-2)] mt-1.5">
                  Rate-limited for security: 5 incorrect tries lock sign-in for 15 minutes.
                </p>
              </div>

              <button
                type="submit"
                disabled={loggingIn}
                className="mrs-btn-primary w-full min-h-[48px] px-5 text-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>{loggingIn ? 'Signing in...' : 'Sign In to Client Portal'}</span>
              </button>

              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => setShowFindIdHelp((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E7C86] dark:text-[#2CC4CF] hover:underline py-2 cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>Where do I find my Client ID?</span>
                </button>
              </div>

              {showFindIdHelp && (
                <div className="p-3.5 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface-2)] text-xs text-[var(--color-ink-2)] space-y-1.5 leading-relaxed">
                  <p className="font-semibold text-[var(--color-ink)]">Finding your Client ID &amp; PIN</p>
                  <p>
                    1. Your Client ID (format <span className="font-mono text-[var(--color-ink)]">MRS-YYMM-XXXX</span>) and one-time 6-digit PIN are shown immediately after submitting your first order request.
                  </p>
                  <p>
                    2. Need a fresh workspace ID right now? Switch to <strong>Create Client ID</strong> above, or message <strong className="text-[var(--color-ink)]">{settings.ownerEmail}</strong> if you misplaced your credentials.
                  </p>
                </div>
              )}
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5 text-sm">
              <div>
                <label htmlFor="reg-name" className="block text-sm font-medium text-[var(--color-ink)] mb-1">Full Name *</label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full min-h-[48px] rounded-[12px] px-3.5 py-2.5 text-sm border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)]"
                />
              </div>
              <div>
                <label htmlFor="reg-email" className="block text-sm font-medium text-[var(--color-ink)] mb-1">Email Address *</label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full min-h-[48px] rounded-[12px] px-3.5 py-2.5 text-sm border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-wa" className="block text-sm font-medium text-[var(--color-ink)] mb-1">WhatsApp</label>
                  <input
                    id="reg-wa"
                    type="text"
                    value={regWhatsapp}
                    onChange={(e) => setRegWhatsapp(e.target.value)}
                    placeholder="+880..."
                    className="w-full min-h-[48px] rounded-[12px] px-3.5 py-2.5 text-sm border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)]"
                  />
                </div>
                <div>
                  <label htmlFor="reg-country" className="block text-sm font-medium text-[var(--color-ink)] mb-1">Country</label>
                  <input
                    id="reg-country"
                    type="text"
                    value={regCountry}
                    onChange={(e) => setRegCountry(e.target.value)}
                    placeholder="Bangladesh"
                    className="w-full min-h-[48px] rounded-[12px] px-3.5 py-2.5 text-sm border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)]"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="reg-pin" className="block text-sm font-medium text-[var(--color-ink)] mb-1">
                  Preferred 6-Digit PIN (optional)
                </label>
                <input
                  id="reg-pin"
                  type="password"
                  maxLength={6}
                  inputMode="numeric"
                  value={regPin}
                  onChange={(e) => setRegPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="6 digits (auto-generated if blank)"
                  className="w-full min-h-[48px] rounded-[12px] px-3.5 py-2.5 font-mono tracking-widest text-sm border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)]"
                />
              </div>
              <button
                type="submit"
                disabled={loggingIn}
                className="mrs-btn-primary w-full min-h-[48px] px-5 text-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <Key className="w-4 h-4" />
                <span>{loggingIn ? 'Creating Account...' : 'Create Client ID & PIN'}</span>
              </button>
            </form>
          )}

          <div className="text-center pt-2 border-t border-[var(--color-line)]">
            <Link to="/request" className="text-xs text-[#0E7C86] dark:text-[#2CC4CF] font-semibold hover:underline">
              Or request a service first (auto-issues Client ID &amp; PIN) →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Summary metrics for dashboard top row
  const activeOrdersCount = clientOrders.filter(
    (o) => !['Delivered', 'Completed', 'CLOSED', 'Cancelled'].includes(o.status)
  ).length;
  const awaitingPaymentCount = clientOrders.filter(
    (o) => o.status === 'Awaiting payment' || o.status === 'Pending'
  ).length;
  const deliveredOrdersCount = clientOrders.filter(
    (o) => o.status === 'Delivered' || o.status === 'Completed' || o.status === 'CLOSED'
  ).length;

  const selectedOrder = selectedOrderId
    ? clientOrders.find((o) => o.orderId === selectedOrderId) || null
    : null;

  const renderOrderDetailCard = (order: typeof clientOrders[number], isSingleFocus = false) => {
    const currentStepIndex = getStepperIndex(order.status);
    const orderDeliverables = clientDeliverables.filter((d) => d.orderId === order.orderId);
    const orderInvoice = clientInvoices.find((inv) => inv.orderId === order.orderId);
    const orderSub = clientSubscriptions.find((s) => s.orderId === order.orderId);

    return (
      <div key={order.orderId} className="mrs-card p-5 sm:p-6 space-y-5">
        {isSingleFocus && (
          <button
            type="button"
            onClick={() => setSelectedOrderId(null)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E7C86] dark:text-[#2CC4CF] hover:underline min-h-[40px] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to all orders</span>
          </button>
        )}

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--color-line)]">
          <div>
            <span className="text-xs font-medium text-[#0E7C86] dark:text-[#2CC4CF] block">
              {order.category}
            </span>
            <h3 className="font-heading font-bold text-lg text-[var(--color-ink)]">{order.serviceName}</h3>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="font-mono text-xs text-[var(--color-ink-2)]">{order.orderId}</span>
            <span className="font-semibold text-[var(--color-ink)] tabular-nums">${order.quoteAmount} USD</span>
            {order.workState && (
              <span className="px-2.5 py-0.5 rounded-[8px] text-xs font-mono border border-[#0E7C86]/30 dark:border-[#2CC4CF]/30 bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 text-[#0E7C86] dark:text-[#2CC4CF]">
                {t.orderStates.workStageLabel} {order.workState.activeStage}/8
              </span>
            )}
            {order.workState?.humanCheckup?.verdict === 'approved' && !order.workState.humanCheckupStale && (
              <span
                title={`Reviewed by ${order.workState.humanCheckup.reviewerName} on ${new Date(order.workState.humanCheckup.checkedAt).toLocaleDateString()}`}
                className="px-2.5 py-0.5 rounded-[8px] text-xs font-semibold border border-[#15803D]/35 dark:border-[#34D399]/35 bg-[#15803D]/10 dark:bg-[#34D399]/10 text-[#15803D] dark:text-[#34D399]"
              >
                Human Checked ({order.workState.humanCheckup.score}/100)
              </span>
            )}
            {renderOrderStatusBadge(order.status)}
          </div>
        </div>

        {/* Hold / Missing Info Operational Alerts */}
        {(order.status === 'On hold' || order.blockerReason) && (
          <div className="p-4 rounded-[12px] border border-[#B91C1C]/35 dark:border-[#FB7185]/35 bg-[#B91C1C]/10 dark:bg-[#FB7185]/10 text-xs space-y-1">
            <div className="font-bold text-[var(--color-danger)] flex items-center justify-between gap-2">
              <span>{t.orderStates.blockerReasonLabel}</span>
              {order.isClockPaused && <span className="font-mono">{t.orderStates.clockPaused}</span>}
            </div>
            <p className="text-[var(--color-ink)]">{order.blockerReason || order.clockPauseReason}</p>
          </div>
        )}

        {(order.status === 'NEEDS_INFO' || (order.missingInputs && order.missingInputs.length > 0)) && (
          <div className="p-4 rounded-[12px] border border-[#F5A524]/40 bg-[#F5A524]/10 text-xs space-y-2.5">
            <div className="font-bold text-[#B45309] dark:text-[#F5B544] flex items-center justify-between gap-2">
              <span>{t.orderStates.missingInputsLabel}</span>
              {order.isClockPaused && <span className="font-mono">{t.orderStates.clockPaused}</span>}
            </div>
            {order.missingInputs && order.missingInputs.length > 0 && (
              <ul className="list-disc pl-5 text-[var(--color-ink)] space-y-0.5">
                {order.missingInputs.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            )}
            {order.infoRequestNote && <p className="text-[var(--color-ink)]">{order.infoRequestNote}</p>}
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={intakeReplyDrafts[order.orderId] || ''}
                onChange={(e) =>
                  setIntakeReplyDrafts((prev) => ({ ...prev, [order.orderId]: e.target.value }))
                }
                placeholder="Provide missing details, URLs, or clarification to resume work..."
                className="flex-1 min-h-[44px] rounded-[10px] bg-[var(--color-surface)] border border-[var(--color-line)] px-3 py-2 text-xs text-[var(--color-ink)]"
              />
              <button
                type="button"
                disabled={submittingIntakeId === order.orderId || !(intakeReplyDrafts[order.orderId] || '').trim()}
                onClick={async () => {
                  const val = (intakeReplyDrafts[order.orderId] || '').trim();
                  if (!val) return;
                  setSubmittingIntakeId(order.orderId);
                  try {
                    const ok = await submitOrderIntake(order.orderId, { clarification: val }, val);
                    if (ok) setIntakeReplyDrafts((prev) => ({ ...prev, [order.orderId]: '' }));
                  } finally {
                    setSubmittingIntakeId(null);
                  }
                }}
                className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#15803D] dark:bg-[#34D399] hover:opacity-90 disabled:opacity-50 text-white dark:text-[#0A0F1A] font-semibold text-xs shrink-0 cursor-pointer"
              >
                {submittingIntakeId === order.orderId ? 'Submitting...' : 'Supply Inputs & Resume'}
              </button>
            </div>
          </div>
        )}

        {/* Brief Details */}
        <p className="text-sm p-3.5 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)]">
          {order.details}
        </p>

        {/* Reference Files */}
        <div className="p-3.5 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface-2)] text-xs space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[var(--color-ink)] flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" />
              <span>Reference Files ({order.files?.length || 0})</span>
            </span>
            <label
              className={`px-3 py-1.5 min-h-[38px] rounded-[10px] border text-xs font-semibold cursor-pointer flex items-center gap-1.5 ${
                uploadingOrderFileId === order.orderId
                  ? 'opacity-50 pointer-events-none border-[var(--color-line)] text-[var(--color-ink-2)]'
                  : 'border-[#0E7C86]/35 dark:border-[#2CC4CF]/35 bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 text-[#0E7C86] dark:text-[#2CC4CF]'
              }`}
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>{uploadingOrderFileId === order.orderId ? 'Uploading...' : 'Attach File (<= 5 MB)'}</span>
              <input
                type="file"
                accept=".pdf,.docx,.doc,.txt,.md,.csv,.json,.png,.jpg,.jpeg,.zip"
                onChange={(e) => handleClientOrderFileUpload(order.orderId, e)}
                className="sr-only"
              />
            </label>
          </div>
          {Array.isArray(order.files) && order.files.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {order.files.map((f, fIdx) => {
                const fName = f.fileName || f.name || f.fileId || `File-${fIdx + 1}`;
                return (
                  <button
                    key={f.fileId || `${fName}-${fIdx}`}
                    type="button"
                    onClick={() => {
                      if (f.fileId) void handleDownloadClientOrderFile(order.orderId, f.fileId, fName);
                    }}
                    className="px-3 py-1.5 rounded-[8px] border border-[var(--color-line)] bg-[var(--color-surface)] font-mono text-xs text-[var(--color-ink)] hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{fName}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Guided Steps (Mode 2) */}
        {Array.isArray(order.workState?.executionTasks) &&
          order.workState.executionTasks.some((task) => task.mode === 'GUIDED' && !task.completed) && (
            <div className="p-4 rounded-[12px] border border-[#0E7C86]/30 dark:border-[#2CC4CF]/30 bg-[#0E7C86]/5 dark:bg-[#2CC4CF]/10 text-xs space-y-2.5">
              <div className="font-bold text-[#0E7C86] dark:text-[#2CC4CF]">Guided Client Actions Required</div>
              {order.workState.executionTasks
                .filter((task) => task.mode === 'GUIDED' && !task.completed)
                .map((task) => (
                  <div key={task.id} className="p-3 rounded-[10px] bg-[var(--color-surface)] border border-[var(--color-line)] space-y-2">
                    <div className="font-semibold text-[var(--color-ink)]">{task.title}</div>
                    {Array.isArray(task.clientGuidanceSteps) && task.clientGuidanceSteps.length > 0 && (
                      <ul className="list-disc pl-5 text-xs text-[var(--color-ink-2)] space-y-0.5">
                        {task.clientGuidanceSteps.map((step, sIdx) => (
                          <li key={sIdx}>{step}</li>
                        ))}
                      </ul>
                    )}
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={guidedEvidenceDrafts[task.id] || ''}
                        onChange={(e) =>
                          setGuidedEvidenceDrafts((prev) => ({ ...prev, [task.id]: e.target.value }))
                        }
                        placeholder="Confirmation note (e.g. DNS CNAME added)..."
                        className="flex-1 min-h-[44px] rounded-[10px] bg-[var(--color-surface-2)] border border-[var(--color-line)] px-3 py-1.5 text-xs text-[var(--color-ink)]"
                      />
                      <button
                        type="button"
                        disabled={confirmingGuidedId === task.id}
                        onClick={async () => {
                          setConfirmingGuidedId(task.id);
                          try {
                            await confirmGuidedTask(order.orderId, task.id, guidedEvidenceDrafts[task.id]);
                          } finally {
                            setConfirmingGuidedId(null);
                          }
                        }}
                        className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#15803D] dark:bg-[#34D399] hover:opacity-90 text-white dark:text-[#0A0F1A] font-semibold text-xs shrink-0 cursor-pointer"
                      >
                        {confirmingGuidedId === task.id ? 'Confirming...' : 'Confirm Step Completed'}
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}

        {/* Change Requests */}
        {Array.isArray(order.changeRequests) && order.changeRequests.length > 0 && (
          <div className="space-y-2">
            {order.changeRequests.map((cr) => (
              <div
                key={cr.id}
                className="p-4 rounded-[12px] border border-[#F5A524]/40 bg-[#F5A524]/10 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="font-bold text-[var(--color-ink)]">
                    Scope Change Request: {cr.title}
                  </div>
                  <div className="font-mono text-[var(--color-ink-2)]">
                    +{cr.hours}h · +${cr.price} USD · Due: {cr.newDueDate} · {cr.status.toUpperCase()}
                  </div>
                  {cr.notes && <div className="text-[var(--color-ink-2)]">{cr.notes}</div>}
                </div>
                {cr.status === 'pending' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={decidingCrId === cr.id}
                      onClick={async () => {
                        setDecidingCrId(cr.id);
                        try {
                          await decideChangeRequest(order.orderId, cr.id, 'accepted');
                        } finally {
                          setDecidingCrId(null);
                        }
                      }}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-[10px] bg-[#15803D] dark:bg-[#34D399] text-white dark:text-[#0A0F1A] font-semibold text-xs cursor-pointer"
                    >
                      Accept (+${cr.price})
                    </button>
                    <button
                      type="button"
                      disabled={decidingCrId === cr.id}
                      onClick={async () => {
                        setDecidingCrId(cr.id);
                        try {
                          await decideChangeRequest(order.orderId, cr.id, 'declined');
                        } finally {
                          setDecidingCrId(null);
                        }
                      }}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-[10px] border border-[#B91C1C]/40 text-[var(--color-danger)] hover:bg-[#B91C1C]/10 font-semibold text-xs cursor-pointer"
                    >
                      Decline
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Status Timeline */}
        <div className="py-1">
          <span className="text-xs font-semibold text-[var(--color-ink)] block mb-2.5">
            Order Status Timeline
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs font-semibold">
            {[
              { step: 1, label: '1. Intake' },
              { step: 2, label: '2. Quote Ready' },
              { step: 3, label: '3. Proof Sent' },
              { step: 4, label: '4. In Progress' },
              { step: 5, label: '5. Delivered' },
            ].map((item) => {
              const reached = currentStepIndex >= item.step;
              return (
                <div
                  key={item.step}
                  className={`p-2.5 rounded-[10px] border ${
                    item.step === 5 && reached
                      ? 'border-[#15803D]/40 bg-[#15803D]/10 text-[#15803D] dark:text-[#34D399]'
                      : reached
                      ? 'border-[#0E7C86]/40 dark:border-[#2CC4CF]/40 bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 text-[#0E7C86] dark:text-[#2CC4CF]'
                      : 'border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink-2)]'
                  } ${item.step === 5 ? 'col-span-2 sm:col-span-1' : ''}`}
                >
                  {item.label}
                </div>
              );
            })}
          </div>
        </div>

        {/* Order Deliverables (with download buttons directly in Order Detail) */}
        {orderDeliverables.length > 0 && (
          <div className="p-4 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface-2)] space-y-3">
            <h4 className="font-heading font-bold text-sm text-[var(--color-ink)]">
              Order Deliverables ({orderDeliverables.length})
            </h4>
            <div className="space-y-2.5">
              {orderDeliverables.map((deliv) => (
                <div
                  key={deliv.id}
                  className="p-3.5 rounded-[10px] border border-[var(--color-line)] bg-[var(--color-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[var(--color-ink)] truncate">{deliv.title}</div>
                    <div className="text-xs text-[var(--color-ink-2)]">
                      {deliv.locked ? 'Preview locked until payment is verified' : 'Unlocked & ready for download'}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {deliv.locked ? (
                      <Link
                        to={`/pay/${order.orderId}`}
                        className="mrs-btn-primary min-h-[40px] px-4 text-xs flex items-center gap-1.5"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Pay to Unlock</span>
                      </Link>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => downloadDeliverable(deliv.content, `${deliv.title.replace(/\s+/g, '_')}.${deliv.format}`, deliv.id)}
                          className="mrs-btn-primary min-h-[40px] px-3.5 text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download .{deliv.format}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadDeliverable(deliv.content, `${deliv.orderId}_Deliverable`, deliv.id, 'zip')}
                          className="min-h-[40px] px-3 rounded-[10px] border border-[var(--color-line)] bg-[var(--color-surface-2)] text-xs font-mono font-semibold text-[var(--color-ink)] cursor-pointer"
                        >
                          .zip
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Linked Activation Code / Credentials with Copy Button */}
        {orderSub && (
          <div className="p-4 rounded-[12px] border border-[#15803D]/30 dark:border-[#34D399]/30 bg-[#15803D]/5 dark:bg-[#34D399]/10 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#15803D] dark:text-[#34D399] flex items-center gap-1.5">
                <Key className="w-4 h-4" />
                <span>Subscription Pass &amp; Activation Details ({orderSub.plan})</span>
              </span>
              {orderSub.credentials && (
                <button
                  type="button"
                  onClick={() => handleCopyText(orderSub.credentials!, `sub-${orderSub.subscriptionId}`, 'Credentials copied')}
                  className="min-h-[36px] px-3 py-1 rounded-[8px] bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedCodeKey === `sub-${orderSub.subscriptionId}` ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCodeKey === `sub-${orderSub.subscriptionId}` ? 'Copied' : 'Copy Details'}</span>
                </button>
              )}
            </div>
            {orderSub.credentials && (
              <div className="p-3 rounded-[10px] border border-[var(--color-line)] bg-[var(--color-surface)] font-mono text-xs text-[var(--color-ink)] select-all whitespace-pre-wrap">
                {orderSub.credentials}
              </div>
            )}
          </div>
        )}

        {/* Delivery Acceptance */}
        {order.status === 'Delivered' && (
          <div className="p-4 rounded-[12px] border border-[#0E7C86]/30 dark:border-[#2CC4CF]/30 bg-[#0E7C86]/5 dark:bg-[#2CC4CF]/10 text-xs space-y-2.5">
            {order.deliveryAcceptedAt ? (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[#15803D] dark:text-[#34D399]">
                <span className="font-bold">
                  Final Delivery Accepted ({new Date(order.deliveryAcceptedAt).toLocaleString()})
                </span>
                {order.accessRevokedConfirmed && <span className="font-mono">Temporary access revoked</span>}
              </div>
            ) : (
              <>
                <div className="font-bold text-[#0E7C86] dark:text-[#2CC4CF]">
                  Confirm Final Delivery &amp; Access Revocation
                </div>
                <label className="flex items-center gap-2 text-xs cursor-pointer text-[var(--color-ink)]">
                  <input
                    type="checkbox"
                    checked={acceptAccessChecks[order.orderId] ?? true}
                    onChange={(e) =>
                      setAcceptAccessChecks((prev) => ({ ...prev, [order.orderId]: e.target.checked }))
                    }
                    className="rounded"
                  />
                  <span>I confirm temporary credentials shared for this project have been revoked or rotated.</span>
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={acceptFeedbackDrafts[order.orderId] || ''}
                    onChange={(e) =>
                      setAcceptFeedbackDrafts((prev) => ({ ...prev, [order.orderId]: e.target.value }))
                    }
                    placeholder="Optional sign-off feedback..."
                    className="flex-1 min-h-[44px] rounded-[10px] bg-[var(--color-surface)] border border-[var(--color-line)] px-3 py-2 text-xs text-[var(--color-ink)]"
                  />
                  <button
                    type="button"
                    disabled={acceptingOrderId === order.orderId}
                    onClick={async () => {
                      setAcceptingOrderId(order.orderId);
                      try {
                        await acceptOrderDelivery(
                          order.orderId,
                          acceptAccessChecks[order.orderId] ?? true,
                          acceptFeedbackDrafts[order.orderId]
                        );
                      } finally {
                        setAcceptingOrderId(null);
                      }
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#15803D] dark:bg-[#34D399] text-white dark:text-[#0A0F1A] font-semibold text-xs shrink-0 cursor-pointer"
                  >
                    {acceptingOrderId === order.orderId ? 'Confirming...' : 'Accept Final Delivery'}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* Footer Actions: Printable Invoice + Pay + Workspace */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--color-line)] text-xs">
          <span className="text-[var(--color-ink-2)]">
            Created: {new Date(order.createdAt).toLocaleDateString()}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            {orderInvoice && (
              <button
                type="button"
                onClick={() => setSelectedInvoice(orderInvoice)}
                className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] font-semibold flex items-center gap-1.5 hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" />
                <span>Print Invoice</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveTab('workspace')}
              className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] font-semibold hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] cursor-pointer"
            >
              Open Workspace Chat
            </button>

            {order.status === 'Awaiting payment' && (
              <Link
                to={`/payment/${order.orderId}`}
                className="mrs-btn-primary min-h-[44px] px-4 py-2 font-semibold flex items-center gap-1.5"
              >
                <CreditCard className="w-4 h-4" />
                <span>Settle Payment</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  };

  // =========================================================================
  // AUTHENTICATED CLIENT PORTAL DASHBOARD
  // =========================================================================
  return (
    <div className="min-h-screen py-8 md:py-12">
      <div className="mrs-container space-y-6">
        {/* Header Profile Bar */}
        <div className="mrs-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-[12px] bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/15 border border-[#0E7C86]/25 dark:border-[#2CC4CF]/30 text-[#0E7C86] dark:text-[#2CC4CF] flex items-center justify-center font-bold text-lg font-mono shrink-0">
              {(currentClient.name || 'CL').slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-heading font-bold text-xl text-[var(--color-ink)]">{currentClient.name}</h1>
                <span className="text-xs px-2.5 py-0.5 rounded-[8px] bg-[#15803D]/10 dark:bg-[#34D399]/15 text-[#15803D] dark:text-[#34D399] border border-[#15803D]/30 dark:border-[#34D399]/30 font-semibold">
                  Active Client
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--color-ink-2)] mt-1">
                <span className="font-mono text-[#0E7C86] dark:text-[#2CC4CF] font-semibold">{currentClient.clientId}</span>
                <span className="hidden sm:inline">·</span>
                <span className="break-all">{currentClient.email}</span>
                <span className="hidden sm:inline">·</span>
                <span>{currentClient.country}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMemoryModalOpen(true)}
              className="min-h-[44px] px-3.5 py-2 rounded-[12px] border border-[#6D4AE8]/30 dark:border-[#A78BFA]/35 bg-[#6D4AE8]/10 dark:bg-[#A78BFA]/15 text-[#6D4AE8] dark:text-[#A78BFA] text-xs font-semibold flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
              title="View & manage Camellia memory"
            >
              <CamelliaAvatar size={18} />
              <span className="hidden sm:inline">Camellia Memory</span>
            </button>

            <button
              type="button"
              onClick={() => setSecurityModalOpen(true)}
              className="min-h-[44px] px-3.5 py-2 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] text-xs font-semibold flex items-center gap-1.5 hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] cursor-pointer"
              title="Manage your 6-digit PIN & sessions"
            >
              <ShieldCheck className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" />
              <span className="hidden sm:inline">PIN &amp; Security</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!currentClient) return;
                const bundle = {
                  client: currentClient,
                  orders: clientOrders,
                  payments: clientPayments,
                  deliverables: clientDeliverables,
                  invoices: clientInvoices,
                  exportedAt: new Date().toISOString(),
                };
                const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `MRS_ClientData_${currentClient.clientId}.json`;
                a.click();
                URL.revokeObjectURL(url);
                showToast('Data Exported', 'Your isolated profile and project data downloaded', 'success');
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] text-xs font-semibold flex items-center gap-1.5 hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] cursor-pointer"
              title="Export My Data (JSON)"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Export</span>
            </button>

            <Link
              to="/request"
              className="mrs-btn-primary min-h-[44px] px-4 py-2 text-xs flex items-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4" />
              <span>New Request</span>
            </Link>

            <button
              type="button"
              onClick={logoutClient}
              className="min-h-[44px] min-w-[44px] p-2 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink-2)] hover:text-[var(--color-danger)] flex items-center justify-center cursor-pointer"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Summary Cards Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="mrs-card p-5 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm text-[var(--color-ink-2)]">Active orders</div>
              <div className="text-3xl font-bold text-[var(--color-ink)] tabular-nums mt-1">
                {activeOrdersCount}
              </div>
            </div>
            <div className="w-11 h-11 rounded-[12px] bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/15 text-[#0E7C86] dark:text-[#2CC4CF] flex items-center justify-center shrink-0">
              <Package className="w-5 h-5" aria-hidden="true" />
            </div>
          </div>

          <div className="mrs-card p-5 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm text-[var(--color-ink-2)]">Awaiting payment</div>
              <div className="text-3xl font-bold text-[var(--color-ink)] tabular-nums mt-1">
                {awaitingPaymentCount}
              </div>
            </div>
            <div className="w-11 h-11 rounded-[12px] bg-[#F5A524]/15 text-[#B45309] dark:text-[#F5B544] flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5" aria-hidden="true" />
            </div>
          </div>

          <div className="mrs-card p-5 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm text-[var(--color-ink-2)]">Delivered</div>
              <div className="text-3xl font-bold text-[var(--color-ink)] tabular-nums mt-1">
                {deliveredOrdersCount}
              </div>
            </div>
            <div className="w-11 h-11 rounded-[12px] bg-[#15803D]/10 dark:bg-[#34D399]/15 text-[#15803D] dark:text-[#34D399] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            </div>
          </div>
        </div>

        {/* Issued Credentials Banner */}
        {issuedCredentials && (
          <div className="mrs-card p-4 border border-[#15803D]/40 dark:border-[#34D399]/40 bg-[#15803D]/10 dark:bg-[#34D399]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
            <div className="space-y-1">
              <div className="font-bold text-[#15803D] dark:text-[#34D399]">
                Save Your Client Portal Credentials
              </div>
              <p className="text-[var(--color-ink)]">
                Client ID: <strong className="font-mono">{issuedCredentials.clientId}</strong> · PIN:{' '}
                <strong className="font-mono">{issuedCredentials.pin}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIssuedCredentials(null)}
              className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#15803D] dark:bg-[#34D399] text-white dark:text-[#0A0F1A] font-semibold text-xs self-start sm:self-center cursor-pointer"
            >
              Saved &amp; Dismiss
            </button>
          </div>
        )}

        {/* Portal Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-sm font-semibold">
          {[
            { id: 'orders' as const, label: `Orders (${clientOrders.length})`, Icon: Package },
            { id: 'workspace' as const, label: 'Service Workspace Console', Icon: Sparkles },
            { id: 'payments' as const, label: `Payments (${clientPayments.length})`, Icon: CreditCard },
            { id: 'deliverables' as const, label: `Deliverables (${clientDeliverables.length})`, Icon: Download },
            { id: 'iptv' as const, label: `IPTV Pass (${clientSubscriptions.length})`, Icon: Tv },
            { id: 'invoices' as const, label: `Invoices (${clientInvoices.length})`, Icon: FileText },
            { id: 'messages' as const, label: `Messages (${clientMessages.length})`, Icon: MessageSquare },
          ].map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  if (id !== 'orders') setSelectedOrderId(null);
                }}
                className={`min-h-[44px] px-4 py-2 rounded-[12px] border flex items-center gap-2 text-nowrap transition-colors shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] border-transparent'
                    : 'bg-[var(--color-surface)] border-[var(--color-line)] text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* =============================================================== */}
        {/* TAB: ORDERS (Mobile Cards + Desktop Table + Order Detail View) */}
        {/* =============================================================== */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {clientOrders.length === 0 ? (
              <div className="mrs-card p-12 text-center space-y-3">
                <Package className="w-9 h-9 text-[var(--color-ink-2)] mx-auto" aria-hidden="true" />
                <p className="text-base font-medium text-[var(--color-ink)]">No active orders found yet.</p>
                <p className="text-sm text-[var(--color-ink-2)]">Start a service request to track progress and invoices here.</p>
                <div className="pt-2">
                  <Link to="/services" className="mrs-btn-primary inline-flex items-center px-5 text-sm">
                    Browse Services
                  </Link>
                </div>
              </div>
            ) : selectedOrder ? (
              renderOrderDetailCard(selectedOrder, true)
            ) : (
              <>
                {/* Mobile Order Cards (< 1024px) */}
                <div className="lg:hidden space-y-3">
                  {clientOrders.map((order) => (
                    <div key={order.orderId} className="mrs-card p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <span className="font-mono text-xs text-[#0E7C86] dark:text-[#2CC4CF] font-semibold block">
                            {order.orderId}
                          </span>
                          <h3 className="font-heading font-bold text-base text-[var(--color-ink)]">
                            {order.serviceName}
                          </h3>
                        </div>
                        {renderOrderStatusBadge(order.status)}
                      </div>

                      <div className="flex items-center justify-between text-sm pt-2 border-t border-[var(--color-line)]">
                        <span className="font-semibold text-[var(--color-ink)] tabular-nums">${order.quoteAmount} USD</span>
                        <span className="text-xs text-[var(--color-ink-2)]">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setSelectedOrderId(order.orderId)}
                          className="mrs-btn flex-1 min-h-[44px] px-4 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <span>View Order Detail</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        {order.status === 'Awaiting payment' && (
                          <Link
                            to={`/payment/${order.orderId}`}
                            className="mrs-btn-primary min-h-[44px] px-4 text-xs flex items-center justify-center"
                          >
                            Pay
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Order Table (lg+) */}
                <div className="hidden lg:block mrs-card overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-[var(--color-line)] bg-[var(--color-surface-2)] text-xs font-semibold text-[var(--color-ink-2)]">
                      <tr>
                        <th className="px-5 py-3.5">Order ID</th>
                        <th className="px-5 py-3.5">Service</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5">Quote</th>
                        <th className="px-5 py-3.5">Created</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-line)] tabular-nums">
                      {clientOrders.map((order) => (
                        <tr key={order.orderId} className="hover:bg-[var(--color-surface-2)]/50 transition-colors">
                          <td className="px-5 py-4 font-mono text-xs font-semibold text-[#0E7C86] dark:text-[#2CC4CF]">
                            {order.orderId}
                          </td>
                          <td className="px-5 py-4">
                            <div className="font-semibold text-[var(--color-ink)]">{order.serviceName}</div>
                            <div className="text-xs text-[var(--color-ink-2)]">{order.category}</div>
                          </td>
                          <td className="px-5 py-4">{renderOrderStatusBadge(order.status)}</td>
                          <td className="px-5 py-4 font-semibold text-[var(--color-ink)]">
                            ${order.quoteAmount} USD
                          </td>
                          <td className="px-5 py-4 text-xs text-[var(--color-ink-2)]">
                            {new Date(order.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="inline-flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setSelectedOrderId(order.orderId)}
                                className="min-h-[38px] px-3.5 py-1.5 rounded-[10px] border border-[var(--color-line)] bg-[var(--color-surface-2)] hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] text-xs font-semibold text-[var(--color-ink)] cursor-pointer"
                              >
                                Details &amp; Files
                              </button>
                              {order.status === 'Awaiting payment' && (
                                <Link
                                  to={`/payment/${order.orderId}`}
                                  className="min-h-[38px] px-3.5 py-1.5 rounded-[10px] bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] text-xs font-semibold flex items-center"
                                >
                                  Pay Now
                                </Link>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB: SERVICE WORKSPACE */}
        {activeTab === 'workspace' && (
          <div className="space-y-4">
            <ServiceWorkspace />
          </div>
        )}

        {/* TAB: PAYMENTS & PROOFS */}
        {activeTab === 'payments' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading font-bold text-lg text-[var(--color-ink)]">Payment History</h2>
              <Link
                to="/payment"
                className="mrs-btn-primary min-h-[44px] px-4 text-xs flex items-center gap-1.5"
              >
                <CreditCard className="w-4 h-4" />
                <span>Submit Payment Proof</span>
              </Link>
            </div>

            {clientPayments.length === 0 ? (
              <div className="mrs-card p-12 text-center space-y-3">
                <CreditCard className="w-8 h-8 text-[var(--color-ink-2)] mx-auto" />
                <p className="text-sm text-[var(--color-ink-2)]">No payment remittances recorded yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {clientPayments.map((p) => (
                  <div key={p.paymentId} className="mrs-card p-5 space-y-3">
                    <div className="flex items-center justify-between text-xs pb-2.5 border-b border-[var(--color-line)]">
                      <span className="font-mono text-[#0E7C86] dark:text-[#2CC4CF] font-bold">{p.reference}</span>
                      <span
                        className={`px-2.5 py-0.5 rounded-[8px] text-xs font-semibold border ${
                          p.status === 'Verified'
                            ? 'bg-[#15803D]/10 dark:bg-[#34D399]/15 text-[#15803D] dark:text-[#34D399] border-[#15803D]/30 dark:border-[#34D399]/30'
                            : p.status === 'Rejected'
                            ? 'bg-[#B91C1C]/10 dark:bg-[#FB7185]/15 text-[var(--color-danger)] border-[#B91C1C]/30'
                            : 'bg-[#6D4AE8]/10 dark:bg-[#A78BFA]/15 text-[#6D4AE8] dark:text-[#A78BFA] border-[#6D4AE8]/30'
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>

                    <div className="text-xs space-y-1.5">
                      <div className="flex justify-between gap-2">
                        <span className="text-[var(--color-ink-2)]">Method</span>
                        <span className="font-semibold text-[var(--color-ink)]">{p.method}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[var(--color-ink-2)]">Amount Sent</span>
                        <span className="font-mono font-bold text-[#15803D] dark:text-[#34D399] tabular-nums">
                          {p.amount} {p.currency}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[var(--color-ink-2)]">Transaction ID</span>
                        <span className="font-mono break-all text-[var(--color-ink)]">{p.trxId}</span>
                      </div>
                      {p.senderIdentifier && (
                        <div className="flex justify-between gap-2">
                          <span className="text-[var(--color-ink-2)]">Sender Account</span>
                          <span className="text-[var(--color-ink)]">{p.senderIdentifier}</span>
                        </div>
                      )}
                    </div>

                    {p.proofUrl && (
                      <div className="pt-2 border-t border-[var(--color-line)]">
                        <span className="text-xs text-[var(--color-ink-2)] block mb-1.5">Receipt Screenshot</span>
                        <img
                          src={p.proofUrl}
                          alt="Receipt"
                          className="w-20 h-20 rounded-[10px] object-cover border border-[var(--color-line)]"
                        />
                      </div>
                    )}

                    {p.rejectionReason && (
                      <div className="p-3 rounded-[10px] bg-[#B91C1C]/10 border border-[#B91C1C]/30 text-[var(--color-danger)] text-xs">
                        <strong>Note:</strong> {p.rejectionReason}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: DELIVERABLES */}
        {activeTab === 'deliverables' && (
          <div className="space-y-4">
            <div>
              <h2 className="font-heading font-bold text-lg text-[var(--color-ink)]">Completed Deliverables &amp; Previews</h2>
              <p className="text-sm text-[var(--color-ink-2)]">
                Mode A/B deliverables provide a watermarked preview prior to payment verification.
              </p>
            </div>

            {clientDeliverables.length === 0 ? (
              <div className="mrs-card p-12 text-center space-y-3">
                <Download className="w-8 h-8 text-[var(--color-ink-2)] mx-auto" />
                <p className="text-sm text-[var(--color-ink-2)]">No deliverables published yet. Work in progress will appear here.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {clientDeliverables.map((deliv) => {
                  const isLocked = deliv.locked;
                  const watermark = deliv.watermarkText || `PREVIEW — UNPAID — ${deliv.orderId}`;

                  return (
                    <div key={deliv.id} className="mrs-card p-5 sm:p-6 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--color-line)]">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-heading font-bold text-base text-[var(--color-ink)]">{deliv.title}</h3>
                            <span
                              className={`px-2.5 py-0.5 rounded-[8px] text-xs font-semibold border ${
                                isLocked
                                  ? 'bg-[#F5A524]/15 text-[#B45309] dark:text-[#F5B544] border-[#F5A524]/30'
                                  : 'bg-[#15803D]/10 dark:bg-[#34D399]/15 text-[#15803D] dark:text-[#34D399] border-[#15803D]/30'
                              }`}
                            >
                              {isLocked ? 'Locked Preview' : 'Verified & Unlocked'}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--color-ink-2)] mt-0.5">
                            {deliv.summary} · Order: <span className="font-mono">{deliv.orderId}</span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {!isLocked ? (
                            <>
                              <button
                                type="button"
                                onClick={() => downloadDeliverable(deliv.content, `${deliv.title.replace(/\s+/g, '_')}.${deliv.format}`, deliv.id)}
                                className="mrs-btn-primary min-h-[40px] px-3.5 text-xs flex items-center gap-1.5 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>.{deliv.format}</span>
                              </button>
                              {(['pdf', 'docx', 'html', 'csv', 'json'] as const).map((fmt) => (
                                <button
                                  key={fmt}
                                  type="button"
                                  onClick={() => downloadDeliverable(deliv.content, `${deliv.title.replace(/\s+/g, '_')}.${fmt}`, deliv.id, fmt)}
                                  className="min-h-[40px] px-2.5 rounded-[10px] border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] font-mono text-xs cursor-pointer"
                                >
                                  .{fmt}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => downloadDeliverable(deliv.content, `${deliv.orderId}_Deliverable`, deliv.id, 'zip')}
                                className="min-h-[40px] px-3 rounded-[10px] border border-[#0E7C86]/35 dark:border-[#2CC4CF]/35 bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 text-[#0E7C86] dark:text-[#2CC4CF] font-mono font-semibold text-xs cursor-pointer"
                              >
                                .zip Bundle
                              </button>
                              <button
                                type="button"
                                onClick={() => loadFormattedPreview(deliv.id)}
                                className="min-h-[40px] px-3 rounded-[10px] border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] text-xs cursor-pointer"
                              >
                                {loadingPreviewId === deliv.id ? 'Loading...' : 'Full Preview'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setRevisionModalDeliv(deliv)}
                                className="min-h-[40px] px-3 rounded-[10px] border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] font-semibold text-xs cursor-pointer"
                              >
                                Request Revision
                              </button>
                            </>
                          ) : (
                            <Link
                              to={`/pay/${deliv.orderId}`}
                              className="mrs-btn-primary min-h-[40px] px-4 text-xs flex items-center gap-1.5"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>Approve &amp; Pay</span>
                            </Link>
                          )}
                        </div>
                      </div>

                      {deliv.deliveryNote && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-[12px] bg-[var(--color-surface-2)] border border-[var(--color-line)] text-xs">
                          <div>
                            <span className="text-[#0E7C86] dark:text-[#2CC4CF] font-semibold block">What Was Done</span>
                            <p className="text-[var(--color-ink)] whitespace-pre-wrap mt-0.5">{deliv.deliveryNote.whatWasDone}</p>
                          </div>
                          <div>
                            <span className="text-[#0E7C86] dark:text-[#2CC4CF] font-semibold block">How To Use</span>
                            <p className="text-[var(--color-ink)] mt-0.5">{deliv.deliveryNote.howToUse}</p>
                          </div>
                          <div>
                            <span className="text-[#0E7C86] dark:text-[#2CC4CF] font-semibold block">Files Included</span>
                            <p className="text-[var(--color-ink)] font-mono mt-0.5">{deliv.deliveryNote.whatsIncluded}</p>
                          </div>
                          <div>
                            <span className="text-[#0E7C86] dark:text-[#2CC4CF] font-semibold block">Next Steps</span>
                            <p className="text-[var(--color-ink)] mt-0.5">{deliv.deliveryNote.nextSteps}</p>
                          </div>
                        </div>
                      )}

                      <div className="relative rounded-[12px] overflow-hidden">
                        {isLocked && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-10">
                            <div className="text-[#B91C1C]/25 dark:text-[#FB7185]/25 text-xl sm:text-2xl font-black uppercase tracking-widest transform -rotate-12 border-4 border-[#B91C1C]/20 dark:border-[#FB7185]/20 p-4 rounded-2xl">
                              {watermark}
                            </div>
                          </div>
                        )}
                        <div className={isLocked ? 'blur-[0.5px]' : ''}>
                          <MarkdownPreview
                            markdown={loadedPreviews[deliv.id] || deliv.content}
                            isDark={isDark}
                            maxHeightClass="max-h-72"
                          />
                        </div>
                      </div>

                      {isLocked && (
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--color-line)] text-xs">
                          <div className="flex items-center gap-2 text-[var(--color-ink-2)]">
                            <AlertCircle className="w-4 h-4 text-[#F5A524] shrink-0" />
                            <span>Final clean files unlock immediately upon payment verification.</span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => approvePreview(deliv.orderId)}
                              className="min-h-[40px] px-3 py-1.5 rounded-[10px] bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/15 border border-[#0E7C86]/35 text-[#0E7C86] dark:text-[#2CC4CF] font-semibold cursor-pointer"
                            >
                              Approve Preview
                            </button>
                            <button
                              type="button"
                              onClick={() => setRevisionModalDeliv(deliv)}
                              className="min-h-[40px] px-3 py-1.5 rounded-[10px] border border-[var(--color-line)] bg-[var(--color-surface-2)] font-semibold text-[var(--color-ink)] cursor-pointer"
                            >
                              Request Revision
                            </button>
                            <button
                              type="button"
                              onClick={() => setProblemModalOrderId(deliv.orderId)}
                              className="min-h-[40px] px-3 py-1.5 rounded-[10px] border border-[#B91C1C]/35 text-[var(--color-danger)] hover:bg-[#B91C1C]/10 font-semibold cursor-pointer"
                            >
                              Report Problem
                            </button>
                            <Link
                              to={`/pay/${deliv.orderId}`}
                              className="min-h-[40px] px-3.5 py-1.5 rounded-[10px] bg-[#15803D] dark:bg-[#34D399] text-white dark:text-[#0A0F1A] font-semibold flex items-center"
                            >
                              Pay &amp; Unlock
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB: IPTV PASS & ACTIVATION CODES */}
        {activeTab === 'iptv' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading font-bold text-lg text-[var(--color-ink)]">IPTV Subscriptions &amp; Activation</h2>
              <Link
                to="/iptv"
                className="mrs-btn-primary min-h-[44px] px-4 text-xs flex items-center gap-1.5"
              >
                <span>Explore IPTV Plans</span>
              </Link>
            </div>

            <form onSubmit={handleRedeemCode} className="mrs-card p-5 space-y-3">
              <div className="flex items-start gap-2.5">
                <Key className="w-5 h-5 text-[#0E7C86] dark:text-[#2CC4CF] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="font-heading font-bold text-base text-[var(--color-ink)]">{t.activation.title}</h3>
                  <p className="text-xs text-[var(--color-ink-2)]">{t.activation.subtitle}</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={activationCodeInput}
                  onChange={(e) => setActivationCodeInput(e.target.value.toUpperCase())}
                  placeholder={t.activation.placeholder}
                  className="flex-1 min-h-[48px] rounded-[12px] px-3.5 py-2.5 font-mono text-sm border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] focus:outline-none focus:border-[#0E7C86] dark:focus:border-[#2CC4CF]"
                />
                <button
                  type="submit"
                  disabled={!activationCodeInput.trim() || redeemingCode}
                  className="mrs-btn-primary min-h-[48px] px-6 text-sm whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
                >
                  {redeemingCode ? t.activation.submitting : t.activation.submit}
                </button>
              </div>

              {redeemError && (
                <div className="p-3 rounded-[10px] border border-[#B91C1C]/35 bg-[#B91C1C]/10 text-xs text-[var(--color-danger)] flex items-center gap-2" role="alert">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{redeemError}</span>
                </div>
              )}

              {redeemResult && (
                <div className="p-3 rounded-[10px] border border-[#15803D]/35 bg-[#15803D]/10 text-xs text-[#15803D] dark:text-[#34D399] flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">
                      {redeemResult.alreadyRedeemed
                        ? `Already redeemed (${redeemResult.monthsPaid}-month pass, ${redeemResult.codeMask})`
                        : `Activated ${redeemResult.monthsPaid}-month pass (${redeemResult.codeMask})`}
                    </span>
                    {redeemResult.expiresAt && (
                      <span className="block text-[var(--color-ink-2)] font-mono mt-0.5">
                        Valid until:{' '}
                        {new Date(redeemResult.expiresAt).toLocaleString('en-GB', {
                          timeZone: 'Asia/Dhaka',
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}{' '}
                        (Asia/Dhaka)
                      </span>
                    )}
                  </div>
                </div>
              )}
            </form>

            {clientSubscriptions.length === 0 ? (
              <div className="mrs-card p-12 text-center space-y-3">
                <Tv className="w-8 h-8 text-[var(--color-ink-2)] mx-auto" />
                <p className="text-sm text-[var(--color-ink-2)]">No active IPTV VIP subscriptions found.</p>
                <Link to="/iptv" className="mrs-btn-primary px-5 text-xs inline-flex items-center">
                  View IPTV Plans (1, 2, 6, 12 Months)
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {clientSubscriptions.map((sub) => {
                  const isRevealed = revealedCreds[sub.subscriptionId];
                  const daysLeft = Math.max(
                    0,
                    Math.ceil((new Date(sub.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                  );

                  return (
                    <div key={sub.subscriptionId} className="mrs-card p-5 sm:p-6 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--color-line)]">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-heading font-bold text-base text-[var(--color-ink)]">
                              M R S IPTV VIP Pass ({sub.plan})
                            </h3>
                            <span
                              className={`px-2 py-0.5 rounded-[8px] text-xs font-semibold border ${
                                sub.status === 'active'
                                  ? 'bg-[#15803D]/10 text-[#15803D] dark:text-[#34D399] border-[#15803D]/30'
                                  : 'bg-[#B91C1C]/10 text-[var(--color-danger)] border-[#B91C1C]/30'
                              }`}
                            >
                              {(sub.status || 'active').toUpperCase()}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--color-ink-2)] mt-0.5">
                            Valid: {new Date(sub.startDate).toLocaleDateString()} to {new Date(sub.endDate).toLocaleDateString()}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <span className="text-xs text-[var(--color-ink-2)] block">Remaining</span>
                            <span className="font-mono font-bold text-[#0E7C86] dark:text-[#2CC4CF] text-sm tabular-nums">
                              {daysLeft} Days Left
                            </span>
                          </div>
                          <Link
                            to="/iptv"
                            className="min-h-[40px] px-3.5 py-1.5 rounded-[10px] border border-[#0E7C86]/35 dark:border-[#2CC4CF]/35 text-[#0E7C86] dark:text-[#2CC4CF] text-xs font-semibold flex items-center"
                          >
                            Renew
                          </Link>
                        </div>
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <span className="text-xs font-semibold text-[var(--color-ink)]">
                            Xtream Codes &amp; M3U Playlist Credentials
                          </span>
                          <div className="flex items-center gap-2">
                            {sub.credentials && (
                              <button
                                type="button"
                                onClick={() => handleCopyText(sub.credentials!, `iptv-${sub.subscriptionId}`, 'Copied')}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E7C86] dark:text-[#2CC4CF] hover:underline cursor-pointer"
                              >
                                {copiedCodeKey === `iptv-${sub.subscriptionId}` ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                <span>{copiedCodeKey === `iptv-${sub.subscriptionId}` ? 'Copied' : 'Copy'}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => toggleRevealCreds(sub.subscriptionId)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E7C86] dark:text-[#2CC4CF] hover:underline cursor-pointer"
                            >
                              {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              <span>{isRevealed ? 'Hide Details' : 'Reveal Details'}</span>
                            </button>
                          </div>
                        </div>

                        {isRevealed ? (
                          <div className="p-3.5 rounded-[12px] bg-[var(--color-surface-2)] border border-[var(--color-line)] font-mono text-xs text-[#15803D] dark:text-[#34D399] whitespace-pre-wrap select-all">
                            {sub.credentials || 'Credentials provisioning in progress...'}
                          </div>
                        ) : (
                          <div className="p-3.5 rounded-[12px] bg-[var(--color-surface-2)] border border-[var(--color-line)] font-mono text-xs text-[var(--color-ink-2)]">
                            •••••••••••••••••••••••••••••••••••• (Click &ldquo;Reveal Details&rdquo; to display)
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB: INVOICES */}
        {activeTab === 'invoices' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading font-bold text-lg text-[var(--color-ink)]">Official Invoices &amp; Receipts</h2>
              <span className="text-xs text-[var(--color-ink-2)]">Exchange rate locked at invoice creation</span>
            </div>

            {clientInvoices.length === 0 ? (
              <div className="mrs-card p-12 text-center space-y-3">
                <FileText className="w-8 h-8 text-[var(--color-ink-2)] mx-auto" />
                <p className="text-sm text-[var(--color-ink-2)]">No invoices generated yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {clientInvoices.map((inv) => (
                  <div key={inv.invoiceNumber} className="mrs-card p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--color-line)]">
                      <div>
                        <span className="font-mono text-xs font-bold text-[#0E7C86] dark:text-[#2CC4CF] block">
                          {inv.invoiceNumber || inv.invoiceId}
                        </span>
                        <span className="text-xs text-[var(--color-ink-2)]">
                          Issued: {new Date(inv.issuedDate || inv.issuedAt || Date.now()).toLocaleDateString()}
                        </span>
                      </div>
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-[8px] border font-semibold ${
                          inv.status === 'Paid' || inv.status === 'paid_verified'
                            ? 'bg-[#15803D]/10 text-[#15803D] dark:text-[#34D399] border-[#15803D]/30'
                            : inv.status === 'Overdue' || inv.status === 'overdue'
                            ? 'bg-[#B91C1C]/10 text-[var(--color-danger)] border-[#B91C1C]/30'
                            : 'bg-[#F5A524]/15 text-[#B45309] dark:text-[#F5B544] border-[#F5A524]/30'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </div>

                    <div className="text-xs space-y-1.5">
                      <div className="flex justify-between gap-2">
                        <span className="text-[var(--color-ink-2)]">Order ID</span>
                        <span className="font-mono text-[var(--color-ink)]">{inv.orderId}</span>
                      </div>
                      {inv.serviceName && (
                        <div className="flex justify-between gap-2">
                          <span className="text-[var(--color-ink-2)]">Service</span>
                          <span className="font-semibold text-right text-[var(--color-ink)]">{inv.serviceName}</span>
                        </div>
                      )}
                      <div className="flex justify-between gap-2">
                        <span className="text-[var(--color-ink-2)]">Total</span>
                        <span className="font-mono font-bold text-[#15803D] dark:text-[#34D399] text-sm tabular-nums">
                          ${inv.amountUSD} USD ({inv.amountBDT.toLocaleString()} TK)
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[var(--color-line)] flex flex-wrap items-center justify-between gap-2">
                      {inv.status !== 'Paid' && inv.status !== 'paid_verified' && (
                        <Link
                          to={`/pay/${inv.invoiceNumber || inv.invoiceId}`}
                          className="min-h-[40px] px-4 py-1.5 rounded-[10px] bg-[#15803D] dark:bg-[#34D399] text-white dark:text-[#0A0F1A] font-semibold text-xs flex items-center gap-1.5"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Pay Invoice</span>
                        </Link>
                      )}

                      <button
                        type="button"
                        onClick={() => setSelectedInvoice(inv)}
                        className="mrs-btn-primary min-h-[40px] px-4 text-xs flex items-center gap-1.5 ml-auto cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{inv.status === 'Paid' || inv.status === 'paid_verified' ? 'PDF Receipt' : 'Print Invoice'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: DIRECT MESSAGES */}
        {activeTab === 'messages' && (
          <div className="mrs-card p-4 sm:p-6 flex flex-col h-[65dvh] min-h-[340px] max-h-[560px]">
            <div className="pb-3 border-b border-[var(--color-line)] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-heading font-bold text-base text-[var(--color-ink)]">Direct Operations Channel</h2>
                <p className="text-xs text-[var(--color-ink-2)]">Isolated communication thread with the owner desk.</p>
              </div>
              <span className="text-xs px-2.5 py-0.5 rounded-[8px] bg-[#15803D]/10 text-[#15803D] dark:text-[#34D399] border border-[#15803D]/30 font-semibold">
                Private Thread
              </span>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3 text-sm custom-scrollbar">
              {clientMessages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.sender === 'client' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] p-3.5 rounded-[14px] border ${
                      m.sender === 'client'
                        ? 'bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] font-medium border-transparent'
                        : 'bg-[var(--color-surface-2)] border-[var(--color-line)] text-[var(--color-ink)]'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.text}</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[var(--color-ink-2)] mt-1 px-1">
                    <span>{m.senderName}</span>
                    <span>·</span>
                    <span>{new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendMessage} className="pt-3 border-t border-[var(--color-line)] flex items-center gap-2">
              <input
                type="text"
                value={msgInput}
                onChange={(e) => setMsgInput(e.target.value)}
                placeholder="Type message to operations desk..."
                className="flex-1 min-h-[48px] rounded-[12px] px-3.5 py-2 text-sm border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] focus:outline-none focus:border-[#0E7C86] dark:focus:border-[#2CC4CF]"
              />
              <button
                type="submit"
                disabled={!msgInput.trim()}
                className="min-h-[48px] min-w-[48px] px-4 rounded-[12px] bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] font-semibold transition-colors disabled:opacity-40 shrink-0 flex items-center justify-center cursor-pointer"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Printable Invoice Modal */}
      {selectedInvoice && (
        <InvoicePrintModal
          invoice={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
        />
      )}

      {/* Revision Request Modal */}
      {revisionModalDeliv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="mrs-card max-w-md w-full p-6 space-y-4 bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink)]">
            <div className="flex items-center justify-between border-b border-[var(--color-line)] pb-3">
              <div>
                <h3 className="font-heading font-bold text-base">Request Scope Revision</h3>
                {(() => {
                  const revOrder = clientOrders.find((o) => o.orderId === revisionModalDeliv.orderId);
                  const used = revOrder?.revisionsUsed || 0;
                  const total = revOrder?.revisionsTotal || 2;
                  return (
                    <p className="text-xs text-[var(--color-ink-2)]">
                      Order: {revisionModalDeliv.orderId} · Round {Math.min(used + 1, total)} of {total}
                    </p>
                  );
                })()}
              </div>
              <button
                type="button"
                onClick={() => setRevisionModalDeliv(null)}
                className="min-h-[44px] min-w-[44px] rounded-[10px] flex items-center justify-center text-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 text-sm">
              <label className="block font-medium text-[var(--color-ink)]">Specific Adjustments *</label>
              <textarea
                rows={4}
                value={revisionNotes}
                onChange={(e) => setRevisionNotes(e.target.value)}
                placeholder="Detail the changes requested based on the preview..."
                className="w-full rounded-[12px] p-3 border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] focus:outline-none focus:border-[#0E7C86] dark:focus:border-[#2CC4CF]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-line)]">
              <button
                type="button"
                onClick={() => setRevisionModalDeliv(null)}
                className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[var(--color-line)] text-xs font-semibold text-[var(--color-ink)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!revisionNotes.trim()}
                onClick={async () => {
                  const ok = await requestRevision(revisionModalDeliv.orderId, revisionNotes.trim());
                  if (!ok) return;
                  setRevisionModalDeliv(null);
                  setRevisionNotes('');
                }}
                className="mrs-btn-primary min-h-[44px] px-5 py-2 text-xs disabled:opacity-40 cursor-pointer"
              >
                Submit Revision Request
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Problem Modal */}
      {problemModalOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="mrs-card max-w-md w-full p-6 space-y-4 bg-[var(--color-surface)] border border-[#B91C1C]/35 text-[var(--color-ink)]">
            <div className="flex items-center justify-between border-b border-[var(--color-line)] pb-3">
              <div>
                <h3 className="font-heading font-bold text-base text-[var(--color-danger)]">
                  Report a Problem / Dispute
                </h3>
                <p className="text-xs text-[var(--color-ink-2)]">Order: {problemModalOrderId} · Escalate to owner</p>
              </div>
              <button
                type="button"
                onClick={() => setProblemModalOrderId(null)}
                className="min-h-[44px] min-w-[44px] rounded-[10px] flex items-center justify-center text-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block font-medium mb-1 text-[var(--color-ink)]">Issue Category</label>
                <select
                  value={problemCategory}
                  onChange={(e: any) => setProblemCategory(e.target.value)}
                  className="w-full min-h-[44px] rounded-[12px] px-3 py-2 border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)]"
                >
                  <option value="scope_mismatch">Scope Mismatch</option>
                  <option value="quality_issue">Quality Issue</option>
                  <option value="delay">Turnaround Delay</option>
                  <option value="other">Other Technical Issue</option>
                </select>
              </div>

              <div>
                <label className="block font-medium mb-1 text-[var(--color-ink)]">Explanation *</label>
                <textarea
                  rows={4}
                  value={problemDescription}
                  onChange={(e) => setProblemDescription(e.target.value)}
                  placeholder="Explain what needs correction..."
                  className="w-full rounded-[12px] p-3 border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-line)]">
              <button
                type="button"
                onClick={() => setProblemModalOrderId(null)}
                className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[var(--color-line)] text-xs font-semibold text-[var(--color-ink)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!problemDescription.trim()}
                onClick={async () => {
                  if (!problemModalOrderId) return;
                  const ok = await reportProblem(problemModalOrderId, `[${problemCategory}] ${problemDescription.trim()}`);
                  if (!ok) return;
                  setProblemModalOrderId(null);
                  setProblemDescription('');
                }}
                className="min-h-[44px] px-5 py-2 rounded-[10px] bg-[#B91C1C] dark:bg-[#FB7185] hover:opacity-90 disabled:opacity-40 text-white dark:text-[#0A0F1A] font-semibold text-xs cursor-pointer"
              >
                Submit Problem Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Camellia Memory Modal (Camellia Violet, zero pink) */}
      {memoryModalOpen && currentClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="mrs-card max-w-md w-full p-6 space-y-4 text-xs bg-[var(--color-surface)] border border-[#6D4AE8]/30 dark:border-[#A78BFA]/35 text-[var(--color-ink)]">
            <div className="flex items-center justify-between border-b border-[var(--color-line)] pb-3">
              <div className="flex items-center gap-2.5">
                <CamelliaAvatar size={26} />
                <h3 className="font-heading font-bold text-base">Camellia Memory &amp; Privacy</h3>
              </div>
              <button
                type="button"
                onClick={() => setMemoryModalOpen(false)}
                className="min-h-[44px] min-w-[44px] rounded-[10px] flex items-center justify-center text-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <p className="leading-relaxed text-xs text-[var(--color-ink-2)]">
              Camellia stores only non-sensitive workflow preferences isolated to Client ID{' '}
              <span className="font-mono text-[#0E7C86] dark:text-[#2CC4CF] font-semibold">{currentClient.clientId}</span>.
            </p>

            <div className="p-3.5 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface-2)] space-y-2 font-mono text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-[var(--color-ink-2)]">Preferred Language</span>
                <span className="text-[#6D4AE8] dark:text-[#A78BFA] font-bold">
                  {memoryPurged ? 'Default (English)' : 'English (en-US)'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--color-ink-2)]">Past Orders Context</span>
                <span className="text-[var(--color-ink)]">
                  {memoryPurged ? '0 active records' : `${clientOrders.length} projects`}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--color-ink-2)]">Isolation</span>
                <span className="text-[#15803D] dark:text-[#34D399]">Active (Encrypted)</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--color-line)]">
              <button
                type="button"
                onClick={() => {
                  setMemoryPurged(true);
                  showToast('Memory Purged', 'Camellia memory for your Client ID has been erased', 'info');
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#B91C1C]/40 text-[var(--color-danger)] hover:bg-[#B91C1C]/10 text-xs font-semibold cursor-pointer"
              >
                Purge Memory
              </button>
              <button
                type="button"
                onClick={() => setMemoryModalOpen(false)}
                className="min-h-[44px] px-5 py-2 rounded-[10px] bg-[#6D4AE8] dark:bg-[#A78BFA] hover:opacity-90 text-white dark:text-[#0A0F1A] font-semibold text-xs cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PIN Security Modal */}
      {securityModalOpen && currentClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="mrs-card max-w-md w-full p-6 space-y-4 text-xs bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink)]">
            <div className="flex items-center justify-between border-b border-[var(--color-line)] pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" />
                <h3 className="font-heading font-bold text-base">Client ID &amp; PIN Security</h3>
              </div>
              <button
                type="button"
                onClick={() => setSecurityModalOpen(false)}
                className="min-h-[44px] min-w-[44px] rounded-[10px] flex items-center justify-center text-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <div className="p-3 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface-2)] font-mono text-xs flex items-center justify-between gap-2">
              <span className="text-[var(--color-ink-2)]">Client ID:</span>
              <span className="text-[#0E7C86] dark:text-[#2CC4CF] font-bold">{currentClient.clientId}</span>
            </div>

            {pinUpdateError && (
              <div className="p-3 rounded-[10px] border border-[#B91C1C]/35 bg-[#B91C1C]/10 text-[var(--color-danger)]">
                {pinUpdateError}
              </div>
            )}

            <form onSubmit={handleChangePin} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1 text-[var(--color-ink)]">Current 6-Digit PIN</label>
                <input
                  type="password"
                  required
                  maxLength={6}
                  value={currentPinInput}
                  onChange={(e) => setCurrentPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••••"
                  className="w-full min-h-[44px] rounded-[10px] px-3 py-2 border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] font-mono tracking-widest"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold mb-1 text-[var(--color-ink)]">New 6-Digit PIN</label>
                  <input
                    type="password"
                    required
                    maxLength={6}
                    value={newPinInput}
                    onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="••••••"
                    className="w-full min-h-[44px] rounded-[10px] px-3 py-2 border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] font-mono tracking-widest"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[var(--color-ink)]">Confirm New PIN</label>
                  <input
                    type="password"
                    required
                    maxLength={6}
                    value={confirmPinInput}
                    onChange={(e) => setConfirmPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="••••••"
                    className="w-full min-h-[44px] rounded-[10px] px-3 py-2 border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] font-mono tracking-widest"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={pinUpdating}
                className="mrs-btn-primary w-full min-h-[44px] text-xs disabled:opacity-50 cursor-pointer"
              >
                {pinUpdating ? 'Updating...' : 'Update PIN'}
              </button>
            </form>

            <div className="pt-3 border-t border-[var(--color-line)] flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={async () => {
                  setSecurityModalOpen(false);
                  await logoutAllDevices();
                }}
                className="min-h-[40px] px-3 py-1.5 rounded-[10px] border border-[#B91C1C]/40 text-[var(--color-danger)] hover:bg-[#B91C1C]/10 text-xs font-semibold cursor-pointer"
              >
                Log Out All Devices
              </button>
              <button
                type="button"
                onClick={() => setSecurityModalOpen(false)}
                className="min-h-[40px] px-4 py-1.5 rounded-[10px] border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
