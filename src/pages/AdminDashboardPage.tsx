import React, { Suspense, lazy, useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  ShieldAlert,
  SlidersHorizontal,
  CheckCircle2,
  XCircle,
  AlertCircle,
  CreditCard,
  Package,
  Users,
  Tv,
  MessageSquare,
  Settings,
  History,
  Download,
  Eye,
  Lock,
  Search,
  PlusCircle,
  RefreshCw,
  Edit2,
  Check,
  Send,
  ExternalLink,
  Wrench,
  Receipt,
  Zap,
  Sparkles,
  ShieldCheck,
  Layers,
  Mail,
  Server,
  Database,
  Megaphone,
} from 'lucide-react';
import { OrderStatus, ServiceItem, PaymentRecord, OrderRecord } from '../types';
import { CamelliaAvatar } from '../services/camelliaService';
import { BrandLogo } from '../components/BrandLogo';
import { BRAND_KIT } from '../services/workEngineService';

const AutomationControlCenter = lazy(() =>
  import('../components/AutomationControlCenter').then((m) => ({ default: m.AutomationControlCenter }))
);
const OrderAiDraftStudio = lazy(() =>
  import('../components/AiDraftStudio').then((m) => ({ default: m.OrderAiDraftStudio }))
);
const ShareKitTab = lazy(() =>
  import('../components/ShareKitTab').then((m) => ({ default: m.ShareKitTab }))
);
const PaymentVerificationConsole = lazy(() =>
  import('../components/PaymentVerificationConsole').then((m) => ({ default: m.PaymentVerificationConsole }))
);
const CamelliaDesk = lazy(() =>
  import('../components/CamelliaDesk').then((m) => ({ default: m.CamelliaDesk }))
);
const GoLiveGate = lazy(() =>
  import('../components/GoLiveGate').then((m) => ({ default: m.GoLiveGate }))
);
const WorkCompletionModal = lazy(() =>
  import('../components/WorkCompletionModal').then((m) => ({ default: m.WorkCompletionModal }))
);
const DesignSystemAuditModal = lazy(() =>
  import('../components/DesignSystemAuditModal').then((m) => ({ default: m.DesignSystemAuditModal }))
);
const GmailIntegrationConsole = lazy(() =>
  import('../components/GmailIntegrationConsole').then((m) => ({ default: m.GmailIntegrationConsole }))
);
const AutonomousOperationsConsole = lazy(() =>
  import('../components/AutonomousOperationsConsole').then((m) => ({ default: m.AutonomousOperationsConsole }))
);
const SupabaseConsole = lazy(() =>
  import('../components/SupabaseConsole').then((m) => ({ default: m.SupabaseConsole }))
);
const Context7Console = lazy(() =>
  import('../components/Context7Console').then((m) => ({ default: m.Context7Console }))
);
const VibeSecConsole = lazy(() =>
  import('../components/VibeSecConsole').then((m) => ({ default: m.VibeSecConsole }))
);
const ActionAdsConsole = lazy(() =>
  import('../components/ActionAdsConsole').then((m) => ({ default: m.ActionAdsConsole }))
);
const AdminAutoVerifyConsole = lazy(() =>
  import('../components/AdminAutoVerifyConsole').then((m) => ({ default: m.AdminAutoVerifyConsole }))
);

const AdminPanelFallback: React.FC = () => (
  <div className="p-8 rounded-2xl border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] text-center text-xs font-mono text-[#475569] dark:text-[#9AA7BD]">
    Loading admin module…
  </div>
);

