import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import {
  X,
  Send,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CamelliaAvatar } from '../services/camelliaService';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  recommendedServiceId?: string;
  estimatedHours?: number;
  handoffToOwner?: boolean;
}

export const CamelliaModal: React.FC = () => {
  const {
    isConciergeOpen,
    closeConcierge,
    conciergePrefillService,
    services,
    settings,
  } = useApp();

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    if (isConciergeOpen) {
      if (conciergePrefillService) {
        const svc = services.find((s) => s.id === conciergePrefillService || s.serviceId === conciergePrefillService);
        setMessages([
          {
            id: 'init-1',
            role: 'assistant',
            text: `Hi, I'm Camellia, M R S's AI assistant. I see you're inquiring about "${svc?.name || conciergePrefillService}" (${svc?.serviceId || ''}). What specific goal or deadline do you have in mind? I can answer catalog questions and route custom quotes to the owner (${settings.ownerEmail}).`,
            recommendedServiceId: svc?.id || svc?.serviceId,
          },
        ]);
      } else {
        setMessages([
          {
            id: 'init-0',
            role: 'assistant',
            text: `Hi, I'm Camellia, M R S's AI assistant. I answer catalog questions, check order requirements, and route payment or custom quote requests directly to the owner. How can I help you today?`,
          },
        ]);
      }
    }
  }, [isConciergeOpen, conciergePrefillService, services, settings.ownerEmail]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  if (!isConciergeOpen) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      text: input.trim(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/concierge/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg.text,
          prefillService: conciergePrefillService,
          history: messages.map((m) => ({
            role: m.role === 'user' ? 'user' : 'assistant',
            content: m.text,
          })),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.reply) {
        const assistantMsg: ChatMessage = {
          id: `msg-${Date.now() + 1}`,
          role: 'assistant',
          text: data.reply,
          recommendedServiceId: data.recommendedService?.id || data.recommendedServiceId,
          estimatedHours: data.recommendedService?.estimatedHours,
          handoffToOwner: Boolean(data.handoffToOwner),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `msg-${Date.now() + 1}`,
            role: 'assistant',
            text: data.error || `Camellia AI is currently unavailable (HTTP ${res.status}). You can submit an order directly or contact the owner on WhatsApp (${settings.whatsappNumber}).`,
            handoffToOwner: true,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now() + 1}`,
          role: 'assistant',
          text: `Unable to reach the concierge server right now. Please contact the owner directly via WhatsApp (${settings.whatsappNumber}) or ${settings.ownerEmail}.`,
          handoffToOwner: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Camellia AI assistant"
    >
      <div className="mrs-card w-full max-w-xl flex flex-col h-[82dvh] sm:h-[600px] max-h-[90dvh] overflow-hidden bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink)]">
        {/* Header */}
        <div className="p-4 border-b border-[var(--color-line)] bg-[var(--color-surface-2)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <CamelliaAvatar size={36} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-heading font-bold text-base text-[var(--color-ink)]">Camellia</h3>
                <span className="text-xs px-2 py-0.5 rounded-[8px] border border-[#6D4AE8]/30 dark:border-[#A78BFA]/35 bg-[#6D4AE8]/10 dark:bg-[#A78BFA]/15 text-[#6D4AE8] dark:text-[#A78BFA] font-semibold">
                  AI Assistant
                </span>
              </div>
              <p className="text-xs text-[var(--color-ink-2)] truncate">Catalog guidance & quote intake</p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeConcierge}
            className="min-h-[44px] min-w-[44px] rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-2)] text-[var(--color-ink-2)] hover:text-[var(--color-ink)] flex items-center justify-center transition-colors shrink-0"
            aria-label="Close Camellia chat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Disclosure Strip */}
        <div className="border-b border-[var(--color-line)] bg-[#6D4AE8]/5 dark:bg-[#A78BFA]/10 px-4 py-2 text-xs flex items-center justify-between gap-2 text-[#6D4AE8] dark:text-[#A78BFA]">
          <div className="flex items-center gap-1.5 font-medium">
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Camellia · AI assistant (routes custom quotes & payment confirmation to owner)</span>
          </div>
        </div>

        {/* Chat Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-sm custom-scrollbar">
          {messages.map((m) => {
            const isBot = m.role === 'assistant';
            return (
              <div key={m.id} className={`flex gap-3 ${isBot ? 'justify-start' : 'justify-end'}`}>
                {isBot && <CamelliaAvatar size={28} className="mt-0.5" />}

                <div className="max-w-[85%] space-y-2">
                  <div
                    className={`p-3.5 rounded-[16px] leading-relaxed whitespace-pre-wrap text-sm ${
                      isBot
                        ? 'bg-[var(--color-surface-2)] border border-[var(--color-line)] text-[var(--color-ink)]'
                        : 'bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] font-medium'
                    }`}
                  >
                    {m.text}
                  </div>

                  {/* Recommendation Card */}
                  {m.recommendedServiceId && (
                    <div className="p-3.5 rounded-[12px] border border-[#0E7C86]/30 dark:border-[#2CC4CF]/30 bg-[#0E7C86]/5 dark:bg-[#2CC4CF]/10 flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <span className="text-xs font-medium text-[#0E7C86] dark:text-[#2CC4CF] block">
                          Recommended service
                        </span>
                        <span className="font-semibold text-[var(--color-ink)] truncate block">
                          {services.find((s) => s.id === m.recommendedServiceId || s.serviceId === m.recommendedServiceId)?.name || m.recommendedServiceId}
                        </span>
                      </div>
                      <Link
                        to={`/request/${m.recommendedServiceId}`}
                        onClick={closeConcierge}
                        className="mrs-btn min-h-[44px] px-4 rounded-[12px] bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] font-semibold text-xs flex items-center gap-1.5 shrink-0"
                      >
                        <span>Start Order</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  )}

                  {/* Owner Direct Handoff */}
                  {m.handoffToOwner && (
                    <div className="p-3 rounded-[12px] border border-[#F5A524]/40 bg-[#F5A524]/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-ink)]">
                      <span>Speak with the owner directly:</span>
                      <a
                        href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold underline text-[#0E7C86] dark:text-[#2CC4CF] shrink-0"
                      >
                        Message on WhatsApp
                      </a>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex gap-2.5 items-center text-xs text-[#6D4AE8] dark:text-[#A78BFA]">
              <CamelliaAvatar size={24} className="animate-spin" />
              <span>Camellia is writing a reply...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <form onSubmit={handleSend} className="p-3.5 border-t border-[var(--color-line)] bg-[var(--color-surface-2)] flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Camellia about services, pricing, or setup..."
            className="flex-1 min-w-0 min-h-[48px] px-3.5 py-2.5 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-2)] focus:outline-none focus:border-[#6D4AE8] dark:focus:border-[#A78BFA]"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="min-h-[48px] min-w-[48px] px-4 rounded-[12px] bg-[#6D4AE8] dark:bg-[#A78BFA] hover:opacity-90 disabled:opacity-40 text-white dark:text-[#0A0F1A] font-semibold flex items-center justify-center transition-opacity shrink-0"
            aria-label="Send message to Camellia"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
