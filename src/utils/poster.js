import { SITE_URL } from './headMeta.js';
import { appendTrafficSource } from './promotion.js';

export const POSTER_CANONICAL_ORIGIN = SITE_URL;
export const POSTER_DISPLAY_DOMAIN = 'kostumiksusi.live';

// Seluruh teks dan fakta mengikuti berkas acuan Poster Kost Umik Susi A4.pdf persis
// tanpa mencantumkan nominal harga ataupun jumlah kamar agar tidak cepat basi saat dicetak.
export const POSTER_CONTENT = {
  headerBrand: 'Kost Umik Susi',
  headerLocation: 'Medokan Asri Timur, Rungkut',
  heroLine1: 'Kost Putra',
  heroLine2: 'Dekat Kampus',
  heroHighlight: 'UPN Surabaya',
  ctaLines: ['Cek foto, harga,', 'dan kamar', 'kosong di sini'],
  domainPill: POSTER_DISPLAY_DOMAIN,
  qrPromptLines: ['Scan QR untuk', 'lihat katalog kamar'],
};

export const POSTER_FEATURES = [
  {
    id: 'electricity',
    icon: 'bolt',
    lines: ['Listrik termasuk', 'harga kamar'],
  },
  {
    id: 'no-deposit',
    icon: 'no-dp',
    lines: ['Tanpa DP &', 'tanpa deposit'],
  },
  {
    id: 'no-curfew',
    icon: 'no-curfew',
    lines: ['Bebas jam malam'],
  },
  {
    id: 'wifi',
    icon: 'wifi',
    lines: ['Wi-Fi untuk', 'semua kamar'],
  },
  {
    id: 'security',
    icon: 'gate-key',
    lines: ['CCTV & kunci', 'gerbang sendiri'],
  },
  {
    id: 'ac-options',
    icon: 'ac-options',
    lines: ['Pilihan kamar', 'AC & non-AC'],
  },
];

/**
 * URL tujuan QR dinamis di poster cetak A4.
 * Secara baku selalu mengarah ke https://kostumiksusi.live/?dari=poster
 * agar kunjungan dari poster tercatat di indikator sumber promosi.
 */
export function publicPosterCatalogUrl(publicBaseUrl = POSTER_CANONICAL_ORIGIN) {
  const raw = String(publicBaseUrl || '').trim();
  const base = (raw || POSTER_CANONICAL_ORIGIN).replace(/\/+$/, '');
  return appendTrafficSource(`${base}/`, 'poster');
}
