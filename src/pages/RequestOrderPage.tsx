import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  Check,
  Copy,
  ArrowRight,
  ArrowLeft,
  Lock,
  AlertTriangle,
  Upload,
  ShieldCheck,
  CheckCircle2,
  Tag,
  Zap,
  Info,
  ChevronDown,
  AlertCircle,
} from 'lucide-react';
import { ProjectFileUploadZone, SecureDocumentRecord } from '../components/ProjectFileUploadZone';
import { PriceDisplay } from '../components/PriceDisplay';
import { trackConversionEvent } from '../utils/analytics';

const DRAFT_STORAGE_KEY = 'mrs_order_draft_v1';

interface OrderResultState {
  orderId: string;
  invoiceId?: string;
  clientId: string;
  serviceId: string;
  plainPin?: string;
  isNewClient: boolean;
  paymentSubmitted?: boolean;
  paymentStatusLabel?: string;
}

export const RequestOrderPage: React.FC = () => {
  const { id: paramServiceId } = useParams<{ id: string }>();
  const {
    services,
    settings,
    currency,
    theme,
    createOrder,
    submitPaymentProof,
    currentClient,
    showToast,
  } = useApp();

  const initialService =
    services.find(
      (s) =>
        s.id.toLowerCase() === paramServiceId?.toLowerCase() ||
        s.serviceId?.toLowerCase() === paramServiceId?.toLowerCase() ||
        s.slug?.toLowerCase() === paramServiceId?.toLowerCase() ||
        s.shortCode?.toLowerCase() === paramServiceId?.toLowerCase()
    ) || services[0];

  // Hydrate draft safely from sessionStorage
  const loadDraft = () => {
    try {
      const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  };
  const savedDraft = loadDraft();

  // 4-Step Flow: 1: Details, 2: Payment method, 3: Payment proof, 4: Confirmation
  const [step, setStep] = useState<number>(() => {
    if (savedDraft?.orderResult) return 4;
    if (savedDraft?.step && savedDraft.step >= 1 && savedDraft.step <= 3) return savedDraft.step;
    return 1;
  });

  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    paramServiceId ? initialService?.id : savedDraft?.selectedServiceId || initialService?.id || 'S-MRS-01'
  );
  const [clientName, setClientName] = useState<string>(savedDraft?.clientName || currentClient?.name || '');
  const [clientEmail, setClientEmail] = useState<string>(savedDraft?.clientEmail || currentClient?.email || '');
  const [clientWhatsapp, setClientWhatsapp] = useState<string>(savedDraft?.clientWhatsapp || currentClient?.whatsapp || '');
  const [clientCountry, setClientCountry] = useState<string>(savedDraft?.clientCountry || currentClient?.country || 'Bangladesh');
  const [projectDetails, setProjectDetails] = useState<string>(savedDraft?.projectDetails || '');
  const [rushDelivery, setRushDelivery] = useState<boolean>(Boolean(savedDraft?.rushDelivery));
  const [couponInput, setCouponInput] = useState<string>(savedDraft?.couponInput || '');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountPct: number } | null>(
    savedDraft?.appliedCoupon || null
  );
  const [agreementChecked, setAgreementChecked] = useState<boolean>(Boolean(savedDraft?.agreementChecked));
  const [secureDocuments, setSecureDocuments] = useState<SecureDocumentRecord[]>([]);
  const [attachedFiles, setAttachedFiles] = useState<{ name: string; url: string; size: string }[]>([]);

  // Payment Method & Proof fields
  const availableMethods = settings.paymentMethods.filter(
    (m) => m.active && (m.id !== 'binance-pay' || settings.cryptoEnabled)
  );
  const [selectedMethodId, setSelectedMethodId] = useState<string>(
    savedDraft?.selectedMethodId || availableMethods[0]?.id || 'bkash-personal'
  );
  const [trxId, setTrxId] = useState<string>(savedDraft?.trxId || '');
  const [senderMask, setSenderMask] = useState<string>(savedDraft?.senderMask || '');
  const [paymentNote, setPaymentNote] = useState<string>(savedDraft?.paymentNote || '');
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string>('');
  const orderIdemKeyRef = useRef<string>(
    `ORDKEY_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
  );
  const [proofFileName, setProofFileName] = useState<string>('');

  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState<OrderResultState | null>(savedDraft?.orderResult || null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const selectedService =
    services.find((s) => s.id === selectedServiceId || s.serviceId === selectedServiceId) || services[0];
  const selectedMethod =
    availableMethods.find((m) => m.id === selectedMethodId) || availableMethods[0] || settings.paymentMethods[0];
  const timingMode = selectedService?.paymentTimingMode || 'mode_a';

  // Pricing snapshot
  const basePriceUSD = selectedService?.fixedPriceUSD || selectedService?.minPriceUSD || 25;
  const rushSurchargeUSD = rushDelivery ? Math.round(basePriceUSD * 0.35) : 0;
  const subtotalUSD = basePriceUSD + rushSurchargeUSD;
  const discountAmountUSD = appliedCoupon
    ? Math.round((subtotalUSD * appliedCoupon.discountPct) / 100)
    : 0;
  const finalPriceUSD = Math.max(5, subtotalUSD - discountAmountUSD);
  const fx = settings.exchangeRate || 100;
  const finalPriceBDT = Math.round(finalPriceUSD * fx);

  // Persist draft across refreshes
  useEffect(() => {
    try {
      sessionStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({
          step,
          selectedServiceId,
          clientName,
          clientEmail,
          clientWhatsapp,
          clientCountry,
          projectDetails,
          rushDelivery,
          couponInput,
          appliedCoupon,
          agreementChecked,
          selectedMethodId,
          trxId,
          senderMask,
          paymentNote,
          orderResult,
        })
      );
    } catch {
      // Ignore quota issues
    }
  }, [
    step,
    selectedServiceId,
    clientName,
    clientEmail,
    clientWhatsapp,
    clientCountry,
    projectDetails,
    rushDelivery,
    couponInput,
    appliedCoupon,
    agreementChecked,
    selectedMethodId,
    trxId,
    senderMask,
    paymentNote,
    orderResult,
  ]);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast('Copied', `${text} copied to clipboard`, 'info');
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    if (code === 'WELCOME10') {
      setAppliedCoupon({ code, discountPct: 10 });
      showToast('Coupon Applied', '10% discount applied to your order', 'success');
    } else if (code === 'MRS2026' || code === 'AUTOMATE') {
      setAppliedCoupon({ code, discountPct: 15 });
      showToast('VIP Coupon Applied', '15% discount applied to your order', 'success');
    } else {
      setFieldErrors((prev) => ({ ...prev, coupon: 'Code not recognized or expired.' }));
    }
  };

  const handleSecureFilesChange = (docs: SecureDocumentRecord[]) => {
    setSecureDocuments(docs);
    setAttachedFiles(
      docs.map((d) => ({
        name: d.name,
        url: d.base64Content || '',
        size: d.sizeFormatted,
      }))
    );
  };

  const handleReceiptSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setFieldErrors((prev) => ({ ...prev, proofFile: 'File must be smaller than 5 MB.' }));
      return;
    }
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.proofFile;
      return next;
    });
    setProofFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProofPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const validateStep1 = (): boolean => {
    const errors: Record<string, string> = {};
    if (!clientName.trim()) errors.clientName = 'Enter your full name.';
    if (!clientEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail.trim())) {
      errors.clientEmail = 'Enter a valid email address for invoices and portal alerts.';
    }
    if (!projectDetails.trim() || projectDetails.trim().length < 10) {
      errors.projectDetails = 'Describe your requirements (at least 10 characters).';
    }
    if (!agreementChecked) {
      errors.agreement = 'Accept the Terms of Service and Privacy Policy to continue.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleStep1Continue = () => {
    if (!validateStep1()) return;
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const ensureOrderCreatedAndProceed = async () => {
    if (orderResult?.orderId) {
      setStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!validateStep1()) {
      setStep(1);
      return;
    }

    setSubmitting(true);
    try {
      const res = await createOrder({
        serviceId: selectedService.id,
        details: projectDetails.trim(),
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        clientWhatsapp: clientWhatsapp.trim(),
        clientCountry: clientCountry.trim(),
        files: attachedFiles,
        isRush: rushDelivery,
        rushDelivery,
        couponCode: appliedCoupon?.code,
        idempotencyKey: orderIdemKeyRef.current,
      });

      const nextResult: OrderResultState = {
        orderId: res.order.orderId,
        invoiceId: (res.order as any).invoiceId,
        clientId: res.client.clientId,
        serviceId: selectedService.id,
        plainPin: res.plainPin,
        isNewClient: res.isNewClient,
      };
      setOrderResult(nextResult);

      trackConversionEvent('generate_lead', {
        service_id: selectedService.id,
        service_name: selectedService.name,
        value: finalPriceUSD,
        currency: 'USD',
      });

      setStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setFieldErrors({ submit: err?.message || 'Could not register order. Check your details and retry.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitProof = async () => {
    const errors: Record<string, string> = {};
    if (!trxId.trim() || trxId.trim().length < 4) {
      errors.trxId = 'Enter the transaction ID from your payment receipt.';
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    if (!orderResult?.orderId) return;

    setSubmitting(true);
    try {
      const payCurrency = selectedMethod.currency === 'BDT' ? 'BDT' : 'USD';
      const payAmount = payCurrency === 'BDT' ? finalPriceBDT : finalPriceUSD;
      const submitted = await submitPaymentProof({
        orderId: orderResult.orderId,
        invoiceId: orderResult.invoiceId || orderResult.orderId,
        method: selectedMethod.id,
        amount: payAmount,
        currency: payCurrency,
        reference: orderResult.orderId,
        trxId: trxId.trim(),
        senderIdentifier: senderMask.trim() || '****',
        note: paymentNote.trim(),
        proofUrl: proofPreviewUrl || undefined,
        proofFileName: proofFileName || undefined,
      });

      setOrderResult((prev) =>
        prev
          ? {
              ...prev,
              paymentSubmitted: true,
              paymentStatusLabel: submitted.clientStatusLabel || submitted.status,
            }
          : null
      );
      setStep(4);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setFieldErrors({ proofSubmit: err?.message || 'Payment proof submission failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSkipProofForModeA = () => {
    setStep(4);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startFreshOrder = () => {
    try {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {}
    setOrderResult(null);
    setTrxId('');
    setProofPreviewUrl('');
    setProofFileName('');
    setStep(1);
  };

  const stepLabels = [
    { num: 1, label: 'Details' },
    { num: 2, label: 'Payment method' },
    { num: 3, label: 'Payment proof' },
    { num: 4, label: 'Confirmation' },
  ];

  const SummaryContent = () => (
    <div className="space-y-4 text-sm">
      <div className="pb-3 border-b border-[#E2E8F0] dark:border-[#1F2A3D]">
        <p className="text-xs text-[#475569] dark:text-[#9AA7BD]">{selectedService.serviceId}</p>
        <h3 className="font-heading font-semibold text-base text-[#0F172A] dark:text-[#E8EEF7]">
          {selectedService.name}
        </h3>
      </div>

      <PriceDisplay service={selectedService} currency={currency} size="md" />

      <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1F2A3D] text-sm">
        <div className="flex justify-between">
          <span className="text-[#475569] dark:text-[#9AA7BD]">Base rate</span>
          <span className="tabular-nums font-medium">
            {currency === 'USD' ? `$${basePriceUSD}` : `${Math.round(basePriceUSD * fx).toLocaleString()} TK`}
          </span>
        </div>
        {rushDelivery && (
          <div className="flex justify-between text-[#B45309] dark:text-[#F5B544]">
            <span>Rush delivery (+35%)</span>
            <span className="tabular-nums font-medium">
              +{currency === 'USD' ? `$${rushSurchargeUSD}` : `${Math.round(rushSurchargeUSD * fx).toLocaleString()} TK`}
            </span>
          </div>
        )}
        {appliedCoupon && (
          <div className="flex justify-between text-[#15803D] dark:text-[#34D399]">
            <span>Coupon ({appliedCoupon.code})</span>
            <span className="tabular-nums font-medium">
              -{currency === 'USD' ? `$${discountAmountUSD}` : `${Math.round(discountAmountUSD * fx).toLocaleString()} TK`}
            </span>
          </div>
        )}
        <div className="flex justify-between pt-2 border-t border-[#E2E8F0] dark:border-[#1F2A3D] font-semibold text-base text-[#0F172A] dark:text-[#E8EEF7]">
          <span>Estimated total</span>
          <span className="tabular-nums">
            {currency === 'USD' ? `$${finalPriceUSD}` : `${finalPriceBDT.toLocaleString()} TK`}
          </span>
        </div>
        <div className="text-xs text-[#475569] dark:text-[#9AA7BD] text-right tabular-nums">
          {currency === 'USD' ? `${finalPriceBDT.toLocaleString()} TK equivalent` : `$${finalPriceUSD} USD equivalent`}
        </div>
      </div>
    </div>
  );

  return (
    <div className="mrs-container py-8 lg:py-12 space-y-8">
      {/* Page Title */}
      <div className="max-w-2xl space-y-1.5">
        <p className="text-sm font-medium text-[#0E7C86] dark:text-[#2CC4CF]">
          Order &amp; Onboarding
        </p>
        <h1 className="font-heading font-bold text-2xl sm:text-3xl text-[#0F172A] dark:text-[#E8EEF7]">
          Request Quote or Place Order
        </h1>
        <p className="text-sm text-[#475569] dark:text-[#9AA7BD]">
          Your progress is saved automatically while you complete the 4 steps.
        </p>
      </div>

      {/* 4-Step Progress Bar */}
      <nav aria-label="Order progress" className="mrs-card p-4 sm:p-5">
        <ol className="grid grid-cols-4 gap-2 sm:gap-4">
          {stepLabels.map((item) => {
            const active = step === item.num;
            const completed = step > item.num;
            return (
              <li key={item.num} className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
                <span
                  className={`w-8 h-8 rounded-full font-heading font-bold text-sm flex items-center justify-center shrink-0 ${
                    completed
                      ? 'bg-[#15803D] dark:bg-[#34D399] text-white dark:text-[#0A0F1A]'
                      : active
                      ? 'bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A]'
                      : 'bg-[#EEF2F6] dark:bg-[#172033] text-[#475569] dark:text-[#9AA7BD]'
                  }`}
                >
                  {completed ? <Check className="w-4 h-4" /> : item.num}
                </span>
                <span
                  className={`text-xs sm:text-sm truncate ${
                    active || completed
                      ? 'font-semibold text-[#0F172A] dark:text-[#E8EEF7]'
                      : 'text-[#475569] dark:text-[#9AA7BD]'
                  }`}
                >
                  {item.label}
                </span>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Mobile Collapsible Summary Card */}
      <div className="lg:hidden mrs-card p-4">
        <button
          type="button"
          onClick={() => setMobileSummaryOpen((prev) => !prev)}
          aria-expanded={mobileSummaryOpen}
          className="w-full min-h-[44px] flex items-center justify-between gap-3 text-left"
        >
          <div className="min-w-0">
            <span className="text-xs text-[#475569] dark:text-[#9AA7BD] block">Order summary</span>
            <span className="font-heading font-semibold text-sm text-[#0F172A] dark:text-[#E8EEF7] truncate block">
              {selectedService.name} ·{' '}
              <span className="tabular-nums">
                {currency === 'USD' ? `$${finalPriceUSD}` : `${finalPriceBDT.toLocaleString()} TK`}
              </span>
            </span>
          </div>
          <ChevronDown
            className={`w-5 h-5 shrink-0 text-[#475569] dark:text-[#9AA7BD] transition-transform ${
              mobileSummaryOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
        {mobileSummaryOpen && (
          <div className="pt-4 mt-3 border-t border-[#E2E8F0] dark:border-[#1F2A3D]">
            <SummaryContent />
          </div>
        )}
      </div>

      {/* Main Content + Desktop Sticky Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 mrs-card p-6 sm:p-8">
          {/* STEP 1: DETAILS */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-heading font-bold text-xl text-[#0F172A] dark:text-[#E8EEF7]">
                  Step 1: Service &amp; Project Details
                </h2>
                <p className="text-sm text-[#475569] dark:text-[#9AA7BD] mt-1">
                  Tell us which service you need and how we should contact you.
                </p>
              </div>

              {/* Service Selector */}
              <div className="space-y-1.5">
                <label htmlFor="order-service" className="block text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7]">
                  Selected service *
                </label>
                <select
                  id="order-service"
                  value={selectedService.id}
                  onChange={(e) => setSelectedServiceId(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] text-sm sm:text-base text-[#0F172A] dark:text-[#E8EEF7]"
                >
                  {services.map((svc) => (
                    <option key={svc.id} value={svc.id}>
                      {svc.serviceId} — {svc.name} ({currency === 'USD' ? svc.rateUSD : svc.rateBDT})
                    </option>
                  ))}
                </select>
              </div>

              {/* Contact Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="client-name" className="block text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7]">
                    Full name *
                  </label>
                  <input
                    id="client-name"
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="e.g. Alex Morgan"
                    className="w-full min-h-[48px] px-3.5 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] text-sm sm:text-base text-[#0F172A] dark:text-[#E8EEF7]"
                  />
                  {fieldErrors.clientName && (
                    <p className="text-xs text-[#B91C1C] dark:text-[#FB7185] flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{fieldErrors.clientName}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="client-email" className="block text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7]">
                    Email address *
                  </label>
                  <input
                    id="client-email"
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full min-h-[48px] px-3.5 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] text-sm sm:text-base text-[#0F172A] dark:text-[#E8EEF7]"
                  />
                  {fieldErrors.clientEmail && (
                    <p className="text-xs text-[#B91C1C] dark:text-[#FB7185] flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{fieldErrors.clientEmail}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="client-wa" className="block text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7]">
                    WhatsApp or Phone
                  </label>
                  <input
                    id="client-wa"
                    type="text"
                    value={clientWhatsapp}
                    onChange={(e) => setClientWhatsapp(e.target.value)}
                    placeholder="+880 18... or +1..."
                    className="w-full min-h-[48px] px-3.5 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] text-sm sm:text-base text-[#0F172A] dark:text-[#E8EEF7]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="client-country" className="block text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7]">
                    Country
                  </label>
                  <input
                    id="client-country"
                    type="text"
                    value={clientCountry}
                    onChange={(e) => setClientCountry(e.target.value)}
                    placeholder="Bangladesh, United States, UK..."
                    className="w-full min-h-[48px] px-3.5 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] text-sm sm:text-base text-[#0F172A] dark:text-[#E8EEF7]"
                  />
                </div>
              </div>

              {/* Kickoff Hints */}
              {selectedService.clientMustProvide && selectedService.clientMustProvide.length > 0 && (
                <div className="p-4 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033]/60 text-sm space-y-1.5">
                  <span className="font-semibold text-[#0E7C86] dark:text-[#2CC4CF] flex items-center gap-1.5">
                    <Info className="w-4 h-4 shrink-0" />
                    <span>Helpful details to include:</span>
                  </span>
                  <ul className="list-disc list-inside space-y-1 text-[#475569] dark:text-[#9AA7BD]">
                    {selectedService.clientMustProvide.map((req, i) => (
                      <li key={i}>{req}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Project Description */}
              <div className="space-y-1.5">
                <label htmlFor="project-details" className="block text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7]">
                  Scope &amp; requirements *
                </label>
                <textarea
                  id="project-details"
                  rows={4}
                  value={projectDetails}
                  onChange={(e) => setProjectDetails(e.target.value)}
                  placeholder="Describe your goals, links, or exact deliverables needed..."
                  className="w-full p-3.5 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] text-sm sm:text-base text-[#0F172A] dark:text-[#E8EEF7]"
                />
                {fieldErrors.projectDetails && (
                  <p className="text-xs text-[#B91C1C] dark:text-[#FB7185] flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{fieldErrors.projectDetails}</span>
                  </p>
                )}
              </div>

              {/* Rush Delivery & Coupon */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="p-4 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/50 dark:bg-[#172033]/50 flex items-start justify-between gap-3 cursor-pointer">
                  <div className="flex items-start gap-2.5">
                    <Zap className="w-5 h-5 text-[#F5A524] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-sm block text-[#0F172A] dark:text-[#E8EEF7]">
                        Priority rush (+35%)
                      </span>
                      <span className="text-xs text-[#475569] dark:text-[#9AA7BD]">
                        24-hour priority queue where applicable
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={rushDelivery}
                    onChange={(e) => setRushDelivery(e.target.checked)}
                    className="w-5 h-5 mt-0.5 shrink-0"
                  />
                </label>

                <div className="p-4 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/50 dark:bg-[#172033]/50 space-y-2">
                  <label htmlFor="coupon-input" className="text-sm font-semibold flex items-center gap-1.5 text-[#0F172A] dark:text-[#E8EEF7]">
                    <Tag className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" />
                    <span>Coupon code</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="coupon-input"
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="WELCOME10"
                      className="flex-1 min-h-[48px] px-3 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] text-sm uppercase font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="min-h-[48px] px-4 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] text-sm font-semibold hover:bg-[#EEF2F6] dark:hover:bg-[#172033]"
                    >
                      Apply
                    </button>
                  </div>
                  {appliedCoupon && (
                    <p className="text-xs text-[#15803D] dark:text-[#34D399] font-medium">
                      ✓ {appliedCoupon.code} applied ({appliedCoupon.discountPct}% off)
                    </p>
                  )}
                  {fieldErrors.coupon && (
                    <p className="text-xs text-[#B91C1C] dark:text-[#FB7185]">{fieldErrors.coupon}</p>
                  )}
                </div>
              </div>

              {/* Project File Attachments */}
              <ProjectFileUploadZone
                files={secureDocuments}
                onFilesChange={handleSecureFilesChange}
                isDark={theme === 'dark'}
                maxFiles={6}
                maxSizeBytes={5 * 1024 * 1024}
              />

              {/* Terms Agreement */}
              <div className="space-y-1.5">
                <label className="flex items-start gap-3 p-4 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreementChecked}
                    onChange={(e) => setAgreementChecked(e.target.checked)}
                    className="w-5 h-5 mt-0.5 shrink-0"
                  />
                  <span className="text-sm text-[#0F172A] dark:text-[#E8EEF7]">
                    I agree to the{' '}
                    <Link to="/terms" target="_blank" className="text-[#0E7C86] dark:text-[#2CC4CF] underline font-medium">
                      Terms of Service
                    </Link>{' '}
                    and{' '}
                    <Link to="/privacy" target="_blank" className="text-[#0E7C86] dark:text-[#2CC4CF] underline font-medium">
                      Privacy Policy
                    </Link>
                    .
                  </span>
                </label>
                {fieldErrors.agreement && (
                  <p className="text-xs text-[#B91C1C] dark:text-[#FB7185] flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{fieldErrors.agreement}</span>
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#1F2A3D] flex justify-end">
                <button
                  type="button"
                  onClick={handleStep1Continue}
                  className="w-full sm:w-auto min-h-[48px] px-6 rounded-[12px] bg-[#0E7C86] hover:bg-[#0B656D] dark:bg-[#2CC4CF] dark:hover:bg-[#38D2DD] text-white dark:text-[#0A0F1A] font-semibold text-sm inline-flex items-center justify-center gap-2"
                >
                  <span>Continue to payment method</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: PAYMENT METHOD */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-heading font-bold text-xl text-[#0F172A] dark:text-[#E8EEF7]">
                  Step 2: Choose Payment Method
                </h2>
                <p className="text-sm text-[#475569] dark:text-[#9AA7BD] mt-1">
                  Select a payment channel to view account instructions and copy the receiver ID.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {availableMethods.map((method) => {
                  const selected = selectedMethod?.id === method.id;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setSelectedMethodId(method.id)}
                      className={`p-4 rounded-[12px] border text-left transition-colors space-y-1.5 ${
                        selected
                          ? 'border-[#0E7C86] dark:border-[#2CC4CF] bg-[#0E7C86]/8 dark:bg-[#2CC4CF]/12'
                          : 'border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] hover:bg-[#EEF2F6] dark:hover:bg-[#172033]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-heading font-semibold text-base text-[#0F172A] dark:text-[#E8EEF7]">
                          {method.name}
                        </span>
                        <span className="text-xs font-medium px-2 py-0.5 rounded bg-[#EEF2F6] dark:bg-[#172033] text-[#475569] dark:text-[#9AA7BD]">
                          {method.currency}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] dark:text-[#9AA7BD] font-mono">
                        {method.accountNumber}
                      </p>
                    </button>
                  );
                })}
              </div>

              {selectedMethod && (
                <div className="p-5 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033]/60 space-y-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs text-[#475569] dark:text-[#9AA7BD] block">
                        Receiver account / ID ({selectedMethod.accountHolder})
                      </span>
                      <span className="font-mono font-bold text-base text-[#0F172A] dark:text-[#E8EEF7]">
                        {selectedMethod.accountNumber}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(selectedMethod.accountNumber, 'pay-account')}
                      className="min-h-[44px] px-4 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] font-semibold text-xs inline-flex items-center gap-1.5"
                    >
                      {copiedKey === 'pay-account' ? (
                        <Check className="w-4 h-4 text-[#15803D] dark:text-[#34D399]" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                      <span>{copiedKey === 'pay-account' ? 'Copied' : 'Copy account ID'}</span>
                    </button>
                  </div>

                  <p className="text-[#0F172A] dark:text-[#E8EEF7] leading-relaxed">
                    {selectedMethod.instructions}
                  </p>
                  {selectedMethod.warning && (
                    <p className="text-xs text-[#B45309] dark:text-[#F5B544] font-medium">
                      {selectedMethod.warning}
                    </p>
                  )}
                </div>
              )}

              {fieldErrors.submit && (
                <div className="p-3.5 rounded-[12px] border border-[#B91C1C]/40 bg-[#B91C1C]/10 text-sm text-[#B91C1C] dark:text-[#FB7185] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{fieldErrors.submit}</span>
                </div>
              )}

              <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#1F2A3D] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="min-h-[48px] px-5 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] font-semibold text-sm inline-flex items-center justify-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to details</span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={ensureOrderCreatedAndProceed}
                  className="min-h-[48px] px-6 rounded-[12px] bg-[#0E7C86] hover:bg-[#0B656D] dark:bg-[#2CC4CF] dark:hover:bg-[#38D2DD] disabled:opacity-50 text-white dark:text-[#0A0F1A] font-semibold text-sm inline-flex items-center justify-center gap-2"
                >
                  <span>
                    {submitting ? 'Creating order...' : 'Register order & continue to proof'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: PAYMENT PROOF */}
          {step === 3 && orderResult && (
            <div className="space-y-6">
              <div>
                <p className="text-sm font-medium text-[#15803D] dark:text-[#34D399]">
                  Order {orderResult.orderId} created
                </p>
                <h2 className="font-heading font-bold text-xl text-[#0F172A] dark:text-[#E8EEF7] mt-0.5">
                  Step 3: Submit Payment Proof
                </h2>
                <p className="text-sm text-[#475569] dark:text-[#9AA7BD] mt-1">
                  Send{' '}
                  <strong className="text-[#0F172A] dark:text-[#E8EEF7] tabular-nums">
                    {selectedMethod.currency === 'BDT'
                      ? `${finalPriceBDT.toLocaleString()} TK`
                      : `$${finalPriceUSD} USD`}
                  </strong>{' '}
                  via {selectedMethod.name} to{' '}
                  <span className="font-mono font-semibold">{selectedMethod.accountNumber}</span>, then enter your transaction ID.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="trx-id" className="block text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7]">
                    Transaction ID *
                  </label>
                  <input
                    id="trx-id"
                    type="text"
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value)}
                    placeholder="e.g. TXN8839201"
                    className="w-full min-h-[48px] px-3.5 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] text-sm font-mono uppercase"
                  />
                  {fieldErrors.trxId && (
                    <p className="text-xs text-[#B91C1C] dark:text-[#FB7185]">{fieldErrors.trxId}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="sender-mask" className="block text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7]">
                    Sender number / account (last 4 digits)
                  </label>
                  <input
                    id="sender-mask"
                    type="text"
                    value={senderMask}
                    onChange={(e) => setSenderMask(e.target.value)}
                    placeholder="e.g. 3282 or email"
                    className="w-full min-h-[48px] px-3.5 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] text-sm"
                  />
                </div>
              </div>

              {/* Screenshot Upload with Live Preview */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7]">
                  Payment screenshot (PNG, JPG, WebP, or PDF)
                </label>
                <label className="flex flex-col items-center justify-center p-6 rounded-[12px] border-2 border-dashed border-[#E2E8F0] dark:border-[#1F2A3D] hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] cursor-pointer transition-colors text-center space-y-2">
                  <Upload className="w-6 h-6 text-[#0E7C86] dark:text-[#2CC4CF]" />
                  <span className="text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7]">
                    {proofFileName ? proofFileName : 'Tap to upload screenshot or receipt'}
                  </span>
                  <span className="text-xs text-[#475569] dark:text-[#9AA7BD]">Max 5 MB</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    onChange={handleReceiptSelect}
                    className="sr-only"
                  />
                </label>

                {fieldErrors.proofFile && (
                  <p className="text-xs text-[#B91C1C] dark:text-[#FB7185]">{fieldErrors.proofFile}</p>
                )}

                {proofPreviewUrl && proofPreviewUrl.startsWith('data:image/') && (
                  <div className="p-3 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/50 dark:bg-[#172033]/50 space-y-2">
                    <span className="text-xs font-medium text-[#475569] dark:text-[#9AA7BD] block">
                      Receipt preview
                    </span>
                    <img
                      src={proofPreviewUrl}
                      alt="Uploaded payment receipt preview"
                      className="max-h-56 rounded-lg object-contain border border-[#E2E8F0] dark:border-[#1F2A3D]"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="payment-note" className="block text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7]">
                  Optional note for verification
                </label>
                <input
                  id="payment-note"
                  type="text"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  placeholder="Any helpful context about your payment..."
                  className="w-full min-h-[48px] px-3.5 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] text-sm"
                />
              </div>

              {fieldErrors.proofSubmit && (
                <p className="text-sm text-[#B91C1C] dark:text-[#FB7185]">{fieldErrors.proofSubmit}</p>
              )}

              <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#1F2A3D] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                {timingMode === 'mode_a' ? (
                  <button
                    type="button"
                    onClick={handleSkipProofForModeA}
                    className="min-h-[48px] px-5 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] font-semibold text-sm"
                  >
                    Pay after preview (skip for now)
                  </button>
                ) : (
                  <div className="text-xs text-[#475569] dark:text-[#9AA7BD] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" />
                    <span>Upfront verification required for this service.</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmitProof}
                  className="min-h-[48px] px-6 rounded-[12px] bg-[#0E7C86] hover:bg-[#0B656D] dark:bg-[#2CC4CF] dark:hover:bg-[#38D2DD] disabled:opacity-50 text-white dark:text-[#0A0F1A] font-semibold text-sm inline-flex items-center justify-center gap-2"
                >
                  <span>{submitting ? 'Submitting proof...' : 'Submit payment proof'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: CONFIRMATION */}
          {step === 4 && orderResult && (
            <div className="space-y-6 text-center py-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#15803D]/15 dark:bg-[#34D399]/15 text-[#15803D] dark:text-[#34D399] flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div className="space-y-1.5">
                <h2 className="font-heading font-bold text-2xl text-[#0F172A] dark:text-[#E8EEF7]">
                  Order confirmed
                </h2>
                <p className="text-sm text-[#475569] dark:text-[#9AA7BD]">
                  Order <span className="font-mono font-bold text-[#0F172A] dark:text-[#E8EEF7]">{orderResult.orderId}</span> has been registered.
                  {orderResult.paymentSubmitted
                    ? ' Your payment proof has been logged for verification.'
                    : ' You can track progress and submit payment from your Client Portal.'}
                </p>
              </div>

              {/* Credentials */}
              <div className="max-w-md mx-auto p-5 rounded-[16px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033]/60 space-y-4 text-left">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A] dark:text-[#E8EEF7]">
                  <Lock className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" />
                  <span>Client Portal access details</span>
                </div>

                <div>
                  <span className="text-xs text-[#475569] dark:text-[#9AA7BD] block mb-1">
                    Client ID
                  </span>
                  <div className="flex items-center justify-between p-3 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827]">
                    <span className="font-mono font-bold text-sm text-[#0F172A] dark:text-[#E8EEF7]">
                      {orderResult.clientId}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(orderResult.clientId, 'res-cid')}
                      className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1"
                    >
                      {copiedKey === 'res-cid' ? <Check className="w-4 h-4 text-[#15803D]" /> : <Copy className="w-4 h-4" />}
                      <span>Copy</span>
                    </button>
                  </div>
                </div>

                {orderResult.plainPin && (
                  <div>
                    <span className="text-xs text-[#475569] dark:text-[#9AA7BD] block mb-1">
                      One-time 6-digit PIN
                    </span>
                    <div className="flex items-center justify-between p-3 rounded-[12px] border border-[#15803D]/40 bg-[#FFFFFF] dark:bg-[#111827]">
                      <span className="font-mono font-bold text-base tracking-widest text-[#15803D] dark:text-[#34D399]">
                        {orderResult.plainPin}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(orderResult.plainPin || '', 'res-pin')}
                        className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1"
                      >
                        {copiedKey === 'res-pin' ? <Check className="w-4 h-4 text-[#15803D]" /> : <Copy className="w-4 h-4" />}
                        <span>Copy</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="p-3 rounded-[12px] bg-[#F5A524]/15 text-xs text-[#B45309] dark:text-[#F5B544] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Save your Client ID and PIN now. For security, your plain PIN is shown only once.
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <Link
                  to="/portal"
                  onClick={() => {
                    try {
                      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
                    } catch {}
                  }}
                  className="w-full sm:w-auto min-h-[48px] px-6 rounded-[12px] bg-[#0E7C86] hover:bg-[#0B656D] dark:bg-[#2CC4CF] dark:hover:bg-[#38D2DD] text-white dark:text-[#0A0F1A] font-semibold text-sm inline-flex items-center justify-center gap-2"
                >
                  <span>Go to Client Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <button
                  type="button"
                  onClick={startFreshOrder}
                  className="w-full sm:w-auto min-h-[48px] px-5 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] font-semibold text-sm"
                >
                  Place another order
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Desktop Sticky Summary Card */}
        <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-24">
          <div className="mrs-card p-6">
            <SummaryContent />
          </div>
        </aside>
      </div>
    </div>
  );
};
