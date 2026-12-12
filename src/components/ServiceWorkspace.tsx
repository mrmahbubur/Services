import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { ServiceItem, OrderStatus } from '../types';
import { detectUserRegion, UserRegionInfo } from '../utils/geolocation';
import {
  Sparkles,
  CheckCircle2,
  Clock,
  Send,
  Download,
  Copy,
  Check,
  CreditCard,
  FileText,
  Printer,
  ShieldCheck,
  Search,
  AlertTriangle,
  UploadCloud,
  Layers,
  ArrowRight,
  MessageSquare,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { InvoicePrintModal } from './InvoicePrintModal';
import { MarkdownPreview } from './MarkdownPreview';

interface ServiceWorkspaceProps {
  onOpenNewOrder?: () => void;
}

export const ServiceWorkspace: React.FC<ServiceWorkspaceProps> = () => {
  const {
    services,
    currentClient,
    clientOrders,
    clientDeliverables,
    clientInvoices,
    clientMessages,
    sendMessage,
    submitPaymentProof,
    theme,
    currency,
    formatPrice,
    settings,
    showToast,
    approvePreview,
    submitOrderIntake,
    confirmGuidedTask,
    decideChangeRequest,
    acceptOrderDelivery,
    uploadOrderFile,
  } = useApp();

  const isDark = theme === 'dark';

  const [regionInfo, setRegionInfo] = useState<UserRegionInfo>(() =>
    detectUserRegion(settings.exchangeRate || 100)
  );

  useEffect(() => {
    setRegionInfo(detectUserRegion(settings.exchangeRate || 100));
  }, [settings.exchangeRate]);

  const [selectedServiceId, setSelectedServiceId] = useState<string>(() => {
    if (clientOrders.length > 0) {
      return clientOrders[0].serviceId;
    }
    return services[0]?.id || 'ai-digital-productivity';
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | 'M R S Services' | 'Gravatar Services' | 'M R S IPTV'>('All');
  const [activeMobileView, setActiveMobileView] = useState<'services' | 'chat' | 'payment'>('chat');

  const [chatInput, setChatInput] = useState('');
  const [missingInputNote, setMissingInputNote] = useState('');
  const [submittingMissingInput, setSubmittingMissingInput] = useState(false);
  const [isConsultantTyping, setIsConsultantTyping] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [trxIdInput, setTrxIdInput] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<string>(settings.paymentMethods[0]?.id || 'bkash');
  const [proofFileName, setProofFileName] = useState<string | null>(null);
  const [proofFileUrl, setProofFileUrl] = useState<string | null>(null);
  const [senderIdentifier, setSenderIdentifier] = useState('');
  const [isSubmittingProof, setIsSubmittingProof] = useState(false);

  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);

  const [guidedEvidence, setGuidedEvidence] = useState<Record<string, string>>({});
  const [confirmingTaskId, setConfirmingTaskId] = useState<string | null>(null);
  const [decidingCrId, setDecidingCrId] = useState<string | null>(null);
  const [previewingDelivId, setPreviewingDelivId] = useState<string | null>(null);
  const [previewRawMarkdown, setPreviewRawMarkdown] = useState<Record<string, string>>({});
  const [accessRevokedCheck, setAccessRevokedCheck] = useState(true);
  const [acceptFeedback, setAcceptFeedback] = useState('');
  const [acceptingDelivery, setAcceptingDelivery] = useState(false);
  const [uploadingRefFile, setUploadingRefFile] = useState(false);

  const activeService =
    services.find(
      (s) => s.id === selectedServiceId || s.serviceId === selectedServiceId || s.slug === selectedServiceId
    ) || services[0];

  const activeOrder =
    clientOrders.find(
      (o) =>
        o.serviceId === selectedServiceId ||
        o.serviceId === activeService?.serviceId ||
        o.serviceId === activeService?.id ||
        o.serviceSlug === activeService?.slug
    ) || clientOrders[0];

  const basePriceUsd = activeOrder?.quoteAmount || activeService?.fixedPriceUSD || activeService?.minPriceUSD || 0;

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast('Copied to Clipboard', text, 'info');
    setTimeout(() => setCopiedKey(null), 2000);
  };

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [clientMessages, isConsultantTyping, selectedServiceId]);

  const handleSelectService = (service: ServiceItem) => {
    setSelectedServiceId(service.id);
    setActiveMobileView('chat');
    showToast('Service Selected', `Opened workspace for ${service.name}`, 'info');
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim()) return;
    if (!activeOrder?.orderId) {
      showToast('Active Order Required', 'Place or unlock an order first to message the workspace thread.', 'warning');
      return;
    }

    const userText = chatInput.trim();
    setChatInput('');
    setIsConsultantTyping(true);
    try {
      await sendMessage(userText, activeOrder.orderId, false);
    } finally {
      setIsConsultantTyping(false);
    }
  };

  const handleQuickPrompt = (prompt: string) => {
    setChatInput(prompt);
  };

  const handleCompleteWorkTrigger = async () => {
    if (!activeOrder) {
      showToast('Active Order Required', 'Please submit an order first to track deliverables.', 'warning');
      return;
    }
    await sendMessage(
      `Client requested completion check & multi-format deliverables verification for "${activeService.name}".`,
      activeOrder.orderId,
      false
    );
    showToast('Completion Check Sent', 'Your deliverable verification request was sent to the owner desk.', 'success');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      showToast('File Too Large', 'Receipt image/PDF must be under 4 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProofFileName(file.name);
        setProofFileUrl(reader.result);
        showToast('Receipt Attached', `${file.name} ready for upload on submission.`, 'info');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trxIdInput.trim()) {
      showToast('Transaction ID Required', 'Please provide TxID or TxHash.', 'error');
      return;
    }
    if (!activeOrder?.orderId) {
      showToast('Order Required', 'Select or create an order before submitting payment proof.', 'error');
      return;
    }

    const orderId = activeOrder.orderId;
    const amt = parseFloat(amountInput) || basePriceUsd;

    setIsSubmittingProof(true);
    try {
      await submitPaymentProof({
        orderId,
        method: settings.paymentMethods.find((m) => m.id === selectedMethod)?.id || selectedMethod,
        amount: amt,
        currency,
        reference: `PAY-${orderId}`,
        trxId: trxIdInput.trim(),
        proofFileName: proofFileName || undefined,
        proofUrl: proofFileUrl || undefined,
        senderIdentifier: senderIdentifier.trim() || undefined,
        note: `Submitted via Service Workspace for ${activeService.name}`,
      });

      setTrxIdInput('');
      setAmountInput('');
      setProofFileName(null);
      setProofFileUrl(null);
      setSenderIdentifier('');
    } catch (err: any) {
      showToast('Error', err.message || 'Failed to submit proof', 'error');
    } finally {
      setIsSubmittingProof(false);
    }
  };

  const orderDeliverables = activeOrder
    ? clientDeliverables.filter((d) => d.orderId === activeOrder.orderId)
    : [];

  const handleDownloadRealDeliverable = async (
    deliverableId: string,
    fileName: string,
    format?: 'pdf' | 'docx' | 'md' | 'html' | 'csv' | 'json' | 'txt' | 'zip'
  ) => {
    try {
      const qs = format ? `?format=${format}` : '';
      const res = await fetch(`/api/deliverables/${deliverableId}/download${qs}`);
      if (res.status === 402) {
        showToast('Payment Required', 'Deliverables unlock automatically once payment is verified.', 'warning');
        return;
      }
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        showToast('Download Unavailable', d.error || 'Could not retrieve deliverable file from server.', 'error');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const baseName = fileName.replace(/\.[^.]+$/, '') || deliverableId;
      link.download =
        format === 'zip'
          ? `${activeOrder?.orderId || deliverableId}_Deliverable_Bundle.zip`
          : format
          ? `${baseName}.${format}`
          : fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('Deliverable Downloaded', link.download, 'success');
    } catch (e: any) {
      showToast('Download Error', e?.message || 'Network error retrieving deliverable.', 'error');
    }
  };

  const handleTogglePreview = async (deliverableId: string) => {
    if (previewingDelivId === deliverableId) {
      setPreviewingDelivId(null);
      return;
    }
    setPreviewingDelivId(deliverableId);
    if (previewRawMarkdown[deliverableId]) return;
    try {
      const res = await fetch(`/api/deliverables/${deliverableId}/preview`);
      if (!res.ok) return;
      const data = await res.json().catch(() => ({}));
      if (data.rawPreview) {
        setPreviewRawMarkdown((prev) => ({ ...prev, [deliverableId]: String(data.rawPreview) }));
      }
    } catch {}
  };

  const handleUploadReferenceFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeOrder?.orderId) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('File Too Large', 'Reference attachments must be 5 MB or smaller.', 'error');
      return;
    }
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const allowed = new Set(['pdf', 'docx', 'doc', 'txt', 'md', 'csv', 'json', 'png', 'jpg', 'jpeg', 'zip']);
    if (!allowed.has(ext)) {
      showToast('Unsupported File Type', 'Allowed: PDF, DOCX, DOC, TXT, MD, CSV, JSON, PNG, JPG, ZIP.', 'warning');
      return;
    }
    setUploadingRefFile(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        if (typeof reader.result === 'string') {
          await uploadOrderFile(activeOrder.orderId, {
            fileName: file.name,
            base64Data: reader.result,
            field: activeOrder.status === 'NEEDS_INFO' ? 'needs_info_attachment' : 'workspace_reference',
          });
        }
      } finally {
        setUploadingRefFile(false);
      }
    };
    reader.onerror = () => setUploadingRefFile(false);
    reader.readAsDataURL(file);
  };

  const handleDownloadOrderFile = async (orderId: string, fileId: string, fileName: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/files/${fileId}`);
      if (!res.ok) {
        showToast('Download Unavailable', 'Could not download attachment from server.', 'error');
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
      showToast('Download Error', err?.message || 'Network error retrieving file.', 'error');
    }
  };

  const filteredServices = services.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.shortDescription.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || s.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const relevantMessages = clientMessages.filter(
    (m) => !m.orderId || !activeOrder || m.orderId === activeOrder.orderId
  );

  const getStatusBadge = (status: OrderStatus = 'In progress') => {
    switch (status) {
      case 'Pending':
        return (
          <span className="px-2.5 py-0.5 rounded-[8px] text-xs font-semibold bg-[#F5A524]/15 text-[#B45309] dark:text-[#F5B544] border border-[#F5A524]/35">
            Pending
          </span>
        );
      case 'Awaiting payment':
        return (
          <span className="px-2.5 py-0.5 rounded-[8px] text-xs font-semibold bg-[#F5A524]/15 text-[#B45309] dark:text-[#F5B544] border border-[#F5A524]/35">
            Awaiting payment
          </span>
        );
      case 'Payment submitted':
        return (
          <span className="px-2.5 py-0.5 rounded-[8px] text-xs font-semibold bg-[#6D4AE8]/10 dark:bg-[#A78BFA]/15 text-[#6D4AE8] dark:text-[#A78BFA] border border-[#6D4AE8]/30 dark:border-[#A78BFA]/30">
            Verifying
          </span>
        );
      case 'Verified':
      case 'PAID_VERIFIED':
        return (
          <span className="px-2.5 py-0.5 rounded-[8px] text-xs font-semibold bg-[#15803D]/10 dark:bg-[#34D399]/15 text-[#15803D] dark:text-[#34D399] border border-[#15803D]/30 dark:border-[#34D399]/30">
            Verified
          </span>
        );
      case 'In progress':
      case 'IN_PROGRESS':
        return (
          <span className="px-2.5 py-0.5 rounded-[8px] text-xs font-semibold bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/15 text-[#0E7C86] dark:text-[#2CC4CF] border border-[#0E7C86]/30 dark:border-[#2CC4CF]/30">
            In progress
          </span>
        );
      case 'Delivered':
      case 'Completed':
        return (
          <span className="px-2.5 py-0.5 rounded-[8px] text-xs font-semibold bg-[#15803D]/15 dark:bg-[#34D399]/20 text-[#15803D] dark:text-[#34D399] border border-[#15803D]/35 dark:border-[#34D399]/35">
            Delivered
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-[8px] text-xs font-semibold bg-[var(--color-surface-2)] text-[var(--color-ink-2)] border border-[var(--color-line)]">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="mrs-card overflow-hidden">
      {/* Top Workspace Header */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--color-line)] bg-[var(--color-surface-2)] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-heading font-bold text-sm text-[var(--color-ink)]">
            M R S Operations Workspace
          </span>
          <span className="hidden sm:inline text-[var(--color-ink-2)]">·</span>
          <div className="flex items-center gap-1.5 text-[#0E7C86] dark:text-[#2CC4CF] font-medium">
            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {regionInfo.countryName} ({regionInfo.currency})
            </span>
            <span className="text-[var(--color-ink-2)]">
              ({currency === 'BDT' ? `1 USD = ${settings.exchangeRate} TK` : 'USD'})
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="font-mono flex items-center gap-1.5 text-[var(--color-ink-2)]">
            <span>Client:</span>
            <span className="text-[#0E7C86] dark:text-[#2CC4CF] font-bold">
              {currentClient?.clientId || 'Guest'}
            </span>
          </div>
          <div className="hidden md:flex items-center gap-1.5 text-[#15803D] dark:text-[#34D399] bg-[#15803D]/10 dark:bg-[#34D399]/10 px-2.5 py-1 rounded-[8px] border border-[#15803D]/25 dark:border-[#34D399]/30 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Isolated Session</span>
          </div>
        </div>
      </div>

      {/* Mobile / Tablet Segmented Controller (< 1024px) */}
      <div className="lg:hidden border-b border-[var(--color-line)] bg-[var(--color-surface-2)] p-2 flex flex-wrap items-center gap-1.5 text-xs">
        <button
          type="button"
          onClick={() => setActiveMobileView('services')}
          className={`flex-1 min-w-[96px] py-2 px-3 rounded-[10px] border flex items-center justify-center gap-1.5 font-semibold transition-colors min-h-[44px] cursor-pointer ${
            activeMobileView === 'services'
              ? 'bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] border-transparent'
              : 'border-transparent text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
          }`}
        >
          <Layers className="w-4 h-4 shrink-0" />
          <span>Services ({services.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMobileView('chat')}
          className={`flex-1 min-w-[96px] py-2 px-3 rounded-[10px] border flex items-center justify-center gap-1.5 font-semibold transition-colors min-h-[44px] cursor-pointer ${
            activeMobileView === 'chat'
              ? 'bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] border-transparent'
              : 'border-transparent text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
          }`}
        >
          <MessageSquare className="w-4 h-4 shrink-0" />
          <span>Process Chat</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMobileView('payment')}
          className={`flex-1 min-w-[110px] py-2 px-3 rounded-[10px] border flex items-center justify-center gap-1.5 font-semibold transition-colors min-h-[44px] cursor-pointer ${
            activeMobileView === 'payment'
              ? 'bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] border-transparent'
              : 'border-transparent text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
          }`}
        >
          <CreditCard className="w-4 h-4 shrink-0" />
          <span>Payment &amp; Files</span>
        </button>
      </div>

      {/* Main 3-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:min-h-[680px] divide-y lg:divide-y-0 lg:divide-x divide-[var(--color-line)]">
        {/* LEFT COLUMN: Service Catalog Sidebar */}
        <aside
          className={`lg:col-span-3 flex flex-col p-4 space-y-4 bg-[var(--color-surface-2)]/60 ${
            activeMobileView !== 'services' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-sm text-[var(--color-ink)] flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" />
                <span>Service Catalog ({services.length})</span>
              </h3>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-[var(--color-ink-2)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search services..."
                className="w-full min-h-[40px] rounded-[10px] pl-9 pr-3 py-1.5 text-xs border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink)] focus:outline-none focus:border-[#0E7C86] dark:focus:border-[#2CC4CF]"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              {(['All', 'M R S Services', 'Gravatar Services', 'M R S IPTV'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1.5 rounded-[8px] border text-nowrap transition-colors min-h-[34px] cursor-pointer ${
                    categoryFilter === cat
                      ? 'bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] font-semibold border-transparent'
                      : 'bg-[var(--color-surface)] border-[var(--color-line)] text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  {cat === 'All'
                    ? `All (${services.length})`
                    : cat === 'M R S Services'
                    ? `MRS (${services.filter((s) => s.category === 'M R S Services').length})`
                    : cat === 'Gravatar Services'
                    ? `Gravatar (${services.filter((s) => s.category === 'Gravatar Services').length})`
                    : 'IPTV'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 max-h-[60dvh] lg:max-h-[640px] custom-scrollbar">
            {filteredServices.map((srv) => {
              const isSelected = srv.id === selectedServiceId || srv.serviceId === selectedServiceId;
              const hasOrder = clientOrders.some(
                (o) => o.serviceId === srv.id || o.serviceId === srv.serviceId || o.serviceSlug === srv.slug
              );

              return (
                <div
                  key={srv.id}
                  className={`p-3 rounded-[12px] border transition-colors text-xs flex flex-col justify-between gap-2.5 ${
                    isSelected
                      ? 'bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 border-[#0E7C86] dark:border-[#2CC4CF]'
                      : 'bg-[var(--color-surface)] border-[var(--color-line)] hover:border-[#0E7C86]/50 dark:hover:border-[#2CC4CF]/50'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-heading font-bold text-[var(--color-ink)] leading-snug">
                        {srv.name}
                      </span>
                      {hasOrder && (
                        <span className="text-[11px] text-[#15803D] dark:text-[#34D399] font-semibold shrink-0">
                          Ordered
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--color-ink-2)] line-clamp-2">
                      {srv.shortDescription}
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1.5 border-t border-[var(--color-line)] tabular-nums">
                    <div className="text-[#0E7C86] dark:text-[#2CC4CF] font-semibold whitespace-nowrap">
                      {currency === 'BDT'
                        ? `${(srv.fixedPriceUSD || srv.minPriceUSD || 25) * (settings.exchangeRate || 100)} TK`
                        : `$${srv.fixedPriceUSD || srv.minPriceUSD || 25}`}
                      {srv.priceType === 'hourly' && <span className="text-[11px] text-[var(--color-ink-2)]">/hr</span>}
                    </div>
                    <span className="text-[11px] text-[var(--color-ink-2)] flex items-center gap-1">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>{srv.typicalTurnaround}</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectService(srv)}
                    className={`w-full min-h-[38px] py-1.5 px-3 rounded-[10px] font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A]'
                        : 'bg-[var(--color-surface-2)] hover:bg-[#0E7C86]/10 dark:hover:bg-[#2CC4CF]/15 text-[var(--color-ink)] border border-[var(--color-line)]'
                    }`}
                  >
                    <span>{isSelected ? 'Active Workspace' : 'Open Workspace'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </aside>

        {/* CENTER COLUMN: Process & Chat Hub */}
        <main
          className={`lg:col-span-5 flex flex-col justify-between bg-[var(--color-surface)] ${
            activeMobileView !== 'chat' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Process Header & Work Engine Stages */}
          <div className="p-4 border-b border-[var(--color-line)] bg-[var(--color-surface-2)]/50 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-heading font-bold text-base text-[var(--color-ink)]">
                    {activeService.name}
                  </h2>
                  {getStatusBadge(activeOrder?.status || 'In progress')}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-ink-2)] mt-1">
                  <span className="font-mono text-[#0E7C86] dark:text-[#2CC4CF] font-semibold">
                    Order: {activeOrder?.orderId || 'None'}
                  </span>
                  <span>·</span>
                  <span>{activeService.typicalTurnaround}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCompleteWorkTrigger}
                className="min-h-[40px] py-1.5 px-3 rounded-[10px] bg-[#15803D] dark:bg-[#34D399] hover:opacity-90 text-white dark:text-[#0A0F1A] font-semibold text-xs flex items-center gap-1.5 transition-opacity cursor-pointer"
                title="Request owner check & deliverable verification"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Request Deliverable Check</span>
              </button>
            </div>

            {(() => {
              const ws = activeOrder?.workState;
              const stageNum = ws?.activeStage ?? (activeOrder?.status === 'Delivered' ? 7 : activeOrder?.status === 'Completed' ? 8 : 1);
              const taskPct = ws?.totalTasks ? `${ws.completedTasks ?? 0}/${ws.totalTasks} tasks` : stageNum >= 4 ? 'Active' : 'Queued';
              const qcText = ws?.qcTotalCount ? `QC ${ws.qcPassedCount ?? 0}/${ws.qcTotalCount}` : ws?.checkpointApproved ? 'Approved' : 'Pending QC';
              return (
                <div className="space-y-2.5 pt-1">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div
                      className={`p-2 rounded-[10px] border text-center ${
                        stageNum >= 2
                          ? 'bg-[#15803D]/10 dark:bg-[#34D399]/10 border-[#15803D]/30 dark:border-[#34D399]/30 text-[#15803D] dark:text-[#34D399]'
                          : 'bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 border-[#0E7C86]/30 dark:border-[#2CC4CF]/30 text-[#0E7C86] dark:text-[#2CC4CF]'
                      }`}
                    >
                      <div className="font-semibold">1. Intake</div>
                      <div className="text-[11px] opacity-85">
                        {activeOrder?.status === 'NEEDS_INFO' ? 'Needs Inputs' : stageNum >= 2 ? 'Verified' : 'Stage 1'}
                      </div>
                    </div>
                    <div
                      className={`p-2 rounded-[10px] border text-center ${
                        stageNum >= 4
                          ? 'bg-[#15803D]/10 dark:bg-[#34D399]/10 border-[#15803D]/30 dark:border-[#34D399]/30 text-[#15803D] dark:text-[#34D399]'
                          : stageNum >= 3
                          ? 'bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 border-[#0E7C86]/30 dark:border-[#2CC4CF]/30 text-[#0E7C86] dark:text-[#2CC4CF]'
                          : 'bg-[var(--color-surface)] border-[var(--color-line)] text-[var(--color-ink-2)]'
                      }`}
                    >
                      <div className="font-semibold">2. Execution</div>
                      <div className="text-[11px] opacity-85">{taskPct}</div>
                    </div>
                    <div
                      className={`p-2 rounded-[10px] border text-center ${
                        stageNum >= 6
                          ? 'bg-[#15803D]/10 dark:bg-[#34D399]/10 border-[#15803D]/30 dark:border-[#34D399]/30 text-[#15803D] dark:text-[#34D399]'
                          : stageNum >= 5
                          ? 'bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 border-[#0E7C86]/30 dark:border-[#2CC4CF]/30 text-[#0E7C86] dark:text-[#2CC4CF]'
                          : 'bg-[var(--color-surface)] border-[var(--color-line)] text-[var(--color-ink-2)]'
                      }`}
                    >
                      <div className="font-semibold">3. QC &amp; Preview</div>
                      <div className="text-[11px] opacity-85">{qcText}</div>
                    </div>
                    <div
                      className={`p-2 rounded-[10px] border text-center ${
                        stageNum >= 7
                          ? 'bg-[#15803D]/10 dark:bg-[#34D399]/10 border-[#15803D]/30 dark:border-[#34D399]/30 text-[#15803D] dark:text-[#34D399]'
                          : 'bg-[var(--color-surface)] border-[var(--color-line)] text-[var(--color-ink-2)]'
                      }`}
                    >
                      <div className="font-semibold">4. Stage {stageNum}/8</div>
                      <div className="text-[11px] opacity-85">{stageNum >= 7 ? 'Delivered' : 'In Pipeline'}</div>
                    </div>
                  </div>

                  {/* Missing Input Banner */}
                  {activeOrder && (activeOrder.status === 'NEEDS_INFO' || (activeOrder.missingInputs && activeOrder.missingInputs.length > 0)) && (
                    <div className="p-3 rounded-[12px] border border-[#F5A524]/40 bg-[#F5A524]/10 text-xs space-y-2">
                      <div className="font-bold text-[#B45309] dark:text-[#F5B544] flex items-center justify-between gap-2">
                        <span>Action Needed: Supply Missing Details ({activeOrder.orderId})</span>
                        {activeOrder.isClockPaused && <span className="font-mono text-[11px]">Clock Paused</span>}
                      </div>
                      {activeOrder.missingInputs && activeOrder.missingInputs.length > 0 && (
                        <div className="text-[var(--color-ink)]">Required: {activeOrder.missingInputs.join(', ')}</div>
                      )}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={missingInputNote}
                          onChange={(e) => setMissingInputNote(e.target.value)}
                          placeholder="Paste missing link, text, or clarification to resume work..."
                          className="flex-1 min-h-[40px] rounded-[10px] bg-[var(--color-surface)] border border-[var(--color-line)] px-3 py-1.5 text-xs text-[var(--color-ink)]"
                        />
                        <button
                          type="button"
                          disabled={submittingMissingInput || !missingInputNote.trim()}
                          onClick={async () => {
                            if (!activeOrder) return;
                            setSubmittingMissingInput(true);
                            try {
                              const ok = await submitOrderIntake(
                                activeOrder.orderId,
                                { clarification: missingInputNote.trim() },
                                missingInputNote.trim()
                              );
                              if (ok) setMissingInputNote('');
                            } finally {
                              setSubmittingMissingInput(false);
                            }
                          }}
                          className="px-3.5 py-1.5 min-h-[40px] rounded-[10px] bg-[#F5A524] hover:opacity-90 disabled:opacity-50 text-[#0F172A] font-semibold text-xs cursor-pointer"
                        >
                          {submittingMissingInput ? 'Resuming...' : 'Submit & Resume'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Mode 2 Guided Client Steps */}
                  {activeOrder && Array.isArray(activeOrder.workState?.executionTasks) && activeOrder.workState.executionTasks.some((t) => t.mode === 'GUIDED' && !t.completed) && (
                    <div className="p-3 rounded-[12px] border border-[#0E7C86]/30 dark:border-[#2CC4CF]/30 bg-[#0E7C86]/5 dark:bg-[#2CC4CF]/10 text-xs space-y-2">
                      <div className="font-bold text-[#0E7C86] dark:text-[#2CC4CF]">Guided Client Setup Steps</div>
                      {activeOrder.workState.executionTasks
                        .filter((t) => t.mode === 'GUIDED' && !t.completed)
                        .map((task) => (
                          <div key={task.id} className="p-2.5 rounded-[10px] bg-[var(--color-surface)] border border-[var(--color-line)] space-y-2">
                            <div className="font-semibold text-[var(--color-ink)]">{task.title}</div>
                            {Array.isArray(task.clientGuidanceSteps) && task.clientGuidanceSteps.length > 0 && (
                              <ul className="list-disc pl-4 text-xs text-[var(--color-ink-2)] space-y-0.5">
                                {task.clientGuidanceSteps.map((s, idx) => (
                                  <li key={idx}>{s}</li>
                                ))}
                              </ul>
                            )}
                            <div className="flex flex-col sm:flex-row gap-2 pt-1">
                              <input
                                type="text"
                                value={guidedEvidence[task.id] || ''}
                                onChange={(e) => setGuidedEvidence((prev) => ({ ...prev, [task.id]: e.target.value }))}
                                placeholder="Paste confirmation note or handle..."
                                className="flex-1 min-h-[40px] rounded-[10px] bg-[var(--color-surface-2)] border border-[var(--color-line)] px-3 py-1.5 text-xs text-[var(--color-ink)]"
                              />
                              <button
                                type="button"
                                disabled={confirmingTaskId === task.id}
                                onClick={async () => {
                                  setConfirmingTaskId(task.id);
                                  try {
                                    await confirmGuidedTask(activeOrder.orderId, task.id, guidedEvidence[task.id]);
                                  } finally {
                                    setConfirmingTaskId(null);
                                  }
                                }}
                                className="min-h-[40px] px-3.5 py-1.5 rounded-[10px] bg-[#15803D] dark:bg-[#34D399] hover:opacity-90 text-white dark:text-[#0A0F1A] font-semibold text-xs shrink-0 cursor-pointer"
                              >
                                {confirmingTaskId === task.id ? 'Confirming...' : 'Confirm Completed'}
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}

                  {/* Scope Change Requests */}
                  {activeOrder && Array.isArray(activeOrder.changeRequests) && activeOrder.changeRequests.length > 0 && (
                    <div className="p-3 rounded-[12px] border border-[#F5A524]/40 bg-[#F5A524]/10 text-xs space-y-2">
                      <div className="font-bold text-[#B45309] dark:text-[#F5B544]">
                        Scope Change Requests ({activeOrder.changeRequests.length})
                      </div>
                      {activeOrder.changeRequests.map((cr) => (
                        <div key={cr.id} className="p-2.5 rounded-[10px] bg-[var(--color-surface)] border border-[var(--color-line)] flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="font-semibold text-[var(--color-ink)]">{cr.title}</div>
                            <div className="text-[11px] text-[var(--color-ink-2)] tabular-nums">
                              +{cr.hours}h · +${cr.price} USD · Due {cr.newDueDate}
                            </div>
                          </div>
                          {cr.status === 'pending' ? (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={decidingCrId === cr.id}
                                onClick={async () => {
                                  setDecidingCrId(cr.id);
                                  try {
                                    await decideChangeRequest(activeOrder.orderId, cr.id, 'accepted');
                                  } finally {
                                    setDecidingCrId(null);
                                  }
                                }}
                                className="min-h-[38px] px-3 py-1 rounded-[8px] bg-[#15803D] dark:bg-[#34D399] text-white dark:text-[#0A0F1A] font-semibold text-xs cursor-pointer"
                              >
                                Accept (+${cr.price})
                              </button>
                              <button
                                type="button"
                                disabled={decidingCrId === cr.id}
                                onClick={async () => {
                                  setDecidingCrId(cr.id);
                                  try {
                                    await decideChangeRequest(activeOrder.orderId, cr.id, 'declined');
                                  } finally {
                                    setDecidingCrId(null);
                                  }
                                }}
                                className="min-h-[38px] px-3 py-1 rounded-[8px] border border-[#B91C1C]/40 text-[var(--color-danger)] hover:bg-[#B91C1C]/10 font-semibold text-xs cursor-pointer"
                              >
                                Decline
                              </button>
                            </div>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-[8px] text-[11px] font-semibold uppercase border border-[var(--color-line)] text-[var(--color-ink)]">
                              {cr.status}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Reference Files */}
                  {activeOrder && (
                    <div className="p-3 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] text-xs space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--color-ink)] flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-[#0E7C86] dark:text-[#2CC4CF]" />
                          <span>Order Reference Files ({activeOrder.files?.length || 0})</span>
                        </span>
                        <label
                          className={`px-3 py-1.5 min-h-[36px] rounded-[8px] border text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition-colors ${
                            uploadingRefFile
                              ? 'opacity-50 pointer-events-none border-[var(--color-line)] text-[var(--color-ink-2)]'
                              : 'border-[#0E7C86]/35 dark:border-[#2CC4CF]/35 bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 text-[#0E7C86] dark:text-[#2CC4CF]'
                          }`}
                        >
                          <UploadCloud className="w-3.5 h-3.5" />
                          <span>{uploadingRefFile ? 'Uploading...' : 'Attach File (<=5MB)'}</span>
                          <input
                            type="file"
                            accept=".pdf,.docx,.doc,.txt,.md,.csv,.json,.png,.jpg,.jpeg,.zip"
                            onChange={handleUploadReferenceFile}
                            className="sr-only"
                          />
                        </label>
                      </div>
                      {Array.isArray(activeOrder.files) && activeOrder.files.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {activeOrder.files.map((f, fIdx) => {
                            const fName = f.fileName || f.name || f.fileId || `File-${fIdx + 1}`;
                            return (
                              <button
                                key={f.fileId || `${fName}-${fIdx}`}
                                type="button"
                                onClick={() => {
                                  if (f.fileId) {
                                    void handleDownloadOrderFile(activeOrder.orderId, f.fileId, fName);
                                  }
                                }}
                                className="px-2.5 py-1 rounded-[8px] border border-[var(--color-line)] bg-[var(--color-surface-2)] font-mono text-[11px] text-[var(--color-ink)] hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] flex items-center gap-1.5 cursor-pointer"
                              >
                                <Download className="w-3 h-3" />
                                <span className="truncate max-w-[160px]">{fName}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Logged Work & Timesheet */}
                  {activeOrder && ((activeOrder.workState?.trackedMinutes || 0) > 0 || (activeOrder.timesheet?.length || 0) > 0) && (
                    <div className="p-3 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] text-xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[var(--color-ink)] flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#15803D] dark:text-[#34D399]" />
                          <span>Logged Work Sessions</span>
                        </span>
                        <span className="font-mono text-xs font-bold text-[#15803D] dark:text-[#34D399] tabular-nums">
                          {activeOrder.workState?.trackedMinutes ||
                            activeOrder.timesheet?.reduce((sum, ts) => sum + Number(ts.minutes || 0), 0) ||
                            0}m tracked
                        </span>
                      </div>
                      {Array.isArray(activeOrder.timesheet) && activeOrder.timesheet.length > 0 && (
                        <div className="space-y-1 max-h-24 overflow-y-auto font-mono text-[11px]">
                          {activeOrder.timesheet.slice(-4).map((ts) => (
                            <div key={ts.id} className="flex items-center justify-between gap-2 text-[var(--color-ink-2)]">
                              <span className="truncate">{ts.date} · {ts.note}</span>
                              <span className="text-[#0E7C86] dark:text-[#2CC4CF] font-semibold shrink-0">{ts.minutes}m</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Chat Message Stream */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 max-h-[50dvh] lg:max-h-[460px] custom-scrollbar text-sm">
            <div className="p-3 rounded-[12px] border border-[#0E7C86]/25 dark:border-[#2CC4CF]/25 bg-[#0E7C86]/5 dark:bg-[#2CC4CF]/10 flex items-start gap-2.5 text-xs">
              <Sparkles className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[var(--color-ink)]">Order Operations Channel</p>
                <p className="text-[var(--color-ink-2)] mt-0.5">
                  Updates for <strong>{activeService.name}</strong> sync with your active order thread.
                </p>
              </div>
            </div>

            {relevantMessages.map((msg) => {
              const isClient = msg.sender === 'client';
              const isSystem = msg.sender === 'system';

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isClient ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--color-ink-2)] mb-1 px-1">
                    <span className="font-medium">{msg.senderName}</span>
                    <span>·</span>
                    <span className="font-mono">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <div
                    className={`p-3.5 rounded-[14px] max-w-[88%] text-sm leading-relaxed ${
                      isClient
                        ? 'bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] font-medium'
                        : isSystem
                        ? 'bg-[var(--color-surface-2)] text-[var(--color-ink)] border border-[var(--color-line)] font-mono text-xs'
                        : 'bg-[var(--color-surface-2)] text-[var(--color-ink)] border border-[var(--color-line)]'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}

            {isConsultantTyping && (
              <div className="flex items-center gap-2 text-[#0E7C86] dark:text-[#2CC4CF] text-xs py-1">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Camellia is preparing a response...</span>
              </div>
            )}

            <div ref={chatBottomRef} />
          </div>

          {/* Quick Prompts */}
          <div className="px-4 py-2 border-t border-[var(--color-line)] bg-[var(--color-surface-2)]/40 flex items-center gap-2 overflow-x-auto text-xs">
            <span className="text-[var(--color-ink-2)] shrink-0">Quick note:</span>
            <button
              type="button"
              onClick={() => handleQuickPrompt('Please review and optimize this deliverable for our target checklist.')}
              className="px-2.5 py-1 rounded-[8px] border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink-2)] hover:text-[var(--color-ink)] text-nowrap cursor-pointer"
            >
              Quality Checklist Review
            </button>
            <button
              type="button"
              onClick={() => handleQuickPrompt('Deliver completed files in PDF, Markdown, and ZIP bundle.')}
              className="px-2.5 py-1 rounded-[8px] border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink-2)] hover:text-[var(--color-ink)] text-nowrap cursor-pointer"
            >
              Export Multi-Format Files
            </button>
          </div>

          {/* Chat Input */}
          <form onSubmit={handleSendMessage} className="p-3.5 border-t border-[var(--color-line)] bg-[var(--color-surface-2)]/50 flex items-center gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={`Message workspace for ${activeService.name}...`}
              className="flex-1 min-w-0 min-h-[44px] rounded-[12px] px-3.5 py-2 text-sm border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink)] focus:outline-none focus:border-[#0E7C86] dark:focus:border-[#2CC4CF]"
            />
            <button
              type="submit"
              disabled={!chatInput.trim()}
              className="min-h-[44px] min-w-[44px] px-4 rounded-[12px] bg-[#0E7C86] dark:bg-[#2CC4CF] hover:bg-[#0B656D] dark:hover:bg-[#38D2DD] text-white dark:text-[#0A0F1A] flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer shrink-0"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </main>

        {/* RIGHT COLUMN: Payment & Deliverables */}
        <aside
          className={`lg:col-span-4 flex flex-col p-4 space-y-4 overflow-y-auto lg:max-h-[720px] custom-scrollbar bg-[var(--color-surface-2)]/40 ${
            activeMobileView !== 'payment' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-sm text-[var(--color-ink)] flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" />
                <span>Payment &amp; Deliverables</span>
              </h3>
              <span className="text-xs px-2.5 py-0.5 rounded-[8px] border border-[#15803D]/30 dark:border-[#34D399]/30 bg-[#15803D]/10 dark:bg-[#34D399]/10 text-[#15803D] dark:text-[#34D399] font-medium">
                Verified Portal
              </span>
            </div>

            <div className="p-4 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs text-[var(--color-ink-2)]">Project Total</span>
                <span className="text-xs font-mono px-2 py-0.5 rounded-[8px] border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[#0E7C86] dark:text-[#2CC4CF] break-all">
                  Ref: PAY-{activeOrder?.orderId || 'PENDING'}
                </span>
              </div>

              <div className="flex items-baseline justify-between flex-wrap gap-2 tabular-nums">
                <div className="text-2xl font-bold text-[var(--color-ink)]">
                  {formatPrice(basePriceUsd)}
                </div>
                <div className="text-xs text-[var(--color-ink-2)]">
                  {currency === 'USD' ? `≈ ${(basePriceUsd * (settings.exchangeRate || 100)).toLocaleString()} TK` : `≈ $${basePriceUsd} USD`}
                </div>
              </div>

              <p className="text-xs text-[var(--color-ink-2)]">
                1 USD = {settings.exchangeRate || 100} TK · Confirmed upon receipt verification.
              </p>
            </div>
          </div>

          {/* Payment Method List */}
          <div className="space-y-2">
            <span className="text-xs font-semibold block text-[var(--color-ink)]">
              1. Select Payment Method
            </span>

            <div className="space-y-2">
              {settings.paymentMethods.map((method) => {
                const isSelected = selectedMethod === method.id;
                const isBkash = method.id.toLowerCase().includes('bkash');

                return (
                  <div
                    key={method.id}
                    onClick={() => setSelectedMethod(method.id)}
                    className={`p-3 rounded-[12px] border cursor-pointer transition-colors text-xs ${
                      isSelected
                        ? 'bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 border-[#0E7C86] dark:border-[#2CC4CF]'
                        : 'bg-[var(--color-surface)] border-[var(--color-line)] hover:border-[#0E7C86]/40 dark:hover:border-[#2CC4CF]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-heading font-bold text-[var(--color-ink)]">{method.name}</span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-[8px] bg-[var(--color-surface-2)] text-[#0E7C86] dark:text-[#2CC4CF]">
                        {method.category === 'mobile_banking' ? 'BDT (TK)' : 'USD'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-1.5">
                      <div className="font-mono text-xs break-all select-all text-[var(--color-ink)]">
                        {method.accountNumber}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopy(method.accountNumber, method.id);
                        }}
                        className="p-2 rounded-[8px] border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] shrink-0 cursor-pointer"
                        title="Copy account / ID"
                        aria-label={`Copy ${method.name} number`}
                      >
                        {copiedKey === method.id ? (
                          <Check className="w-3.5 h-3.5 text-[#15803D] dark:text-[#34D399]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    {isBkash && (
                      <div className="mt-2 text-[11px] p-2 rounded-[8px] border border-[#F5A524]/30 bg-[#F5A524]/10 text-[#B45309] dark:text-[#F5B544] flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>Personal Account — Send Money only</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Inline Payment Proof Form */}
          <form onSubmit={handleSubmitProof} className="p-4 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] space-y-3">
            <span className="text-xs font-semibold block text-[var(--color-ink)]">
              2. Submit Payment Proof
            </span>

            <div>
              <label className="block text-xs text-[var(--color-ink-2)] mb-1">
                Transaction ID / TxHash *
              </label>
              <input
                type="text"
                required
                value={trxIdInput}
                onChange={(e) => setTrxIdInput(e.target.value)}
                placeholder="e.g. 9K8J7H6G5F or TXN-1042"
                className="w-full min-h-[44px] rounded-[10px] px-3 py-2 text-xs font-mono border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] focus:outline-none focus:border-[#0E7C86] dark:focus:border-[#2CC4CF]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-[var(--color-ink-2)] mb-1">
                  Amount ({currency})
                </label>
                <input
                  type="number"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder={basePriceUsd.toString()}
                  className="w-full min-h-[44px] rounded-[10px] px-3 py-2 text-xs font-mono border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] focus:outline-none focus:border-[#0E7C86] dark:focus:border-[#2CC4CF]"
                />
              </div>

              <div>
                <label className="block text-xs text-[var(--color-ink-2)] mb-1">
                  Sender ID / Phone
                </label>
                <input
                  type="text"
                  value={senderIdentifier}
                  onChange={(e) => setSenderIdentifier(e.target.value)}
                  placeholder="+8801... / ID"
                  className="w-full min-h-[44px] rounded-[10px] px-3 py-2 text-xs font-mono border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] focus:outline-none focus:border-[#0E7C86] dark:focus:border-[#2CC4CF]"
                />
              </div>
            </div>

            <div>
              <label className="w-full min-h-[44px] py-2 px-3 rounded-[10px] border border-dashed border-[var(--color-line)] bg-[var(--color-surface-2)] hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] flex items-center justify-center gap-2 cursor-pointer text-xs text-[var(--color-ink)]">
                <UploadCloud className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" />
                <span className="truncate">{proofFileName || 'Attach receipt screenshot (optional)'}</span>
                <input type="file" accept="image/*,.pdf" onChange={handleFileChange} className="sr-only" />
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmittingProof || !trxIdInput.trim()}
              className="mrs-btn-primary w-full min-h-[44px] text-xs flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSubmittingProof ? 'Submitting Proof...' : 'Submit Payment Proof'}</span>
            </button>
          </form>

          {/* Verified Server Deliverables */}
          <div className="space-y-2.5 pt-3 border-t border-[var(--color-line)]">
            <div className="flex items-center justify-between">
              <h4 className="font-heading font-bold text-xs text-[var(--color-ink)] flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5 text-[#0E7C86] dark:text-[#2CC4CF]" />
                <span>Deliverables</span>
              </h4>
              {orderDeliverables.length === 0 ? (
                <span className="text-xs font-medium text-[#B45309] dark:text-[#F5B544]">Pending Release</span>
              ) : orderDeliverables.some((d) => d.locked || activeOrder?.deliverablesLocked) ? (
                <span className="text-xs font-medium text-[#B45309] dark:text-[#F5B544]">Locked Preview</span>
              ) : (
                <span className="text-xs font-medium text-[#15803D] dark:text-[#34D399]">Unlocked</span>
              )}
            </div>

            {!activeOrder ? (
              <p className="text-xs text-[var(--color-ink-2)]">
                Submit an order request first to track execution and receive downloadable deliverables here.
              </p>
            ) : orderDeliverables.length === 0 ? (
              <div className="p-3 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] text-xs leading-relaxed text-[var(--color-ink-2)]">
                Order <strong className="font-mono text-[#0E7C86] dark:text-[#2CC4CF]">{activeOrder.orderId}</strong> is{' '}
                <strong>{activeOrder.status}</strong>. Final deliverables appear here once published.
              </div>
            ) : (
              <div className="space-y-2.5">
                {orderDeliverables.map((deliv) => {
                  const locked = Boolean(deliv.locked || activeOrder.deliverablesLocked);
                  const fileLabel = deliv.fileName || `${deliv.orderId}_${deliv.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.${deliv.format || 'md'}`;
                  return (
                    <div
                      key={deliv.id}
                      className="p-3 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--color-ink)] truncate">{deliv.title}</div>
                          <div className="text-[11px] text-[var(--color-ink-2)] font-mono truncate">{fileLabel}</div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-[6px] text-[11px] font-semibold shrink-0 border ${
                            locked
                              ? 'bg-[#F5A524]/15 text-[#B45309] dark:text-[#F5B544] border-[#F5A524]/30'
                              : 'bg-[#15803D]/10 dark:bg-[#34D399]/15 text-[#15803D] dark:text-[#34D399] border-[#15803D]/30 dark:border-[#34D399]/30'
                          }`}
                        >
                          {locked ? 'Locked' : 'Ready'}
                        </span>
                      </div>

                      {locked ? (
                        <div className="space-y-2">
                          <p className="text-[11px] text-[var(--color-ink-2)]">
                            Payment verification unlocks full .md, .pdf, .docx, .html, .csv, and .zip downloads.
                          </p>
                          {!activeOrder.workState?.checkpointApproved && (
                            <button
                              type="button"
                              onClick={() => approvePreview(deliv.orderId)}
                              className="px-3 py-1.5 min-h-[36px] rounded-[8px] bg-[#15803D]/15 hover:bg-[#15803D]/25 border border-[#15803D]/30 text-[#15803D] dark:text-[#34D399] font-semibold text-xs cursor-pointer"
                            >
                              Approve Stage 5 Preview
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDownloadRealDeliverable(deliv.id, fileLabel)}
                              className="px-2.5 py-1.5 rounded-[8px] bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                              <Download className="w-3 h-3" />
                              <span>.{deliv.format || 'md'}</span>
                            </button>
                            {(['pdf', 'docx', 'html', 'csv', 'zip'] as const).map((fmt) => (
                              <button
                                key={fmt}
                                type="button"
                                onClick={() => handleDownloadRealDeliverable(deliv.id, fileLabel, fmt)}
                                className="px-2.5 py-1.5 rounded-[8px] border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] font-mono text-[11px] cursor-pointer"
                              >
                                .{fmt}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => handleTogglePreview(deliv.id)}
                              className="px-2.5 py-1.5 rounded-[8px] border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] text-[11px] cursor-pointer"
                            >
                              {previewingDelivId === deliv.id ? 'Hide Preview' : 'Preview'}
                            </button>
                          </div>

                          {previewingDelivId === deliv.id && (
                            <div className="space-y-2 pt-1">
                              <MarkdownPreview
                                markdown={previewRawMarkdown[deliv.id] || deliv.content}
                                isDark={isDark}
                                maxHeightClass="max-h-56"
                              />
                              {deliv.deliveryNote && (
                                <div className="p-2.5 rounded-[10px] bg-[var(--color-surface-2)] border border-[var(--color-line)] text-[11px] text-[var(--color-ink)] space-y-1">
                                  <div><strong>How to use:</strong> {deliv.deliveryNote.howToUse}</div>
                                  <div><strong>Next steps:</strong> {deliv.deliveryNote.nextSteps}</div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {activeOrder.status === 'Delivered' && (
                  <div className="p-3 rounded-[12px] border border-[#0E7C86]/30 dark:border-[#2CC4CF]/30 bg-[#0E7C86]/5 dark:bg-[#2CC4CF]/10 text-xs space-y-2">
                    {activeOrder.deliveryAcceptedAt ? (
                      <div className="space-y-0.5 text-[#15803D] dark:text-[#34D399]">
                        <div className="font-bold">Final Delivery Accepted</div>
                        <div className="text-[11px] opacity-85">
                          Signed off {new Date(activeOrder.deliveryAcceptedAt).toLocaleDateString()}
                          {activeOrder.accessRevokedConfirmed ? ' · Temporary access revocation confirmed' : ''}
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="font-bold text-[#0E7C86] dark:text-[#2CC4CF]">
                          Confirm Final Delivery
                        </div>
                        <label className="flex items-start gap-2 text-[11px] cursor-pointer text-[var(--color-ink)]">
                          <input
                            type="checkbox"
                            checked={accessRevokedCheck}
                            onChange={(e) => setAccessRevokedCheck(e.target.checked)}
                            className="mt-0.5 rounded"
                          />
                          <span>I confirm temporary credentials shared during work have been rotated or revoked.</span>
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={acceptFeedback}
                            onChange={(e) => setAcceptFeedback(e.target.value)}
                            placeholder="Optional sign-off note..."
                            className="flex-1 min-h-[38px] rounded-[8px] bg-[var(--color-surface)] border border-[var(--color-line)] px-2.5 py-1 text-xs text-[var(--color-ink)]"
                          />
                          <button
                            type="button"
                            disabled={acceptingDelivery}
                            onClick={async () => {
                              setAcceptingDelivery(true);
                              try {
                                await acceptOrderDelivery(activeOrder.orderId, accessRevokedCheck, acceptFeedback);
                              } finally {
                                setAcceptingDelivery(false);
                              }
                            }}
                            className="px-3 py-1.5 min-h-[38px] rounded-[8px] bg-[#15803D] dark:bg-[#34D399] text-white dark:text-[#0A0F1A] font-semibold text-xs shrink-0 cursor-pointer"
                          >
                            {acceptingDelivery ? 'Saving...' : 'Accept'}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {clientInvoices.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedInvoice(clientInvoices[0])}
                className="w-full min-h-[44px] py-2 px-3 rounded-[10px] border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" />
                <span>View Printable Invoice</span>
              </button>
            )}
          </div>
        </aside>
      </div>

      {selectedInvoice && (
        <InvoicePrintModal
          invoice={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
        />
      )}
    </div>
  );
};
