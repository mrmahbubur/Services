import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Bot,
  Send,
  CheckCircle2,
} from 'lucide-react';
import { CamelliaAvatar } from '../services/camelliaService';

export const IptvSupportAssistant: React.FC = () => {
  const { settings, showToast } = useApp();

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<
    { sender: 'user' | 'bot'; text: string; escalated?: boolean }[]
  >([
    {
      sender: 'bot',
      text: "Hello! I'm Camellia, M R S's AI assistant. Ask any question about IPTV player setup (Smarters Pro, TiviMate, Apple TV, FireStick) or billing, and I will query the live backend.\n— Camellia, M R S AI assistant",
    },
  ]);
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    const q = input.trim();
    if (!q || loading) return;

    const history = messages.map((m) => ({
      role: m.sender === 'user' ? 'user' : 'assistant',
      content: m.text,
    }));

    setMessages((prev) => [...prev, { sender: 'user', text: q }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/concierge/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: q,
          prefillService: 'iptv-vip-pass',
          history,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.reply) {
        setMessages((prev) => [
          ...prev,
          { sender: 'bot', text: data.reply, escalated: Boolean(data.handoffToOwner) },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            sender: 'bot',
            text: data.error || `AI assistant is unavailable right now (HTTP ${res.status}). Contact owner WhatsApp ${settings.whatsappNumber} or visit https://shahin-iptv.ai.studio/ directly.`,
            escalated: true,
          },
        ]);
      }
    } catch (err: any) {
      showToast('Connection Error', err?.message || 'Could not reach IPTV assistant server.', 'error');
      setMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: `Network error connecting to assistant. Contact ${settings.whatsappNumber} for direct IPTV setup assistance.`,
          escalated: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mrs-card p-5 sm:p-6 space-y-4 flex flex-col h-[520px] max-h-[70dvh]">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--color-line)]">
        <div className="flex items-center gap-3">
          <CamelliaAvatar size={34} />
          <div>
            <h4 className="font-heading font-bold text-base text-[var(--color-ink)]">
              IPTV Setup & Troubleshooting Assistant
            </h4>
            <p className="text-xs text-[var(--color-ink-2)]">
              Camellia AI · Grounded Catalog & Player Guides
            </p>
          </div>
        </div>
        <span className="text-xs font-semibold text-[#6D4AE8] dark:text-[#A78BFA] bg-[#6D4AE8]/10 dark:bg-[#A78BFA]/15 px-3 py-1 rounded-[10px] border border-[#6D4AE8]/25 dark:border-[#A78BFA]/30">
          Camellia · AI
        </span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-sm custom-scrollbar">
        {messages.map((m, i) => (
          <div key={i} className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}>
            <div
              className={`max-w-[88%] p-3.5 rounded-[14px] border leading-relaxed ${
                m.sender === 'user'
                  ? 'bg-[#0E7C86] dark:bg-[#2CC4CF] text-white dark:text-[#0A0F1A] font-medium border-transparent'
                  : 'bg-[var(--color-surface-2)] border-[var(--color-line)] text-[var(--color-ink)]'
              }`}
            >
              <p className="whitespace-pre-wrap">{m.text}</p>
              {m.escalated && (
                <div className="mt-2.5 p-2.5 rounded-[10px] border border-[#0E7C86]/30 dark:border-[#2CC4CF]/30 bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 text-xs flex items-center gap-2 text-[#0E7C86] dark:text-[#2CC4CF] font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Direct Owner WhatsApp: {settings.whatsappNumber}</span>
                </div>
              )}
            </div>
            <span className="text-xs text-[var(--color-ink-2)] mt-1 px-1">
              {m.sender === 'user' ? 'You' : 'Camellia · AI assistant'}
            </span>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-[var(--color-ink-2)] text-xs">
            <Bot className="w-4 h-4 text-[#6D4AE8] dark:text-[#A78BFA]" aria-hidden="true" />
            <span>Camellia is preparing IPTV setup guidance...</span>
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="pt-3 border-t border-[var(--color-line)] flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about Smarters Pro, FireStick, buffering, or activation..."
          className="flex-1 min-w-0 min-h-[48px] rounded-[12px] px-3.5 py-2.5 text-sm border border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink)] placeholder:text-[var(--color-ink-2)] focus:outline-none focus:border-[#0E7C86] dark:focus:border-[#2CC4CF]"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="mrs-btn min-h-[48px] px-5 bg-[#0E7C86] dark:bg-[#2CC4CF] hover:bg-[#0B656D] dark:hover:bg-[#38D2DD] disabled:opacity-40 text-white dark:text-[#0A0F1A] font-semibold text-sm flex items-center gap-1.5 shrink-0"
        >
          <Send className="w-4 h-4" />
          <span>Ask</span>
        </button>
      </form>
    </div>
  );
};
