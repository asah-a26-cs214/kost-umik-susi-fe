// Helper pemformatan dan filter untuk halaman Indikator Usaha (/admin/indikator).

export const INDICATOR_ROUTE = '/admin/indikator';
export const INDICATOR_PAGE_TITLE = 'Indikator usaha';
export const INDICATOR_OCCUPANCY_TITLE = 'Keterisian & kamar kosong';
export const INDICATOR_TRAFFIC_TITLE = 'Sumber promosi & minat saringan (30 hari terakhir)';
export const INDICATOR_CHATBOT_TITLE = 'Aktivitas chatbot (30 hari terakhir)';
export const INDICATOR_DOWNLOAD_TITLE = 'Unduh data untuk analisis (CSV)';

export const INDICATOR_RECORDED_DISCLAIMER =
  'Angka hanya dihitung sejak tanggal catatan pertama tiap kamar dan tidak mencerminkan masa sebelum pencatatan.';
export const INDICATOR_TRAFFIC_DISCLAIMER =
  'Angka kunjungan dan klik WhatsApp bukan jumlah penyewa atau pemesanan. Pencatatan hanya berjalan saat JavaScript aktif di browser dan bisa tidak lengkap.';
export const INDICATOR_CHATBOT_PRIVACY_NOTE =
  'Ringkasan ini hanya memakai metadata anonim dan riwayat jawaban tersamar, tanpa teks pertanyaan maupun identitas pengunjung.';
export const INDICATOR_UNANSWERED_EMPTY_MESSAGE =
  'Belum ada pertanyaan yang belum terjawab atau dialihkan dalam 30 hari terakhir.';
export const INDICATOR_UNANSWERED_NOTE =
  'Dihitung dari riwayat jawaban chatbot 30 hari terakhir (tanpa menyimpan teks pertanyaan pengunjung). Topik adalah perkiraan intent terdekat, bukan isi pertanyaan.';
export const INDICATOR_CSV_PRIVACY_NOTE =
  'Berkas CSV berformat UTF-8 dan tidak memuat data pribadi penghuni maupun pengelola.';

export const INDICATOR_PERIOD_OPTIONS = [
  { value: '1-bulan', months: 1, label: 'Bulan ini' },
  { value: '3-bulan', months: 3, label: '3 bulan terakhir' },
  { value: '6-bulan', months: 6, label: '6 bulan terakhir' },
];

export const DEFAULT_INDICATOR_PERIOD = '3-bulan';

export function parseIndicatorSearchParams(params) {
  const get = (k) => (typeof params?.get === 'function' ? params.get(k) || '' : params?.[k] || '');
  const rumahRaw = get('rumah');
  const acRaw = get('ac');
  const periodeRaw = get('periode');

  return {
    rumah: rumahRaw === 'depan' || rumahRaw === 'belakang' ? rumahRaw : '',
    ac: acRaw === 'ya' || acRaw === 'tidak' ? acRaw : '',
    periode:
      periodeRaw === '1-bulan' || periodeRaw === '6-bulan' ? periodeRaw : DEFAULT_INDICATOR_PERIOD,
  };
}

export function hasNonDefaultIndicatorFilter(filter) {
  return Boolean(filter.rumah || filter.ac || filter.periode !== DEFAULT_INDICATOR_PERIOD);
}

export function buildIndicatorQueryString(filter) {
  const sp = new URLSearchParams();
  if (filter.rumah) sp.set('rumah', filter.rumah);
  if (filter.ac) sp.set('ac', filter.ac);
  if (filter.periode && filter.periode !== DEFAULT_INDICATOR_PERIOD) {
    sp.set('periode', filter.periode);
  }
  const str = sp.toString();
  return str ? `?${str}` : '';
}

export function formatPercentId(rate) {
  if (rate === null || rate === undefined || !Number.isFinite(Number(rate))) return '—';
  const pct = Math.round(Number(rate) * 1000) / 10;
  return `${pct.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`;
}

export function formatIndonesianDate(ymd) {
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

export function vacantDaysText(days) {
  if (days === null || days === undefined) return '—';
  return days === 0 ? 'Kosong sejak hari ini (0 hari)' : `Kosong sejak ${days} hari`;
}

export function houseLabelId(house) {
  if (house === 'depan') return 'Rumah depan';
  if (house === 'belakang') return 'Rumah belakang';
  return house || '-';
}
