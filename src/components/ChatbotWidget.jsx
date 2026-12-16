import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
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
import {
  OPEN_CHATBOT_EVENT,
  markChatNotReady,
  markChatReady,
} from '../utils/chatOpenRequest';
import {
  WHATSAPP_MISSING_NOTE,
  buildGeneralWaUrl,
  formatRupiahCompact,
} from '../utils/roomStatus';
import {
  BotIcon,
  ChevronRightIcon,
  ClockIcon,
  CloseIcon,
  ImageIcon,
  MessageIcon,
  RotateIcon,
  SendIcon,
} from './ui/Icons';
import { buttonClass } from './ui/buttonClass';

const BASE_SUGGESTIONS = [
  'Kamar AC apa saja yang tersedia?',
  'Cari kamar budget maksimal 800 ribu',
  'Bandingkan kamar AC dan Non-AC',
  'Aturan jam malam dan tamu bagaimana?',
  'Listrik sudah termasuk harga kamar?',
  'Lokasi kost dekat kampus mana?',
];

const CHAT_MESSAGE_LIMIT = 1000;
const CHAT_COUNTER_VISIBLE_AT = 800;
const LAUNCHER_SIZE_PX = 56;
const LAUNCHER_GAP_PX = 12;
const DEFAULT_BAR_OFFSET_PX = 112;
const MIN_TEXTAREA_HEIGHT_PX = 48;
const MAX_TEXTAREA_LINES = 4;

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'textarea:not([disabled])',
  'select:not([disabled])',
  'summary',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

const BUBBLE_TEXT = 'text-sm leading-5 break-words [overflow-wrap:anywhere]';

function syncTextareaHeight(el) {
  const cs = window.getComputedStyle(el);
  const lineHeight = Number.parseFloat(cs.lineHeight) || 24;
  const padY =
    (Number.parseFloat(cs.paddingTop) || 0) + (Number.parseFloat(cs.paddingBottom) || 0);
  const borderY =
    (Number.parseFloat(cs.borderTopWidth) || 0) + (Number.parseFloat(cs.borderBottomWidth) || 0);
  const minHeight = Math.max(MIN_TEXTAREA_HEIGHT_PX, Math.ceil(lineHeight + padY + borderY));
  const maxHeight = Math.ceil(lineHeight * MAX_TEXTAREA_LINES + padY + borderY);

  el.style.overflowY = 'hidden';
  el.style.height = '0px';
  const neededHeight = Math.ceil(el.scrollHeight + borderY);
  const clampedHeight = Math.max(minHeight, Math.min(neededHeight, maxHeight));
  el.style.height = `${clampedHeight}px`;
  el.style.overflowY = neededHeight > maxHeight ? 'auto' : 'hidden';
}

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(query).matches
      : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(query);
    const onChange = (e) => setMatches(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);

  return matches;
}

function BotAvatar() {
  return (
    <span
      aria-hidden="true"
      className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-strong"
    >
      <BotIcon className="h-4 w-4 shrink-0" />
    </span>
  );
}

