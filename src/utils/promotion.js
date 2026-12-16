// Logika murni untuk /admin/bagikan (prioritas promosi + teks siap bagikan) dan /admin/poster (poster cetak A4).

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const PROMOTION_ROUTES = {
  share: '/admin/bagikan',
  poster: '/admin/poster',
};

export const SHARE_PAGE_TITLE = 'Bagikan kamar kosong';
export const EMPTY_SHARE_ROOMS_MESSAGE = 'Belum ada kamar tersedia untuk dibagikan';
export const COPY_TEXT_LABEL = 'Salin teks';
export const SHARE_TEXT_LABEL = 'Bagikan';
export const TEXT_COPIED_MESSAGE =
  'Teks tersalin. Tempel di grup atau WhatsApp lalu periksa sebelum mengirim.';
export const TEXT_NOT_COPIED_MESSAGE =
  'Teks belum tersalin. Salin teks di kotak ini secara manual.';
export const SHARE_FAILED_MESSAGE = 'Gagal membuka menu bagikan. Gunakan tombol Salin teks.';
export const MANUAL_SEND_NOTE =
  'Pesan tidak dikirim otomatis. Anda bisa memeriksa atau mengubah teks sebelum mengirim.';

export const POSTER_PAGE_TITLE = 'Poster cetak A4';
export const POSTER_HEADLINE = 'Cek kamar kosong dan harga terbaru';
export const POSTER_QR_CAPTION = 'Pindai QR untuk melihat kamar kosong dan harga terbaru';
export const POSTER_NO_REAL_ROOMS_NOTE =
  'Keunggulan otomatis muncul setelah ada kamar asli yang terverifikasi.';
export const PRINT_BUTTON_LABEL = 'Cetak / simpan PDF';

export const MISSING_REASON_LABELS = {
  no_photo: 'Belum ada foto',
  no_size: 'Ukuran belum diisi',
  no_facilities: 'Fasilitas belum diisi',
};

function facilityNames(room) {
  if (!Array.isArray(room?.facilities)) return [];
  return room.facilities
    .map((f) => (typeof f === 'string' ? f : f?.name || ''))
    .map((s) => s.trim())
    .filter(Boolean);
}

function hasFacilityKeyword(names, keyword) {
  const target = keyword.toLowerCase();
  return names.some((n) => n.toLowerCase().includes(target));
}

function formatWibShortDate(now = new Date()) {
  const shifted = new Date(now.getTime() + WIB_OFFSET_MS);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(shifted);
}

function toWibYmd(value) {
  if (!value) return null;
  const ms = value instanceof Date ? value.getTime() : Date.parse(value);
  if (!Number.isFinite(ms)) return null;
  return new Date(ms + WIB_OFFSET_MS).toISOString().slice(0, 10);
}

function diffDaysWib(startYmd, endYmd) {
  const s = Date.parse(`${startYmd}T12:00:00.000Z`);
  const e = Date.parse(`${endYmd}T12:00:00.000Z`);
  if (!Number.isFinite(s) || !Number.isFinite(e)) return 0;
  return Math.max(0, Math.round((e - s) / DAY_MS));
}

function formatMonthlyPrice(price) {
  const num = Number(price);
  if (!Number.isFinite(num) || num <= 0) return 'Harga belum diisi';
  return `Rp${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(num)} / bulan`;
}

export function appendTrafficSource(url, source) {
  const [base, rawQuery] = String(url || '').split('?', 2);
  if (!rawQuery) return `${base}?dari=${encodeURIComponent(source)}`;
  const kept = rawQuery
    .split('&')
    .filter((part) => part.length > 0 && !part.startsWith('dari='));
  kept.push(`dari=${encodeURIComponent(source)}`);
  return `${base}?${kept.join('&')}`;
}

export function publicAvailableCatalogUrl(publicBaseUrl, source = '') {
  const base = String(publicBaseUrl || '').replace(/\/+$/, '');
  const url = `${base}/?tersedia=1`;
  return source ? appendTrafficSource(url, source) : url;
}

export function publicPromotionRoomUrl(publicBaseUrl, code, source = 'bagikan') {
  const base = String(publicBaseUrl || '').replace(/\/+$/, '');
  const url = `${base}/kamar/${encodeURIComponent(code)}`;
  return source ? appendTrafficSource(url, source) : url;
}

export function filterVerifiedActiveRooms(rooms) {
  return (rooms || []).filter(
    (room) =>
      room &&
      room.is_active !== false &&
      room.verification_status === 'verified' &&
      room.data_source !== 'simulated',
  );
}

export function filterAvailablePromotionRooms(rooms) {
  return filterVerifiedActiveRooms(rooms)
    .filter((room) => room.status === 'available')
    .sort((a, b) => String(a.code).localeCompare(String(b.code)));
}

export function availableRoomsCountText(count) {
  return `Teks disusun dari ${count} kamar tersedia.`;
}

