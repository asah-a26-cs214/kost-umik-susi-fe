// Pelacakan atribusi sumber promosi (?dari=poster|bagikan|tautan) per sesi tab (nol PII).

const SESSION_SOURCE_KEY = 'kost_umik_susi_traffic_source';
export const PROMOTION_SOURCES = ['poster', 'bagikan', 'tautan'];
export const TRAFFIC_SOURCES = ['poster', 'bagikan', 'tautan', 'langsung'];

export function parsePromotionSourceFromSearch(search = '') {
  const params = new URLSearchParams(search || '');
  const raw = (params.get('dari') || '').trim();
  return PROMOTION_SOURCES.includes(raw) ? raw : null;
}

export function resolveTrafficSource(
  search = typeof window !== 'undefined' ? window.location.search : '',
  storage = globalThis?.sessionStorage,
) {
  const fromUrl = parsePromotionSourceFromSearch(search);
  if (fromUrl) {
    try {
      storage?.setItem(SESSION_SOURCE_KEY, fromUrl);
    } catch {
      // Abaikan kegagalan storage
    }
    return fromUrl;
  }

  try {
    const stored = storage?.getItem(SESSION_SOURCE_KEY);
    if (stored && PROMOTION_SOURCES.includes(stored)) {
      return stored;
    }
  } catch {
    // Abaikan
  }

  return 'langsung';
}

export function extractAppliedFilterKeys(filters = {}) {
  const keys = [];
  if (filters.ac === 'true' || filters.ac === 'false') keys.push('ac');
  if (filters.bathroom === 'inside') keys.push('kmd');
  if (filters.house === 'depan' || filters.house === 'belakang') keys.push('rumah');
  if (filters.onlyAvailable) keys.push('tersedia');
  return keys;
}
