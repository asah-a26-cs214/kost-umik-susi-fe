// Helper tampilan Siklus Hunian per kamar (/admin/indikator?siklus=1).

import { formatIndonesianDate } from './indicators.js';

export const OCCUPANCY_CYCLES_TITLE = 'Siklus dan perawatan per kamar';
export const OCCUPANCY_CYCLES_SUBTITLE =
  'Ringkasan perputaran kamar aktif terverifikasi berdasarkan status akhir hari (WIB) selama maksimal 1 tahun berjalan sampai akhir kemarin.';
export const OCCUPANCY_CYCLES_PRIVACY_NOTE =
  'Ringkasan ini hanya menghitung status akhir hari (WIB) dan kategori perawatan per kamar — tanpa nama penghuni, kontak, catatan mentah, atau biaya, dan tidak menyimpulkan penyebab penghuni pindah.';
export const OCCUPANCY_CYCLES_MAINTENANCE_PENDING_NOTE =
  'Catatan perawatan saat ini masih memakai data contoh di peramban, sehingga hitungan laporan perawatan di halaman ini belum terhubung ke database.';

const CATEGORY_LABELS = {
  electricity: 'Listrik',
  water: 'Air',
  bathroom: 'Kamar mandi',
  furniture: 'Perabot',
  door_lock: 'Pintu & kunci',
  internet: 'WiFi & internet',
  other: 'Lainnya',
};

export function cycleCategoryLabel(key) {
  return CATEGORY_LABELS[key] || 'Lainnya';
}

export function formatCycleCoverageBadge(row, isTrial) {
  if (isTrial) {
    return { label: 'Masa uji coba', tone: 'trial' };
  }
  if (row?.annual) {
    return { label: 'Setahun penuh', tone: 'annual' };
  }
  return { label: 'Cakupan terbatas', tone: 'partial' };
}

export function formatMedianVacantText(median) {
  if (median === null || median === undefined || !Number.isFinite(Number(median))) {
    return 'Belum ada siklus';
  }
  const num = Number(median);
  const formatted = Number.isInteger(num)
    ? String(num)
    : num.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return `${formatted} hari`;
}

export function formatOngoingVacantText(days, truncated = false) {
  const num = Number(days || 0);
  if (!Number.isFinite(num) || num <= 0) return '—';
  if (truncated) return `Minimal ${num} hari`;
  return `${num} hari`;
}

export function formatReviewDaysNote(reviewDays = []) {
  if (!Array.isArray(reviewDays) || reviewDays.length === 0) return '';
  const shown = reviewDays.slice(0, 4).map((day) => formatIndonesianDate(day));
  const extra = reviewDays.length - shown.length;
  const suffix = extra > 0 ? `, dan ${extra} hari lainnya` : '';
  return `Tinjau perubahan berulang pada ${shown.join(', ')}${suffix}.`;
}
