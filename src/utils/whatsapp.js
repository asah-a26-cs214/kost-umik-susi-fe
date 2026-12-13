export const DEFAULT_PUBLIC_WEB_URL = 'https://kost-umik-web-occyelso6q-et.a.run.app';

export const DEFAULT_ROOM_WA_TEMPLATE =
  'Halo pengelola *{kost}* 👋\n\nSaya tertarik dengan kamar berikut dari katalog online:\n• *Kode Kamar:* {kode}\n• *Tipe:* {tipe}{bangunan}\n• *Harga:* {harga}\n\nApakah kamar *{kode}* masih tersedia dan boleh info jadwal survei lokasinya? Terima kasih 🙏';

function parseWaMeUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return { phone: '', text: '' };
  try {
    const parsed = new URL(rawUrl);
    if (!/wa\.me$/i.test(parsed.hostname)) return { phone: '', text: '' };
    const phone = parsed.pathname.replace(/[^0-9]/g, '');
    const text = parsed.searchParams.get('text') || '';
    return { phone, text };
  } catch {
    return { phone: '', text: '' };
  }
}

function isLocalOrigin(url) {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(String(url || '').trim());
}

function formatPriceMonthly(price) {
  if (!Number.isFinite(Number(price))) return '-';
  return `Rp${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Number(price))} / bulan`;
}

function formatHouseSuffix(house) {
  if (!house) return '';
  const clean = String(house).trim();
  if (!clean) return '';
  const capitalized = clean.charAt(0).toUpperCase() + clean.slice(1);
  return ` (Bangunan ${capitalized})`;
}

export function resolveShareOrigin({ pageOrigin = '', publicWebUrl = '', apiBaseUrl = '' } = {}) {
  const configured = String(publicWebUrl || '').trim().replace(/\/$/, '');
  if (configured) return configured;

  const cleanPageOrigin = String(pageOrigin || '').trim().replace(/\/$/, '');
  if (cleanPageOrigin && !isLocalOrigin(cleanPageOrigin)) {
    return cleanPageOrigin;
  }

  // Saat dijalankan di localhost namun terhubung ke API publik HTTPS,
  // arahkan tautan kamar ke URL publik agar WhatsApp dapat membuat rich preview.
  if (apiBaseUrl && /^https:\/\//i.test(apiBaseUrl) && !isLocalOrigin(apiBaseUrl)) {
    return DEFAULT_PUBLIC_WEB_URL;
  }

  return cleanPageOrigin;
}

export function buildRoomDetailUrl(code, origin = '') {
  const cleanOrigin = String(origin || '').trim().replace(/\/$/, '');
  if (!cleanOrigin || !code) return '';
  return `${cleanOrigin}/kamar/${encodeURIComponent(code)}`;
}

/**
 * Membentuk URL wa.me yang ramah, terstruktur, dan informatif:
 * memuat kode kamar, tipe, bangunan, harga, nama kost, serta tautan halaman detail
 * agar WhatsApp dapat menampilkan kartu pratinjau foto & deskripsi kamar.
 */
export function buildRoomWhatsAppUrl({
  serverWaUrl = null,
  property = null,
  room = null,
  pageOrigin = '',
  publicWebUrl = '',
  apiBaseUrl = '',
}) {
  if (!room?.code) return null;

  const parsedServer = parseWaMeUrl(serverWaUrl);
  const phone =
    parsedServer.phone || String(property?.whatsapp_number || '').replace(/[^0-9]/g, '');
  if (!phone) return null;

  const propertyName = property?.name?.trim() || 'Kost Umik Susi';
  const shareOrigin = resolveShareOrigin({ pageOrigin, publicWebUrl, apiBaseUrl });
  const roomUrl = buildRoomDetailUrl(room.code, shareOrigin);
  const hasCodeInServerText =
    parsedServer.text &&
    parsedServer.text.toLowerCase().includes(String(room.code).toLowerCase());

  let text;
  if (hasCodeInServerText) {
    text = parsedServer.text.trim();
  } else {
    const rawTemplate = (property?.wa_message_template || '').trim();
    const hasPlaceholders = /\{(kode|code|tipe|room_type)\}/i.test(rawTemplate);
    const template = hasPlaceholders ? rawTemplate : DEFAULT_ROOM_WA_TEMPLATE;
    const priceText = formatPriceMonthly(room.price_monthly);
    const houseSuffix = formatHouseSuffix(room.house);

    text = template
      .replaceAll('{kode}', room.code)
      .replaceAll('{code}', room.code)
      .replaceAll('{tipe}', room.room_type || '')
      .replaceAll('{room_type}', room.room_type || '')
      .replaceAll('{bangunan}', houseSuffix)
      .replaceAll('{harga}', priceText)
      .replaceAll('{kost}', propertyName)
      .replaceAll('{nama_kost}', propertyName)
      .replaceAll('{url}', roomUrl)
      .trim();
  }

  const alreadyHasUrl = /https?:\/\/\S+/i.test(text);
  if (roomUrl && !alreadyHasUrl) {
    text = `${text}\n${roomUrl}`;
  }

  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
