// Helper pemformatan dan teks untuk halaman Ringkasan Bulanan Pemilik (/admin/ringkasan).

export const OWNER_SUMMARY_ROUTE = '/admin/ringkasan';
export const OWNER_SUMMARY_TITLE = 'Ringkasan bulanan';
export const OWNER_SUMMARY_INVALID_MONTH_MESSAGE =
  'Bulan yang diminta tidak bisa dipakai, jadi yang ditampilkan bulan ini.';
export const OWNER_SUMMARY_PRINT_LABEL = 'Cetak / simpan PDF';
export const OWNER_SUMMARY_NO_ROOMS_TEXT =
  'Belum ada kamar asli terverifikasi yang tercatat pada bulan ini.';
export const OWNER_SUMMARY_NO_VACANT_TEXT = 'Tidak ada kamar kosong.';
export const OWNER_SUMMARY_NO_TRAFFIC_TEXT =
  'Belum ada kunjungan atau klik WhatsApp yang tercatat pada bulan ini.';
export const OWNER_SUMMARY_NO_CHAT_TEXT = 'Belum ada pertanyaan chatbot pada bulan ini.';
export const OWNER_SUMMARY_MOVES_NOTE =
  'Dihitung dari perubahan status kamar di panel pengelola, bukan dari data penghuni atau jumlah penyewa.';
export const OWNER_SUMMARY_TRAFFIC_NOTE =
  'Kunjungan dan klik bukan jumlah penyewa. Hanya tercatat saat JavaScript aktif di HP atau komputer pengunjung.';
export const OWNER_SUMMARY_MAINTENANCE_NOTE =
  'Menu Perawatan saat ini memakai data contoh dummy berlabel sehingga tidak dicampurkan ke rekap usaha asli.';

export const OWNER_DEMO_LABEL = 'SIMULASI — bukan data usaha Kost Umik Susi';

export const OWNER_ACTION_DEMO = {
  is_simulated: true,
  label: OWNER_DEMO_LABEL,
  start: '2026-11-01',
  end: '2026-11-30',
  actions: [
    { kind: 'maintenance', count: 2 },
    { kind: 'promotion', count: 3 },
    { kind: 'faq', count: 4 },
  ],
};

export function formatWibCalendarDate(ymd) {
  if (!ymd || typeof ymd !== 'string') return '-';
  const ms = Date.parse(`${ymd}T00:00:00.000Z`);
  if (!Number.isFinite(ms)) return ymd;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(ms));
}

export function summaryMonthHref(month) {
  return `${OWNER_SUMMARY_ROUTE}?bulan=${encodeURIComponent(month)}`;
}

export function trialNoteText(summary) {
  if (!summary) return null;
  if (summary.trial === 'unset') {
    return 'Tanggal mulai data resmi belum diisi. Sepakati bersama setelah penggunaan operasional dimulai.';
  }
  if (!summary.official_data_from) return null;
  const dateText = formatWibCalendarDate(summary.official_data_from);
  if (summary.trial === 'trial') {
    return `Masa uji coba: seluruh bulan ini sebelum data resmi dimulai (${dateText}).`;
  }
  if (summary.trial === 'partial') {
    return `Data sebelum ${dateText} adalah masa uji coba.`;
  }
  return null;
}

export function ownerActionText(action, isCurrent) {
  const count = Number(action?.count ?? 0).toLocaleString('id-ID');
  switch (action?.kind) {
    case 'maintenance':
      return `Periksa tindak lanjut ${count} laporan perawatan yang belum tercatat selesai.`;
    case 'unconfirmed':
      return `Pastikan kembali status ${count} kamar yang belum terkonfirmasi.`;
    case 'promotion':
      return isCurrent
        ? `Cek kesiapan ${count} kamar tersedia di menu Bagikan sebelum promosi.`
        : `Cek ulang ketersediaan ${count} kamar yang saat itu kosong di menu Bagikan sebelum promosi.`;
    case 'faq':
      return `Tinjau informasi kamar dan FAQ. Ada ${count} pertanyaan yang belum terjawab tuntas atau dialihkan.`;
    case 'visitsWithoutClicks':
      return `Periksa foto dan ajakan menghubungi. Empat sumber mencatat ${count} kunjungan dan 0 klik WhatsApp.`;
    default:
      return '';
  }
}
