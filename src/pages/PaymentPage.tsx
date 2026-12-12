import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  ShieldCheck,
  Check,
  Copy,
  AlertCircle,
  AlertTriangle,
  Upload,
  CheckCircle2,
  CreditCard,
  QrCode,
  X,
  Search,
} from 'lucide-react';
import { getQrCodeUrl } from '../utils/serviceLinks';
import { PaymentVerificationStatus } from '../components/PaymentVerificationStatus';
import { trackConversionEvent } from '../utils/analytics';

export const PaymentPage: React.FC = () => {
  const { invoiceId, orderId } = useParams<{ invoiceId?: string; orderId?: string }>();
  const {
    allInvoices,
    allOrders,
    settings,
    theme,
    allPayments,
    currentClient,
    showToast,
    refreshPortalData,
  } = useApp();
  const navigate = useNavigate();
  const isDark = theme === 'dark';

  const [manualOrderQuery, setManualOrderQuery] = useState('');
  const [selectedOrderKey, setSelectedOrderKey] = useState<string>(invoiceId || orderId || '');

  useEffect(() => {
    if (invoiceId || orderId) {
      setSelectedOrderKey(invoiceId || orderId || '');
    }
  }, [invoiceId, orderId]);

  const activeKey = selectedOrderKey.trim();

  // Resolve target invoice or order from URL param, selector, or active unpaid invoice
  const invoice = activeKey
    ? allInvoices.find(
        (i) =>
          i.invoiceId?.toLowerCase() === activeKey.toLowerCase() ||
          i.orderId?.toLowerCase() === activeKey.toLowerCase() ||
          i.invoiceNumber?.toLowerCase() === activeKey.toLowerCase()
      )
    : allInvoices.find((i) => i.status !== 'paid_verified' && i.status !== 'Paid');

  const order = invoice
    ? allOrders.find((o) => o.orderId === invoice.orderId)
    : activeKey
    ? allOrders.find((o) => o.orderId?.toLowerCase() === activeKey.toLowerCase())
    : allOrders.find((o) => o.status === 'Awaiting payment' || o.status === 'Pending');

  // Unpaid or active selectable orders for the order switcher
  const selectableOrders = allOrders.filter(
    (o) => !currentClient || o.clientId === currentClient.clientId
  );

  // Locked Amount Snapshot from Invoice
  const amountUSD = invoice ? (invoice.amountDue ?? invoice.amountUSD) : (order?.quoteAmount || 0);
  const rateSnapshot = invoice?.rateSnapshot || settings.exchangeRate || 100;
  const amountBDT = Math.round(amountUSD * rateSnapshot);
  const paymentReference = invoice?.paymentReferenceCode || order?.orderId?.replace('ORD-', 'PAY-') || '';

  // Country-Based Method Routing
  const clientCountry = (order?.clientCountry || currentClient?.country || '').toLowerCase().trim();
  const isBangladesh = !clientCountry || clientCountry === 'bangladesh' || clientCountry === 'bd' || clientCountry.includes('bangla');

  const availablePaymentMethods = settings.paymentMethods.filter((m) => {
    if (m.active === false) return false;
    if (m.category === 'crypto' && !settings.cryptoEnabled) return false;
    if (!isBangladesh) {
      return m.region === 'international' || m.currency === 'USD';
    }
    if (m.region === 'local' || m.currency === 'BDT') {
      return true;
    }
    return settings.allowBDClientsInternationalMethods === true;
  });

  const [selectedMethodId, setSelectedMethodId] = useState<string>(() => {
    const firstAvailable = availablePaymentMethods[0];
    return firstAvailable ? firstAvailable.id : isBangladesh ? 'bkash-personal' : 'binance-pay';
  });

  useEffect(() => {
    if (availablePaymentMethods.length > 0 && !availablePaymentMethods.some((m) => m.id === selectedMethodId)) {
      setSelectedMethodId(availablePaymentMethods[0].id);
    }
  }, [availablePaymentMethods, selectedMethodId]);

  const activeMethod =
    availablePaymentMethods.find((m) => m.id === selectedMethodId) ||
    availablePaymentMethods[0] ||
    settings.paymentMethods[0];

  const failedAttemptsCount = allPayments.filter(
    (p) => (p.invoiceId === invoice?.invoiceId || p.orderId === order?.orderId) && p.status === 'Rejected'
  ).length;
  const isLockedToManualReview = failedAttemptsCount >= 3 || order?.status === 'MANUAL_REVIEW';

  // Form fields
  const [trxId, setTrxId] = useState('');
  const [amountPaid, setAmountPaid] = useState<number>(() => (isBangladesh ? amountBDT : amountUSD));
  const [paymentCurrency, setPaymentCurrency] = useState<'BDT' | 'USD'>(() => (isBangladesh ? 'BDT' : 'USD'));
  const [senderAccountMask, setSenderAccountMask] = useState('');
  const [paymentDateTime, setPaymentDateTime] = useState<string>(() => new Date().toISOString().slice(0, 16));
  const [notes, setNotes] = useState('');
  const [receiptBase64, setReceiptBase64] = useState<string | null>(null);
  const [receiptFileName, setReceiptFileName] = useState('');
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedPayment, setSubmittedPayment] = useState<any | null>(null);
  const [liveCheckResults, setLiveCheckResults] = useState<any | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);

  const existingPayment = allPayments.find(
    (p) => (p.invoiceId === invoice?.invoiceId || p.orderId === order?.orderId) && p.status !== 'Rejected'
  );

  const isPaymentReviewState =
    (order?.status as string) === 'payment_review' ||
    (order?.status as string) === 'PAYMENT_REVIEW' ||
    order?.status === 'Payment submitted' ||
    order?.status === 'MANUAL_REVIEW' ||
    order?.status === 'Verified' ||
    order?.status === 'PAID_VERIFIED' ||
    Boolean(submittedPayment) ||
    Boolean(existingPayment && existingPayment.status !== 'Rejected');

  const fetchLiveStatus = async (paymentIdOrTrx?: string) => {
    const targetId =
      paymentIdOrTrx ||
      submittedPayment?.id ||
      submittedPayment?.trxId ||
      existingPayment?.trxId ||
      invoice?.invoiceId;
    if (!targetId) return;

    try {
      const res = await fetch(`/api/payments/${targetId}/status`);
      if (res.ok) {
        const data = await res.json();
        if (data.checkResults) {
          setLiveCheckResults(data.checkResults);
        }
        if (data.submission) {
          setSubmittedPayment((prev: any) => ({ ...prev, ...data.submission }));
        }
      }
    } catch {
      // ignore transient network errors
    }
  };

  useEffect(() => {
    fetchLiveStatus();
    const interval = setInterval(() => {
      fetchLiveStatus();
    }, 12000);
    return () => clearInterval(interval);
  }, [submittedPayment?.id, existingPayment?.trxId, invoice?.invoiceId]);

  useEffect(() => {
    if (activeMethod.currency === 'BDT' || activeMethod.category === 'mobile_banking') {
      setPaymentCurrency('BDT');
      setAmountPaid(amountBDT);
    } else {
      setPaymentCurrency('USD');
      setAmountPaid(amountUSD);
    }
  }, [activeMethod, amountBDT, amountUSD]);

  const copyToClipboard = (txt: string, label: string) => {
    navigator.clipboard.writeText(txt);
    setCopiedText(label);
    showToast('Copied to clipboard', label, 'info');
    setTimeout(() => setCopiedText(null), 2000);
  };

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast('File Too Large', 'Receipt file exceeds the maximum size of 5 MB.', 'error');
      return;
    }

    setReceiptFileName(file.name);
    setFormError(null);

    const reader = new FileReader();
    reader.onload = () => {
      setReceiptBase64(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleOrderLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const q = manualOrderQuery.trim();
    if (!q) {
      setLookupError('Enter an Order ID (e.g., ORD-...) or Invoice ID.');
      return;
    }
    const foundInv = allInvoices.find(
      (i) =>
        i.invoiceId?.toLowerCase() === q.toLowerCase() ||
        i.orderId?.toLowerCase() === q.toLowerCase() ||
        i.invoiceNumber?.toLowerCase() === q.toLowerCase()
    );
    const foundOrd = allOrders.find((o) => o.orderId?.toLowerCase() === q.toLowerCase());
    if (!foundInv && !foundOrd) {
      setLookupError('Order or invoice not found in your active session. Sign in to the Client Portal to load your orders.');
      return;
    }
    setLookupError(null);
    setSelectedOrderKey(foundOrd?.orderId || foundInv?.orderId || q);
    navigate(`/payment/${foundOrd?.orderId || foundInv?.orderId || q}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!trxId.trim()) {
      setFormError('Please enter your Transaction ID or TxHash.');
      return;
    }
    if (!senderAccountMask.trim()) {
      setFormError('Please enter the sender phone number or account ID.');
      return;
    }
    if (!receiptBase64) {
      setFormError(`Please attach a receipt screenshot or PDF for ${activeMethod.name}.`);
      return;
    }
    if (submitting || !order || isLockedToManualReview) return;

    setSubmitting(true);
    const idempotencyKey = `PAY-${invoice?.invoiceId || order.orderId}-${trxId.trim().toUpperCase()}`;

    try {
      const methodKey = activeMethod.id;
      const apiRes = await fetch('/api/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify({
          invoiceId: invoice?.invoiceId || order.orderId,
          methodId: methodKey,
          transactionId: trxId.trim(),
          amount: Number(amountPaid),
          currency: paymentCurrency,
          paidAt: paymentDateTime ? new Date(paymentDateTime).toISOString() : new Date().toISOString(),
          senderMask: senderAccountMask.trim(),
          note: notes.trim(),
          receiptFileName: receiptFileName || 'receipt.png',
          receiptBase64Data: receiptBase64,
        }),
      });

      const resData = await apiRes.json().catch(() => ({}));

      if (!apiRes.ok) {
        const errMsg = resData.error || resData.code || 'Payment submission failed';
        setFormError(errMsg);
        showToast('Payment Submission Failed', errMsg, 'error');
        setSubmitting(false);
        return;
      }

      const backendSub = resData.submission;
      if (resData.checkResults) {
        setLiveCheckResults(resData.checkResults);
      }

      trackConversionEvent('add_payment_info', {
        payment_type: methodKey,
        value: Number(amountPaid),
        currency: paymentCurrency,
        transaction_id: trxId.trim(),
        invoice_id: invoice?.invoiceId || order.orderId,
      });

      setSubmittedPayment(backendSub);
      setEditMode(false);
      await refreshPortalData();

      if (backendSub?.status === 'verified') {
        showToast(
          'Payment Verified',
          backendSub.emailDispatchStatus === 'sent'
            ? `Verified automatically. Confirmation sent to ${invoice?.clientEmail || order.clientEmail}.`
            : 'Payment verified. Your receipt and activation details are ready.',
          'success'
        );
      } else if (backendSub?.status === 'rejected') {
        showToast(
          'Needs Correction',
          'Please verify that your Transaction ID, amount, and receipt screenshot match the selected method.',
          'error'
        );
      } else if (backendSub?.secondProofRequested) {
        showToast(
          'Additional Proof Needed',
          'Please upload one additional proof of a different kind to complete verification.',
          'warning'
        );
      } else {
        showToast(
          'Checking Payment',
          'Your submission has been recorded and is being checked.',
          'info'
        );
      }
    } catch (err: any) {
      setFormError(err.message || 'Payment submission failed');
      showToast('Submission Error', err.message || 'Payment submission failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const activeMethodQr = activeMethod.qrCodeUrl || getQrCodeUrl(activeMethod.accountNumber);

  // Empty / Order Selection Screen
  if (!invoice && !order) {
    return (
      <div className="min-h-[75vh] py-12 md:py-16">
        <div className="mrs-container max-w-xl space-y-6">
          <div className="mrs-card p-6 sm:p-8 space-y-6">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-[12px] bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/15 text-[#0E7C86] dark:text-[#2CC4CF] flex items-center justify-center">
                <CreditCard className="w-6 h-6" aria-hidden="true" />
              </div>
              <h1 className="font-heading font-bold text-2xl text-[var(--color-ink)]">
                Settle an Order or Invoice
              </h1>
              <p className="text-sm text-[var(--color-ink-2)]">
                Enter your Order ID or Invoice ID below, or sign in to your Client Portal to pick an open invoice.
              </p>
            </div>

            <form onSubmit={handleOrderLookup} className="space-y-3">
              <label htmlFor="lookup-order-id" className="block text-sm font-medium text-[var(--color-ink)]">
                Order ID or Invoice ID
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3.5 top-4 text-[var(--color-ink-2)]" aria-hidden="true" />
                  <input
                    id="lookup-order-id"
                    type="text"
                    value={manualOrderQuery}
                    onChange={(e) => {
                      setManualOrderQuery(e.target.value);
                      setLookupError(null);
                    }}
                    placeholder="e.g. ORD-2026-0001"
                    className="w-full min-h-[48px] pl-10 pr-3.5 py-2.5 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface-2)] font-mono text-sm text-[var(--color-ink)] focus:outline-none focus:border-[#0E7C86] dark:focus:border-[#2CC4CF]"
                  />
                </div>
                <button
                  type="submit"
                  className="mrs-btn-primary px-6 text-sm shrink-0"
                >
                  Load Order
                </button>
              </div>
              {lookupError && (
                <p className="text-xs text-[var(--color-danger)] flex items-center gap-1.5" role="alert">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{lookupError}</span>
                </p>
              )}
            </form>

            {selectableOrders.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-[var(--color-line)]">
                <h2 className="text-sm font-semibold text-[var(--color-ink)]">Your Recent Orders</h2>
                <div className="space-y-2">
                  {selectableOrders.slice(0, 5).map((ord) => (
                    <button
                      key={ord.orderId}
                      type="button"
                      onClick={() => {
                        setSelectedOrderKey(ord.orderId);
                        navigate(`/payment/${ord.orderId}`);
                      }}
                      className="w-full p-3.5 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface-2)] hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] text-left flex items-center justify-between gap-3 cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-[var(--color-ink)] truncate">{ord.serviceName}</div>
                        <div className="font-mono text-xs text-[var(--color-ink-2)]">{ord.orderId}</div>
                      </div>
                      <span className="font-semibold text-sm text-[#0E7C86] dark:text-[#2CC4CF] tabular-nums shrink-0">
                        ${ord.quoteAmount} USD
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2 border-t border-[var(--color-line)]">
              <Link
                to="/portal"
                className="mrs-btn-primary flex-1 px-5 text-sm flex items-center justify-center"
              >
                Open Client Portal
              </Link>
              <Link
                to="/request"
                className="mrs-btn flex-1 px-5 border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] font-semibold text-sm flex items-center justify-center"
              >
                Request Service
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 md:py-16">
      <div className="mrs-container space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[10px] border border-[#0E7C86]/30 dark:border-[#2CC4CF]/30 bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 text-[#0E7C86] dark:text-[#2CC4CF] text-xs font-semibold">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Payment Verification</span>
            </div>
            <h1 className="font-heading font-bold text-2xl sm:text-4xl tracking-tight text-[var(--color-ink)]">
              Settle Invoice {invoice?.invoiceId || order?.orderId}
            </h1>
            <p className="text-sm text-[var(--color-ink-2)] max-w-2xl">
              Send your payment using the official account details below, then submit your Transaction ID and receipt screenshot for verification.
            </p>
          </div>

          {selectableOrders.length > 1 && (
            <div className="w-full md:w-64 shrink-0">
              <label htmlFor="switch-order-select" className="block text-xs font-medium text-[var(--color-ink-2)] mb-1">
                Switch active order
              </label>
              <select
                id="switch-order-select"
                value={order?.orderId || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedOrderKey(val);
                  navigate(`/payment/${val}`);
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] text-sm font-mono text-[var(--color-ink)]"
              >
                {selectableOrders.map((o) => (
                  <option key={o.orderId} value={o.orderId}>
                    {o.orderId} · ${o.quoteAmount}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Order & Invoice Metadata Summary Bar */}
        <div className="mrs-card p-4 sm:p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div className="min-w-0">
            <span className="text-xs text-[var(--color-ink-2)] block">Invoice ID</span>
            <span className="font-mono font-semibold text-[#0E7C86] dark:text-[#2CC4CF] break-all">
              {invoice?.invoiceId || 'Pending'}
            </span>
          </div>
          <div className="min-w-0">
            <span className="text-xs text-[var(--color-ink-2)] block">Order ID</span>
            <span className="font-mono font-semibold text-[var(--color-ink)] break-all">
              {order?.orderId || 'New Order'}
            </span>
          </div>
          <div className="min-w-0">
            <span className="text-xs text-[var(--color-ink-2)] block">Service</span>
            <span className="font-semibold text-[var(--color-ink)] truncate block">
              {order?.serviceName || 'Digital Service'}
            </span>
          </div>
          <div className="min-w-0">
            <span className="text-xs text-[var(--color-ink-2)] block">Due Date</span>
            <span className="font-semibold text-[var(--color-ink)]">
              {invoice?.dueDate || order?.dueDate || 'Within 48 hours'}
            </span>
          </div>
        </div>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Amount Lock & Payment Accounts (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Locked Invoice Amount Card */}
            <div className="mrs-card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--color-line)]">
                <div>
                  <span className="text-xs text-[var(--color-ink-2)] block">Timing policy</span>
                  <span className="text-sm font-semibold text-[var(--color-ink)]">
                    {order?.paymentTiming === 'A'
                      ? 'Mode A (Pay after preview)'
                      : order?.paymentTiming === 'B'
                      ? 'Mode B (50% deposit)'
                      : 'Mode C (Prepay)'}
                  </span>
                </div>

                <div className="flex items-center gap-2 bg-[var(--color-surface-2)] px-3 py-1.5 rounded-[10px] border border-[var(--color-line)]">
                  <span className="text-xs text-[var(--color-ink-2)]">Ref:</span>
                  <span className="font-mono text-xs font-bold text-[#0E7C86] dark:text-[#2CC4CF] select-all">
                    {paymentReference}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(paymentReference, 'Reference copied')}
                    className="p-1 text-[var(--color-ink-2)] hover:text-[var(--color-ink)] cursor-pointer"
                    aria-label="Copy payment reference"
                  >
                    {copiedText === 'Reference copied' ? (
                      <Check className="w-3.5 h-3.5 text-[#15803D] dark:text-[#34D399]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <div>
                  <span className="text-xs text-[var(--color-ink-2)] block">Amount due</span>
                  <div className="text-3xl font-bold text-[var(--color-ink)] tabular-nums whitespace-nowrap mt-0.5">
                    {isBangladesh ? `${amountBDT.toLocaleString()} TK` : `$${amountUSD} USD`}
                  </div>
                  <div className="text-xs text-[var(--color-ink-2)] tabular-nums mt-0.5">
                    {isBangladesh ? `Equivalent to $${amountUSD} USD` : `Equivalent to ${amountBDT.toLocaleString()} TK`} (1 USD = {rateSnapshot} TK)
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Method Selector Cards */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading font-bold text-lg text-[var(--color-ink)]">
                  1. Choose Payment Method
                </h2>
                <span className="text-xs text-[var(--color-ink-2)]">Sender covers transfer fees</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {availablePaymentMethods.map((m) => {
                  const isSelected = selectedMethodId === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMethodId(m.id)}
                      className={`p-4 rounded-[14px] border text-left transition-colors min-h-[68px] cursor-pointer ${
                        isSelected
                          ? 'border-[#0E7C86] dark:border-[#2CC4CF] bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 ring-1 ring-[#0E7C86]/30 dark:ring-[#2CC4CF]/30'
                          : 'border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-2)]'
                      }`}
                    >
                      <span className="text-xs font-medium text-[#0E7C86] dark:text-[#2CC4CF] block capitalize">
                        {m.currency} · {m.category.replace('_', ' ')}
                      </span>
                      <span className="font-heading font-bold text-sm text-[var(--color-ink)] block mt-0.5">
                        {m.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Method Details & Instructions */}
            <div className="mrs-card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--color-line)]">
                <h3 className="font-heading font-bold text-base text-[var(--color-ink)] flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" aria-hidden="true" />
                  <span>{activeMethod.name} Receiver Details</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowQrModal(true)}
                  className="min-h-[44px] px-3 py-1.5 rounded-[10px] border border-[var(--color-line)] bg-[var(--color-surface-2)] text-xs font-semibold text-[var(--color-ink)] hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] flex items-center gap-1.5 cursor-pointer"
                >
                  <QrCode className="w-4 h-4" />
                  <span>Show QR</span>
                </button>
              </div>

              <div className="space-y-3">
                <div className="p-4 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface-2)] flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <span className="text-xs text-[var(--color-ink-2)] block">
                      {activeMethod.binanceUid
                        ? 'Binance UID'
                        : activeMethod.customerId
                        ? 'Customer ID'
                        : 'Account Number'}
                    </span>
                    <span className="font-mono text-base font-bold text-[var(--color-ink)] select-all break-all block mt-0.5">
                      {activeMethod.accountNumber}
                    </span>
                    {activeMethod.accountHolder && (
                      <span className="text-xs text-[var(--color-ink-2)] block mt-0.5">
                        Account Holder: {activeMethod.accountHolder}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => copyToClipboard(activeMethod.accountNumber, activeMethod.name)}
                    className="mrs-btn-primary min-h-[44px] px-4 text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    {copiedText === activeMethod.name ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedText === activeMethod.name ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                {activeMethod.binancePayId && (
                  <div className="p-3.5 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface-2)] flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-xs text-[var(--color-ink-2)] block">Binance Pay ID</span>
                      <span className="font-mono text-sm font-bold text-[var(--color-ink)] select-all">
                        {activeMethod.binancePayId}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(activeMethod.binancePayId!, 'Binance ID')}
                      className="min-h-[44px] px-3.5 rounded-[10px] border border-[var(--color-line)] bg-[var(--color-surface)] text-xs font-semibold text-[var(--color-ink)] flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedText === 'Binance ID' ? (
                        <Check className="w-3.5 h-3.5 text-[#15803D] dark:text-[#34D399]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedText === 'Binance ID' ? 'Copied' : 'Copy ID'}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Method Instructions */}
              <div className="p-4 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface-2)] space-y-2.5 text-sm">
                <h4 className="font-heading font-semibold text-sm text-[var(--color-ink)]">
                  Payment Instructions
                </h4>
                <div className="p-3 rounded-[10px] border border-[#0E7C86]/25 dark:border-[#2CC4CF]/25 bg-[var(--color-surface)] text-xs sm:text-sm leading-relaxed text-[var(--color-ink)]">
                  {selectedMethodId.includes('bkash') && (
                    <>Open bKash → Send Money → enter <strong>01810853282</strong> → amount <strong>{amountBDT.toLocaleString()} TK</strong> → reference <strong>{order?.orderId}</strong> → confirm.</>
                  )}
                  {selectedMethodId.includes('nagad') && (
                    <>Open Nagad → Send Money → enter <strong>01792322734</strong> → amount <strong>{amountBDT.toLocaleString()} TK</strong> → reference <strong>{order?.orderId}</strong> → confirm.</>
                  )}
                  {selectedMethodId.includes('binance') && (
                    <>Open Binance → Pay → Send → enter UID <strong>38927942</strong> or Binance ID <strong>mrxshahn</strong> → amount <strong>${amountUSD} USDT</strong> → note <strong>{order?.orderId}</strong> → confirm.</>
                  )}
                  {selectedMethodId.includes('payoneer') && (
                    <>Send <strong>${amountUSD} USD</strong> to Payoneer Customer ID <strong>108003450</strong> with the note <strong>{order?.orderId}</strong>.</>
                  )}
                  {selectedMethodId.includes('skrill') && (
                    <>Send <strong>${amountUSD} USD</strong> to Skrill Customer ID <strong>407108385</strong> with the note <strong>{order?.orderId}</strong>.</>
                  )}
                  {!selectedMethodId.includes('bkash') &&
                    !selectedMethodId.includes('nagad') &&
                    !selectedMethodId.includes('binance') &&
                    !selectedMethodId.includes('payoneer') &&
                    !selectedMethodId.includes('skrill') && (
                      <>Send exact amount to <strong>{activeMethod.accountNumber}</strong> with reference <strong>{order?.orderId}</strong>.</>
                    )}
                </div>
                <ol className="space-y-1.5 list-decimal list-inside text-xs text-[var(--color-ink-2)] leading-relaxed pt-1">
                  <li>Send the exact amount shown above (sender covers transfer fees).</li>
                  <li>Include your Order ID reference note when available.</li>
                  <li>Enter your Transaction ID and upload your receipt screenshot on the right.</li>
                </ol>
              </div>

              {/* Security Warning */}
              <div className="p-3.5 rounded-[12px] border border-[#F5A524]/35 bg-[#F5A524]/10 text-xs flex items-start gap-2.5 leading-relaxed text-[var(--color-ink)]">
                <AlertTriangle className="w-4 h-4 shrink-0 text-[#B45309] dark:text-[#F5B544] mt-0.5" aria-hidden="true" />
                <span>
                  <strong>Warning:</strong> Pay only to the details shown here. We will never ask you to pay to a different number or account by chat or email.
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Proof Submission or Step-by-Step Status Tracker (5 cols) */}
          <div className="lg:col-span-5">
            <div className="mrs-card p-6 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--color-line)]">
                <h2 className="font-heading font-bold text-lg text-[var(--color-ink)]">
                  2. Payment Proof &amp; Verification
                </h2>
              </div>

              {isLockedToManualReview && (
                <div className="p-4 rounded-[12px] border border-[#B91C1C]/35 dark:border-[#FB7185]/35 bg-[#B91C1C]/10 dark:bg-[#FB7185]/10 text-xs space-y-2.5">
                  <div className="flex items-center gap-2 font-bold text-[var(--color-danger)]">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <span>Manual Review Required</span>
                  </div>
                  <p className="text-[var(--color-ink)] leading-relaxed">
                    Automated matching is paused for this order after repeated mismatched attempts. Your case is routed to the owner desk for direct manual review.
                  </p>
                  <Link
                    to="/portal"
                    className="inline-flex items-center min-h-[44px] px-4 rounded-[12px] bg-[#B91C1C] dark:bg-[#FB7185] text-white dark:text-[#0A0F1A] font-semibold text-xs"
                  >
                    Open Client Portal Messages
                  </Link>
                </div>
              )}

              {isPaymentReviewState && !editMode && order ? (
                <PaymentVerificationStatus
                  order={order}
                  invoice={invoice}
                  payment={submittedPayment || existingPayment}
                  onRefresh={fetchLiveStatus}
                  onEditPayment={() => setEditMode(true)}
                  isDark={isDark}
                />
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4 text-sm">
                  {formError && (
                    <div className="p-3 rounded-[12px] border border-[#B91C1C]/40 bg-[#B91C1C]/10 text-xs text-[var(--color-danger)] flex items-center gap-2" role="alert">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  <div>
                    <label htmlFor="pay-method-readonly" className="block text-xs font-medium text-[var(--color-ink-2)] mb-1">
                      Selected payment method
                    </label>
                    <input
                      id="pay-method-readonly"
                      type="text"
                      disabled
                      value={activeMethod.name}
                      className="w-full min-h-[48px] rounded-[12px] px-3.5 py-2.5 font-semibold text-sm border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] opacity-85"
                    />
                  </div>

                  <div>
                    <label htmlFor="pay-trx-id" className="block text-sm font-medium text-[var(--color-ink)] mb-1">
                      Transaction ID / TxHash *
                    </label>
                    <input
                      id="pay-trx-id"
                      type="text"
                      required
                      disabled={isLockedToManualReview}
                      value={trxId}
                      onChange={(e) => setTrxId(e.target.value)}
                      placeholder="e.g. 9K8J7H6G5F or TXN-1042"
                      className="w-full min-h-[48px] rounded-[12px] px-3.5 py-2.5 font-mono text-sm border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] focus:outline-none focus:border-[#0E7C86] dark:focus:border-[#2CC4CF] disabled:opacity-50"
                    />
                  </div>

                  <div>
                    <label htmlFor="pay-sender-id" className="block text-sm font-medium text-[var(--color-ink)] mb-1">
                      Sender Phone or Account ID *
                    </label>
                    <input
                      id="pay-sender-id"
                      type="text"
                      required
                      disabled={isLockedToManualReview}
                      value={senderAccountMask}
                      onChange={(e) => setSenderAccountMask(e.target.value)}
                      placeholder="e.g. 01711... or Binance UID"
                      className="w-full min-h-[48px] rounded-[12px] px-3.5 py-2.5 font-mono text-sm border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] focus:outline-none focus:border-[#0E7C86] dark:focus:border-[#2CC4CF] disabled:opacity-50"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="pay-amount-sent" className="block text-sm font-medium text-[var(--color-ink)] mb-1">
                        Amount Sent *
                      </label>
                      <input
                        id="pay-amount-sent"
                        type="number"
                        required
                        disabled={isLockedToManualReview}
                        value={amountPaid}
                        onChange={(e) => setAmountPaid(Number(e.target.value))}
                        className="w-full min-h-[48px] rounded-[12px] px-3.5 py-2.5 font-mono font-bold text-sm border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] tabular-nums focus:outline-none focus:border-[#0E7C86] dark:focus:border-[#2CC4CF] disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <label htmlFor="pay-currency-select" className="block text-sm font-medium text-[var(--color-ink)] mb-1">
                        Currency *
                      </label>
                      <select
                        id="pay-currency-select"
                        value={paymentCurrency}
                        disabled={isLockedToManualReview}
                        onChange={(e: any) => setPaymentCurrency(e.target.value)}
                        className="w-full min-h-[48px] rounded-[12px] px-3.5 py-2.5 text-sm border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] focus:outline-none focus:border-[#0E7C86] dark:focus:border-[#2CC4CF] disabled:opacity-50"
                      >
                        <option value="BDT">BDT (TK)</option>
                        <option value="USD">USD ($)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="pay-datetime" className="block text-sm font-medium text-[var(--color-ink)] mb-1">
                      Payment Date &amp; Time *
                    </label>
                    <input
                      id="pay-datetime"
                      type="datetime-local"
                      required
                      disabled={isLockedToManualReview}
                      value={paymentDateTime}
                      onChange={(e) => setPaymentDateTime(e.target.value)}
                      className="w-full min-h-[48px] rounded-[12px] px-3.5 py-2.5 text-sm border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] focus:outline-none focus:border-[#0E7C86] dark:focus:border-[#2CC4CF] disabled:opacity-50"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--color-ink)] mb-1">
                      Receipt Screenshot or PDF *
                    </label>
                    <label
                      className={`w-full min-h-[52px] py-3 px-4 rounded-[12px] border border-dashed flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                        receiptBase64
                          ? 'border-[#15803D] dark:border-[#34D399] bg-[#15803D]/10 dark:bg-[#34D399]/10 text-[#15803D] dark:text-[#34D399]'
                          : 'border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] hover:border-[#0E7C86] dark:hover:border-[#2CC4CF]'
                      }`}
                    >
                      <Upload className="w-4 h-4 shrink-0" />
                      <span className="text-xs font-mono truncate">
                        {receiptFileName || `Attach ${activeMethod.name} receipt (max 5 MB)`}
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,.pdf"
                        onChange={handleReceiptUpload}
                        disabled={isLockedToManualReview}
                        className="sr-only"
                      />
                    </label>

                    {receiptBase64 && receiptBase64.startsWith('data:image/') && (
                      <div className="mt-2.5 p-2 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface-2)] flex items-center gap-3">
                        <img
                          src={receiptBase64}
                          alt="Uploaded receipt preview"
                          className="w-16 h-16 object-cover rounded-[8px] border border-[var(--color-line)] shrink-0"
                        />
                        <div className="min-w-0 flex-1 text-xs">
                          <div className="font-semibold text-[var(--color-ink)] truncate">{receiptFileName}</div>
                          <div className="text-[var(--color-ink-2)]">Ready for verification upload</div>
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || isLockedToManualReview}
                    className="mrs-btn-primary w-full min-h-[48px] px-5 text-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{submitting ? 'Submitting & Checking...' : 'Submit Payment Proof'}</span>
                  </button>
                </form>
              )}

              {liveCheckResults && !isPaymentReviewState && (
                <div className="text-xs text-[var(--color-ink-2)]">
                  Verification check status updated.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* QR Code Modal */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`${activeMethod.name} QR Code`}
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="mrs-card w-full max-w-xs p-6 text-center space-y-4 bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--color-line)]">
              <span className="font-heading font-bold text-sm text-[var(--color-ink)]">{activeMethod.name} QR</span>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="min-h-[44px] min-w-[44px] rounded-[10px] flex items-center justify-center text-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
                aria-label="Close QR modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={activeMethodQr}
              alt={`${activeMethod.name} Payment QR`}
              className="w-48 h-48 mx-auto rounded-[12px] bg-white p-2 border border-[var(--color-line)]"
            />
            <p className="text-xs font-mono text-[var(--color-ink-2)] select-all break-all">
              {activeMethod.accountNumber}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
