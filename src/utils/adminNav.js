// Sumber tunggal navigasi panel pengelola (/admin/*):
// dipakai bersama oleh sidebar desktop (>= 1024 px), bilah bawah HP (< 1024 px),
// halaman /admin/lainnya, serta unit test navigasi.

export const ADMIN_HOME_PATH = '/admin';
export const ADMIN_ROOMS_PATH = '/admin/kamar';
export const ADMIN_INDICATORS_PATH = '/admin/indikator';
export const ADMIN_SHARE_PATH = '/admin/bagikan';
export const ADMIN_MORE_PATH = '/admin/lainnya';

export const ADMIN_MORE_TITLE = 'Lainnya';
export const ADMIN_MORE_NOTE = 'Halaman pengelola lain, katalog publik, dan tombol keluar.';
export const VIEW_CATALOG_LABEL = 'Lihat katalog publik';
export const VIEW_CATALOG_NOTE = 'Membuka katalog publik di tab baru';

export const ADMIN_PRIMARY_NAV_ITEMS = Object.freeze([
  { to: ADMIN_HOME_PATH, label: 'Beranda', icon: 'home' },
  { to: ADMIN_ROOMS_PATH, label: 'Kamar', icon: 'bed' },
  { to: ADMIN_INDICATORS_PATH, label: 'Indikator', icon: 'bar-chart' },
  { to: ADMIN_SHARE_PATH, label: 'Bagikan', icon: 'share' },
  { to: ADMIN_MORE_PATH, label: 'Lainnya', icon: 'grid' },
]);

export const ADMIN_MORE_GROUPS = Object.freeze([
  {
    id: 'konten-kost',
    title: 'Konten kost',
    items: [
      { kind: 'link', to: '/admin/faq', label: 'Biaya & aturan', icon: 'info' },
      { kind: 'link', to: '/admin/properti', label: 'Profil kost', icon: 'houses' },
      { kind: 'link', to: '/admin/poster', label: 'Poster', icon: 'image' },
    ],
  },
  {
    id: 'pantau-analisis',
    title: 'Pantau & analisis',
    items: [
      { kind: 'link', to: '/admin/ringkasan', label: 'Ringkasan', icon: 'printer' },
      { kind: 'link', to: '/admin/chatbot', label: 'Riwayat chatbot', icon: 'bot' },
      { kind: 'link', to: '/admin/perawatan', label: 'Perawatan', icon: 'sliders' },
      { kind: 'link', to: '/admin/prediksi-harga', label: 'Prediksi harga', icon: 'banknote' },
      {
        kind: 'link',
        to: '/admin/lab-promosi',
        label: 'Lab promosi',
        icon: 'grid',
        badge: 'SIMULASI',
      },
      {
        kind: 'link',
        to: '/admin/analisis-tunggakan',
        label: 'Analisis tunggakan',
        icon: 'clock',
        badge: 'SIMULASI',
      },
    ],
  },
  {
    id: 'bantuan',
    title: 'Bantuan',
    items: [
      { kind: 'link', to: '/admin/panduan', label: 'Panduan', icon: 'book' },
      {
        kind: 'external',
        href: '/',
        label: VIEW_CATALOG_LABEL,
        note: VIEW_CATALOG_NOTE,
        icon: 'arrow-right',
      },
      { kind: 'logout', label: 'Keluar', icon: 'log-out' },
    ],
  },
]);

function normalizePathname(pathname) {
  if (typeof pathname !== 'string' || !pathname) return '';
  const clean = pathname.split(/[?#]/)[0];
  if (clean.length > 1 && clean.endsWith('/')) {
    return clean.replace(/\/+$/, '');
  }
  return clean;
}

function isUnderPath(pathname, route) {
  return pathname === route || pathname.startsWith(`${route}/`);
}

/**
 * Menentukan item navigasi utama (/admin, /admin/kamar, /admin/indikator,
 * /admin/bagikan, atau /admin/lainnya) yang aktif untuk pathname tertentu.
 * Semua halaman di bawah Lainnya otomatis menyorot /admin/lainnya baik di
 * sidebar desktop maupun di bilah bawah HP.
 */
export function resolveActiveAdminNav(pathname) {
  const normalized = normalizePathname(pathname);
  if (normalized === ADMIN_HOME_PATH) return ADMIN_HOME_PATH;
  if (isUnderPath(normalized, ADMIN_ROOMS_PATH)) return ADMIN_ROOMS_PATH;
  if (isUnderPath(normalized, ADMIN_INDICATORS_PATH)) return ADMIN_INDICATORS_PATH;
  if (isUnderPath(normalized, ADMIN_SHARE_PATH)) return ADMIN_SHARE_PATH;
  return ADMIN_MORE_PATH;
}
