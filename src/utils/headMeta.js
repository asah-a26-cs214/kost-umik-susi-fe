export const SITE_URL = 'https://kostumiksusi.live';

export function buildNotFoundTitle(kind = 'page', propertyName = 'Kost Umik Susi') {
  const name = String(propertyName || '').trim() || 'Kost Umik Susi';
  if (kind === 'room') return `Kamar tidak ditemukan | ${name}`;
  return `Halaman tidak ditemukan | ${name}`;
}

export function shouldEmitCanonical(pathname, noindex = false) {
  if (noindex) return false;
  if (!pathname || typeof pathname !== 'string') return false;
  if (pathname.startsWith('/admin')) return false;
  return true;
}

export function buildCanonicalHref(pathname, siteUrl = SITE_URL) {
  const normalized = pathname === '/' ? '/' : String(pathname || '/').replace(/\/+$/, '');
  return `${siteUrl}${normalized}`;
}
