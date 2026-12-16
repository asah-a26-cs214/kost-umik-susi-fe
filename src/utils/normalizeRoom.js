/**
 * Mengambil label teks fasilitas secara aman, baik berbentuk string (dummy)
 * maupun objek { id, name, icon } (respons Backend API).
 */
export function getFacilityName(facility) {
  if (typeof facility === 'string') return facility.trim();
  if (facility && typeof facility.name === 'string') return facility.name.trim();
  return '';
}

/**
 * Menormalkan satu data kamar agar konsisten antara format dummy lokal
 * dan respons REST API backend (rooms.js).
 */
export function normalizeRoom(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const photos = Array.isArray(raw.photos)
    ? raw.photos
        .filter((p) => p && typeof p.url === 'string' && p.url.trim() !== '')
        .map((p, idx) => ({
          id: p.id ?? idx + 1,
          url: p.url.trim(),
          is_cover: Boolean(p.is_cover),
          sort_order: Number.isFinite(p.sort_order) ? p.sort_order : idx,
        }))
        .sort((a, b) => a.sort_order - b.sort_order)
    : [];

  const coverFromPhotos = photos.find((p) => p.is_cover)?.url ?? photos[0]?.url ?? '';
  const coverPhoto =
    typeof raw.cover_photo === 'string' && raw.cover_photo.trim() !== ''
      ? raw.cover_photo.trim()
      : coverFromPhotos;

  const facilities = Array.isArray(raw.facilities)
    ? raw.facilities
        .map((item, idx) => {
          if (typeof item === 'string') {
            const name = item.trim();
            return name ? { id: `facility-${idx}-${name}`, name, icon: null } : null;
          }
          if (item && typeof item === 'object' && typeof item.name === 'string') {
            const name = item.name.trim();
            return name ? { id: item.id ?? `facility-${idx}-${name}`, name, icon: item.icon ?? null } : null;
          }
          return null;
        })
        .filter(Boolean)
    : [];

  return {
    ...raw,
    cover_photo: coverPhoto,
    photos,
    facilities,
  };
}

const BATHROOM_INSIDE_RE = /^(?:kamar\s+mandi|km|toilet)\s+(?:di\s+)?(?:dalam|dalem)$|^kmd$/i;
const BATHROOM_OUTSIDE_RE =
  /^(?:kamar\s+mandi|km|toilet)\s+(?:di\s+)?luar$|^kamar\s+mandi\s+(?:bersama|umum)$/i;

/**
 * Menentukan jenis kamar mandi dari daftar fasilitas kamar secara eksplisit.
 * Kamar mandi luar hanya cocok bila tertulis eksplisit (tidak menebak dari ketiadaan KMD).
 */
export function getRoomBathroomType(room) {
  const facilities = Array.isArray(room?.facilities) ? room.facilities : [];
  for (const item of facilities) {
    const label = getFacilityName(item);
    if (!label) continue;
    if (BATHROOM_INSIDE_RE.test(label)) return 'inside';
    if (BATHROOM_OUTSIDE_RE.test(label)) return 'outside';
  }
  return null;
}

/**
 * Menyaring daftar kamar berdasarkan parameter filter
 * (status, ac, house, bathroom, min_price, max_price, price_operator).
 */
export function filterRooms(rooms, filters = {}) {
  if (!Array.isArray(rooms)) return [];

  const {
    status,
    ac,
    house,
    bathroom,
    min_price: minPrice,
    max_price: maxPrice,
    price_operator: priceOperator = 'lte',
  } = filters;

  const minNum =
    minPrice !== '' && minPrice !== undefined && minPrice !== null ? Number(minPrice) : null;
  const maxNum =
    maxPrice !== '' && maxPrice !== undefined && maxPrice !== null ? Number(maxPrice) : null;
  const hasMinPrice = minNum !== null && Number.isFinite(minNum);
  const hasMaxPrice = maxNum !== null && Number.isFinite(maxNum);

  return rooms.filter((room) => {
    if (status && room.status !== status) return false;

    if (house && room.house !== house) return false;

    if (ac === 'true' || ac === true) {
      if (!room.has_ac) return false;
    } else if (ac === 'false' || ac === false) {
      if (room.has_ac) return false;
    }

    if (bathroom === 'inside' || bathroom === 'outside') {
      if (getRoomBathroomType(room) !== bathroom) return false;
    }

    if (hasMinPrice || hasMaxPrice) {
      const rawPrice = room.price_monthly;
      const price =
        rawPrice !== '' && rawPrice !== null && rawPrice !== undefined ? Number(rawPrice) : NaN;
      if (!Number.isFinite(price) || price < 0) return false;
      if (hasMinPrice && price < minNum) return false;
      if (hasMaxPrice) {
        if (priceOperator === 'lt' ? price >= maxNum : price > maxNum) return false;
      }
    }

    return true;
  });
}
