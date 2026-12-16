// Helper murni dan label bahasa Indonesia untuk halaman Riwayat Jawaban Chatbot (/admin/chatbot).

export const CHAT_ANSWERS_ROUTE = '/admin/chatbot';
export const CHAT_ANSWERS_TITLE = 'Riwayat jawaban chatbot';
export const CHAT_ANSWERS_LINK_TEXT = 'Riwayat chatbot';
export const CHAT_ANSWERS_EMPTY_MESSAGE = 'Belum ada jawaban chatbot yang tersimpan.';
export const CHAT_ANSWERS_EMPTY_FALLBACK_MESSAGE =
  'Belum ada jawaban fallback pada 50 jawaban terakhir.';
export const CHAT_ANSWERS_NOTE =
  'Menampilkan maksimal 50 jawaban terakhir. Pertanyaan pengunjung tidak disimpan. Alamat, nomor telepon, email, nomor rekening, dan tautan peta/WhatsApp di jawaban sudah disamarkan. Jawaban dihapus otomatis setelah 90 hari.';

export const CHAT_INTENT_LABELS = {
  tanya_harga: 'Harga & biaya kamar',
  tanya_fasilitas: 'Fasilitas kamar & kost',
  tanya_ketersediaan: 'Ketersediaan & harga kamar',
  tanya_lokasi: 'Lokasi & akses',
  tanya_aturan: 'Aturan & ketentuan kost',
  banding_kamar: 'Perbandingan kamar',
  rekomendasi_kamar: 'Rekomendasi kamar',
  rag: 'Info kost & aturan (KB)',
  keluhan: 'Keluhan / bantuan pengelola',
  sapaan_umum: 'Sapaan umum',
  di_luar_konteks: 'Di luar cakupan kost',
  fallback: 'Fallback / dialihkan',
  lainnya: 'Tidak tercatat',
};

export const CHAT_SOURCE_TYPE_LABELS = {
  dynamic_db: 'Data kamar (langsung)',
  static_kb: 'Info kost & AI',
  hybrid: 'Gabungan data kamar & AI',
  fallback: 'Fallback / dialihkan',
};

export function intentLabel(intent) {
  if (!intent || typeof intent !== 'string') return CHAT_INTENT_LABELS.lainnya;
  const key = intent.trim();
  return CHAT_INTENT_LABELS[key] || key || CHAT_INTENT_LABELS.lainnya;
}

export function sourceTypeLabel(sourceType) {
  if (!sourceType || typeof sourceType !== 'string') return 'Tidak tercatat';
  const key = sourceType.trim();
  return CHAT_SOURCE_TYPE_LABELS[key] || key || 'Tidak tercatat';
}

export function formatWibDateTime(isoString, fallbackDay = '') {
  if (isoString) {
    const dt = new Date(isoString);
    if (!Number.isNaN(dt.getTime())) {
      const datePart = new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Jakarta',
      }).format(dt);
      const timePart = new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: 'Asia/Jakarta',
      })
        .format(dt)
        .replace(':', '.');
      return `${datePart}, ${timePart} WIB`;
    }
  }
  return fallbackDay || '—';
}

export function formatConfidenceLabel(confidence) {
  if (confidence === null || confidence === undefined || confidence === '') return null;
  const num = Number(confidence);
  if (!Number.isFinite(num) || num < 0 || num > 1) return null;
  const pct = Math.round(num * 100);
  return `Keyakinan ${pct}%`;
}

export function filterChatAnswers(answers = [], onlyFallback = false) {
  const list = Array.isArray(answers) ? answers : [];
  if (!onlyFallback) return list;
  return list.filter((item) => Boolean(item?.is_fallback || item?.source_type === 'fallback'));
}
