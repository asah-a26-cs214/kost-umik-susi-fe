import { SITE_URL } from './headMeta.js';

export const DEFAULT_PUBLIC_WEB_URL = SITE_URL;

export const DEFAULT_ROOM_WA_TEMPLATE =
  'Halo, saya ingin bertanya tentang kamar {kode} ({tipe}) di {kost}. Apakah kamar ini masih tersedia?';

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
  const configured = String(publicWebUrl || '').trim().replace(/\/+$/, '');
  if (configured) return configured;

  const cleanPageOrigin = String(pageOrigin || '').trim().replace(/\/+$/, '');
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
  const cleanOrigin = String(origin || '').trim().replace(/\/+$/, '');
  if (!cleanOrigin || !code) return '';
  return `${cleanOrigin}/kamar/${encodeURIComponent(code)}`;
}

export function buildGeneralWaMessage(kostName = 'Kost Umik Susi') {
  const name = String(kostName || '').trim() || 'Kost Umik Susi';
  return `Halo, saya ingin bertanya tentang kamar di ${name}.`;
}

export function buildSurveyWaMessage(kostName = 'Kost Umik Susi') {
  const name = String(kostName || '').trim() || 'Kost Umik Susi';
  return `Halo, saya ingin menanyakan jadwal survei kamar di ${name}.`;
}

export function buildRoomWaMessage({
  kostName = 'Kost Umik Susi',
  code = '',
  roomType = '',
  roomUrl = '',
} = {}) {
  const name = String(kostName || '').trim() || 'Kost Umik Susi';
  const cleanCode = String(code || '').trim();
  const cleanType = String(roomType || '').trim();
  const typePart = cleanType ? ` (${cleanType})` : '';
  const baseText = `Halo, saya ingin bertanya tentang kamar ${cleanCode}${typePart} di ${name}. Apakah kamar ini masih tersedia?`;
  return roomUrl ? `${baseText}\n${roomUrl}` : baseText;
}

/**
 * Membentuk URL wa.me untuk halaman detail kamar sesuai format acuan katalog publik:
 * - "Halo, saya ingin bertanya tentang kamar {kode} ({tipe}) di {kost}. Apakah kamar ini masih tersedia?"
 * - Baris terakhir memuat tautan publik kamar yang sumber origin-nya selaras dengan tautan berbagi.
 * Tanpa emoji dan tanpa harga.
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
  const rawTemplate = (property?.wa_message_template || '').trim();
  const hasPlaceholders = /\{(kode|code|tipe|room_type)\}/i.test(rawTemplate);

  let text;
  if (hasPlaceholders) {
    const priceText = formatPriceMonthly(room.price_monthly);
    const houseSuffix = formatHouseSuffix(room.house);
    text = rawTemplate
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

    if (roomUrl && !text.includes(roomUrl)) {
      text = `${text}\n${roomUrl}`;
    }
  } else {
    text = buildRoomWaMessage({
      kostName: propertyName,
      code: room.code,
      roomType: room.room_type || '',
      roomUrl,
    });
  }

  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
