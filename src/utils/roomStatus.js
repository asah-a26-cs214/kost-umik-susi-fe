import { getFacilityName } from './normalizeRoom.js';

export const ROOM_STATUS_LABELS = {
  available: 'Tersedia',
  occupied: 'Terisi',
  unconfirmed: 'Belum terkonfirmasi',
};

export const WHATSAPP_MISSING_NOTE = 'Kontak WhatsApp pengelola belum tersedia.';

export const CATALOG_FOOTNOTE =
  'Harga dan ketersediaan bisa berubah. Pastikan ke pengelola sebelum datang.';

export function normalizeStatus(status) {
  if (status === 'available' || status === 'occupied' || status === 'unconfirmed') {
    return status;
  }
  return 'unconfirmed';
}

export function formatRupiahCompact(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  })
    .format(Number(amount) || 0)
    .replace(/\s+/g, '');
}

export function formatShortStatusDate(status, updatedAt) {
  if (normalizeStatus(status) === 'unconfirmed' || !updatedAt) return null;
  const date = new Date(updatedAt);
  if (Number.isNaN(date.getTime())) return null;
  const formatted = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(date);
  return `Diperbarui ${formatted}`;
}

export function formatLongWibDateTime(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const datePart = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date);
  const timePart = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  }).format(date);
  return `${datePart}, ${timePart} WIB`;
}

export function houseLabel(house) {
  if (house === 'depan') return 'Rumah depan';
  if (house === 'belakang') return 'Rumah belakang';
  return 'Letak belum dicatat';
}

export function bathroomLabelFromFacilities(facilities = []) {
  const names = facilities.map((item) => getFacilityName(item)).filter(Boolean);
  if (names.some((item) => /kamar mandi dalam|km dalam/i.test(item))) return 'Dalam';
  if (names.some((item) => /kamar mandi luar|km luar/i.test(item))) return 'Luar';
  return 'Belum dicatat';
}

export function buildGeneralWaUrl(property, customText = '') {
  const phone = String(property?.whatsapp_number || '').replace(/[^0-9]/g, '');
  if (!phone) return null;
  const name = property?.name || 'Kost Umik Susi';
  const message =
    customText ||
    `Halo pengelola ${name}, saya ingin menanyakan informasi kamar yang tersedia.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
