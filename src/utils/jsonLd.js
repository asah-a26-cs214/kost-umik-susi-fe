import { SITE_URL } from './headMeta.js';
import { effectiveAvailableFrom } from './availableFrom.js';
import { normalizeStatus } from './roomStatus.js';

const SCHEMA_CONTEXT = 'https://schema.org';

const AVAILABILITY = {
  available: `${SCHEMA_CONTEXT}/InStock`,
  occupied: `${SCHEMA_CONTEXT}/OutOfStock`,
};

const ESCAPED_CHAR_CODES = [0x3c, 0x3e, 0x26, 0x2028, 0x2029];

function unicodeEscape(code) {
  return `\\u${code.toString(16).padStart(4, '0')}`;
}

export function serializeJsonLd(value) {
  let text = JSON.stringify(value);
  for (const code of ESCAPED_CHAR_CODES) {
    text = text.split(String.fromCharCode(code)).join(unicodeEscape(code));
  }
  return text;
}

function normalizeBaseUrl(baseUrl) {
  return String(baseUrl || SITE_URL).trim().replace(/\/+$/, '');
}

function resolveCoverImageUrl(room, cleanBaseUrl) {
  const photos = Array.isArray(room?.photos) ? room.photos : [];
  const cover = photos.find((p) => p?.is_cover)?.url || photos[0]?.url || '';
  if (!cover) return null;
  if (/^https?:\/\//i.test(cover)) return cover;
  if (cleanBaseUrl && cover.startsWith('/')) return `${cleanBaseUrl}${cover}`;
  return null;
}

/**
 * JSON-LD LodgingBusiness untuk halaman beranda (hanya field allow-listed:
 * tanpa nomor telepon, koordinat, atau tautan peta).
 */
export function buildHomeJsonLd({
  baseUrl = SITE_URL,
  name = 'Kost Umik Susi',
  address = '',
  city = 'Surabaya',
} = {}) {
  const cleanBase = normalizeBaseUrl(baseUrl);
  const cleanName = String(name || '').trim() || 'Kost Umik Susi';
  const cleanAddress = String(address || '').trim();
  const cleanCity = String(city || '').trim() || 'Surabaya';

  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'LodgingBusiness',
    name: cleanName,
    url: `${cleanBase}/`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: cleanAddress,
      addressLocality: cleanCity,
      addressCountry: 'ID',
    },
  };
}

/**
 * JSON-LD ["Product", "Room"] untuk halaman detail kamar publik.
 */
export function buildRoomJsonLd(room, baseUrl = SITE_URL) {
  if (!room?.code) return null;

  const cleanBase = normalizeBaseUrl(baseUrl);
  const code = String(room.code).trim();
  const url = `${cleanBase}/kamar/${encodeURIComponent(code)}`;
  const roomName = String(room.name || '').trim();
  const roomType = String(room.room_type || '').trim();
  const suffix = roomName || roomType;
  const name = suffix ? `Kamar ${code} · ${suffix}` : `Kamar ${code}`;

  const offer = {
    '@type': 'Offer',
    url,
    priceCurrency: 'IDR',
  };

  if (
    room.price_monthly !== null &&
    room.price_monthly !== undefined &&
    room.price_monthly !== '' &&
    Number.isFinite(Number(room.price_monthly))
  ) {
    const monthlyPrice = Number(room.price_monthly);
    offer.price = monthlyPrice;
    offer.priceSpecification = {
      '@type': 'UnitPriceSpecification',
      price: monthlyPrice,
      priceCurrency: 'IDR',
      unitCode: 'MON',
      referenceQuantity: {
        '@type': 'QuantitativeValue',
        value: 1,
        unitCode: 'MON',
      },
    };
  }

  const status = normalizeStatus(room.status);
  const isSimulated = Boolean(room.is_status_simulated || room.isStatusSimulated);
  if (!isSimulated && (status === 'available' || status === 'occupied')) {
    offer.availability = AVAILABILITY[status];
    const avail = effectiveAvailableFrom(room.available_from, status);
    if (status === 'occupied' && avail) {
      offer.availabilityStarts = avail;
    }
  }

  const data = {
    '@context': SCHEMA_CONTEXT,
    '@type': ['Product', 'Room'],
    name,
    url,
  };

  const coverUrl = resolveCoverImageUrl(room, cleanBase);
  if (coverUrl) {
    data.image = coverUrl;
  }

  if (
    room.size_m2 !== null &&
    room.size_m2 !== undefined &&
    room.size_m2 !== '' &&
    Number.isFinite(Number(room.size_m2)) &&
    Number(room.size_m2) > 0
  ) {
    data.floorSize = {
      '@type': 'QuantitativeValue',
      value: Number(room.size_m2),
      unitCode: 'MTK',
    };
  }

  data.offers = offer;
  return data;
}
