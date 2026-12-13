export const CHAT_STORAGE_KEY = 'kost-umik-chat-session-v1';
export const MAX_PERSISTED_MESSAGES = 30;

export const DEFAULT_WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Halo! Saya asisten Kost Umik Susi. Tanyakan ketersediaan kamar, filter budget/fasilitas, perbandingan kamar, atau aturan kost.',
  source_type: 'static_kb',
  fallback: false,
  matched_rooms: [],
  whatsapp_url: null,
};

function getDefaultStorage() {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function createChatSessionId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `web-${crypto.randomUUID()}`;
  }
  return `web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createChatMessageId(prefix = 'msg') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function sanitizeStoredMessage(item) {
  if (!item || typeof item !== 'object') return null;
  if (item.role !== 'user' && item.role !== 'assistant') return null;
  if (typeof item.content !== 'string' || !item.content.trim()) return null;

  return {
    id: typeof item.id === 'string' && item.id ? item.id : `msg-${Date.now()}`,
    role: item.role,
    content: item.content,
    source_type: typeof item.source_type === 'string' ? item.source_type : 'static_kb',
    fallback: Boolean(item.fallback),
    matched_rooms: Array.isArray(item.matched_rooms) ? item.matched_rooms : [],
    whatsapp_url: typeof item.whatsapp_url === 'string' ? item.whatsapp_url : null,
    localError: Boolean(item.localError),
  };
}

export function capMessages(messages, maxMessages = MAX_PERSISTED_MESSAGES) {
  if (!Array.isArray(messages) || messages.length === 0) {
    return [DEFAULT_WELCOME_MESSAGE];
  }
  const welcome = messages.find((m) => m?.id === 'welcome') || DEFAULT_WELCOME_MESSAGE;
  const rest = messages.filter((m) => m?.id !== 'welcome');
  const limit = Math.max(0, maxMessages - 1);
  return [welcome, ...rest.slice(-limit)];
}

/**
 * Memuat sesi & riwayat chat dari sessionStorage agar tetap tersimpan saat pindah halaman
 * maupun refresh tab, namun tetap aman untuk privasi (otomatis bersih saat tab ditutup).
 */
export function loadChatSession(storage = getDefaultStorage()) {
  const fallback = {
    sessionId: createChatSessionId(),
    messages: [DEFAULT_WELCOME_MESSAGE],
  };
  if (!storage) return fallback;

  try {
    const raw = storage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;

    const sessionId =
      typeof parsed.sessionId === 'string' && parsed.sessionId.trim()
        ? parsed.sessionId.trim()
        : createChatSessionId();

    const cleaned = Array.isArray(parsed.messages)
      ? parsed.messages.map(sanitizeStoredMessage).filter(Boolean)
      : [];

    return {
      sessionId,
      messages: capMessages(cleaned),
    };
  } catch {
    return fallback;
  }
}

export function saveChatSession({ sessionId, messages }, storage = getDefaultStorage()) {
  if (!storage) return;
  try {
    const payload = {
      sessionId: typeof sessionId === 'string' && sessionId ? sessionId : createChatSessionId(),
      messages: capMessages(messages),
    };
    storage.setItem(CHAT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Abaikan error quota/privacy mode agar chatbot tetap berjalan
  }
}

export function clearChatSession(storage = getDefaultStorage()) {
  if (!storage) return;
  try {
    storage.removeItem(CHAT_STORAGE_KEY);
  } catch {
    // Abaikan
  }
}
