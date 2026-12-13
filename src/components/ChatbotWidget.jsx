import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  X,
  Send,
  Loader2,
  AlertTriangle,
  ExternalLink,
  RotateCcw,
} from 'lucide-react';
import { getPropertySettings, sendChatMessage } from '../services/api';
import {
  buildChatHistoryPayload,
  parseMarkdownBlocks,
  shouldShowFallbackWhatsapp,
} from '../utils/chatMessage';
import {
  DEFAULT_WELCOME_MESSAGE,
  clearChatSession,
  createChatMessageId,
  createChatSessionId,
  loadChatSession,
  saveChatSession,
} from '../utils/chatStorage';

const STARTER_PROMPTS = [
  'Kamar AC apa saja yang tersedia?',
  'Cari kamar budget maksimal 800 ribu',
  'Bandingkan kamar AC dan Non-AC',
  'Aturan jam malam dan tamu bagaimana?',
];

function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function buildFallbackWaUrl(property) {
  const digits = String(property?.whatsapp_number || '').replace(/[^0-9]/g, '');
  if (!digits) return null;
  const text = encodeURIComponent(
    'Halo pengelola Kost Umik Susi, saya ingin bertanya tentang ketersediaan kamar kost.',
  );
  return `https://wa.me/${digits}?text=${text}`;
}

function renderInlineTokens(tokens, keyPrefix) {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (token.type === 'bold') {
      return (
        <strong key={key} className="font-semibold text-slate-900">
          {token.text}
        </strong>
      );
    }
    if (token.type === 'italic') {
      return (
        <em key={key} className="italic">
          {token.text}
        </em>
      );
    }
    if (token.type === 'code') {
      return (
        <code key={key} className="px-1 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px]">
          {token.text}
        </code>
      );
    }
    if (token.type === 'link') {
      return (
        <a
          key={key}
          href={token.href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sky-700 hover:text-sky-800 underline break-all"
        >
          {token.text}
        </a>
      );
    }
    return <span key={key}>{token.text}</span>;
  });
}

function AssistantMessageContent({ content }) {
  const blocks = parseMarkdownBlocks(content);
  if (blocks.length === 0) {
    return <p className="break-words">{content}</p>;
  }

  return (
    <div className="space-y-1.5 break-words">
      {blocks.map((block, idx) => {
        const key = `blk-${idx}`;
        if (block.type === 'heading') {
          return (
            <p key={key} className="font-semibold text-slate-900">
              {renderInlineTokens(block.tokens, key)}
            </p>
          );
        }
        if (block.type === 'ul') {
          return (
            <ul key={key} className="list-disc pl-4 space-y-1">
              {block.items.map((itemTokens, itemIdx) => (
                <li key={`${key}-li-${itemIdx}`}>
                  {renderInlineTokens(itemTokens, `${key}-li-${itemIdx}`)}
                </li>
              ))}
            </ul>
          );
        }
        if (block.type === 'ol') {
          return (
            <ol key={key} className="list-decimal pl-4 space-y-1">
              {block.items.map((itemTokens, itemIdx) => (
                <li key={`${key}-li-${itemIdx}`}>
                  {renderInlineTokens(itemTokens, `${key}-li-${itemIdx}`)}
                </li>
              ))}
            </ol>
          );
        }
        return <p key={key}>{renderInlineTokens(block.tokens, key)}</p>;
      })}
    </div>
  );
}

