import React, { useState, useEffect, useCallback } from 'react';
import {
  Mail,
  ShieldCheck,
  AlertTriangle,
  Send,
  RefreshCw,
  CheckCircle2,
  Sparkles,
  Check,
  ShieldAlert,
  Inbox,
  Copy,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { copyTextToClipboard } from '../utils/clipboard';

export interface ServerGmailMessage {
  id: string;
  from: string;
  subject: string;
  body: string;
  receivedAt: string;
  category: 'payment_notice' | 'quarantine';
  amount?: number;
  currency?: string;
  used?: boolean;
}

export interface OutboxEntry {
  id: string;
  to: string;
  subject: string;
  kind?: string;
  orderId?: string;
  invoiceId?: string;
  paymentId?: string;
  status?: 'sent' | 'pending_mailer_config' | 'failed' | string;
  provider?: string;
  messageId?: string;
  sandboxUsed?: boolean;
  attempts?: number;
  sentAt?: string;
  detail?: string;
}

export const GmailIntegrationConsole: React.FC = () => {
  const { showToast, settings } = useApp();

  const [mailbox, setMailbox] = useState(settings.ownerEmail || 'mr216873@gmail.com');
  const [configured, setConfigured] = useState(false);
  const [activeProvider, setActiveProvider] = useState<string>('none');
  const [fromAddress, setFromAddress] = useState<string>('M R S Services <noreply@mail.mrs-services.ai.studio>');
  const [sendingDomain, setSendingDomain] = useState<string>('mail.mrs-services.ai.studio');
  const [outboxCount, setOutboxCount] = useState<number>(0);
  const [outbox, setOutbox] = useState<OutboxEntry[]>([]);
  const [selectedOutboxId, setSelectedOutboxId] = useState<string | null>(null);
  const [bridgeLastSeen, setBridgeLastSeen] = useState<string | null>(null);
  const [domainCheck, setDomainCheck] = useState<any | null>(null);
  const [isCheckingDomain, setIsCheckingDomain] = useState(false);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [dnsSpecs, setDnsSpecs] = useState<Array<{ record: string; type: string; host: string; value: string }>>([]);
  const [copiedRecordKey, setCopiedRecordKey] = useState<string | null>(null);
  const [messages, setMessages] = useState<ServerGmailMessage[]>([]);
  const [filter, setFilter] = useState<'all' | 'payment_notice' | 'quarantine' | 'outbox'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [isSyncing, setIsSyncing] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [replySubject, setReplySubject] = useState('M R S Services — Order & Inquiry Update');
  const [replyText, setReplyText] = useState('');
  const [isGeneratingDraft, setIsGeneratingDraft] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const loadMailbox = useCallback(async () => {
    setIsSyncing(true);
    try {
      const [statusRes, msgRes, outboxRes, dnsSpecRes] = await Promise.all([
        fetch('/api/admin/gmail/status'),
        fetch('/api/admin/gmail/messages'),
        fetch('/api/admin/email-outbox'),
        fetch('/assets/aistudio/mail.mrs-services.ai.studio-dns-records_536f5fd4.json').catch(() => null),
      ]);
      if (dnsSpecRes && dnsSpecRes.ok) {
        const specData = await dnsSpecRes.json().catch(() => null);
        if (specData && Array.isArray(specData.records)) {
          setDnsSpecs(specData.records);
        }
      }
      if (statusRes.ok) {
        const s = await statusRes.json();
        setMailbox(s.mailbox || settings.ownerEmail);
        setConfigured(Boolean(s.configured));
        setActiveProvider(String(s.activeProvider || (s.configured ? 'gmail' : 'none')));
        if (s.emailTransport?.fromAddress) setFromAddress(String(s.emailTransport.fromAddress));
        if (s.emailTransport?.sendingDomain) setSendingDomain(String(s.emailTransport.sendingDomain));
        setOutboxCount(Number(s.outboxCount || 0));
        setBridgeLastSeen(s.collectorBridgeLastSeen || null);
      }
      if (msgRes.ok) {
        const m = await msgRes.json();
        const list = Array.isArray(m.messages) ? m.messages : [];
        setMessages(list);
        if (list.length > 0) {
          setSelectedId((prev) => prev || list[0].id);
        }
      }
      if (outboxRes.ok) {
        const o = await outboxRes.json();
        const list = Array.isArray(o.outbox) ? o.outbox : [];
        setOutbox(list);
        setOutboxCount((prev) => Math.max(prev, list.length));
        if (list.length > 0) {
          setSelectedOutboxId((prev) => prev || list[0].id);
        }
      }
    } catch (err) {
      console.warn('Mailbox console load warning:', err);
    } finally {
      setIsSyncing(false);
    }
  }, [settings.ownerEmail]);

  useEffect(() => {
    loadMailbox();
  }, [loadMailbox]);

  const filteredMessages = messages.filter((m) => (filter === 'all' ? true : m.category === filter));
  const selectedMessage = filteredMessages.find((m) => m.id === selectedId) || filteredMessages[0] || null;
  const selectedOutbox = outbox.find((entry) => entry.id === selectedOutboxId) || outbox[0] || null;

  const handleGenerateAiDraft = async () => {
    setIsGeneratingDraft(true);
    try {
      const res = await fetch('/api/admin/gmail/draft-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientEmail: recipientEmail || selectedMessage?.from || 'Client',
          subject: replySubject || selectedMessage?.subject || 'Order Update',
          contextText: selectedMessage?.body || 'Client status & support inquiry',
          instruction: 'Write a concise, honest, helpful update signed cleanly by Camellia · M R S AI Assistant.',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast('Gemini Draft Failed', data.error || 'Could not generate AI reply.', 'error');
        return;
      }
      setReplyText(data.draft || '');
      showToast('Camellia Draft Ready', `Signed honestly as ${data.signedAs || 'Camellia · M R S AI Assistant'}.`, 'success');
    } catch (err: any) {
      showToast('Network Error', err?.message || 'Failed to reach Gemini draft endpoint.', 'error');
    } finally {
      setIsGeneratingDraft(false);
    }
  };

  const handleSendReply = async () => {
    const targetTo = (recipientEmail || selectedMessage?.from || '').trim();
    if (!targetTo || !replyText.trim()) {
      showToast('Missing Fields', 'Specify a recipient email and reply body.', 'warning');
      return;
    }
    setIsSending(true);
    try {
      const res = await fetch('/api/admin/gmail/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: targetTo,
          subject: replySubject.trim() || `Re: ${selectedMessage?.subject || 'M R S Services'}`,
          body: replyText.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast('Send Blocked / Not Configured', data.error || 'Configure LETTR_API_KEY or Lettr SMTP credentials.', 'warning');
        return;
      }
      showToast('Email Sent', `Dispatched via ${data.provider || 'mailer'} to ${data.recipient}.`, 'success');
      setReplyText('');
      void loadMailbox();
    } catch (err: any) {
      showToast('Network Error', err?.message || 'Failed to send email.', 'error');
    } finally {
      setIsSending(false);
    }
  };

  const handleCheckDomainDns = async () => {
    setIsCheckingDomain(true);
    try {
      const res = await fetch('/api/admin/email/domain-check');
      const data = await res.json().catch(() => null);
      if (res.ok && data) {
        setDomainCheck(data);
        const allDnsOk = Boolean(data.dns?.cname?.ok && data.dns?.dkim?.ok && data.dns?.dmarc?.ok);
        showToast(
          allDnsOk ? 'Domain DNS Verified' : 'DNS Propagation Check Complete',
          allDnsOk
            ? `${data.domain} CNAME, DKIM & DMARC records resolved.`
            : `${data.domain}: CNAME=${data.dns?.cname?.ok ? 'OK' : 'Pending'}, DKIM=${data.dns?.dkim?.ok ? 'OK' : 'Pending'}, DMARC=${data.dns?.dmarc?.ok ? 'OK' : 'Pending'}`,
          allDnsOk ? 'success' : 'warning'
        );
      }
    } catch (err: any) {
      showToast('DNS Check Failed', err?.message || 'Unable to inspect domain DNS.', 'error');
    } finally {
      setIsCheckingDomain(false);
    }
  };

  const handleSendTestEmail = async () => {
    setIsSendingTest(true);
    try {
      const targetTo = recipientEmail.trim() || mailbox;
      const res = await fetch('/api/admin/email/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: targetTo }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast('Test Email Failed', data.error || 'Add LETTR_API_KEY to environment secrets first.', 'warning');
        return;
      }
      showToast(
        data.sandboxUsed ? 'Sandbox Test Email Sent' : 'Test Email Sent',
        data.sandboxUsed
          ? `Sent via dev.uselettr.com (${data.messageId || 'queued'}). Sandbox keys deliver only to your Lettr inbox.`
          : `Delivered via ${data.provider} (${data.messageId || 'queued'}) to ${targetTo}.`,
        'success'
      );
      void loadMailbox();
    } catch (err: any) {
      showToast('Network Error', err?.message || 'Failed to dispatch test email.', 'error');
    } finally {
      setIsSendingTest(false);
    }
  };

  const providerLabel =
    activeProvider === 'lettr'
      ? 'Lettr SDK Active'
      : activeProvider === 'lettr_smtp'
      ? 'Lettr SMTP Active (smtp.lettr.com)'
      : activeProvider === 'smtp'
      ? 'SMTP Transport Active'
      : activeProvider === 'resend'
      ? 'Resend API Active'
      : activeProvider === 'gmail'
      ? 'Gmail OAuth Active'
      : 'Outbound Mailer Not Configured';

  return (
    <div className="space-y-6">
      {/* Mailbox Header */}
      <div className="p-5 rounded-2xl border border-cyan-500/30 bg-[#0F172A] space-y-4 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center justify-center shrink-0">
              <Mail className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-heading font-bold text-base text-white">Official Business Mailbox</h3>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40">
                  {mailbox}
                </span>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold border ${
                    configured
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  }`}
                >
                  {providerLabel}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Sender: <span className="font-mono text-slate-200">{fromAddress}</span> · Lettr / SMTP Outbox ({outboxCount} logged) · Bridge: <span className="font-mono text-slate-300">{bridgeLastSeen ? new Date(bridgeLastSeen).toLocaleString() : 'Never seen'}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSendTestEmail}
              disabled={isSendingTest}
              className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 border border-emerald-500/30 transition-colors"
            >
              <Send className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isSendingTest ? 'Sending Test...' : 'Send Test Email'}</span>
            </button>
            <button
              type="button"
              onClick={handleCheckDomainDns}
              disabled={isCheckingDomain}
              className="px-3.5 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 text-xs font-semibold flex items-center gap-1.5 border border-cyan-500/30 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
              <span>{isCheckingDomain ? 'Checking DNS...' : `Verify ${sendingDomain}`}</span>
            </button>
            <button
              type="button"
              onClick={loadMailbox}
              disabled={isSyncing}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Refreshing...' : 'Refresh Inbox'}</span>
            </button>
          </div>
        </div>

        {(domainCheck || dnsSpecs.length > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-slate-800 text-xs">
            {[
              { label: 'CNAME (Return-Path)', item: domainCheck?.dns?.cname, spec: dnsSpecs.find((r) => r.type === 'CNAME') },
              { label: 'DKIM (scph1226._domainkey)', item: domainCheck?.dns?.dkim, spec: dnsSpecs.find((r) => r.record === 'DKIM') },
              { label: 'DMARC (_dmarc)', item: domainCheck?.dns?.dmarc, spec: dnsSpecs.find((r) => r.record === 'DMARC') },
            ].map((row) => {
              const hostText = row.item?.host || row.spec?.host || '';
              const valueText = row.item?.expected || row.spec?.value || '';
              const verified = Boolean(row.item?.ok);
              const badgeText = domainCheck ? (verified ? 'VERIFIED' : 'PENDING') : row.spec?.type || 'DNS';
              return (
                <div
                  key={row.label}
                  className={`p-3 rounded-xl border ${
                    domainCheck
                      ? verified
                        ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-200'
                        : 'border-amber-500/30 bg-amber-500/5 text-amber-200'
                      : 'border-slate-800 bg-slate-900/60 text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between font-semibold gap-2">
                    <span className="truncate">{row.label}</span>
                    <span className="font-mono text-[11px] shrink-0">{badgeText}</span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-slate-400 truncate" title={hostText}>
                    {hostText}
                  </div>
                  {valueText && (
                    <div className="mt-2 flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                      <span className="font-mono text-[10px] text-slate-300 truncate" title={valueText}>
                        {valueText}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await copyTextToClipboard(valueText);
                          if (ok) {
                            setCopiedRecordKey(row.label);
                            showToast('Copied DNS Value', `${row.label} record value copied.`, 'success');
                            setTimeout(() => setCopiedRecordKey(null), 1800);
                          }
                        }}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-cyan-300 flex items-center gap-1 shrink-0"
                      >
                        {copiedRecordKey === row.label ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedRecordKey === row.label ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {domainCheck?.lettrApi && (
          <div className="pt-3 border-t border-slate-800/80 text-xs">
            {domainCheck.lettrApi.checked ? (
              <div
                className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  domainCheck.lettrApi.error
                    ? 'border-amber-500/30 bg-amber-500/5 text-amber-200'
                    : domainCheck.lettrApi.domainStatus === 'approved'
                    ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-200'
                    : 'border-cyan-500/30 bg-cyan-500/5 text-cyan-200'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold">
                  {domainCheck.lettrApi.error ? (
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                  <span>
                    Lettr API Verification:{' '}
                    {domainCheck.lettrApi.error
                      ? domainCheck.lettrApi.error
                      : `Domain ${String(domainCheck.lettrApi.domainStatus || 'pending').toUpperCase()}`}
                  </span>
                </div>
                {!domainCheck.lettrApi.error && (
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200">
                      CNAME: {domainCheck.lettrApi.cnameStatus || 'unknown'}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200">
                      DKIM: {domainCheck.lettrApi.dkimStatus || 'unknown'}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200">
                      DMARC: {domainCheck.lettrApi.dmarcStatus || 'unknown'}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/5 text-amber-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Add <strong className="font-mono">LETTR_API_KEY</strong> in Secrets to enable Lettr API domain verification.</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Mailbox Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Ingested Payment Notices & Quarantined Emails */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-semibold">
            {[
              { id: 'all', label: `All (${messages.length})` },
              { id: 'payment_notice', label: 'Payment Notices' },
              { id: 'quarantine', label: 'Quarantine' },
              { id: 'outbox', label: `Outbox (${outbox.length})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id as 'all' | 'payment_notice' | 'quarantine' | 'outbox')}
                className={`px-3 py-1.5 rounded-lg border whitespace-nowrap transition-colors ${
                  filter === f.id
                    ? 'bg-cyan-500 text-slate-950 font-bold border-cyan-400'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
            {filter === 'outbox' ? (
              outbox.length === 0 ? (
                <div className="p-8 rounded-2xl border border-dashed border-slate-800 text-center text-xs text-slate-500 space-y-2">
                  <Send className="w-7 h-7 mx-auto opacity-50" />
                  <p>No outbound email logs yet. Dispatched and queued transactional emails appear here.</p>
                </div>
              ) : (
                outbox.map((entry) => {
                  const statusClass =
                    entry.status === 'sent'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      : entry.status === 'failed'
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/30';
                  return (
                    <div
                      key={entry.id}
                      onClick={() => {
                        setSelectedOutboxId(entry.id);
                        if (entry.to && entry.to.includes('@')) setRecipientEmail(entry.to);
                      }}
                      className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                        selectedOutbox?.id === entry.id
                          ? 'border-cyan-400 bg-cyan-500/10'
                          : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1 gap-2">
                        <span className="font-semibold text-slate-200 truncate">{entry.to}</span>
                        <span className="text-[10px] text-slate-500 font-mono shrink-0">
                          {entry.sentAt ? new Date(entry.sentAt).toLocaleTimeString() : '—'}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-100 truncate mb-1">{entry.subject}</h4>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2 pt-2 border-t border-slate-800 text-[10px]">
                        <span className={`px-1.5 py-0.5 rounded font-bold border uppercase ${statusClass}`}>
                          {entry.status || 'logged'}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-mono border border-slate-700">
                          {entry.provider || 'none'}
                        </span>
                        {entry.kind && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-300 font-mono">
                            {entry.kind}
                          </span>
                        )}
                        {entry.sandboxUsed && (
                          <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-200 font-mono border border-purple-500/30">
                            dev.uselettr.com
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )
            ) : filteredMessages.length === 0 ? (
              <div className="p-8 rounded-2xl border border-dashed border-slate-800 text-center text-xs text-slate-500 space-y-2">
                <Inbox className="w-7 h-7 mx-auto opacity-50" />
                <p>No ingested email notices yet. HMAC-signed email forwarders report to `/api/ingest/email`.</p>
              </div>
            ) : (
              filteredMessages.map((msg) => (
                <div
                  key={msg.id}
                  onClick={() => {
                    setSelectedId(msg.id);
                    if (msg.from.includes('@')) setRecipientEmail(msg.from);
                  }}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                    selectedMessage?.id === msg.id
                      ? 'border-cyan-400 bg-cyan-500/10'
                      : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-200 truncate max-w-[190px]">{msg.from}</span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {msg.receivedAt ? new Date(msg.receivedAt).toLocaleTimeString() : '—'}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-100 truncate mb-1">{msg.subject}</h4>
                  <p className="text-[11px] text-slate-400 line-clamp-2">{msg.body}</p>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800 text-[10px]">
                    {msg.category === 'quarantine' ? (
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold border border-rose-500/30 flex items-center gap-1">
                        <ShieldAlert className="w-3 h-3" /> QUARANTINED
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> {msg.used ? 'CLAIMED' : 'UNCLAIMED NOTICE'}
                      </span>
                    )}
                    {msg.amount !== undefined && (
                      <span className="font-mono text-cyan-300 font-bold">
                        {msg.amount} {msg.currency}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Message / Outbox Viewer & Real Gemini Draft Composer */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-5 rounded-2xl border border-slate-800 bg-[#111B2E] space-y-4">
            {filter === 'outbox' && selectedOutbox ? (
              <div className="space-y-3 border-b border-slate-800 pb-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-heading font-bold text-base text-white">{selectedOutbox.subject}</h3>
                  <span className="text-[11px] font-mono text-slate-400 shrink-0">
                    {selectedOutbox.sentAt ? new Date(selectedOutbox.sentAt).toLocaleString() : '—'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  <span className="text-slate-400">To: <span className="text-slate-200">{selectedOutbox.to}</span></span>
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-cyan-300">
                    {selectedOutbox.provider || 'none'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200 uppercase">
                    {selectedOutbox.status || 'logged'}
                  </span>
                  {selectedOutbox.sandboxUsed && (
                    <span className="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-500/30 text-purple-200">
                      dev.uselettr.com sandbox
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px]">
                  <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800">
                    <div className="text-slate-500 text-[10px]">Kind</div>
                    <div className="text-slate-200 truncate">{selectedOutbox.kind || 'general'}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800">
                    <div className="text-slate-500 text-[10px]">Message ID</div>
                    <div className="text-slate-200 truncate" title={selectedOutbox.messageId || '—'}>
                      {selectedOutbox.messageId || '—'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800">
                    <div className="text-slate-500 text-[10px]">Attempts</div>
                    <div className="text-slate-200">{selectedOutbox.attempts ?? 1}</div>
                  </div>
                </div>
                {selectedOutbox.detail && (
                  <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {selectedOutbox.detail}
                  </div>
                )}
              </div>
            ) : selectedMessage ? (
              <div className="space-y-3 border-b border-slate-800 pb-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-heading font-bold text-base text-white">{selectedMessage.subject}</h3>
                  <span className="text-[11px] font-mono text-slate-400">
                    {selectedMessage.receivedAt ? new Date(selectedMessage.receivedAt).toLocaleString() : '—'}
                  </span>
                </div>
                <div className="text-xs text-slate-400 font-mono">From: {selectedMessage.from}</div>
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-200 whitespace-pre-wrap leading-relaxed max-h-[200px] overflow-y-auto">
                  {selectedMessage.body}
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800 text-xs text-slate-400">
                Use the composer below to draft an AI-assisted client email via Gemini.
              </div>
            )}

            {/* Reply Composer */}
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#A78BFA]" />
                  Camellia Gemini Composer
                </span>

                <button
                  type="button"
                  onClick={handleGenerateAiDraft}
                  disabled={isGeneratingDraft}
                  className="px-3 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 text-[11px] font-bold flex items-center gap-1.5 border border-cyan-500/30 transition-colors"
                >
                  <Sparkles className="w-3 h-3 text-cyan-400" />
                  <span>{isGeneratingDraft ? 'Drafting via Gemini...' : 'Generate Draft with Gemini'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="Recipient email..."
                  className="rounded-xl px-3 py-2 bg-slate-900 border border-slate-800 text-slate-100 focus:border-cyan-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={replySubject}
                  onChange={(e) => setReplySubject(e.target.value)}
                  placeholder="Email subject..."
                  className="rounded-xl px-3 py-2 bg-slate-900 border border-slate-800 text-slate-100 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <textarea
                rows={6}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Compose reply... (Signed transparently as Camellia, M R S AI assistant)"
                className="w-full rounded-xl p-3 bg-slate-900 border border-slate-800 focus:border-cyan-500 text-xs text-slate-100 focus:outline-none font-sans leading-relaxed"
              />

              <div className="flex items-center justify-between pt-1 flex-wrap gap-2">
                <span className="text-[11px] text-slate-400">
                  Transparency Guard: Signed as <strong className="text-[#A78BFA]">Camellia · M R S AI Assistant</strong>
                </span>

                <button
                  type="button"
                  onClick={handleSendReply}
                  disabled={!replyText.trim() || !recipientEmail.trim() || isSending}
                  className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-2 transition-colors shadow-sm"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {isSending
                      ? 'Sending...'
                      : configured
                      ? `Send via ${activeProvider === 'lettr' ? 'Lettr' : activeProvider === 'lettr_smtp' ? 'Lettr SMTP' : activeProvider.toUpperCase()}`
                      : 'Attempt Send'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
