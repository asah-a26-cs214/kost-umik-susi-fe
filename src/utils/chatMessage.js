const UNABLE_SOURCE_TYPES = new Set(['fallback']);

/**
 * Membersihkan teks balasan asisten agar tidak menampilkan teks debug/testing
 * seperti footer "Sumber: ...", sitasi [S1], atau catatan pemeriksaan fakta internal.
 */
export function sanitizeAssistantReply(reply) {
  let text = String(reply || '').replace(/\r\n/g, '\n');

  text = text.replace(/\n{1,2}Sumber:\s*[^\n]*(?:\n[^\n]*)*$/i, '');
  text = text.replace(/\n{1,2}Catatan:\s*jawaban Gemini diganti[^\n]*/gi, '');
  text = text.replace(/\s*\[S\d+(?:\s*,\s*S?\d+)*\]/gi, '');
  text = text.replace(/[ \t]+([.,;:!?])/g, '$1');
  text = text.replace(/[ \t]{2,}/g, ' ');
  text = text.replace(/\n{3,}/g, '\n\n');

  return text.trim();
}

export function isSafeHttpUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(String(url));
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeWhatsappUrl(url) {
  if (!isSafeHttpUrl(url)) return false;
  try {
    const parsed = new URL(String(url));
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'wa.me' || parsed.hostname === 'api.whatsapp.com')
    );
  } catch {
    return false;
  }
}

export function shouldShowFallbackWhatsapp(msg) {
  if (!msg || msg.role !== 'assistant') return false;
  const isFallback = UNABLE_SOURCE_TYPES.has(msg.source_type) || Boolean(msg.fallback);
  return isFallback && isSafeWhatsappUrl(msg.whatsapp_url);
}

/**
 * Memastikan riwayat percakapan tetap sesuai batas payload backend (maks 2000 karakter/item)
 * agar jawaban daftar kamar yang panjang tidak memicu error validasi 422 pada giliran berikutnya.
 */
export function buildChatHistoryPayload(messages = [], maxItems = 10, maxContentLen = 1800) {
  return messages
    .filter((m) => m && m.id !== 'welcome' && !m.localError && typeof m.content === 'string')
    .slice(-maxItems)
    .map((m) => {
      const trimmed = m.content.trim();
      const content =
        trimmed.length > maxContentLen ? `${trimmed.slice(0, maxContentLen - 1)}…` : trimmed;
      return {
        role: m.role === 'user' ? 'user' : 'assistant',
        content,
      };
    })
    .filter((m) => m.content.length > 0);
}

const INLINE_TOKEN_RE =
  /(\*\*[^*\n]+?\*\*|__[^_\n]+?__|`[^`\n]+?`|\[[^\]\n]+?\]\(https?:\/\/[^\s)]+\)|\*[^*\n]+?\*|(?<!\w)_[^_\n]+?_(?!\w))/g;

/**
 * Mengubah satu baris teks Markdown inline menjadi token terstruktur tanpa HTML mentah (aman dari XSS).
 */
export function parseInlineMarkdown(line) {
  const input = String(line || '');
  if (!input) return [];

  const tokens = [];
  let lastIndex = 0;
  INLINE_TOKEN_RE.lastIndex = 0;

  let match;
  while ((match = INLINE_TOKEN_RE.exec(input)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', text: input.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if ((raw.startsWith('**') && raw.endsWith('**')) || (raw.startsWith('__') && raw.endsWith('__'))) {
      tokens.push({ type: 'bold', text: raw.slice(2, -2) });
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push({ type: 'code', text: raw.slice(1, -1) });
    } else if (raw.startsWith('[')) {
      const linkMatch = raw.match(/^\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)$/);
      if (linkMatch && isSafeHttpUrl(linkMatch[2])) {
        tokens.push({ type: 'link', text: linkMatch[1], href: linkMatch[2] });
      } else {
        tokens.push({ type: 'text', text: raw });
      }
    } else if ((raw.startsWith('*') && raw.endsWith('*')) || (raw.startsWith('_') && raw.endsWith('_'))) {
      tokens.push({ type: 'italic', text: raw.slice(1, -1) });
    } else {
      tokens.push({ type: 'text', text: raw });
    }
    lastIndex = match.index + raw.length;
  }

  if (lastIndex < input.length) {
    tokens.push({ type: 'text', text: input.slice(lastIndex) });
  }
  return tokens;
}

/**
 * Mengubah teks Markdown balasan chatbot menjadi blok terstruktur (paragraf, heading, daftar bullet/angka).
 */
export function parseMarkdownBlocks(text) {
  const clean = sanitizeAssistantReply(text);
  if (!clean) return [];

  const lines = clean.split('\n');
  const blocks = [];
  let listBuffer = null;

  const flushList = () => {
    if (listBuffer) {
      blocks.push(listBuffer);
      listBuffer = null;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }

    const ulMatch = line.match(/^(?:[-*•])\s+(.+)$/);
    if (ulMatch) {
      if (!listBuffer || listBuffer.type !== 'ul') {
        flushList();
        listBuffer = { type: 'ul', items: [] };
      }
      listBuffer.items.push(parseInlineMarkdown(ulMatch[1]));
      continue;
    }

    const olMatch = line.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      if (!listBuffer || listBuffer.type !== 'ol') {
        flushList();
        listBuffer = { type: 'ol', items: [] };
      }
      listBuffer.items.push(parseInlineMarkdown(olMatch[1]));
      continue;
    }

    flushList();

    const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      blocks.push({ type: 'heading', tokens: parseInlineMarkdown(headingMatch[1]) });
      continue;
    }

    blocks.push({ type: 'paragraph', tokens: parseInlineMarkdown(line) });
  }

  flushList();
  return blocks;
}