function roomFeatureLine(room) {
  const names = facilityNames(room);
  const ac = room.has_ac ? 'AC' : 'Non-AC';
  const hasPrivateBath = hasFacilityKeyword(names, 'kamar mandi dalam');
  return hasPrivateBath ? `${ac}, kamar mandi dalam` : ac;
}

export function buildAvailableRoomsShareText(rooms, kostName, publicBaseUrl, now = new Date()) {
  const available = filterAvailablePromotionRooms(rooms);
  if (available.length === 0) return null;

  const safeName = String(kostName || '').trim() || 'Kost Umik Susi';
  const dateWib = formatWibShortDate(now);
  const header = `Kamar tersedia di ${safeName} (${dateWib})`;

  const blocks = available.map((room) => {
    const price = formatMonthlyPrice(room.price_monthly);
    const url = publicPromotionRoomUrl(publicBaseUrl, room.code, 'bagikan');
    return `- ${room.code} (${room.room_type}) — ${price}\n  ${roomFeatureLine(room)}\n  ${url}`;
  });

  const catalogUrl = publicAvailableCatalogUrl(publicBaseUrl, 'bagikan');
  const closing = [
    'Lihat semua kamar tersedia:',
    catalogUrl,
    '',
    'Minat atau mau tanya-tanya? Silakan hubungi pengelola lewat tombol WhatsApp di halaman kamar.',
  ].join('\n');

  return [header, '', ...blocks, '', closing].join('\n');
}

export function missingRoomDetails(room) {
  const reasons = [];
  if (!Array.isArray(room?.photos) || room.photos.length === 0) {
    reasons.push('no_photo');
  }
  const size = Number(room?.size_m2);
  if (room?.size_m2 === null || room?.size_m2 === undefined || !Number.isFinite(size) || size <= 0) {
    reasons.push('no_size');
  }
  if (facilityNames(room).length === 0) {
    reasons.push('no_facilities');
  }
  return reasons;
}

export function missingDetailsText(reasons) {
  return (reasons || []).map((r) => MISSING_REASON_LABELS[r] || r).join(', ');
}

export function computePromotionPriority(rooms, now = new Date(), pendingMaintenanceCodes = null) {
  const candidates = filterAvailablePromotionRooms(rooms);
  const today = toWibYmd(now);
  const pendingSet =
    pendingMaintenanceCodes instanceof Set
      ? pendingMaintenanceCodes
      : Array.isArray(pendingMaintenanceCodes)
        ? new Set(pendingMaintenanceCodes)
        : new Set();
  const groups = { inspect: [], complete: [], ready: [] };

  for (const room of candidates) {
    const missing = missingRoomDetails(room);
    if (pendingSet.has(room.code)) {
      groups.inspect.push({
        id: room.id,
        code: room.code,
        missing,
        vacantDays: null,
        hasPendingMaintenance: true,
      });
    } else if (missing.length > 0) {
      groups.complete.push({
        id: room.id,
        code: room.code,
        missing,
        vacantDays: null,
        hasPendingMaintenance: false,
      });
    } else {
      const since = toWibYmd(room.updated_at);
      const vacantDays = since && today ? diffDaysWib(since, today) : null;
      groups.ready.push({
        id: room.id,
        code: room.code,
        missing: [],
        vacantDays,
        hasPendingMaintenance: false,
      });
    }
  }

  groups.ready.sort((a, b) => {
    const da = a.vacantDays ?? -1;
    const db = b.vacantDays ?? -1;
    if (db !== da) return db - da;
    return String(a.code).localeCompare(String(b.code));
  });

  return groups;
}

/**
 * Keunggulan faktual poster cetak dari kamar asli terverifikasi saja.
 * Sengaja tidak mencantumkan jumlah kamar maupun harga agar poster tidak cepat usang.
 */
export function derivePosterHighlights(rooms) {
  const verified = filterVerifiedActiveRooms(rooms);
  if (verified.length === 0) return [];

  const allNamesByRoom = verified.map((room) => facilityNames(room));
  const highlights = [];

  if (verified.some((r) => Boolean(r.has_ac))) {
    highlights.push('Tersedia kamar ber-AC');
  }
  if (verified.some((r) => !r.has_ac)) {
    highlights.push('Tersedia pilihan kamar non-AC');
  }
  if (allNamesByRoom.some((names) => hasFacilityKeyword(names, 'kamar mandi dalam'))) {
    highlights.push('Tersedia kamar mandi dalam');
  }
  if (allNamesByRoom.some((names) => hasFacilityKeyword(names, 'wifi') || hasFacilityKeyword(names, 'wi-fi'))) {
    highlights.push('Tersedia Wi-Fi');
  }
  if (
    allNamesByRoom.some(
      (names) => hasFacilityKeyword(names, 'kasur') && hasFacilityKeyword(names, 'lemari'),
    )
  ) {
    highlights.push('Kamar dilengkapi kasur dan lemari');
  }
  if (allNamesByRoom.some((names) => hasFacilityKeyword(names, 'meja'))) {
    highlights.push('Tersedia meja belajar');
  }

  return highlights;
}