function renderInlineTokens(tokens, keyPrefix) {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (token.type === 'bold') {
      return (
        <strong key={key} className="font-semibold text-ink">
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
        <code
          key={key}
          className="rounded bg-page px-1 py-0.5 font-mono text-[12px] text-ink"
        >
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
          className="font-medium text-primary-strong underline underline-offset-2 break-all hover:decoration-2"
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
    return <p className="max-w-[70ch] whitespace-pre-wrap">{content}</p>;
  }

  return (
    <div className="max-w-[70ch] space-y-1.5">
      {blocks.map((block, idx) => {
        const key = `blk-${idx}`;
        if (block.type === 'heading') {
          return (
            <p key={key} className="font-semibold text-ink">
              {renderInlineTokens(block.tokens, key)}
            </p>
          );
        }
        if (block.type === 'ul') {
          return (
            <ul key={key} className="list-disc space-y-1 pl-4">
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
            <ol key={key} className="list-decimal space-y-1 pl-4">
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

function SuggestionPills({ suggestions, disabled, onPick }) {
  if (!suggestions.length) return null;
  return (
    <div
      data-testid="chat-suggestions"
      className="flex flex-col items-stretch gap-2"
      role="group"
      aria-label="Saran pertanyaan"
    >
      {suggestions.map((text) => (
        <button
          key={text}
          type="button"
          data-testid="chat-suggestion"
          disabled={disabled}
          onClick={() => onPick(text)}
          className="flex min-h-11 w-full items-center rounded-md border border-control-line bg-surface px-3.5 py-2 text-left text-[14px] leading-5 font-semibold break-words text-primary-strong transition-colors hover:border-primary-strong hover:bg-primary-soft disabled:opacity-60"
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function replyBadgeFor(msg) {
  if (msg.intent === 'di_luar_konteks') {
    return { label: 'Di luar topik', className: 'bg-occupied-bg text-occupied-ink' };
  }
  if (msg.intent === 'keluhan') {
    return { label: 'Perlu pengelola', className: 'bg-unconfirmed-bg text-unconfirmed-ink' };
  }
  if (msg.fallback || msg.source_type === 'fallback') {
    return { label: 'Jawaban cadangan', className: 'bg-primary-soft text-primary-strong' };
  }
  return null;
}

export default function ChatbotWidget({
  roomCode = null,
  property: initialProperty = null,
  open: controlledOpen,
  onOpenChange,
  hideTrigger = false,
  hasStickyBar = false,
}) {
  const panelId = useId();
  const titleId = useId();
  const inputId = useId();

  const isMobile = useMediaQuery('(max-width: 767px)');
  const isCompact = useMediaQuery('(max-width: 1023px)');

  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = typeof controlledOpen === 'boolean';
  const open = isControlled ? controlledOpen : uncontrolledOpen;

  const [initialSession] = useState(loadChatSession);
  const [sessionId, setSessionId] = useState(initialSession.sessionId);
  const [messages, setMessages] = useState(initialSession.messages);
  const [openedAtCount, setOpenedAtCount] = useState(initialSession.messages.length);
  const [fetchedProperty, setFetchedProperty] = useState(null);

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [requestError, setRequestError] = useState(null);
  const [barOffsetPx, setBarOffsetPx] = useState(DEFAULT_BAR_OFFSET_PX);

  const launcherRef = useRef(null);
  const openerRef = useRef(null);
  const panelRef = useRef(null);
  const inputRef = useRef(null);
  const listEndRef = useRef(null);

  const setOpenState = useCallback(
    (next) => {
      if (!isControlled) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange],
  );

  const openPanel = useCallback(() => {
    const active = document.activeElement;
    openerRef.current = active instanceof HTMLElement && active !== document.body ? active : null;
    setOpenedAtCount(messages.length);
    setOpenState(true);
  }, [messages.length, setOpenState]);

  const closePanel = useCallback(() => {
    setOpenState(false);
    window.requestAnimationFrame(() => {
      if (launcherRef.current) {
        launcherRef.current.focus();
        return;
      }
      const opener = openerRef.current;
      if (opener?.isConnected) opener.focus();
      else document.querySelector('main')?.focus();
    });
  }, [setOpenState]);

  // Simpan sesi & riwayat ke sessionStorage (otomatis bersih saat tab ditutup)
  useEffect(() => {
    saveChatSession({ sessionId, messages });
  }, [sessionId, messages]);

  // Ambil properti hanya bila tidak diteruskan dari halaman induk
  useEffect(() => {
    if (initialProperty) return;
    let active = true;
    getPropertySettings()
      .then((data) => {
        if (active) setFetchedProperty(data);
      })
      .catch(() => {
        if (active) setFetchedProperty(null);
      });
    return () => {
      active = false;
    };
  }, [initialProperty]);

  // Dengarkan permintaan buka chat dari footer / halaman detail kamar
  useEffect(() => {
    const handleExternalOpen = () => openPanel();
    window.addEventListener(OPEN_CHATBOT_EVENT, handleExternalOpen);
    markChatReady();
    return () => {
      window.removeEventListener(OPEN_CHATBOT_EVENT, handleExternalOpen);
      markChatNotReady();
    };
  }, [openPanel]);

  // Naikkan peluncur di atas bilah bawah menempel (< 1024 px)
  useEffect(() => {
    if (!hasStickyBar || !isCompact) return;
    const bar = document.querySelector('[data-sticky-bar]');
    if (!bar) return;

    const measure = () => {
      const height = Math.ceil(bar.getBoundingClientRect().height);
      setBarOffsetPx(height > 0 ? height + LAUNCHER_GAP_PX : 16);
    };
    measure();

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(bar);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [hasStickyBar, isCompact]);

  // Kunci scroll halaman di belakang panel layar penuh pada HP
  useEffect(() => {
    if (!open || !isMobile) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open, isMobile]);

  // Auto-grow textarea 1-4 baris
  useEffect(() => {
    if (!open || !inputRef.current) return;
    syncTextareaHeight(inputRef.current);
  }, [draft, open]);

  // Fokus otomatis ke input, jebak Tab di dalam dialog, dan tutup dengan Escape
  useEffect(() => {
    if (!open) return;
    const rafId = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closePanel();
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = Array.from(panel.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
        (el) => el.offsetParent !== null,
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (!active || !panel.contains(active) || active === first) {
          event.preventDefault();
          last.focus();
        }
      } else if (!active || !panel.contains(active) || active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, closePanel]);

  useEffect(() => {
    if (!open) return;
    listEndRef.current?.scrollIntoView({ block: 'end' });
  }, [open, messages, sending, requestError]);

  const effectiveProperty = initialProperty || fetchedProperty;
  const generalWaUrl = buildGeneralWaUrl(effectiveProperty);

  const localSuggestions = useMemo(() => {
    const asked = new Set(
      messages
        .filter((m) => m.role === 'user')
        .map((m) => m.content.trim().toLowerCase()),
    );
    const pool = roomCode
      ? [`Bagaimana fasilitas dan harga Kamar ${roomCode}?`, ...BASE_SUGGESTIONS]
      : BASE_SUGGESTIONS;
    return pool.filter((q) => !asked.has(q.toLowerCase())).slice(0, 3);
  }, [messages, roomCode]);

  const handleResetChat = () => {
    if (sending) return;
    clearChatSession();
    setValidationError('');
    setRequestError(null);
    setDraft('');
    setSessionId(createChatSessionId());
    setMessages([DEFAULT_WELCOME_MESSAGE]);
    setOpenedAtCount(1);
  };

  const handleSend = async (rawText, clearDraft = true) => {
    if (sending) return;
    const text = String(rawText ?? draft).trim();
    if (!text) {
      setValidationError('Tulis pertanyaan lebih dulu.');
      return;
    }
    if (text.length > CHAT_MESSAGE_LIMIT) {
      setValidationError(`Pertanyaan maksimal ${CHAT_MESSAGE_LIMIT} karakter.`);
      return;
    }

    setValidationError('');
    setRequestError(null);
    if (clearDraft) setDraft('');

    const userMsg = {
      id: createChatMessageId('user'),
      role: 'user',
      content: text,
    };
    const botMsgId = createChatMessageId('bot');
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
          intent: res.intent || null,
          source_type: res.source_type || (isFallback ? 'fallback' : 'static_kb'),
          fallback: isFallback,
          matched_rooms: Array.isArray(res.matched_rooms) ? res.matched_rooms : [],
          whatsapp_url: res.whatsapp_url || null,
        },
      ]);
    } catch (err) {
      if (err?.status === 429) {
        setRequestError({
          kind: 'limit',
          message:
            err?.message ||
            'Terlalu banyak pertanyaan dalam waktu singkat. Tunggu sebentar atau hubungi pengelola lewat WhatsApp.',
        });
      } else {
        setRequestError({
          kind: 'error',
          message:
            'Maaf, asisten sedang mengalami gangguan sementara. Silakan coba lagi beberapa saat atau hubungi pengelola lewat WhatsApp.',
        });
      }
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    void handleSend(draft, true);
  };

  const handleTextareaKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void handleSend(draft, true);
    }
  };

  const renderWhatsappAction = (url = generalWaUrl) => {
    if (!url) {
      return (
        <p data-testid="chat-whatsapp-missing" className="text-[12px] font-semibold text-ink-2">
          {WHATSAPP_MISSING_NOTE}
        </p>
      );
    }
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        data-testid="chat-whatsapp-link"
        className={`${buttonClass({ variant: 'outline', size: 'md' })} w-full`}
      >
        <MessageIcon className="h-4 w-4 shrink-0" />
        <span>Tanya pengelola lewat WhatsApp</span>
      </a>
    );
  };

  const lastMessage = messages.length > 0 ? messages[messages.length - 1] : null;
  const latestReplyText =
    lastMessage && lastMessage.role === 'assistant' && lastMessage.id !== 'welcome'
      ? lastMessage.content
      : '';
  const hasConversation = messages.some((m) => m.role === 'user');
  const charCount = draft.length;
  const showCharCounter = charCount >= CHAT_COUNTER_VISIBLE_AT;
  const isOverLimit = charCount > CHAT_MESSAGE_LIMIT;

  const launcherBottomPx = isCompact ? (hasStickyBar ? barOffsetPx : 16) : 24;
  const panelBottomPx = hideTrigger
    ? launcherBottomPx
    : launcherBottomPx + LAUNCHER_SIZE_PX + LAUNCHER_GAP_PX;
  const launcherStyle = hasStickyBar && isCompact ? { bottom: `${barOffsetPx}px` } : undefined;
  const desktopPanelHeight = `min(560px, calc(100dvh - 120px), calc(100dvh - ${panelBottomPx + 16}px))`;
  const panelStyle = !isMobile
    ? {
        bottom: `${panelBottomPx}px`,
        height: desktopPanelHeight,
        maxHeight: desktopPanelHeight,
      }
    : undefined;

  return (
    <div data-testid="chat-widget" className="print:hidden">
      {!hideTrigger && (
        <button
          ref={launcherRef}
          type="button"
          onClick={() => (open ? closePanel() : openPanel())}
          aria-label={open ? 'Tutup chatbot' : 'Tanya chatbot'}
          aria-expanded={open}
          aria-controls={panelId}
          data-chat-launcher=""
          data-testid="chat-widget-toggle"
          style={launcherStyle}
          className={`fixed right-4 bottom-4 z-40 inline-flex h-14 w-14 items-center justify-center gap-2 rounded-full border-[1.5px] shadow-front transition-colors lg:right-6 lg:bottom-6 ${
            open
              ? 'on-navy border-navy bg-navy text-surface hover:bg-ink'
              : 'border-primary bg-surface text-primary hover:bg-primary-soft hover:text-primary-strong lg:w-auto lg:px-5'
          }`}
        >
          {open ? (
            <CloseIcon className="h-6 w-6 shrink-0" />
          ) : (
            <>
              <BotIcon className="h-6 w-6 shrink-0" />
              <span className="hidden text-[14px] leading-5 font-semibold whitespace-nowrap lg:inline">
                Tanya chatbot
              </span>
            </>
          )}
        </button>
      )}

      {open && (
        <div
          id={panelId}
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          data-chat-panel=""
          data-testid="chat-widget-panel"
          style={panelStyle}
          className="fixed inset-0 z-50 flex h-[100dvh] w-full flex-col overflow-hidden bg-surface md:inset-auto md:right-4 md:w-[380px] md:rounded-2xl md:border md:border-card-line md:shadow-floating lg:right-6"
        >
          <div
            data-testid="chat-widget-header"
            className="on-primary flex shrink-0 items-center justify-between gap-2 bg-primary px-4 py-3"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.18] text-surface"
              >
                <BotIcon className="h-5 w-5 shrink-0" />
              </span>
              <div className="min-w-0">
                <h2 id={titleId} className="truncate text-[16px] leading-6 font-semibold text-surface">
                  Tanya chatbot
                </h2>
                {roomCode && (
                  <p className="truncate text-[12px] leading-4 text-primary-soft">
                    Konteks: Kamar <span translate="no">{roomCode}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {generalWaUrl && (
                <a
                  href={generalWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="chat-manager-link"
                  className="inline-flex min-h-11 items-center rounded-md px-2 text-xs font-semibold whitespace-nowrap text-surface underline underline-offset-2 transition-colors hover:decoration-2"
                >
                  Chat pengelola
                </a>
              )}
              {hasConversation && (
                <button
                  type="button"
                  onClick={handleResetChat}
                  disabled={sending}
                  aria-label="Mulai chat baru"
                  title="Mulai chat baru"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/[0.18] text-surface transition-colors hover:bg-white/[0.3] disabled:opacity-40"
                >
                  <RotateIcon className="h-4 w-4 shrink-0" />
                </button>
              )}
              <button
                type="button"
                onClick={closePanel}
                aria-label="Tutup chatbot"
                data-testid="chat-widget-close"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/[0.18] text-surface transition-colors hover:bg-white/[0.3]"
              >
                <CloseIcon className="h-5 w-5 shrink-0" />
              </button>
            </div>
          </div>

          <p aria-live="polite" aria-atomic="true" data-testid="chat-live-region" className="sr-only">
            {latestReplyText}
          </p>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-page px-4 py-3">
            <ol aria-label="Riwayat percakapan chatbot" data-testid="chat-messages" className="space-y-3">
              {messages.map((msg, index) => {
                const isUser = msg.role === 'user';
                const fresh = index >= openedAtCount && index >= messages.length - 2;
                const isLatest = lastMessage?.id === msg.id;

                if (isUser) {
                  return (
                    <li
                      key={msg.id}
                      data-chat-new={fresh || undefined}
                      data-role="user"
                      data-testid="chat-message-user"
                      className="flex justify-end"
                    >
                      <div
                        className={`max-w-[85%] min-w-0 rounded-2xl rounded-br-sm bg-primary px-3.5 py-2.5 text-surface ${BUBBLE_TEXT}`}
                      >
                        <p className="max-w-[70ch] whitespace-pre-wrap">{msg.content}</p>
                      </div>
                    </li>
                  );
                }

                const badge = msg.id === 'welcome' ? null : replyBadgeFor(msg);
                const showWa = shouldShowFallbackWhatsapp(msg);
                const matchedRooms = Array.isArray(msg.matched_rooms) ? msg.matched_rooms : [];

                return (
                  <li
                    key={msg.id}
                    data-chat-new={fresh || undefined}
                    data-role="assistant"
                    data-testid={msg.id === 'welcome' ? 'chat-greeting' : 'chat-message-assistant'}
                    className="grid grid-cols-[28px_minmax(0,1fr)] gap-x-2 gap-y-2"
                  >
                    <BotAvatar />
                    <div
                      className={`col-start-2 row-start-1 max-w-[88%] min-w-0 space-y-2 justify-self-start rounded-2xl rounded-tl-sm border border-card-line bg-surface p-3.5 text-ink ${BUBBLE_TEXT}`}
                    >
                      {badge && (
                        <p
                          data-testid="chat-reply-badge"
                          className={`inline-flex rounded-full px-2 py-0.5 text-[12px] leading-4 font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </p>
                      )}

                      <AssistantMessageContent content={msg.content} />

                      {matchedRooms.length > 0 && (
                        <div data-testid="chat-room-links" className="space-y-1.5 pt-1">
                          <p className="text-[12px] leading-4 font-semibold text-ink-2">
                            Kamar terkait:
                          </p>
                          <div className="space-y-2">
                            {matchedRooms.map((rm) => (
                              <Link
                                key={rm.code}
                                to={`/kamar/${encodeURIComponent(rm.code)}`}
                                data-testid="chat-room-card"
                                onClick={closePanel}
                                className="flex min-h-16 items-center gap-3 rounded-xl border border-transparent bg-page p-1.5 pr-3 text-ink transition-colors hover:border-primary"
                              >
                                <span
                                  aria-hidden="true"
                                  className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[10px] bg-photo text-photo-ink"
                                >
                                  <ImageIcon className="h-6 w-6 shrink-0" />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block text-[15px] leading-[22px] font-semibold text-ink [overflow-wrap:anywhere]">
                                    Kamar <span translate="no">{rm.code}</span>
                                  </span>
                                  <span className="block text-[12px] leading-4 font-medium text-primary-strong">
                                    {rm.price_monthly
                                      ? `${formatRupiahCompact(rm.price_monthly)}/bln · Lihat kamar`
                                      : 'Lihat kamar'}
                                  </span>
                                </span>
                                <ChevronRightIcon className="h-5 w-5 shrink-0 text-ink-3" />
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}

                      {showWa && <div className="pt-1">{renderWhatsappAction(msg.whatsapp_url)}</div>}
                    </div>

                    {isLatest && !sending && localSuggestions.length > 0 && (
                      <div className="col-start-2 min-w-0">
                        <SuggestionPills
                          suggestions={localSuggestions}
                          disabled={sending}
                          onPick={(q) => void handleSend(q, false)}
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>

            {sending && (
              <div role="status" data-testid="chat-loading" className="flex items-start gap-2">
                <BotAvatar />
                <div className="inline-flex items-center gap-2.5 rounded-2xl rounded-tl-sm border border-card-line bg-surface px-3.5 py-2.5 text-sm font-medium text-ink-2">
                  <span aria-hidden="true" data-testid="chat-loading-dots" className="inline-flex items-center gap-1">
                    <span className="chat-dot h-1.5 w-1.5 rounded-full bg-primary" />
                    <span className="chat-dot h-1.5 w-1.5 rounded-full bg-primary" />
                    <span className="chat-dot h-1.5 w-1.5 rounded-full bg-primary" />
                  </span>
                  <span>Sedang menyiapkan jawaban…</span>
                </div>
              </div>
            )}

            {requestError?.kind === 'limit' && (
              <div
                role="alert"
                data-testid="chat-limit-notice"
                className="space-y-3 rounded-[14px] bg-unconfirmed-bg p-4"
              >
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-unconfirmed-ink"
                  >
                    <ClockIcon className="h-5 w-5 shrink-0" />
                  </span>
                  <div className="min-w-0 space-y-1">
                    <p
                      data-testid="chat-limit-title"
                      className="text-[16px] leading-6 font-semibold text-unconfirmed-ink"
                    >
                      Batas chat tercapai
                    </p>
                    <p className={`text-[13px] leading-5 text-ink-2 ${BUBBLE_TEXT}`}>
                      {requestError.message}
                    </p>
                  </div>
                </div>
                <div>{renderWhatsappAction()}</div>
              </div>
            )}

            {requestError?.kind === 'error' && (
              <div
                role="alert"
                data-testid="chat-error"
                className="space-y-3 rounded-2xl bg-error-bg p-3.5 text-sm text-error-ink"
              >
                <p className="font-semibold">{requestError.message}</p>
                <div>{renderWhatsappAction()}</div>
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          <div className="shrink-0 space-y-2 border-t border-card-line bg-surface px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            <form onSubmit={handleSubmit} noValidate className="space-y-1.5">
              <label htmlFor={inputId} className="sr-only">
                Tulis pertanyaan untuk chatbot
              </label>
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  id={inputId}
                  name="message"
                  autoComplete="off"
                  rows={1}
                  value={draft}
                  onChange={(event) => {
                    setDraft(event.target.value);
                    if (validationError) setValidationError('');
                  }}
                  onKeyDown={handleTextareaKeyDown}
                  placeholder="Tulis pertanyaan seputar kost…"
                  disabled={sending}
                  data-testid="chat-input"
                  className="box-border min-h-12 flex-1 resize-none overflow-y-hidden rounded-3xl border border-control-line bg-page px-4 py-[11px] text-sm leading-6 text-ink placeholder:text-ink-3 focus:border-primary focus:ring-1 focus:ring-primary"
                />
                <button
                  type="submit"
                  disabled={sending}
                  aria-label="Kirim pertanyaan"
                  data-testid="chat-submit"
                  data-empty={draft.trim() === '' ? 'true' : 'false'}
                  className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-60 ${
                    draft.trim() === ''
                      ? 'border-[1.5px] border-transparent bg-primary-soft text-primary-strong hover:border-primary-strong'
                      : 'bg-primary text-surface hover:bg-primary-strong'
                  }`}
                >
                  <SendIcon className="h-5 w-5 shrink-0" />
                </button>
              </div>
              {(showCharCounter || validationError) && (
                <div className="flex items-center justify-between gap-2 text-xs">
                  {validationError ? (
                    <span
                      role="alert"
                      data-testid="chat-validation-error"
                      className="font-semibold text-error-ink"
                    >
                      {validationError}
                    </span>
                  ) : (
                    <span />
                  )}
                  {showCharCounter && (
                    <span
                      data-testid="chat-char-counter"
                      className={isOverLimit ? 'font-semibold text-error-ink' : 'text-ink-3'}
                    >
                      {charCount} / {CHAT_MESSAGE_LIMIT}
                    </span>
                  )}
                </div>
              )}
            </form>

            <details data-testid="chat-privacy-notice" className="text-[11px] leading-snug text-ink-3">
              <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                <span>Jangan kirim nomor HP atau data pribadi. </span>
                <span className="font-semibold text-ink underline">Info</span>
              </summary>
              <p
                data-testid="chat-privacy-detail"
                className="mt-1.5 rounded-xl border border-card-line bg-page px-3 py-2 text-xs leading-relaxed text-ink-2"
              >
                <span className="block max-w-[70ch]">
                  Riwayat percakapan hanya disimpan sementara di sesi tab browser ini dan hilang saat tab ditutup. Jangan masukkan nomor rekening, KTP, atau data pribadi lain.
                </span>
              </p>
            </details>
          </div>
        </div>
      )}
    </div>
  );
}
