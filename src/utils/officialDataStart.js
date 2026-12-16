// Validasi & pratinjau live tanggal mulai data resmi (official_data_from, +56 hari WIB).

import { formatIndonesianDate } from './indicators.js';
import { wibTodayIso } from './availableFrom.js';

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 24 * 60 * 60 * 1000;

export const OFFICIAL_DATA_GUIDANCE =
  'Disepakati bersama pemilik setelah pemakaian operasional dimulai. Boleh dikosongkan selama masa uji coba dan jangan diubah hanya untuk keperluan demo.';

export function addWibCalendarDays(iso, days) {
  const m = ISO_RE.exec(String(iso || '').trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const utc = new Date(Date.UTC(y, mo - 1, d));
  if (utc.getUTCFullYear() !== y || utc.getUTCMonth() !== mo - 1 || utc.getUTCDate() !== d) {
    return null;
  }
  return new Date(utc.getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

export function evaluateOfficialDataStartInput(rawValue, todayWib = wibTodayIso()) {
  const trimmed = String(rawValue ?? '').trim();
  if (!trimmed) {
    return { status: 'empty', valid: true, error: '', firstComparisonDay: null, previewText: '' };
  }
  const firstComparisonDay = addWibCalendarDays(trimmed, 56);
  if (!firstComparisonDay) {
    return {
      status: 'invalid',
      valid: false,
      error: 'Tanggal mulai data resmi harus berupa tanggal yang sah (YYYY-MM-DD).',
      firstComparisonDay: null,
      previewText: '',
    };
  }
  if (trimmed > todayWib) {
    return {
      status: 'future',
      valid: false,
      error: 'Tanggal mulai data resmi tidak boleh melewati hari ini (WIB).',
      firstComparisonDay: null,
      previewText: '',
    };
  }
  return {
    status: 'valid',
    valid: true,
    error: '',
    firstComparisonDay,
    previewText: `Dengan tanggal ini, perbandingan dua periode 28 hari lengkap paling awal pada ${formatIndonesianDate(firstComparisonDay)} (WIB).`,
  };
}