export const AdminDashboardPage: React.FC = () => {
  const {
    isAdmin,
    loginAdmin,
    claimAdmin,
    logoutAdmin,
    allOrders,
    allPayments,
    allClients,
    allSubscriptions,
    allAuditLogs,
    verifyPayment,
    rejectPayment,
    updateOrderStatus,
    deliverOrder,
    executeOrderWorkEngine,
    createClientAccount,
    resetClientPin,
    toggleClientBlock,
    services,
    updateService,
    addService,
    hideService,
    settings,
    updateSettings,
    allMessages,
    sendMessage,
    supportTickets,
    updateTicketStatus,
    expenses,
    addExpense,
    refreshAdminData,
    theme,
    showToast,
  } = useApp();
  const isDark = theme === 'dark';

  // Admin login & first-run claim form
  const [adminPass, setAdminPass] = useState('');
  const [confirmAdminPass, setConfirmAdminPass] = useState('');
  const [needsAdminClaim, setNeedsAdminClaim] = useState(false);
  const [checkingBootstrap, setCheckingBootstrap] = useState(true);

  useEffect(() => {
    let active = true;
    if (isAdmin) {
      setCheckingBootstrap(false);
      return;
    }
    fetch('/api/admin/bootstrap-status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) {
          setNeedsAdminClaim(Boolean(data.needsClaim));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingBootstrap(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin]);

  // Active admin tab
  const [adminTab, setAdminTab] = useState<
    'overview' | 'auto-verify' | 'camellia' | 'automation' | 'autonomous' | 'supabase' | 'context7' | 'vibesec' | 'ads' | 'email' | 'golive' | 'payments' | 'orders' | 'clients' | 'iptv' | 'catalog' | 'sharekit' | 'messages' | 'tickets' | 'expenses' | 'settings' | 'audit'
  >(() => {
    if (typeof window !== 'undefined') {
      if (window.location.pathname.includes('/auto-verify')) return 'auto-verify';
      if (window.location.pathname.includes('/payments')) return 'payments';
    }
    return 'overview';
  });

  // AI Draft Studio selected order modal
  const [draftStudioOrder, setDraftStudioOrder] = useState<OrderRecord | null>(null);
  const [workEngineOrder, setWorkEngineOrder] = useState<OrderRecord | null>(null);
  const [isDesignAuditOpen, setIsDesignAuditOpen] = useState(false);

  // Search & filter states
  const [clientSearch, setClientSearch] = useState('');
  const [showNewClientForm, setShowNewClientForm] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [newClientWhatsapp, setNewClientWhatsapp] = useState('');
  const [newClientCountry, setNewClientCountry] = useState('Bangladesh');
  const [newClientPin, setNewClientPin] = useState('');
  const [creatingClient, setCreatingClient] = useState(false);
  const [issuedClientCreds, setIssuedClientCreds] = useState<{ clientId: string; pin: string; label: string } | null>(null);
  const [orderFilter, setOrderFilter] = useState<'all' | 'pending' | 'inprogress' | 'delivered'>('all');
  const [orderSearch, setOrderSearch] = useState('');

  // Confirmation modal state for destructive / irreversible actions
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => Promise<unknown> | void;
  } | null>(null);
  const [confirmingAction, setConfirmingAction] = useState(false);

  // Modals state
  const [proofModalUrl, setProofModalUrl] = useState<string | null>(null);
  const [rejectModalPayment, setRejectModalPayment] = useState<PaymentRecord | null>(null);
  const [rejectReason, setRejectReason] = useState('Amount not found on bank statement ending in 3282');
  const [deliverModalOrderId, setDeliverModalOrderId] = useState<string | null>(null);
  const [deliverTitle, setDeliverTitle] = useState('');
  const [deliverSummary, setDeliverSummary] = useState('');
  const [deliverContent, setDeliverContent] = useState('');
  const [deliverFormat, setDeliverFormat] = useState<'txt' | 'md' | 'json'>('txt');

  // Settings form (synced with hydrated settings)
  const [exchangeRateInput, setExchangeRateInput] = useState(settings.exchangeRate);
  const [ownerEmailInput, setOwnerEmailInput] = useState(settings.ownerEmail);
  const [whatsappInput, setWhatsappInput] = useState(settings.whatsappNumber);
  const [calendlyInput, setCalendlyInput] = useState(settings.calendlyUrl);

  useEffect(() => {
    setExchangeRateInput(settings.exchangeRate);
    setOwnerEmailInput(settings.ownerEmail);
    setWhatsappInput(settings.whatsappNumber);
    setCalendlyInput(settings.calendlyUrl);
  }, [settings.exchangeRate, settings.ownerEmail, settings.whatsappNumber, settings.calendlyUrl]);

  // Message reply
  const [replyText, setReplyText] = useState('');
  const [selectedClientForMsg, setSelectedClientForMsg] = useState<string>(allClients[0]?.clientId || '');
  const [selectedOrderForMsg, setSelectedOrderForMsg] = useState<string>('');
  const [isInternalNoteMsg, setIsInternalNoteMsg] = useState(false);

  useEffect(() => {
    if (!selectedClientForMsg && allClients.length > 0) {
      setSelectedClientForMsg(allClients[0].clientId);
    }
  }, [allClients, selectedClientForMsg]);

  useEffect(() => {
    const clientOrders = allOrders.filter((o) => o.clientId === selectedClientForMsg);
    if (clientOrders.length > 0 && !clientOrders.some((o) => o.orderId === selectedOrderForMsg)) {
      setSelectedOrderForMsg(clientOrders[0].orderId);
    } else if (clientOrders.length === 0) {
      setSelectedOrderForMsg('');
    }
  }, [selectedClientForMsg, allOrders, selectedOrderForMsg]);

  // IPTV provision / edit states
  const [showIptvForm, setShowIptvForm] = useState(false);
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [iptvClientId, setIptvClientId] = useState('');
  const [iptvPlan, setIptvPlan] = useState<'1-month' | '2-month' | '6-month' | '12-month'>('1-month');
  const [iptvServerUrl, setIptvServerUrl] = useState('');
  const [iptvCredentials, setIptvCredentials] = useState('');
  const [iptvStatus, setIptvStatus] = useState<'active' | 'expired' | 'suspended'>('active');
  const [savingIptv, setSavingIptv] = useState(false);

  // Catalog add / edit states
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [svcName, setSvcName] = useState('');
  const [svcCategory, setSvcCategory] = useState<ServiceItem['category']>('M R S Services');
  const [svcRateUSD, setSvcRateUSD] = useState('');
  const [svcRateBDT, setSvcRateBDT] = useState('');
  const [svcFixedPriceUSD, setSvcFixedPriceUSD] = useState('');
  const [svcTurnaround, setSvcTurnaround] = useState('24–48 hours');
  const [svcShortDesc, setSvcShortDesc] = useState('');

  // Expense form states
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState<'tools' | 'hosting' | 'fees' | 'other'>('tools');
  const [expAmountUSD, setExpAmountUSD] = useState('');
  const [expDate, setExpDate] = useState(new Date().toISOString().slice(0, 10));
  const [expNotes, setExpNotes] = useState('');

  // Revenue metrics calculation
  const verifiedPayments = allPayments.filter((p) => p.status === 'Verified');
  const totalRevenueUSD = verifiedPayments.reduce((acc, p) => {
    return acc + (p.currency === 'USD' ? p.amount : Math.round(p.amount / (settings.exchangeRate || 100)));
  }, 0);
  const totalRevenueBDT = Math.round(totalRevenueUSD * (settings.exchangeRate || 100));

  const pendingPaymentsCount = allPayments.filter((p) => p.status === 'Payment submitted').length;
  const activeOrdersCount = allOrders.filter((o) => o.status !== 'Delivered' && o.status !== 'Rejected').length;

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (needsAdminClaim) {
      const ok = await claimAdmin(adminPass, confirmAdminPass);
      if (ok) {
        setNeedsAdminClaim(false);
        setAdminPass('');
        setConfirmAdminPass('');
      }
      return;
    }
    await loginAdmin(adminPass);
    setAdminPass('');
  };

  // CSV Exporters
  const exportOrdersCSV = () => {
    const headers = ['OrderId,ClientId,ClientName,Service,AmountUSD,Status,CreatedAt\n'];
    const rows = allOrders.map((o) =>
      `"${o.orderId}","${o.clientId}","${o.clientName}","${o.serviceName}","${o.quoteAmount}","${o.status}","${o.createdAt}"\n`
    );
    const blob = new Blob([...headers, ...rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MRS_Orders_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Export Complete', 'Orders exported to CSV', 'success');
  };

  const exportPaymentsCSV = () => {
    const headers = ['PaymentId,OrderId,ClientId,Method,Amount,Currency,TrxId,Status,CreatedAt\n'];
    const rows = allPayments.map((p) =>
      `"${p.paymentId}","${p.orderId}","${p.clientId}","${p.method}","${p.amount}","${p.currency}","${p.trxId}","${p.status}","${p.createdAt}"\n`
    );
    const blob = new Blob([...headers, ...rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MRS_Payments_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Export Complete', 'Payments exported to CSV', 'success');
  };

  const downloadAccountantPack = async () => {
    try {
      const res = await fetch('/api/admin/accountant-pack');
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast('Export Failed', err.error || 'Could not generate accountant pack from server.', 'error');
        return;
      }
      const data = await res.json();
      const blob = new Blob([data.csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MRS_Foreign_Income_Accountant_Pack_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Accountant Pack Downloaded', `Exported ${data.summary.totalRecords} records. Foreign Income: $${data.summary.totalForeignIncomeUSD}`, 'success');
    } catch (err: any) {
      showToast('Export Error', err?.message || 'Network error while downloading accountant pack.', 'error');
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectModalPayment) return;
    await rejectPayment(rejectModalPayment.paymentId, rejectReason);
    setRejectModalPayment(null);
  };

  const handleConfirmDeliver = async () => {
    if (!deliverModalOrderId || !deliverTitle.trim() || !deliverContent.trim()) return;
    const ok = await deliverOrder(deliverModalOrderId, deliverTitle, deliverSummary, deliverContent, deliverFormat);
    if (!ok) return;
    setDeliverModalOrderId(null);
    setDeliverTitle('');
    setDeliverSummary('');
    setDeliverContent('');
  };

  const handleOrderStatusSelect = (order: OrderRecord, nextStatus: OrderStatus) => {
    if (nextStatus === order.status) return;
    if (nextStatus === 'Rejected' || nextStatus === 'Expired') {
      setConfirmAction({
        title: `Mark Order ${order.orderId} as ${nextStatus}?`,
        message: `This will set ${order.serviceName} for ${order.clientName} (${order.clientId}) to "${nextStatus}". This updates the client portal immediately.`,
        confirmLabel: `Confirm ${nextStatus}`,
        danger: true,
        onConfirm: () => updateOrderStatus(order.orderId, nextStatus),
      });
      return;
    }
    updateOrderStatus(order.orderId, nextStatus);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      ...settings,
      exchangeRate: Number(exchangeRateInput),
      ownerEmail: ownerEmailInput,
      whatsappNumber: whatsappInput,
      calendlyUrl: calendlyInput,
    });
  };

  const handleSendAdminReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedClientForMsg) return;
    const targetOrderId =
      selectedOrderForMsg ||
      allOrders.find((o) => o.clientId === selectedClientForMsg)?.orderId;
    if (!targetOrderId) {
      showToast('No Order Thread', 'Select a client with at least one order thread to dispatch a reply.', 'warning');
      return;
    }
    await sendMessage(replyText.trim(), targetOrderId, true, isInternalNoteMsg, selectedClientForMsg);
    setReplyText('');
    setIsInternalNoteMsg(false);
    showToast('Reply Sent', `Message saved on order ${targetOrderId}`, 'success');
  };

  // IF NOT ADMIN: Show Owner Login or First-Run Setup Gate
  if (!isAdmin) {
    return (
      <div className={`min-h-[80vh] flex flex-col items-center justify-center px-4 py-12 ${isDark ? 'text-[#E6EDF7]' : 'text-[#0B1220]'}`}>
        <div
          className={`w-full max-w-md p-8 rounded-2xl border shadow-2xl space-y-6 ${
            isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200'
          }`}
        >
          <div className="text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h2 className="font-heading font-extrabold text-2xl tracking-tight">
              {needsAdminClaim ? 'Configure Owner Passcode' : 'Executive Owner Console'}
            </h2>
            <p className="text-xs text-slate-400">
              {needsAdminClaim
                ? 'First-run security setup for authorized owner mr216873@gmail.com. Set an 8+ character passcode or configure MRS_ADMIN_PASSWORD in Secrets.'
                : (
                  <>
                    Restricted to authorized owner email: <strong>mr216873@gmail.com</strong>
                  </>
                )}
            </p>
          </div>

          {checkingBootstrap ? (
            <div className="py-6 text-center text-xs text-slate-400">
              Checking owner authorization status...
            </div>
          ) : (
            <form onSubmit={handleAdminLogin} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 font-medium mb-1">
                  {needsAdminClaim ? 'New Owner Passcode (min 8 chars)' : 'Owner Security Key / Password'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                  <input
                    type="password"
                    required
                    minLength={needsAdminClaim ? 8 : undefined}
                    value={adminPass}
                    onChange={(e) => setAdminPass(e.target.value)}
                    placeholder={needsAdminClaim ? 'Choose a strong owner passcode' : 'Enter owner authorization key'}
                    className={`w-full rounded-xl pl-9 pr-3 py-2.5 font-mono text-sm border focus:outline-none focus:ring-1 focus:ring-cyan-500 ${
                      isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                    autoFocus
                  />
                </div>
              </div>

              {needsAdminClaim && (
                <div>
                  <label className="block text-slate-400 font-medium mb-1">
                    Confirm Owner Passcode
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={confirmAdminPass}
                      onChange={(e) => setConfirmAdminPass(e.target.value)}
                      placeholder="Re-enter owner passcode"
                      className={`w-full rounded-xl pl-9 pr-3 py-2.5 font-mono text-sm border focus:outline-none focus:ring-1 focus:ring-cyan-500 ${
                        isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-heading font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow-md"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>{needsAdminClaim ? 'Save Passcode & Unlock Console' : 'Authorize Executive Access'}</span>
              </button>
            </form>
          )}

        </div>
      </div>
    );
  }

  // IF ADMIN AUTHENTICATED: Show Complete Command Center
  return (
    <div className={`min-h-screen py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6 ${isDark ? 'text-[#E6EDF7]' : 'text-[#0B1220]'}`}>
      
      {/* Top Banner */}
      <div
        className={`p-6 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
            <SlidersHorizontal className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-heading font-bold text-lg text-inherit">Owner Executive Command Desk</h2>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40">
                mr216873@gmail.com
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Live payment audits, SLA task tracking, client registry, and automated dispatch.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={exportOrdersCSV}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              isDark
                ? 'border-slate-700 bg-slate-800 text-slate-300 hover:text-white'
                : 'border-slate-300 bg-slate-100 text-slate-700 hover:text-slate-950'
            }`}
          >
            <Download className="w-3.5 h-3.5 text-cyan-500" />
            <span>Export Orders CSV</span>
          </button>

          <button
            onClick={exportPaymentsCSV}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              isDark
                ? 'border-slate-700 bg-slate-800 text-slate-300 hover:text-white'
                : 'border-slate-300 bg-slate-100 text-slate-700 hover:text-slate-950'
            }`}
          >
            <Download className="w-3.5 h-3.5 text-emerald-500" />
            <span>Export Payments CSV</span>
          </button>

          <button
            onClick={downloadAccountantPack}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm ${
              isDark
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
            title="Foreign Income Documentation & Ledger (Section 6)"
          >
            <Download className="w-3.5 h-3.5 text-amber-500" />
            <span>Accountant Pack</span>
          </button>

          <button
            onClick={logoutAdmin}
            className={`p-2 rounded-xl border text-xs ${
              isDark
                ? 'border-slate-700 bg-slate-900 text-slate-400 hover:text-rose-400'
                : 'border-slate-300 bg-white text-slate-600 hover:text-rose-600'
            }`}
            title="Log Out Admin"
          >
            <Lock className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Admin Nav Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-semibold">
        <button
          onClick={() => setAdminTab('overview')}
          className={`px-3.5 py-2 rounded-xl border transition-colors ${
            adminTab === 'overview'
              ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-400'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-slate-400 hover:text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:text-slate-950'
          }`}
        >
          Overview & Metrics
        </button>

        <button
          onClick={() => setAdminTab('camellia')}
          className={`px-3.5 py-2 min-h-[44px] rounded-xl border flex items-center gap-1.5 transition-colors shrink-0 ${
            adminTab === 'camellia'
              ? 'bg-[#6D4AE8] text-white font-bold border-[#6D4AE8] shadow-md ring-1 ring-[#6D4AE8]/30'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-[#A78BFA] hover:text-white'
              : 'bg-white border-slate-300 text-[#6D4AE8] hover:text-slate-950'
          }`}
        >
          <CamelliaAvatar size={16} />
          <span>Camellia Desk</span>
        </button>

        <button
          onClick={() => setAdminTab('golive')}
          className={`px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-colors ${
            adminTab === 'golive'
              ? 'bg-amber-500 text-slate-950 font-bold border-amber-400 shadow-md'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-amber-400 hover:text-white'
              : 'bg-white border-slate-300 text-amber-600 hover:text-slate-950'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Go-Live Gate</span>
        </button>

        <button
          onClick={() => setAdminTab('automation')}
          className={`px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-colors ${
            adminTab === 'automation'
              ? 'bg-cyan-500 text-slate-950 font-bold border-cyan-400 shadow-md ring-1 ring-cyan-500/30'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-cyan-400 hover:text-white'
              : 'bg-white border-slate-300 text-cyan-600 hover:text-slate-950'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>⚡ Automation Engine</span>
        </button>

        <button
          onClick={() => setAdminTab('autonomous')}
          className={`px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-colors ${
            adminTab === 'autonomous'
              ? 'bg-amber-500 text-slate-950 font-bold border-amber-400 shadow-md ring-1 ring-amber-500/30'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-amber-400 hover:text-white'
              : 'bg-white border-slate-300 text-amber-600 hover:text-slate-950'
          }`}
        >
          <Server className="w-3.5 h-3.5" />
          <span>Autonomous Ops (Sec. 16)</span>
        </button>

        <button
          onClick={() => setAdminTab('supabase')}
          className={`px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-colors ${
            adminTab === 'supabase'
              ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-400 shadow-md ring-1 ring-emerald-500/30'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-emerald-400 hover:text-white'
              : 'bg-white border-slate-300 text-emerald-600 hover:text-slate-950'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          <span>Supabase DB</span>
        </button>

        <button
          onClick={() => setAdminTab('context7')}
          className={`px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-colors ${
            adminTab === 'context7'
              ? 'bg-cyan-500 text-slate-950 font-bold border-cyan-400 shadow-md ring-1 ring-cyan-500/30'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-cyan-300 hover:text-white'
              : 'bg-white border-slate-300 text-cyan-600 hover:text-slate-950'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>Context7 (7D)</span>
        </button>

        <button
          onClick={() => setAdminTab('vibesec')}
          className={`px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-colors ${
            adminTab === 'vibesec'
              ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-400 shadow-md ring-1 ring-emerald-500/30'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-emerald-400 hover:text-white'
              : 'bg-white border-slate-300 text-emerald-600 hover:text-slate-950'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>VibeSec Audit</span>
        </button>

        <button
          onClick={() => setAdminTab('ads')}
          className={`px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
            adminTab === 'ads'
              ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-400 shadow-md ring-1 ring-emerald-500/30'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-emerald-300 hover:text-white'
              : 'bg-white border-slate-300 text-emerald-700 hover:text-slate-950'
          }`}
        >
          <Megaphone className="w-3.5 h-3.5" />
          <span>Action & Ads Engine</span>
        </button>

        <button
          onClick={() => setAdminTab('email')}
          className={`px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-colors ${
            adminTab === 'email'
              ? 'bg-cyan-500 text-slate-950 font-bold border-cyan-400 shadow-md ring-1 ring-cyan-500/30'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-cyan-300 hover:text-white'
              : 'bg-white border-slate-300 text-cyan-600 hover:text-slate-950'
          }`}
        >
          <Mail className="w-3.5 h-3.5" />
          <span>Gmail Inbox (Sec. 15)</span>
        </button>

        <button
          onClick={() => setAdminTab('auto-verify')}
          className={`px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
            adminTab === 'auto-verify'
              ? 'bg-cyan-500 text-slate-950 font-bold border-cyan-400'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-cyan-300 hover:text-white'
              : 'bg-white border-slate-300 text-cyan-700 hover:text-slate-950'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Auto-Verify (Lite 6)</span>
        </button>

        <button
          onClick={() => setAdminTab('payments')}
          className={`px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-colors ${
            adminTab === 'payments'
              ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-400'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-slate-400 hover:text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:text-slate-950'
          }`}
        >
          <span>Payments Queue</span>
          {pendingPaymentsCount > 0 && (
            <span className="w-4 h-4 rounded-full bg-amber-400 text-slate-950 font-mono text-[10px] font-bold flex items-center justify-center">
              {pendingPaymentsCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setAdminTab('orders')}
          className={`px-3.5 py-2 rounded-xl border transition-colors ${
            adminTab === 'orders'
              ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-400'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-slate-400 hover:text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:text-slate-950'
          }`}
        >
          Orders ({allOrders.length})
        </button>

        <button
          onClick={() => setAdminTab('clients')}
          className={`px-3.5 py-2 rounded-xl border transition-colors ${
            adminTab === 'clients'
              ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-400'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-slate-400 hover:text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:text-slate-950'
          }`}
        >
          Clients ({allClients.length})
        </button>

        <button
          onClick={() => setAdminTab('iptv')}
          className={`px-3.5 py-2 rounded-xl border transition-colors ${
            adminTab === 'iptv'
              ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-400'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-slate-400 hover:text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:text-slate-950'
          }`}
        >
          IPTV Subscriptions ({allSubscriptions.length})
        </button>

        <button
          onClick={() => setAdminTab('catalog')}
          className={`px-3.5 py-2 rounded-xl border transition-colors ${
            adminTab === 'catalog'
              ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-400'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-slate-400 hover:text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:text-slate-950'
          }`}
        >
          Catalog Manager ({services.length})
        </button>

        <button
          onClick={() => setAdminTab('sharekit')}
          className={`px-3.5 py-2 rounded-xl border transition-colors ${
            adminTab === 'sharekit'
              ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-400'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-slate-400 hover:text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:text-slate-950'
          }`}
        >
          Share Kit & Links
        </button>

        <button
          onClick={() => setAdminTab('messages')}
          className={`px-3.5 py-2 rounded-xl border shrink-0 transition-colors ${
            adminTab === 'messages'
              ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-400'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-slate-400 hover:text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:text-slate-950'
          }`}
        >
          Messages ({allMessages.length})
        </button>

        <button
          onClick={() => setAdminTab('tickets')}
          className={`px-3.5 py-2 rounded-xl border shrink-0 flex items-center gap-1.5 transition-colors ${
            adminTab === 'tickets'
              ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-400'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-slate-400 hover:text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:text-slate-950'
          }`}
        >
          <span>Support Tickets</span>
          {supportTickets.filter((t) => t.status !== 'resolved').length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white font-mono text-[10px] font-bold">
              {supportTickets.filter((t) => t.status !== 'resolved').length}
            </span>
          )}
        </button>

        <button
          onClick={() => setAdminTab('expenses')}
          className={`px-3.5 py-2 rounded-xl border shrink-0 transition-colors ${
            adminTab === 'expenses'
              ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-400'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-slate-400 hover:text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:text-slate-950'
          }`}
        >
          Expenses ({expenses.length})
        </button>

        <button
          onClick={() => setAdminTab('settings')}
          className={`px-3.5 py-2 rounded-xl border shrink-0 transition-colors ${
            adminTab === 'settings'
              ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-400'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-slate-400 hover:text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:text-slate-950'
          }`}
        >
          Settings
        </button>

        <button
          onClick={() => setAdminTab('audit')}
          className={`px-3.5 py-2 rounded-xl border shrink-0 transition-colors ${
            adminTab === 'audit'
              ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-400'
              : isDark
              ? 'bg-[#111B2E] border-[#22314D] text-slate-400 hover:text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:text-slate-950'
          }`}
        >
          Audit Ledger
        </button>
      </div>

      {/* ===================================================================== */}
      {/* 1. OVERVIEW TAB */}
      {/* ===================================================================== */}
      {adminTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            
            <div className={`p-5 rounded-2xl border ${isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200'}`}>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Settled Revenue
              </span>
              <div className="font-mono font-extrabold text-2xl text-emerald-400">
                ${totalRevenueUSD} USD
              </div>
              <span className="text-[11px] text-slate-500 font-mono mt-0.5 block">
                (~{totalRevenueBDT.toLocaleString()} TK)
              </span>
            </div>

            <div className={`p-5 rounded-2xl border ${isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200'}`}>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Pending Verification
              </span>
              <div className="font-mono font-extrabold text-2xl text-amber-400">
                {pendingPaymentsCount} Proofs
              </div>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Awaiting statement audit
              </span>
            </div>

            <div className={`p-5 rounded-2xl border ${isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200'}`}>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Active Projects
              </span>
              <div className="font-mono font-extrabold text-2xl text-cyan-400">
                {activeOrdersCount} Orders
              </div>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Across 22 catalog services
              </span>
            </div>

            <div className={`p-5 rounded-2xl border ${isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200'}`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                Registered Clients
              </span>
              <div className={`font-mono font-extrabold text-2xl ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>
                {allClients.length} Profiles
              </div>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Isolated Client IDs
              </span>
            </div>

          </div>

          {/* Quick Action Alerts */}
          {pendingPaymentsCount > 0 && (
            <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs ${
              isDark ? 'bg-amber-500/10 border-amber-500/30' : 'bg-amber-50 border-amber-300'
            }`}>
              <div className={`flex items-center gap-2.5 ${isDark ? 'text-amber-300' : 'text-amber-800'}`}>
                <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
                <span>
                  You have <strong>{pendingPaymentsCount} payment remittance(s)</strong> awaiting audit against your bKash / Payoneer / Binance statement.
                </span>
              </div>
              <button
                onClick={() => setAdminTab('payments')}
                className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold shrink-0"
              >
                Open Payments Queue
              </button>
            </div>
          )}
        </div>
      )}

      <Suspense fallback={<AdminPanelFallback />}>
        {/* CAMELLIA AUTONOMOUS OPERATIONS DESK */}
        {adminTab === 'camellia' && <CamelliaDesk />}

        {/* PRODUCTION GO-LIVE GATE (13 CHECKS) */}
        {adminTab === 'golive' && <GoLiveGate />}

        {/* AUTOMATION ENGINE CONTROL CENTER */}
        {adminTab === 'automation' && <AutomationControlCenter />}

        {/* SECTION 16: AUTONOMOUS OPERATIONS & SELF-HEALING CONSOLE */}
        {adminTab === 'autonomous' && <AutonomousOperationsConsole />}

        {/* SUPABASE POSTGRESQL ARCHITECTURE & CONNECTION CONSOLE */}
        {adminTab === 'supabase' && <SupabaseConsole />}

        {/* CONTEXT7: 7-DIMENSION OPERATIONAL GROUNDING MANIFEST */}
        {adminTab === 'context7' && <Context7Console />}

        {/* VIBESEC: ENTERPRISE SECURITY AUDIT & HEADERS CONSOLE */}
        {adminTab === 'vibesec' && <VibeSecConsole />}

        {/* LIVE ACTION ENGINE & SPONSORED ADS CONSOLE (RUN MODE) */}
        {adminTab === 'ads' && <ActionAdsConsole />}

        {/* SECTION 15: GMAIL INTEGRATION & UNIFIED EMAIL INBOX */}
        {adminTab === 'email' && <GmailIntegrationConsole />}

        {/* LITE 6 EVIDENCE MODE AUTO-VERIFY CONSOLE */}
        {adminTab === 'auto-verify' && <AdminAutoVerifyConsole />}

        {/* 2. PAYMENTS QUEUE - AUTHORITATIVE VERIFICATION CONSOLE */}
        {adminTab === 'payments' && <PaymentVerificationConsole />}
      </Suspense>

      {/* ===================================================================== */}
      {/* 3. ORDERS QUEUE */}
      {/* ===================================================================== */}
      {adminTab === 'orders' && (() => {
        const filteredOrders = allOrders.filter((o) => {
          const matchesFilter =
            orderFilter === 'all'
              ? true
              : orderFilter === 'pending'
              ? ['Pending', 'Awaiting payment', 'Payment submitted', 'NEEDS_INFO'].includes(o.status)
              : orderFilter === 'inprogress'
              ? ['Verified', 'In progress', 'On hold'].includes(o.status)
              : ['Delivered', 'Completed', 'Rejected', 'Expired'].includes(o.status);

          const q = orderSearch.trim().toLowerCase();
          const matchesSearch =
            !q ||
            o.orderId.toLowerCase().includes(q) ||
            (o.clientName || '').toLowerCase().includes(q) ||
            (o.clientId || '').toLowerCase().includes(q) ||
            (o.serviceName || '').toLowerCase().includes(q);

          return matchesFilter && matchesSearch;
        });

        return (
          <div className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h3 className="font-heading font-bold text-base">Client Orders & SOW Scopes</h3>
                <p className="text-xs text-slate-500">Showing {filteredOrders.length} of {allOrders.length} orders</p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <div className="relative w-full sm:w-64 text-xs">
                  <Search className="w-4 h-4 absolute left-3 top-3.5 text-slate-500" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search Order ID, client, service..."
                    className={`w-full min-h-[44px] rounded-xl pl-9 pr-3 py-2 border ${
                      isDark ? 'bg-[#111B2E] border-[#22314D] text-white' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'pending', label: 'Pending / Pay' },
                    { id: 'inprogress', label: 'In Progress' },
                    { id: 'delivered', label: 'Delivered / Closed' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setOrderFilter(tab.id as any)}
                      className={`px-3 min-h-[44px] rounded-xl border font-semibold transition-colors ${
                        orderFilter === tab.id
                          ? 'bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-slate-950 border-transparent'
                          : isDark
                          ? 'bg-[#111B2E] border-[#22314D] text-slate-300 hover:text-white'
                          : 'bg-white border-slate-300 text-slate-700 hover:text-slate-950'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className={`p-8 rounded-2xl border border-dashed text-center text-xs text-slate-500 ${
                isDark ? 'border-slate-800 bg-[#111B2E]/40' : 'border-slate-300 bg-slate-50'
              }`}>
                No orders match the current filter or search query.
              </div>
            ) : (
              <>
                {/* Mobile Card List (< lg) */}
                <div className="lg:hidden space-y-3">
                  {filteredOrders.map((o) => (
                    <div
                      key={o.orderId}
                      className={`p-4 rounded-2xl border space-y-3 text-xs ${
                        isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200 shadow-sm'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-mono font-bold text-[#0E7C86] dark:text-[#2CC4CF]">{o.orderId}</div>
                          <div className={`font-bold text-sm truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{o.serviceName}</div>
                          <div className="text-[11px] text-slate-500">{o.clientName} · <span className="font-mono">{o.clientId}</span></div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono font-bold text-emerald-500 text-sm">${o.quoteAmount}</div>
                          {o.workState && (
                            <div className="text-[10px] font-mono text-slate-400">
                              Stage {o.workState.activeStage}/8
                            </div>
                          )}
                          {o.workState?.humanCheckup && (
                            <div
                              className={`text-[10px] font-mono font-bold mt-0.5 ${
                                o.workState.humanCheckupStale
                                  ? 'text-amber-400'
                                  : o.workState.humanCheckup.verdict === 'approved'
                                  ? 'text-emerald-400'
                                  : 'text-rose-400'
                              }`}
                            >
                              {o.workState.humanCheckupStale
                                ? 'Re-check needed'
                                : o.workState.humanCheckup.verdict === 'approved'
                                ? `Human ✓ ${o.workState.humanCheckup.score}/100`
                                : 'Changes req.'}
                            </div>
                          )}
                        </div>
                      </div>

                      {o.details && (
                        <p className={`text-[11px] line-clamp-2 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{o.details}</p>
                      )}
                      {o.blockerReason && (
                        <div className="text-[11px] text-rose-400">Hold: {o.blockerReason}</div>
                      )}
                      {o.missingInputs && o.missingInputs.length > 0 && (
                        <div className="text-[11px] text-amber-500">
                          Needs info ({o.missingInputs.length}): {o.missingInputs.join(', ')}
                        </div>
                      )}

                      <div>
                        <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1">Order Status</label>
                        <select
                          value={o.status}
                          onChange={(e) => handleOrderStatusSelect(o, e.target.value as OrderStatus)}
                          className={`w-full min-h-[44px] rounded-xl px-3 py-2 text-xs font-bold border ${
                            isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                          }`}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Awaiting payment">Awaiting payment</option>
                          <option value="Payment submitted">Payment submitted</option>
                          <option value="Verified">Verified</option>
                          <option value="In progress">In progress</option>
                          <option value="On hold">On hold</option>
                          <option value="NEEDS_INFO">Needs info</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Completed">Completed</option>
                          <option value="Rejected">Rejected</option>
                          <option value="Expired">Expired</option>
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          onClick={() => executeOrderWorkEngine(o.orderId)}
                          className="min-h-[44px] px-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Run Engine</span>
                        </button>
                        <button
                          onClick={() => setWorkEngineOrder(o)}
                          className="min-h-[44px] px-3 rounded-xl bg-[#6D4AE8]/15 border border-[#6D4AE8]/30 text-[#6D4AE8] dark:text-[#A78BFA] font-bold text-xs flex items-center justify-center gap-1.5"
                        >
                          <Layers className="w-3.5 h-3.5" />
                          <span>Work Engine</span>
                        </button>
                        <button
                          onClick={() => setDraftStudioOrder(o)}
                          className="min-h-[44px] px-3 rounded-xl bg-[#0E7C86]/15 border border-[#0E7C86]/30 text-[#0E7C86] dark:text-[#2CC4CF] font-bold text-xs flex items-center justify-center gap-1.5"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Studio</span>
                        </button>
                        <button
                          onClick={() => {
                            setDeliverModalOrderId(o.orderId);
                            setDeliverTitle(`${o.serviceName} Final Deliverable`);
                          }}
                          className="min-h-[44px] px-3 rounded-xl bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-slate-950 font-bold text-xs flex items-center justify-center"
                        >
                          Deliver
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table (>= lg) */}
                <div className={`hidden lg:block rounded-2xl border overflow-x-auto ${isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200'}`}>
                  <table className="w-full text-xs text-left">
                    <thead className={`border-b font-mono ${isDark ? 'border-slate-800/80 text-slate-400' : 'border-slate-200 text-slate-600'}`}>
                      <tr>
                        <th className="p-3.5">OrderId</th>
                        <th className="p-3.5">Client</th>
                        <th className="p-3.5">Service</th>
                        <th className="p-3.5">Details</th>
                        <th className="p-3.5">Quote</th>
                        <th className="p-3.5">Status</th>
                        <th className="p-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${isDark ? 'divide-slate-800/40' : 'divide-slate-100'}`}>
                      {filteredOrders.map((o) => (
                        <tr key={o.orderId} className={`transition-colors ${isDark ? 'hover:bg-slate-900/30' : 'hover:bg-slate-50'}`}>
                          <td className="p-3.5 font-mono font-bold text-[#0E7C86] dark:text-[#2CC4CF] whitespace-nowrap">
                            <div>{o.orderId}</div>
                            {o.workState && (
                              <div className="text-[10px] font-normal text-slate-400 mt-0.5">
                                Stage {o.workState.activeStage}/8 · {o.workState.jobState}
                              </div>
                            )}
                            {o.workState?.humanCheckup && (
                              <div
                                className={`text-[10px] font-semibold mt-0.5 ${
                                  o.workState.humanCheckupStale
                                    ? 'text-amber-400'
                                    : o.workState.humanCheckup.verdict === 'approved'
                                    ? 'text-emerald-400'
                                    : 'text-rose-400'
                                }`}
                              >
                                {o.workState.humanCheckupStale
                                  ? 'Checkup stale — re-check'
                                  : o.workState.humanCheckup.verdict === 'approved'
                                  ? `Human Checkup ✓ ${o.workState.humanCheckup.score}/100`
                                  : 'Human Checkup: Changes Req.'}
                              </div>
                            )}
                          </td>
                          <td className="p-3.5">
                            <div className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{o.clientName}</div>
                            <div className="font-mono text-[10px] text-slate-500">{o.clientId}</div>
                          </td>
                          <td className="p-3.5 font-medium">{o.serviceName}</td>
                          <td className={`p-3.5 max-w-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                            <div className="truncate">{o.details}</div>
                            {o.blockerReason && (
                              <div className="text-[10px] text-rose-400 truncate mt-0.5">Hold: {o.blockerReason}</div>
                            )}
                            {o.missingInputs && o.missingInputs.length > 0 && (
                              <div className="text-[10px] text-amber-400 truncate mt-0.5">
                                Needs info ({o.missingInputs.length}): {o.missingInputs.join(', ')}
                              </div>
                            )}
                            {o.isClockPaused && !o.blockerReason && !(o.missingInputs && o.missingInputs.length > 0) && (
                              <div className="text-[10px] text-amber-400 truncate mt-0.5">Timer paused</div>
                            )}
                          </td>
                          <td className="p-3.5 font-mono font-bold text-emerald-500">${o.quoteAmount}</td>
                          <td className="p-3.5">
                            <select
                              value={o.status}
                              onChange={(e) => handleOrderStatusSelect(o, e.target.value as OrderStatus)}
                              className={`rounded-lg px-2.5 py-1.5 min-h-[36px] text-[11px] font-bold border ${
                                isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-100 border-slate-300 text-slate-900'
                              }`}
                            >
                              <option value="Pending">Pending</option>
                              <option value="Awaiting payment">Awaiting payment</option>
                              <option value="Payment submitted">Payment submitted</option>
                              <option value="Verified">Verified</option>
                              <option value="In progress">In progress</option>
                              <option value="On hold">On hold</option>
                              <option value="NEEDS_INFO">Needs info</option>
                              <option value="Delivered">Delivered</option>
                              <option value="Completed">Completed</option>
                              <option value="Rejected">Rejected</option>
                              <option value="Expired">Expired</option>
                            </select>
                          </td>
                          <td className="p-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              {(o.revisionsUsed ?? 0) > 0 && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/10 border border-amber-500/30 text-amber-400">
                                  Rev {o.revisionsUsed}/{o.revisionsTotal || 2}
                                </span>
                              )}
                              <button
                                onClick={() => executeOrderWorkEngine(o.orderId)}
                                className="px-2.5 py-1.5 min-h-[36px] rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/25 font-bold text-[11px] flex items-center gap-1 transition-colors"
                                title="Run Server Real Work Engine & QC"
                              >
                                <RefreshCw className="w-3 h-3" />
                                <span>Run Engine</span>
                              </button>

                              <button
                                onClick={() => setWorkEngineOrder(o)}
                                className="px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#6D4AE8]/15 border border-[#6D4AE8]/30 text-[#6D4AE8] dark:text-[#A78BFA] hover:bg-[#6D4AE8]/25 font-bold text-[11px] flex items-center gap-1 transition-colors"
                                title="Open Section 7 Universal Work Engine (8 Stages)"
                              >
                                <Layers className="w-3 h-3" />
                                <span>Work Engine</span>
                              </button>

                              <button
                                onClick={() => setDraftStudioOrder(o)}
                                className="px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#0E7C86]/15 border border-[#0E7C86]/30 text-[#0E7C86] dark:text-[#2CC4CF] hover:bg-[#0E7C86]/25 font-bold text-[11px] flex items-center gap-1 transition-colors"
                                title="Open Camellia Studio with side-by-side QA"
                              >
                                <Sparkles className="w-3 h-3" />
                                <span>Studio</span>
                              </button>

                              <button
                                onClick={() => {
                                  setDeliverModalOrderId(o.orderId);
                                  setDeliverTitle(`${o.serviceName} Final Deliverable`);
                                }}
                                className="px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#0E7C86] dark:bg-[#2CC4CF] hover:opacity-90 text-white dark:text-slate-950 font-bold text-[11px] transition-colors"
                              >
                                Deliver
                              </button>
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
        );
      })()}

      {/* ===================================================================== */}
      {/* 4. CLIENTS REGISTRY */}
      {/* ===================================================================== */}
      {adminTab === 'clients' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="font-heading font-bold text-base">Client Accounts Registry (Server-Stored)</h3>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
              <div className="relative w-full sm:w-64 text-xs">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="text"
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  placeholder="Search Client ID or name..."
                  className={`w-full rounded-xl pl-9 pr-3 py-2 border ${
                    isDark ? 'bg-[#111B2E] border-[#22314D] text-white' : 'bg-white border-slate-300 text-slate-900'
                  }`}
                />
              </div>
              <button
                type="button"
                onClick={() => setShowNewClientForm((v) => !v)}
                className="px-3 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shrink-0"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>{showNewClientForm ? 'Close' : 'Issue Client ID & PIN'}</span>
              </button>
            </div>
          </div>

          {issuedClientCreds && (
            <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-bold text-emerald-300">{issuedClientCreds.label}</div>
                <p className="text-slate-300 mt-0.5">
                  Client ID: <strong className="font-mono text-white">{issuedClientCreds.clientId}</strong> · Server-Stored PIN:{' '}
                  <strong className="font-mono text-amber-300">{issuedClientCreds.pin}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIssuedClientCreds(null)}
                className="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs self-start sm:self-center"
              >
                Dismiss
              </button>
            </div>
          )}

          {showNewClientForm && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newClientName.trim() || !newClientEmail.trim()) return;
                setCreatingClient(true);
                try {
                  const res = await createClientAccount({
                    name: newClientName.trim(),
                    email: newClientEmail.trim(),
                    whatsapp: newClientWhatsapp.trim(),
                    country: newClientCountry.trim(),
                    pin: newClientPin.trim() || undefined,
                  });
                  setIssuedClientCreds({
                    clientId: res.client.clientId,
                    pin: res.plainPin,
                    label: 'New Client Account Created on Server',
                  });
                  setNewClientName('');
                  setNewClientEmail('');
                  setNewClientWhatsapp('');
                  setNewClientPin('');
                  setShowNewClientForm(false);
                } catch {}
                setCreatingClient(false);
              }}
              className={`p-4 rounded-2xl border grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs ${
                isDark ? 'bg-[#111B2E] border-cyan-500/30' : 'bg-white border-slate-200'
              }`}
            >
              <input
                type="text"
                required
                value={newClientName}
                onChange={(e) => setNewClientName(e.target.value)}
                placeholder="Client Full Name *"
                className={`rounded-xl px-3 py-2 border ${isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300'}`}
              />
              <input
                type="email"
                required
                value={newClientEmail}
                onChange={(e) => setNewClientEmail(e.target.value)}
                placeholder="Client Email *"
                className={`rounded-xl px-3 py-2 border ${isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300'}`}
              />
              <input
                type="text"
                value={newClientWhatsapp}
                onChange={(e) => setNewClientWhatsapp(e.target.value)}
                placeholder="WhatsApp (+880...)"
                className={`rounded-xl px-3 py-2 border ${isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300'}`}
              />
              <input
                type="text"
                maxLength={6}
                inputMode="numeric"
                value={newClientPin}
                onChange={(e) => setNewClientPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="6-Digit PIN (auto if blank)"
                className={`rounded-xl px-3 py-2 font-mono border ${isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300'}`}
              />
              <button
                type="submit"
                disabled={creatingClient}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold disabled:opacity-50"
              >
                {creatingClient ? 'Saving...' : 'Create on Server'}
              </button>
            </form>
          )}

          {(() => {
            const filteredClients = allClients.filter((c) => {
              const q = clientSearch.toLowerCase();
              return c.clientId.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q);
            });

            const askResetPin = (clientId: string, name: string) => {
              setConfirmAction({
                title: `Reset 6-Digit PIN for ${clientId}?`,
                message: `The current portal PIN for ${name} will be invalidated immediately and replaced with a new PIN.`,
                confirmLabel: 'Reset PIN',
                danger: true,
                onConfirm: async () => {
                  try {
                    const pin = await resetClientPin(clientId);
                    setIssuedClientCreds({
                      clientId,
                      pin,
                      label: 'Client PIN Rotated & Stored on Server',
                    });
                  } catch {}
                },
              });
            };

            const askToggleBlock = (clientId: string, name: string, isActive: boolean) => {
              setConfirmAction({
                title: `${isActive ? 'Block' : 'Unblock'} Client ${clientId}?`,
                message: isActive
                  ? `${name} will be blocked from signing in to the Client Portal until unblocked.`
                  : `${name} will regain access to the Client Portal.`,
                confirmLabel: isActive ? 'Block Client' : 'Unblock Client',
                danger: isActive,
                onConfirm: () => toggleClientBlock(clientId),
              });
            };

            return (
              <>
                {/* Mobile Card List (< lg) */}
                <div className="lg:hidden space-y-3">
                  {filteredClients.map((c) => (
                    <div
                      key={c.clientId}
                      className={`p-4 rounded-2xl border space-y-3 text-xs ${
                        isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200 shadow-sm'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-mono font-bold text-[#0E7C86] dark:text-[#2CC4CF]">{c.clientId}</div>
                          <div className={`font-bold text-sm truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{c.name}</div>
                          <div className="text-[11px] text-slate-500 break-all">{c.email}</div>
                          {c.whatsapp && <div className="text-[11px] text-slate-500">{c.whatsapp}</div>}
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                          c.status === 'active' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                        }`}>
                          {c.status}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-200 dark:border-slate-800">
                        <span>{c.country}</span>
                        <span className="font-mono">{new Date(c.createdAt).toLocaleDateString()}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => askResetPin(c.clientId, c.name)}
                          className={`flex-1 min-h-[44px] px-3 rounded-xl border text-xs font-semibold ${
                            isDark
                              ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-slate-700'
                              : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
                          }`}
                        >
                          Reset PIN
                        </button>
                        <button
                          onClick={() => askToggleBlock(c.clientId, c.name, c.status === 'active')}
                          className={`flex-1 min-h-[44px] px-3 rounded-xl text-xs font-bold ${
                            c.status === 'active'
                              ? 'bg-rose-500/10 border border-rose-500/30 text-rose-500 hover:bg-rose-500/20'
                              : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/20'
                          }`}
                        >
                          {c.status === 'active' ? 'Block' : 'Unblock'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table (>= lg) */}
                <div className={`hidden lg:block rounded-2xl border overflow-x-auto ${isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200'}`}>
                  <table className="w-full text-xs text-left">
                    <thead className={`border-b font-mono ${isDark ? 'border-slate-800/80 text-slate-400' : 'border-slate-200 text-slate-600'}`}>
                      <tr>
                        <th className="p-3.5">Client ID</th>
                        <th className="p-3.5">Name</th>
                        <th className="p-3.5">Contact</th>
                        <th className="p-3.5">Country</th>
                        <th className="p-3.5">Status</th>
                        <th className="p-3.5">Registered</th>
                        <th className="p-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${isDark ? 'divide-slate-800/40' : 'divide-slate-100'}`}>
                      {filteredClients.map((c) => (
                        <tr key={c.clientId} className={`transition-colors ${isDark ? 'hover:bg-slate-900/30' : 'hover:bg-slate-50'}`}>
                          <td className="p-3.5 font-mono font-bold text-[#0E7C86] dark:text-[#2CC4CF] whitespace-nowrap">{c.clientId}</td>
                          <td className={`p-3.5 font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{c.name}</td>
                          <td className={isDark ? 'p-3.5 text-slate-300' : 'p-3.5 text-slate-700'}>
                            <div>{c.email}</div>
                            <div className="text-[10px] text-slate-500">{c.whatsapp}</div>
                          </td>
                          <td className="p-3.5 text-slate-500">{c.country}</td>
                          <td className="p-3.5">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              c.status === 'active' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                            }`}>
                              {c.status}
                            </span>
                          </td>
                          <td className="p-3.5 font-mono text-[11px] text-slate-500">
                            {new Date(c.createdAt).toLocaleDateString()}
                          </td>
                          <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              onClick={() => askResetPin(c.clientId, c.name)}
                              className={`px-2.5 py-1.5 min-h-[36px] rounded-lg border text-[11px] font-semibold ${
                                isDark
                                  ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-slate-700'
                                  : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
                              }`}
                              title="Generate new 6-digit access PIN"
                            >
                              Reset PIN
                            </button>
                            <button
                              onClick={() => askToggleBlock(c.clientId, c.name, c.status === 'active')}
                              className={`px-2.5 py-1.5 min-h-[36px] rounded-lg text-[11px] font-bold ${
                                c.status === 'active'
                                  ? 'bg-rose-500/10 border border-rose-500/30 text-rose-500 hover:bg-rose-500/20'
                                  : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/20'
                              }`}
                            >
                              {c.status === 'active' ? 'Block' : 'Unblock'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* ===================================================================== */}
      {/* 5. IPTV SUBSCRIPTIONS */}
      {/* ===================================================================== */}
      {adminTab === 'iptv' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="font-heading font-bold text-base">IPTV Subscriptions & Credentials Management</h3>
            <button
              type="button"
              onClick={() => {
                setEditingSubId(null);
                setIptvClientId(allClients[0]?.clientId || '');
                setIptvPlan('1-month');
                setIptvServerUrl('');
                setIptvCredentials('');
                setIptvStatus('active');
                setShowIptvForm((v) => !v);
              }}
              className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 self-start sm:self-auto"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{showIptvForm && !editingSubId ? 'Close Form' : 'Provision IPTV Pass'}</span>
            </button>
          </div>

          {showIptvForm && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!iptvClientId.trim()) return;
                setSavingIptv(true);
                try {
                  const targetClient = allClients.find((c) => c.clientId === iptvClientId.trim());
                  const url = editingSubId ? `/api/admin/subscriptions/${editingSubId}` : '/api/admin/subscriptions';
                  const method = editingSubId ? 'PUT' : 'POST';
                  const res = await fetch(url, {
                    method,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      clientId: iptvClientId.trim(),
                      clientName: targetClient?.name || iptvClientId.trim(),
                      clientEmail: targetClient?.email || '',
                      plan: iptvPlan,
                      status: iptvStatus,
                      serverUrl: iptvServerUrl.trim(),
                      credentials: iptvCredentials.trim(),
                    }),
                  });
                  if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    showToast('IPTV Save Failed', err.error || 'Could not save subscription.', 'error');
                  } else {
                    await refreshAdminData();
                    showToast(
                      editingSubId ? 'Subscription Updated' : 'IPTV Pass Provisioned',
                      `Saved for client ${iptvClientId.trim()}`,
                      'success'
                    );
                    setShowIptvForm(false);
                    setEditingSubId(null);
                  }
                } finally {
                  setSavingIptv(false);
                }
              }}
              className={`p-4 rounded-2xl border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs ${
                isDark ? 'bg-[#111B2E] border-cyan-500/30' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div>
                <label className="block text-slate-500 mb-1">Client ID *</label>
                <select
                  value={iptvClientId}
                  onChange={(e) => setIptvClientId(e.target.value)}
                  disabled={Boolean(editingSubId)}
                  className={`w-full rounded-xl px-3 py-2 border ${
                    isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                >
                  {allClients.map((c) => (
                    <option key={c.clientId} value={c.clientId}>
                      {c.clientId} ({c.name})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Plan</label>
                <select
                  value={iptvPlan}
                  onChange={(e) => setIptvPlan(e.target.value as any)}
                  className={`w-full rounded-xl px-3 py-2 border ${
                    isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                >
                  <option value="1-month">1-month</option>
                  <option value="2-month">2-month</option>
                  <option value="6-month">6-month</option>
                  <option value="12-month">12-month</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Status</label>
                <select
                  value={iptvStatus}
                  onChange={(e) => setIptvStatus(e.target.value as any)}
                  className={`w-full rounded-xl px-3 py-2 border ${
                    isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                >
                  <option value="active">active</option>
                  <option value="suspended">suspended</option>
                  <option value="expired">expired</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Server Portal URL</label>
                <input
                  type="text"
                  value={iptvServerUrl}
                  onChange={(e) => setIptvServerUrl(e.target.value)}
                  placeholder="http://xtream.example.com:8080"
                  className={`w-full rounded-xl px-3 py-2 border font-mono ${
                    isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Xtream / M3U Credentials</label>
                <input
                  type="text"
                  value={iptvCredentials}
                  onChange={(e) => setIptvCredentials(e.target.value)}
                  placeholder="User: ... | Pass: ..."
                  className={`w-full rounded-xl px-3 py-2 border font-mono ${
                    isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
              </div>

              <div className="flex items-end gap-2">
                <button
                  type="submit"
                  disabled={savingIptv}
                  className="flex-1 py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold disabled:opacity-50"
                >
                  {savingIptv ? 'Saving...' : editingSubId ? 'Update' : 'Save Pass'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowIptvForm(false);
                    setEditingSubId(null);
                  }}
                  className={`py-2 px-3 rounded-xl border ${isDark ? 'border-slate-700 text-slate-300' : 'border-slate-300 text-slate-700'}`}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Mobile Card List (< lg) */}
          <div className="lg:hidden space-y-3">
            {allSubscriptions.map((sub) => (
              <div
                key={sub.subscriptionId}
                className={`p-4 rounded-2xl border space-y-2.5 text-xs ${
                  isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono font-bold text-[#0E7C86] dark:text-[#2CC4CF]">{sub.subscriptionId}</div>
                    <div className="font-semibold text-sm">{sub.clientName} ({sub.clientId})</div>
                  </div>
                  <span className={`px-2 py-0.5 rounded font-bold text-[10px] uppercase ${
                    sub.status === 'active'
                      ? 'bg-emerald-500/10 text-emerald-500'
                      : sub.status === 'suspended'
                      ? 'bg-amber-500/10 text-amber-500'
                      : 'bg-rose-500/10 text-rose-500'
                  }`}>
                    {sub.status}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                  <span className="font-bold uppercase text-slate-700 dark:text-slate-300">{sub.plan}</span>
                  <span>{new Date(sub.startDate).toLocaleDateString()} – {new Date(sub.endDate).toLocaleDateString()}</span>
                </div>
                <div className={`p-2 rounded-lg font-mono text-[11px] break-all ${isDark ? 'bg-slate-900/60 text-slate-300' : 'bg-slate-50 text-slate-700'}`}>
                  {sub.credentials || 'Pending creation'}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingSubId(sub.subscriptionId);
                    setIptvClientId(sub.clientId);
                    setIptvPlan((sub.plan as any) || '1-month');
                    setIptvStatus((sub.status as any) || 'active');
                    setIptvServerUrl(sub.serverUrl || '');
                    setIptvCredentials(sub.credentials || '');
                    setShowIptvForm(true);
                  }}
                  className={`w-full min-h-[44px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
                    isDark
                      ? 'bg-slate-800 border-slate-700 text-[#2CC4CF] hover:bg-slate-700'
                      : 'bg-slate-100 border-slate-300 text-[#0E7C86] hover:bg-slate-200'
                  }`}
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Subscription</span>
                </button>
              </div>
            ))}
          </div>

          {/* Desktop Table (>= lg) */}
          <div className={`hidden lg:block rounded-2xl border overflow-x-auto ${isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200'}`}>
            <table className="w-full text-xs text-left">
              <thead className={`border-b font-mono ${isDark ? 'border-slate-800/80 text-slate-400' : 'border-slate-200 text-slate-600'}`}>
                <tr>
                  <th className="p-3.5">Sub ID</th>
                  <th className="p-3.5">Client</th>
                  <th className="p-3.5">Plan</th>
                  <th className="p-3.5">Valid Range</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Credentials (Client Visible)</th>
                  <th className="p-3.5 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-800/40' : 'divide-slate-100'}`}>
                {allSubscriptions.map((sub) => (
                  <tr key={sub.subscriptionId} className={`transition-colors ${isDark ? 'hover:bg-slate-900/30' : 'hover:bg-slate-50'}`}>
                    <td className="p-3.5 font-mono text-[#0E7C86] dark:text-[#2CC4CF] font-bold whitespace-nowrap">{sub.subscriptionId}</td>
                    <td className="p-3.5 font-medium">{sub.clientName} ({sub.clientId})</td>
                    <td className="p-3.5 font-bold uppercase whitespace-nowrap">{sub.plan}</td>
                    <td className="p-3.5 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {new Date(sub.startDate).toLocaleDateString()} – {new Date(sub.endDate).toLocaleDateString()}
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                        sub.status === 'active'
                          ? 'bg-emerald-500/10 text-emerald-500'
                          : sub.status === 'suspended'
                          ? 'bg-amber-500/10 text-amber-500'
                          : 'bg-rose-500/10 text-rose-500'
                      }`}>
                        {sub.status}
                      </span>
                    </td>
                    <td className={`p-3.5 font-mono text-[11px] max-w-xs truncate ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      {sub.credentials || 'Pending creation'}
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSubId(sub.subscriptionId);
                          setIptvClientId(sub.clientId);
                          setIptvPlan((sub.plan as any) || '1-month');
                          setIptvStatus((sub.status as any) || 'active');
                          setIptvServerUrl(sub.serverUrl || '');
                          setIptvCredentials(sub.credentials || '');
                          setShowIptvForm(true);
                        }}
                        className={`px-2.5 py-1.5 min-h-[36px] rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 ${
                          isDark
                            ? 'bg-slate-800 border-slate-700 text-[#2CC4CF] hover:bg-slate-700'
                            : 'bg-slate-100 border-slate-300 text-[#0E7C86] hover:bg-slate-200'
                        }`}
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 6. CATALOG MANAGER */}
      {/* ===================================================================== */}
      {adminTab === 'catalog' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="font-heading font-bold text-base">Service Catalog Manager ({services.length} Services)</h3>
            <button
              type="button"
              onClick={() => {
                setEditingServiceId(null);
                setSvcName('');
                setSvcCategory('M R S Services');
                setSvcRateUSD('$25');
                setSvcRateBDT('2,500 ৳');
                setSvcFixedPriceUSD('25');
                setSvcTurnaround('24–48 hours');
                setSvcShortDesc('');
                setShowServiceForm((v) => !v);
              }}
              className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 self-start sm:self-auto"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{showServiceForm && !editingServiceId ? 'Close Form' : 'Add New Service'}</span>
            </button>
          </div>

          {showServiceForm && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!svcName.trim()) return;
                const numericPrice = Number(svcFixedPriceUSD) || 25;
                if (editingServiceId) {
                  const target = services.find((s) => s.id === editingServiceId);
                  if (target) {
                    await updateService({
                      ...target,
                      name: svcName.trim(),
                      category: svcCategory,
                      rateUSD: svcRateUSD.trim() || target.rateUSD,
                      rateBDT: svcRateBDT.trim() || target.rateBDT,
                      fixedPriceUSD: numericPrice,
                      typicalTurnaround: svcTurnaround.trim() || target.typicalTurnaround,
                      shortDescription: svcShortDesc.trim() || target.shortDescription,
                    });
                  }
                } else {
                  const slugBase = svcName
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/(^-|-$)/g, '');
                  const newId = `custom-${slugBase || Date.now().toString(36)}`;
                  const newService: ServiceItem = {
                    id: newId,
                    serviceId: `S-CUS-${Math.floor(100 + Math.random() * 900)}`,
                    slug: newId,
                    shortCode: newId.slice(0, 6).toUpperCase(),
                    category: svcCategory,
                    name: svcName.trim(),
                    shortDescription: svcShortDesc.trim() || 'Custom digital engineering service package.',
                    inclusions: ['Direct Owner Execution', 'QA Verified Delivery', 'Portal Tracking'],
                    typicalTurnaround: svcTurnaround.trim() || '24–48 hours',
                    priceType: 'fixed',
                    fixedPriceUSD: numericPrice,
                    rateUSD: svcRateUSD.trim() || `$${numericPrice}`,
                    rateBDT: svcRateBDT.trim() || `${Math.round(numericPrice * (settings.exchangeRate || 100)).toLocaleString()} ৳`,
                    currency: 'USD',
                    active: true,
                    sortOrder: services.length + 1,
                    icon: 'sparkles',
                    paymentTimingNewClient: 'mode_b',
                    paymentTimingTrustedClient: 'mode_a',
                    depositPercent: 50,
                    lockableDeliverables: true,
                    viewCount: 0,
                    orderCount: 0,
                  };
                  await addService(newService);
                }
                setShowServiceForm(false);
                setEditingServiceId(null);
              }}
              className={`p-4 rounded-2xl border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs ${
                isDark ? 'bg-[#111B2E] border-cyan-500/30' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div>
                <label className="block text-slate-500 mb-1">Service Name *</label>
                <input
                  type="text"
                  required
                  value={svcName}
                  onChange={(e) => setSvcName(e.target.value)}
                  className={`w-full rounded-xl px-3 py-2 border ${isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Category</label>
                <select
                  value={svcCategory}
                  onChange={(e) => setSvcCategory(e.target.value as ServiceItem['category'])}
                  className={`w-full rounded-xl px-3 py-2 border ${isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                >
                  <option value="M R S Services">M R S Services</option>
                  <option value="Gravatar Services">Gravatar Services</option>
                  <option value="M R S IPTV">M R S IPTV</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Base Price (USD numeric)</label>
                <input
                  type="number"
                  value={svcFixedPriceUSD}
                  onChange={(e) => setSvcFixedPriceUSD(e.target.value)}
                  className={`w-full rounded-xl px-3 py-2 border font-mono ${isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Display Rate USD</label>
                <input
                  type="text"
                  value={svcRateUSD}
                  onChange={(e) => setSvcRateUSD(e.target.value)}
                  placeholder="$25 or $12/hr"
                  className={`w-full rounded-xl px-3 py-2 border font-mono ${isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Display Rate BDT</label>
                <input
                  type="text"
                  value={svcRateBDT}
                  onChange={(e) => setSvcRateBDT(e.target.value)}
                  placeholder="2,500 ৳"
                  className={`w-full rounded-xl px-3 py-2 border font-mono ${isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Typical Turnaround</label>
                <input
                  type="text"
                  value={svcTurnaround}
                  onChange={(e) => setSvcTurnaround(e.target.value)}
                  className={`w-full rounded-xl px-3 py-2 border ${isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-slate-500 mb-1">Short Description</label>
                <input
                  type="text"
                  value={svcShortDesc}
                  onChange={(e) => setSvcShortDesc(e.target.value)}
                  className={`w-full rounded-xl px-3 py-2 border ${isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowServiceForm(false);
                    setEditingServiceId(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg border ${isDark ? 'border-slate-700 text-slate-300' : 'border-slate-300 text-slate-700'}`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold"
                >
                  {editingServiceId ? 'Save Changes on Server' : 'Publish to Catalog'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {services.map((svc) => (
              <div
                key={svc.id}
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                  isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`font-bold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>{svc.name}</span>
                    <span className="font-mono text-[10px] text-cyan-500">({svc.category})</span>
                  </div>
                  <div className="font-mono text-emerald-500 mt-0.5">{svc.rateUSD} / {svc.rateBDT}</div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingServiceId(svc.id);
                      setSvcName(svc.name);
                      setSvcCategory(svc.category);
                      setSvcRateUSD(svc.rateUSD);
                      setSvcRateBDT(svc.rateBDT);
                      setSvcFixedPriceUSD(String(svc.fixedPriceUSD ?? svc.minPriceUSD ?? 25));
                      setSvcTurnaround(svc.typicalTurnaround);
                      setSvcShortDesc(svc.shortDescription);
                      setShowServiceForm(true);
                    }}
                    className={`px-2.5 py-1 rounded border text-[11px] font-semibold flex items-center gap-1 ${
                      isDark
                        ? 'bg-slate-800 border-slate-700 text-cyan-300 hover:bg-slate-700'
                        : 'bg-slate-100 border-slate-300 text-cyan-700 hover:bg-slate-200'
                    }`}
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => {
                      if (svc.active) {
                        setConfirmAction({
                          title: `Hide "${svc.name}" from public catalog?`,
                          message: 'Clients will no longer see this service in the public catalog until reactivated.',
                          confirmLabel: 'Hide Service',
                          danger: true,
                          onConfirm: () => hideService(svc.id),
                        });
                      } else {
                        hideService(svc.id);
                      }
                    }}
                    className={`px-3 py-1.5 min-h-[36px] rounded-lg text-[11px] font-bold ${
                      svc.active
                        ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30'
                        : 'bg-rose-500/10 text-rose-500 border border-rose-500/30'
                    }`}
                  >
                    {svc.active ? 'Active' : 'Hidden'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SHARE KIT & SERVICE DIRECT LINKS */}
      {/* ===================================================================== */}
      {adminTab === 'sharekit' && <ShareKitTab />}

      {/* ===================================================================== */}
      {/* 6B. MESSAGES INBOX */}
      {/* ===================================================================== */}
      {adminTab === 'messages' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className={`rounded-2xl border p-4 space-y-3 ${isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200 shadow-sm'}`}>
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-sm flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-cyan-500" />
                <span>Client Threads ({allClients.length})</span>
              </h3>
            </div>
            <div className="space-y-1.5 max-h-[420px] overflow-y-auto custom-scrollbar">
              {allClients.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">No registered client profiles yet.</p>
              ) : (
                allClients.map((c) => {
                  const count = allMessages.filter((m) => m.clientId === c.clientId).length;
                  const active = selectedClientForMsg === c.clientId;
                  return (
                    <button
                      key={c.clientId}
                      type="button"
                      onClick={() => setSelectedClientForMsg(c.clientId)}
                      className={`w-full text-left p-2.5 rounded-xl border text-xs transition-colors ${
                        active
                          ? 'bg-cyan-500/15 border-cyan-500/50'
                          : isDark
                          ? 'bg-[#16233B]/60 border-[#22314D] hover:border-slate-600'
                          : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`font-bold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{c.name}</span>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-500">{count}</span>
                      </div>
                      <div className="font-mono text-[10px] text-slate-500 mt-0.5">{c.clientId} · {c.email}</div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className={`lg:col-span-2 rounded-2xl border flex flex-col min-h-[380px] max-h-[560px] ${
            isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200 shadow-sm'
          }`}>
            <div className={`p-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
              isDark ? 'border-[#22314D]' : 'border-slate-200'
            }`}>
              <div>
                <div className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {allClients.find((c) => c.clientId === selectedClientForMsg)?.name || 'Select a Client'}
                </div>
                <div className="font-mono text-[10px] text-slate-500">{selectedClientForMsg || 'No Client Selected'}</div>
              </div>
              {selectedClientForMsg && (
                <select
                  value={selectedOrderForMsg}
                  onChange={(e) => setSelectedOrderForMsg(e.target.value)}
                  className={`rounded-lg px-2.5 py-1.5 border font-mono text-[11px] ${
                    isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                >
                  {allOrders.filter((o) => o.clientId === selectedClientForMsg).length === 0 ? (
                    <option value="">No order thread available</option>
                  ) : (
                    allOrders
                      .filter((o) => o.clientId === selectedClientForMsg)
                      .map((o) => (
                        <option key={o.orderId} value={o.orderId}>
                          {o.orderId} — {o.serviceName}
                        </option>
                      ))
                  )}
                </select>
              )}
            </div>

            <div className="flex-1 p-4 space-y-2.5 overflow-y-auto custom-scrollbar text-xs">
              {allMessages
                .filter((m) => m.clientId === selectedClientForMsg && (!selectedOrderForMsg || !m.orderId || m.orderId === selectedOrderForMsg))
                .map((m) => (
                  <div
                    key={m.id}
                    className={`p-3 rounded-xl max-w-[85%] ${
                      m.isInternalNote
                        ? isDark
                          ? 'ml-auto bg-amber-500/10 border border-amber-500/30 text-amber-200'
                          : 'ml-auto bg-amber-50 border border-amber-300 text-amber-900'
                        : m.sender === 'admin'
                        ? isDark
                          ? 'ml-auto bg-cyan-500/15 border border-cyan-500/30 text-slate-100'
                          : 'ml-auto bg-cyan-50 border border-cyan-200 text-slate-900'
                        : isDark
                        ? 'bg-[#16233B] border border-[#22314D] text-slate-200'
                        : 'bg-slate-100 border border-slate-200 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-500 mb-1">
                      <span>{m.senderName}{m.isInternalNote ? ' · Internal Note' : ''}</span>
                      <span>{new Date(m.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <p className="whitespace-pre-wrap break-words">{m.text}</p>
                  </div>
                ))}
              {allMessages.filter((m) => m.clientId === selectedClientForMsg).length === 0 && (
                <p className="text-center text-slate-500 py-10">No messages recorded for this client thread yet.</p>
              )}
            </div>

            <form
              onSubmit={handleSendAdminReply}
              className={`p-3 border-t space-y-2 text-xs ${isDark ? 'border-[#22314D]' : 'border-slate-200'}`}
            >
              <label className="inline-flex items-center gap-2 text-[11px] text-slate-500 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isInternalNoteMsg}
                  onChange={(e) => setIsInternalNoteMsg(e.target.checked)}
                />
                <span>Save as internal owner-only note (hidden from client portal)</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write reply to client..."
                  className={`flex-1 rounded-xl px-3 py-2 border ${
                    isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold flex items-center gap-1.5 shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 6C. SUPPORT TICKETS CONSOLE */}
      {/* ===================================================================== */}
      {adminTab === 'tickets' && (
        <div className="space-y-4">
          <h3 className="font-heading font-bold text-base flex items-center gap-2">
            <Wrench className="w-4 h-4 text-cyan-500" />
            <span>Support Tickets Queue ({supportTickets.length})</span>
          </h3>

          {/* Mobile Card List (< lg) */}
          <div className="lg:hidden space-y-3">
            {supportTickets.length === 0 ? (
              <div className={`p-6 rounded-2xl border border-dashed text-center text-xs text-slate-500 ${
                isDark ? 'border-slate-800 bg-[#111B2E]/40' : 'border-slate-300 bg-slate-50'
              }`}>
                No open or historical support tickets reported yet.
              </div>
            ) : (
              supportTickets.map((t) => (
                <div
                  key={t.id}
                  className={`p-4 rounded-2xl border space-y-2.5 text-xs ${
                    isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200 shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono font-bold text-[#0E7C86] dark:text-[#2CC4CF]">{t.id}</div>
                      <div className="font-semibold text-sm">{t.device || 'General'} · <span className="text-slate-500">{t.issueType}</span></div>
                    </div>
                    <span className="font-mono text-[10px] text-slate-500 shrink-0">{new Date(t.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className={isDark ? 'text-slate-300' : 'text-slate-700'}>{t.description}</p>
                  <select
                    value={t.status}
                    onChange={(e) => updateTicketStatus(t.id, e.target.value as any)}
                    className={`w-full min-h-[44px] rounded-xl px-3 py-2 border font-bold text-xs ${
                      isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-100 border-slate-300 text-slate-900'
                    }`}
                  >
                    <option value="open">open</option>
                    <option value="investigating">investigating</option>
                    <option value="resolved">resolved</option>
                  </select>
                </div>
              ))
            )}
          </div>

          {/* Desktop Table (>= lg) */}
          <div className={`hidden lg:block rounded-2xl border overflow-x-auto ${isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200'}`}>
            <table className="w-full text-xs text-left">
              <thead className={`border-b font-mono ${isDark ? 'border-slate-800/80 text-slate-400' : 'border-slate-200 text-slate-600'}`}>
                <tr>
                  <th className="p-3.5">Ticket ID</th>
                  <th className="p-3.5">Device / Category</th>
                  <th className="p-3.5">Description</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Created</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-800/40' : 'divide-slate-100'}`}>
                {supportTickets.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-slate-500">
                      No open or historical support tickets reported yet.
                    </td>
                  </tr>
                ) : (
                  supportTickets.map((t) => (
                    <tr key={t.id} className={isDark ? 'hover:bg-slate-900/30' : 'hover:bg-slate-50'}>
                      <td className="p-3.5 font-mono font-bold text-[#0E7C86] dark:text-[#2CC4CF] whitespace-nowrap">{t.id}</td>
                      <td className="p-3.5">
                        <div className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{t.device || 'General'}</div>
                        <div className="text-[10px] text-slate-500">{t.issueType}</div>
                      </td>
                      <td className={`p-3.5 max-w-md break-words ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{t.description}</td>
                      <td className="p-3.5">
                        <select
                          value={t.status}
                          onChange={(e) => updateTicketStatus(t.id, e.target.value as any)}
                          className={`rounded-lg px-2.5 py-1.5 min-h-[36px] border font-bold text-[11px] ${
                            isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-100 border-slate-300 text-slate-900'
                          }`}
                        >
                          <option value="open">open</option>
                          <option value="investigating">investigating</option>
                          <option value="resolved">resolved</option>
                        </select>
                      </td>
                      <td className="p-3.5 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {new Date(t.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 6D. EXPENSES LEDGER */}
      {/* ===================================================================== */}
      {adminTab === 'expenses' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="font-heading font-bold text-base flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-500" />
              <span>Operational Expenses Ledger</span>
            </h3>
            <div className="font-mono text-xs px-3 py-1 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-500 font-bold self-start sm:self-auto">
              Total Logged: ${expenses.reduce((s, e) => s + Number(e.amountUSD || 0), 0).toFixed(2)} USD
            </div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!expTitle.trim() || !expAmountUSD) return;
              await addExpense(expTitle.trim(), expCategory, Number(expAmountUSD), expDate, expNotes.trim() || undefined);
              setExpTitle('');
              setExpAmountUSD('');
              setExpNotes('');
            }}
            className={`p-4 rounded-2xl border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs ${
              isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <input
              type="text"
              required
              value={expTitle}
              onChange={(e) => setExpTitle(e.target.value)}
              placeholder="Expense Title *"
              className={`rounded-xl px-3 py-2 border ${isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
            />
            <select
              value={expCategory}
              onChange={(e) => setExpCategory(e.target.value as any)}
              className={`rounded-xl px-3 py-2 border ${isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
            >
              <option value="tools">tools</option>
              <option value="hosting">hosting</option>
              <option value="fees">fees</option>
              <option value="other">other</option>
            </select>
            <input
              type="number"
              step="0.01"
              required
              value={expAmountUSD}
              onChange={(e) => setExpAmountUSD(e.target.value)}
              placeholder="Amount USD *"
              className={`rounded-xl px-3 py-2 border font-mono ${isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
            />
            <input
              type="date"
              value={expDate}
              onChange={(e) => setExpDate(e.target.value)}
              className={`rounded-xl px-3 py-2 border font-mono ${isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
            />
            <button
              type="submit"
              className="py-2 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold"
            >
              Log Expense on Server
            </button>
          </form>

          {/* Mobile Card List (< lg) */}
          <div className="lg:hidden space-y-3">
            {expenses.length === 0 ? (
              <div className={`p-6 rounded-2xl border border-dashed text-center text-xs text-slate-500 ${
                isDark ? 'border-slate-800 bg-[#111B2E]/40' : 'border-slate-300 bg-slate-50'
              }`}>
                No operational expenses recorded yet.
              </div>
            ) : (
              expenses.map((exp) => (
                <div
                  key={exp.id}
                  className={`p-4 rounded-2xl border space-y-1.5 text-xs ${
                    isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200 shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[#0E7C86] dark:text-[#2CC4CF]">{exp.id}</span>
                    <span className="font-mono font-bold text-rose-500 text-sm">${Number(exp.amountUSD).toFixed(2)}</span>
                  </div>
                  <div className={`font-semibold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>{exp.title}</div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                    <span className="uppercase">{exp.category}</span>
                    <span>{exp.date}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop Table (>= lg) */}
          <div className={`hidden lg:block rounded-2xl border overflow-x-auto ${isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200'}`}>
            <table className="w-full text-xs text-left">
              <thead className={`border-b font-mono ${isDark ? 'border-slate-800/80 text-slate-400' : 'border-slate-200 text-slate-600'}`}>
                <tr>
                  <th className="p-3.5">ID</th>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5">Title</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5 text-right">Amount (USD)</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-800/40' : 'divide-slate-100'}`}>
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-slate-500">
                      No operational expenses recorded yet.
                    </td>
                  </tr>
                ) : (
                  expenses.map((exp) => (
                    <tr key={exp.id} className={isDark ? 'hover:bg-slate-900/30' : 'hover:bg-slate-50'}>
                      <td className="p-3.5 font-mono text-[#0E7C86] dark:text-[#2CC4CF]">{exp.id}</td>
                      <td className="p-3.5 font-mono text-slate-500">{exp.date}</td>
                      <td className={`p-3.5 font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{exp.title}</td>
                      <td className="p-3.5 font-mono uppercase text-slate-500">{exp.category}</td>
                      <td className="p-3.5 font-mono font-bold text-rose-500 text-right">${Number(exp.amountUSD).toFixed(2)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 7. SETTINGS */}
      {/* ===================================================================== */}
      {adminTab === 'settings' && (
        <div
          className={`p-6 rounded-2xl border max-w-xl mx-auto space-y-4 text-xs ${
            isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <h3 className="font-heading font-bold text-base">Platform Operational Parameters</h3>

          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div>
              <label className="block text-slate-400 font-medium mb-1">
                Exchange Rate: 1 USD = X BDT (Default: 100)
              </label>
              <input
                type="number"
                value={exchangeRateInput}
                onChange={(e) => setExchangeRateInput(Number(e.target.value))}
                className={`w-full rounded-xl px-3 py-2 font-mono text-sm border ${
                  isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>

            <div>
              <label className="block text-slate-400 font-medium mb-1">Owner Email</label>
              <input
                type="email"
                value={ownerEmailInput}
                onChange={(e) => setOwnerEmailInput(e.target.value)}
                className={`w-full rounded-xl px-3 py-2 text-sm border ${
                  isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>

            <div>
              <label className="block text-slate-400 font-medium mb-1">WhatsApp Hotline</label>
              <input
                type="text"
                value={whatsappInput}
                onChange={(e) => setWhatsappInput(e.target.value)}
                className={`w-full rounded-xl px-3 py-2 text-sm border ${
                  isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>

            <div>
              <label className="block text-slate-400 font-medium mb-1">Calendly Booking Link</label>
              <input
                type="text"
                value={calendlyInput}
                onChange={(e) => setCalendlyInput(e.target.value)}
                className={`w-full rounded-xl px-3 py-2 text-sm border ${
                  isDark ? 'bg-[#16233B] border-[#22314D] text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>

            {/* Crypto Payments Toggle (Section 6) */}
            <div className={`pt-3 border-t space-y-2 ${isDark ? 'border-slate-700/60' : 'border-slate-200'}`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className={`font-bold flex flex-wrap items-center gap-1.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    <span>Cryptocurrency Payments Gateway</span>
                    <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                      isDark ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-amber-50 text-amber-800 border-amber-300'
                    }`}>
                      Default: OFF
                    </span>
                  </div>
                  <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    Controls whether Binance Pay and crypto wallet options appear across the store and Camellia prompts.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextVal = !settings.cryptoEnabled;
                    updateSettings({ ...settings, cryptoEnabled: nextVal });
                    showToast('Settings Updated', `Crypto payments are now ${nextVal ? 'ENABLED' : 'DISABLED'}`, nextVal ? 'warning' : 'info');
                  }}
                  className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition-colors shrink-0 self-start sm:self-auto ${
                    settings.cryptoEnabled
                      ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                      : isDark
                      ? 'bg-slate-800 text-slate-400 hover:text-white border border-slate-700'
                      : 'bg-slate-100 text-slate-700 hover:text-slate-950 border border-slate-300'
                  }`}
                >
                  {settings.cryptoEnabled ? 'ENABLED' : 'DISABLED (OFF)'}
                </button>
              </div>

              {/* Mandatory Legal Warning (Section 6) */}
              <div className={`p-3 rounded-xl border text-[11px] leading-relaxed flex items-start gap-2 ${
                isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' : 'bg-amber-50 border-amber-300 text-amber-800'
              }`}>
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-500 mt-0.5" />
                <span>
                  <strong>Legal Notice:</strong> Cryptocurrency payments may be restricted or unlawful where the business operates. Get local legal advice before enabling.
                </span>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
            >
              Save Parameters
            </button>
          </form>

          {/* Foreign Income Records (Accountant Pack) Panel */}
          <div className={`pt-4 border-t space-y-3 ${isDark ? 'border-slate-700/60' : 'border-slate-200'}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className={`font-bold text-xs ${isDark ? 'text-white' : 'text-slate-900'}`}>Foreign Income Certification ("Accountant Pack")</h4>
                <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  Export verified ledger CSV, applied FX rate snapshots, invoices, and bank statements for tax filing.
                </p>
              </div>
              <button
                type="button"
                onClick={downloadAccountantPack}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 shrink-0 self-start sm:self-auto ${
                  isDark
                    ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-amber-500/30'
                    : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Pack (CSV)</span>
              </button>
            </div>
          </div>

          {/* Section 11: Brand Kit & Identity Assets (Single Source of Truth) */}
          <div className={`pt-4 border-t space-y-4 ${isDark ? 'border-slate-700/60' : 'border-slate-200'}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className={`font-bold text-xs flex flex-wrap items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  <span>Brand Kit & Identity Library (Section 11)</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-500 border border-cyan-500/30">
                    Source of Truth
                  </span>
                </h4>
                <p className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  Official name, tagline, logo variants, and colors. Client deliverables strictly exclude M R S branding per Section 11.3.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsDesignAuditOpen(true)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0 self-start sm:self-auto ${
                  isDark
                    ? 'bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border-cyan-500/30'
                    : 'bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border-cyan-300'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Design System Audit (Section 13.10)</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className={`p-3 rounded-xl border space-y-2 ${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className="text-[10px] uppercase font-mono text-slate-500 font-bold">Identity Constants</span>
                <div className="space-y-1 font-mono text-[11px]">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Business Name:</span>
                    <span className={`font-bold text-right ${isDark ? 'text-white' : 'text-slate-900'}`}>{BRAND_KIT.businessName}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Short Name:</span>
                    <span className="text-cyan-500 font-bold">{BRAND_KIT.shortName}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Tagline:</span>
                    <span className="text-emerald-500 font-bold">{BRAND_KIT.tagline}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Official Site:</span>
                    <span className={`break-all text-right ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{BRAND_KIT.website}</span>
                  </div>
                </div>
              </div>

              <div className={`p-3 rounded-xl border space-y-2 ${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className="text-[10px] uppercase font-mono text-slate-500 font-bold">Theme Colors & Fonts</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[10px] font-mono">
                  <div className="p-1.5 rounded-lg border border-slate-700 bg-[#0A0F1A]">
                    <div className="text-[9px] text-slate-400">Canvas</div>
                    <div className="text-[#2CC4CF] font-bold">#0A0F1A</div>
                  </div>
                  <div className="p-1.5 rounded-lg border border-slate-700 bg-[#0E7C86] text-white font-bold">
                    <div className="text-[9px] text-white/80">Primary</div>
                    <div>#0E7C86</div>
                  </div>
                  <div className="p-1.5 rounded-lg border border-slate-700 bg-[#6D4AE8] text-white font-bold">
                    <div className="text-[9px] text-white/80">Camellia</div>
                    <div>#6D4AE8</div>
                  </div>
                  <div className="p-1.5 rounded-lg border border-slate-700 bg-emerald-600 text-white font-bold">
                    <div className="text-[9px] text-white/80">Success</div>
                    <div>#16A34A</div>
                  </div>
                </div>
                <div className="text-[10px] text-slate-500 pt-1">
                  Headings: <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{BRAND_KIT.typography.headings}</span> • Body: <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{BRAND_KIT.typography.body}</span>
                </div>
              </div>
            </div>

            {/* Logo Variants Preview */}
            <div className={`p-3 rounded-xl border space-y-2 ${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
              <span className="text-[10px] uppercase font-mono text-slate-500 font-bold">
                Official Logo Variants (Minimum size 120px with letter-height clear space)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-[#0A0F1A] border border-[#1F2A3D] flex flex-col items-center justify-center gap-2">
                  <span className="text-[10px] text-[#9AA7BD] font-mono">Full / Dark Theme</span>
                  <BrandLogo variant="full" size="md" />
                </div>
                <div className="p-3 rounded-xl bg-white border border-slate-200 flex flex-col items-center justify-center gap-2">
                  <span className="text-[10px] text-slate-500 font-mono">Light Theme</span>
                  <BrandLogo variant="light" size="md" />
                </div>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex flex-col items-center justify-center gap-2">
                  <span className="text-[10px] text-slate-400 font-mono">Icon / Favicon</span>
                  <BrandLogo variant="icon" size="md" />
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center gap-2">
                  <span className="text-[10px] text-slate-400 font-mono">Monochrome Print</span>
                  <div className="text-white">
                    <BrandLogo variant="mono" size="md" />
                  </div>
                </div>
              </div>
            </div>

            <div className={`p-3 rounded-xl border text-[11px] leading-relaxed ${
              isDark ? 'bg-cyan-500/10 border-cyan-500/20 text-cyan-300' : 'bg-cyan-50 border-cyan-200 text-cyan-900'
            }`}>
              <strong>Section 11.3 Deliverable Ownership Rule:</strong> Client deliverables belong to the client. Do NOT put the M R S logo, colors, or tagline inside a client's CV/resume, website, app, listing, logo design, or written document.
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 8. AUDIT LOG */}
      {/* ===================================================================== */}
      {adminTab === 'audit' && (
        <div className="space-y-4">
          <h3 className="font-heading font-bold text-base">Immutable Audit Ledger</h3>

          {/* Mobile Card List (< lg) */}
          <div className="lg:hidden space-y-3">
            {allAuditLogs.map((log) => (
              <div
                key={log.id}
                className={`p-4 rounded-2xl border space-y-1.5 text-xs font-mono ${
                  isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#0E7C86] dark:text-[#2CC4CF]">{log.action}</span>
                  <span className="text-amber-500">{log.targetId}</span>
                </div>
                <div className={`font-sans text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{log.details}</div>
                <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                  <span>{log.performedBy}</span>
                  <span>{new Date(log.timestamp).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table (>= lg) */}
          <div className={`hidden lg:block rounded-2xl border overflow-x-auto ${isDark ? 'bg-[#111B2E] border-[#22314D]' : 'bg-white border-slate-200'}`}>
            <table className="w-full text-xs text-left">
              <thead className={`border-b font-mono ${isDark ? 'border-slate-800/80 text-slate-400' : 'border-slate-200 text-slate-600'}`}>
                <tr>
                  <th className="p-3.5">Timestamp</th>
                  <th className="p-3.5">Action</th>
                  <th className="p-3.5">Operator</th>
                  <th className="p-3.5">Target</th>
                  <th className="p-3.5">Details</th>
                </tr>
              </thead>
              <tbody className={`divide-y font-mono text-[11px] ${isDark ? 'divide-slate-800/40' : 'divide-slate-100'}`}>
                {allAuditLogs.map((log) => (
                  <tr key={log.id} className={isDark ? 'hover:bg-slate-900/30' : 'hover:bg-slate-50'}>
                    <td className="p-3.5 text-slate-500 whitespace-nowrap">{new Date(log.timestamp).toLocaleString()}</td>
                    <td className="p-3.5 font-bold text-[#0E7C86] dark:text-[#2CC4CF]">{log.action}</td>
                    <td className={`p-3.5 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{log.performedBy}</td>
                    <td className="p-3.5 text-amber-500">{log.targetId}</td>
                    <td className={`p-3.5 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Proof Viewer Modal */}
      {proofModalUrl && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className={`max-w-xl w-full p-4 rounded-2xl border space-y-3 ${
            isDark ? 'bg-[#111827] border-[#1F2A3D] text-[#E8EEF7]' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs">Receipt Screenshot Proof</span>
              <button
                type="button"
                aria-label="Close Proof Modal"
                onClick={() => setProofModalUrl(null)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-[#0E7C86] dark:hover:text-white"
              >
                ✕
              </button>
            </div>
            <img src={proofModalUrl} alt="Receipt Proof" className="max-h-[70vh] w-full object-contain rounded-xl" />
          </div>
        </div>
      )}

      {/* Reject Payment Reason Modal */}
      {rejectModalPayment && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className={`max-w-md w-full p-5 rounded-2xl border space-y-4 text-xs ${
            isDark ? 'bg-[#111827] border-[#1F2A3D] text-[#E8EEF7]' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <h3 className="font-bold text-sm">Reject Payment {rejectModalPayment.trxId}</h3>
            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">Reason for Rejection *</label>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className={`w-full border rounded-xl p-2.5 ${
                  isDark ? 'bg-[#0A0F1A] border-[#1F2A3D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModalPayment(null)}
                className={`min-h-[44px] px-4 rounded-xl border font-semibold ${
                  isDark ? 'border-slate-700 text-slate-300' : 'border-slate-300 text-slate-700'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                className="min-h-[44px] px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deliver Work Modal */}
      {deliverModalOrderId && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className={`max-w-lg w-full p-6 rounded-2xl border space-y-4 text-xs ${
            isDark ? 'bg-[#111827] border-[#1F2A3D] text-[#E8EEF7]' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <h3 className="font-bold text-sm">Publish Deliverable for {deliverModalOrderId}</h3>
            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">Deliverable Title *</label>
              <input
                type="text"
                value={deliverTitle}
                onChange={(e) => setDeliverTitle(e.target.value)}
                placeholder="e.g. ATS Resume Final Bundle or App Publishing Checklist"
                className={`w-full border rounded-xl px-3 py-2.5 ${
                  isDark ? 'bg-[#0A0F1A] border-[#1F2A3D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
            </div>
            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">Summary Note</label>
              <input
                type="text"
                value={deliverSummary}
                onChange={(e) => setDeliverSummary(e.target.value)}
                placeholder="Short summary for the client..."
                className={`w-full border rounded-xl px-3 py-2.5 ${
                  isDark ? 'bg-[#0A0F1A] border-[#1F2A3D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
            </div>
            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">File / Deliverable Content *</label>
              <textarea
                rows={6}
                value={deliverContent}
                onChange={(e) => setDeliverContent(e.target.value)}
                placeholder="Paste code, markdown summary, resume copy, or credentials..."
                className={`w-full border rounded-xl p-2.5 font-mono ${
                  isDark ? 'bg-[#0A0F1A] border-[#1F2A3D] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeliverModalOrderId(null)}
                className={`min-h-[44px] px-4 rounded-xl border font-semibold ${
                  isDark ? 'border-slate-700 text-slate-300' : 'border-slate-300 text-slate-700'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeliver}
                className="min-h-[44px] px-4 rounded-xl bg-[#0E7C86] hover:bg-[#0B656D] dark:bg-[#2CC4CF] dark:hover:bg-[#38D2DD] text-white dark:text-[#0A0F1A] font-bold"
              >
                Publish Deliverable
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Draft Studio Modal */}
      {draftStudioOrder && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className={`max-w-5xl w-full max-h-[92vh] overflow-y-auto rounded-2xl border p-4 sm:p-6 shadow-2xl relative ${
            isDark ? 'bg-[#0A0F1A] border-[#2CC4CF]/40' : 'bg-white border-slate-200'
          }`}>
            <button
              type="button"
              aria-label="Close AI Draft Studio"
              onClick={() => setDraftStudioOrder(null)}
              className="absolute top-4 right-4 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              ✕
            </button>
            <Suspense fallback={<AdminPanelFallback />}>
              <OrderAiDraftStudio
                order={draftStudioOrder}
                service={
                  services.find(
                    (s) =>
                      s.id === draftStudioOrder.serviceId ||
                      s.serviceId === draftStudioOrder.serviceId ||
                      s.slug === draftStudioOrder.serviceId
                  ) || services[0]
                }
                onDeliverCompleted={() => setDraftStudioOrder(null)}
              />
            </Suspense>
          </div>
        </div>
      )}

      {/* Section 7 Universal Work Engine Modal (8 Stages) */}
      {workEngineOrder && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="max-w-5xl w-full max-h-[94vh] overflow-y-auto rounded-2xl bg-[#0A0F1A] border border-[#6D4AE8]/40 p-4 sm:p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setWorkEngineOrder(null)}
              aria-label="Close Work Engine Modal"
              className="absolute top-4 right-4 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-slate-900 border border-slate-700 text-slate-400 hover:text-white z-10"
            >
              ✕
            </button>
            <Suspense fallback={<AdminPanelFallback />}>
              <WorkCompletionModal
                order={workEngineOrder}
                service={
                  services.find(
                    (s) =>
                      s.id === workEngineOrder.serviceId ||
                      s.serviceId === workEngineOrder.serviceId ||
                      s.slug === workEngineOrder.serviceId
                  ) || services[0]
                }
                onClose={() => setWorkEngineOrder(null)}
              />
            </Suspense>
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Destructive / Irreversible Actions */}
      {confirmAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-confirm-title"
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        >
          <div className={`max-w-md w-full rounded-2xl border p-6 space-y-4 shadow-2xl ${
            isDark ? 'bg-[#111827] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className="flex items-start gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                confirmAction.danger
                  ? 'bg-rose-500/15 text-rose-500 border border-rose-500/30'
                  : 'bg-amber-500/15 text-amber-500 border border-amber-500/30'
              }`}>
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 id="admin-confirm-title" className="font-heading font-bold text-base">
                  {confirmAction.title}
                </h3>
                <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {confirmAction.message}
                </p>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={confirmingAction}
                onClick={() => setConfirmAction(null)}
                className={`min-h-[44px] px-4 rounded-xl border text-xs font-semibold ${
                  isDark ? 'border-slate-700 text-slate-300 hover:bg-slate-800' : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmingAction}
                onClick={async () => {
                  setConfirmingAction(true);
                  try {
                    await confirmAction.onConfirm();
                    setConfirmAction(null);
                  } finally {
                    setConfirmingAction(false);
                  }
                }}
                className={`min-h-[44px] px-4 rounded-xl text-xs font-bold text-white disabled:opacity-50 ${
                  confirmAction.danger ? 'bg-rose-600 hover:bg-rose-500' : 'bg-[#0E7C86] hover:opacity-90'
                }`}
              >
                {confirmingAction ? 'Applying...' : confirmAction.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Section 13.10 Design System Quality Audit Modal */}
      {isDesignAuditOpen && (
        <Suspense fallback={null}>
          <DesignSystemAuditModal
            isOpen={isDesignAuditOpen}
            onClose={() => setIsDesignAuditOpen(false)}
          />
        </Suspense>
      )}

    </div>
  );
};
