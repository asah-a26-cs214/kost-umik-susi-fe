import { useEffect, useRef, useState } from 'react';
import { X, Send, MessageSquare, Loader2, ExternalLink } from 'lucide-react';
import { sendChatMessage } from '../services/api';

const STARTER_PROMPTS = [
  'Kamar mana saja yang tersedia saat ini?',
  'Berapa kisaran harga kamar per bulan?',
  'Apakah listrik sudah termasuk biaya kamar?',
];

export default function ChatbotDrawer({ isOpen, onClose, waFallbackUrl }) {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Halo! Tanyakan soal ketersediaan kamar, harga bulanan, fasilitas, atau aturan di Kost Umik Susi.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef(null);
  const listEndRef = useRef(null);
  const msgCounterRef = useRef(0);

  useEffect(() => {
    if (!isOpen) return;
    inputRef.current?.focus();

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  if (!isOpen) return null;

  async function submitQuestion(text) {
    const clean = text.trim();
    if (!clean || sending) return;

    setError('');
    setInput('');
    msgCounterRef.current += 1;
    const userMsg = { id: `u-${msgCounterRef.current}`, role: 'user', text: clean };
    setMessages((prev) => [...prev, userMsg]);
    setSending(true);

    try {
      const reply = await sendChatMessage(clean);
      msgCounterRef.current += 1;
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${msgCounterRef.current}`,
          role: 'assistant',
          text: reply.answer,
          whatsappUrl: reply.whatsapp_url || waFallbackUrl || null,
          fallback: Boolean(reply.fallback),
        },
      ]);
    } catch (err) {
      setError(err?.message || 'Gagal mengirim pesan. Coba lagi atau hubungi pengelola lewat WhatsApp.');
    } finally {
      setSending(false);
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    submitQuestion(input);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:justify-end bg-[#0F1E4B]/45 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chatbot-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md h-[82dvh] sm:h-[600px] max-h-[90dvh] bg-white rounded-t-3xl sm:rounded-2xl border border-[#E2E8F0] shadow-[var(--shadow-floating)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 py-4 bg-[#2563EB] text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <MessageSquare className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id="chatbot-drawer-title" className="text-base font-bold leading-tight">
                Asisten Kost Umik Susi
              </h2>
              <p className="text-xs text-[#DBEAFE]">
                Info kamar, harga, dan aturan kost
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela chatbot"
            className="min-w-11 min-h-11 rounded-xl inline-flex items-center justify-center hover:bg-white/15 active:bg-white/25 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-[#F4F7FE]">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#2563EB] text-white rounded-br-md'
                    : 'bg-white text-[#0F1E4B] border border-[#E2E8F0] rounded-bl-md'
                }`}
              >
                <p className="whitespace-pre-line">{msg.text}</p>
                {msg.whatsappUrl && (
                  <a
                    href={msg.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] bg-[#EEF4FF] hover:bg-[#DCE7FF] px-3 py-1.5 rounded-lg transition-colors"
                  >
                    <span>Hubungi pengelola via WhatsApp</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 bg-white border border-[#E2E8F0] text-[#475569] text-xs font-medium px-3.5 py-2.5 rounded-2xl">
                <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" aria-hidden="true" />
                <span>Sedang menyiapkan jawaban...</span>
              </div>
            </div>
          )}

          {messages.length === 1 && !sending && (
            <div className="pt-1 space-y-1.5">
              <p className="text-xs font-semibold text-[#475569]">Pertanyaan cepat:</p>
              <div className="flex flex-wrap gap-1.5">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => submitQuestion(prompt)}
                    className="text-left text-xs font-medium bg-white hover:bg-[#EEF4FF] text-[#1D4ED8] border border-[#DCE7FF] px-3 py-2 rounded-xl transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
            >
              <p>{error}</p>
              {waFallbackUrl && (
                <a
                  href={waFallbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 font-semibold underline"
                >
                  Tanya langsung lewat WhatsApp
                </a>
              )}
            </div>
          )}
          <div ref={listEndRef} />
        </div>

        <form
          onSubmit={handleFormSubmit}
          className="shrink-0 p-3 bg-white border-t border-[#E2E8F0] flex items-end gap-2"
        >
          <div className="flex-1">
            <label htmlFor="chatbot-message-input" className="sr-only">
              Tulis pertanyaan Anda tentang Kost Umik Susi
            </label>
            <input
              ref={inputRef}
              id="chatbot-message-input"
              type="text"
              maxLength={500}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tulis pertanyaan tentang kamar..."
              disabled={sending}
              className="w-full min-h-11 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F1E4B] placeholder:text-[#64748B]"
            />
          </div>
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Kirim pertanyaan"
            className="min-w-11 min-h-11 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline text-sm">Kirim</span>
          </button>
        </form>
      </div>
    </div>
  );
}