export default function ChatbotWidget({
  roomCode = null,
  open: controlledOpen,
  onOpenChange,
  hideTrigger = false,
  triggerBottomClass = 'bottom-5',
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = typeof controlledOpen === 'boolean';
  const open = isControlled ? controlledOpen : uncontrolledOpen;
  const setOpen = (next) => {
    const value = typeof next === 'function' ? next(open) : next;
    if (!isControlled) setUncontrolledOpen(value);
    onOpenChange?.(value);
  };
  const [initialSession] = useState(loadChatSession);
  const [sessionId, setSessionId] = useState(initialSession.sessionId);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState(initialSession.messages);

  const listEndRef = useRef(null);
  const fallbackWaUrlRef = useRef(null);

  useEffect(() => {
    saveChatSession({ sessionId, messages });
  }, [sessionId, messages]);

  const handleResetChat = () => {
    if (sending) return;
    clearChatSession();
    setError('');
    setInput('');
    setSessionId(createChatSessionId());
    setMessages([DEFAULT_WELCOME_MESSAGE]);
  };

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, sending]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        if (!isControlled) setUncontrolledOpen(false);
        onOpenChange?.(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, isControlled, onOpenChange]);

  const getFallbackWhatsappUrl = async () => {
    if (fallbackWaUrlRef.current) return fallbackWaUrlRef.current;
    try {
      const prop = await getPropertySettings();
      const wa = buildFallbackWaUrl(prop);
      fallbackWaUrlRef.current = wa;
      return wa;
    } catch {
      return null;
    }
  };

  const handleSend = async (rawText) => {
    const text = (rawText ?? input).trim();
    if (!text || sending) return;

    setError('');
    setInput('');

    const userMsgId = createChatMessageId('user');
    const botMsgId = createChatMessageId('bot');

    const userMsg = {
      id: userMsgId,
      role: 'user',
      content: text,
    };

    const historyPayload = buildChatHistoryPayload(messages);

    setMessages((prev) => [...prev, userMsg]);
    setSending(true);

    try {
      const res = await sendChatMessage({
        message: text,
        history: historyPayload,
        session_id: sessionId,
        context: roomCode ? { room_code: roomCode } : null,
      });

      const isFallback = Boolean(res.fallback) || res.source_type === 'fallback';
      setMessages((prev) => [
        ...prev,
        {
          id: botMsgId,
          role: 'assistant',
          content: res.answer || 'Maaf, belum ada jawaban.',
          source_type: res.source_type || (isFallback ? 'fallback' : 'static_kb'),
          fallback: isFallback,
          matched_rooms: Array.isArray(res.matched_rooms) ? res.matched_rooms : [],
          whatsapp_url: res.whatsapp_url || null,
        },
      ]);
    } catch (err) {
      if (err?.status === 429) {
        setError('Terlalu banyak pertanyaan dalam waktu singkat. Mohon tunggu sebentar lalu coba lagi.');
      } else {
        const waUrl = await getFallbackWhatsappUrl();
        setMessages((prev) => [
          ...prev,
          {
            id: botMsgId,
            role: 'assistant',
            content:
              'Maaf, asisten sedang mengalami gangguan sementara. Silakan coba lagi beberapa saat atau hubungi pengelola melalui WhatsApp.',
            source_type: 'fallback',
            fallback: true,
            matched_rooms: [],
            whatsapp_url: waUrl,
            localError: true,
          },
        ]);
      }
    } finally {
      setSending(false);
    }
  };

  if (!open && hideTrigger) {
    return null;
  }

  return (
    <div
      className={`fixed ${open ? 'bottom-5' : triggerBottomClass} right-4 sm:right-5 z-50`}
    >
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Buka asisten chatbot Kost Umik Susi"
          title="Tanya chatbot"
          className="inline-flex items-center justify-center gap-2 w-12 h-12 sm:w-auto sm:min-h-12 bg-white hover:bg-[#EEF4FF] active:bg-[#DCE7FF] text-[#0F1E4B] border border-[#BFD4FE] font-bold text-sm sm:px-4 sm:py-2.5 rounded-full shadow-[var(--shadow-floating)] transition-colors"
        >
          <Bot className="w-5 h-5 sm:w-4 sm:h-4 text-[#2563EB]" aria-hidden="true" />
          <span className="hidden sm:inline">Tanya chatbot</span>
        </button>
      ) : (
        <section
          aria-label="Asisten Chatbot Kost Umik Susi"
          className="w-[360px] max-w-[calc(100vw-2rem)] h-[520px] max-h-[calc(100vh-3rem)] bg-white rounded-2xl border border-[#E2E8F0] shadow-[var(--shadow-floating)] flex flex-col overflow-hidden"
        >
          <header className="bg-[#2563EB] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-white" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-bold text-sm leading-tight truncate">Asisten Kost Umik Susi</h2>
                <p className="text-[11px] text-[#DBEAFE] truncate">
                  {roomCode ? `Konteks: Kamar ${roomCode}` : 'Info kamar, harga, dan aturan kost'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 1 && (
                <button
                  type="button"
                  onClick={handleResetChat}
                  disabled={sending}
                  aria-label="Hapus riwayat chat"
                  title="Mulai chat baru"
                  className="min-w-9 min-h-9 inline-flex items-center justify-center rounded-lg hover:bg-white/15 disabled:opacity-40 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup chatbot"
                className="min-w-9 min-h-9 inline-flex items-center justify-center rounded-lg hover:bg-white/15 transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-50" aria-live="polite">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isFallback = !isUser && (msg.source_type === 'fallback' || Boolean(msg.fallback));
              const showWhatsapp = shouldShowFallbackWhatsapp(msg);

              return (
                <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      isUser
                        ? 'bg-sky-600 text-white rounded-br-sm whitespace-pre-wrap break-words'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm shadow-2xs'
                    }`}
                  >
                    {isFallback && (
                      <div className="mb-1.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border bg-amber-50 text-amber-800 border-amber-200">
                          <AlertTriangle className="w-3 h-3" />
                          <span>Mode Fallback</span>
                        </span>
                      </div>
                    )}

                    {isUser ? (
                      <p>{msg.content}</p>
                    ) : (
                      <AssistantMessageContent content={msg.content} />
                    )}

                    {Array.isArray(msg.matched_rooms) && msg.matched_rooms.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-slate-100 space-y-1.5">
                        <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">
                          Kamar Terkait
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.matched_rooms.map((rm) => (
                            <Link
                              key={rm.code}
                              to={`/kamar/${rm.code}`}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold bg-slate-50 hover:bg-sky-50 text-slate-800 hover:text-sky-700 border border-slate-200 px-2 py-1 rounded-lg transition-colors"
                            >
                              <span>{rm.code}</span>
                              <span className="text-slate-400">·</span>
                              <span>{formatRupiah(rm.price_monthly)}</span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {showWhatsapp && (
                      <a
                        href={msg.whatsapp_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 underline"
                      >
                        <span>Hubungi Pengelola via WhatsApp</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-500 px-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600" />
                <span>Menyiapkan jawaban...</span>
              </div>
            )}

            {error && (
              <div role="alert" className="bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl p-2.5">
                {error}
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {messages.length <= 2 && (
            <div className="px-3 py-2 bg-white border-t border-slate-100 flex flex-wrap gap-1.5 shrink-0">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleSend(prompt)}
                  className="text-[11px] bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-sky-700 border border-slate-200 px-2.5 py-1 rounded-full transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tulis pertanyaan seputar kost..."
              autoComplete="off"
              maxLength={1000}
              className="flex-1 text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Kirim pesan"
              className="p-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white transition-colors cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
