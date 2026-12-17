// Pemisahan fasilitas bersama (untuk semua penghuni di profil kost/beranda) dari fasilitas kamar.

export const SHARED_FACILITY_OPTIONS = [
  'Dapur bersama',
  'Parkir motor',
  'WiFi',
  'CCTV',
  'Kunci gerbang untuk penghuni',
  'Ruang jemur',
  'Ruang cuci',
  'Dispenser bersama',
  'Ruang tamu bersama',
  'Parkir mobil',
];

const SHARED_FACILITY_PATTERNS = [
  /^dapur(?:\s+bersama|\s+umum)?$/i,
  /^listrik(?:\s+termasuk.*)?$/i,
  /^parkir(?:\s+motor|\s+mobil|\s+sepeda)?$/i,
  /^wi-?fi(?:\s+bersama|\s+umum|\s+gratis)?$/i,
  /^internet(?:\s+bersama|\s+umum)?$/i,
  /^cctv$/i,
  /^kunci\s+gerbang(?:\s+untuk\s+penghuni)?$/i,
  /^(?:ruang\s+)?jemur(?:an)?(?:\s+bersama)?$/i,
  /^ruang\s+tamu(?:\s+bersama)?$/i,
  /^dispenser(?:\s+bersama)?$/i,
  /^ruang\s+cuci(?:\s+bersama)?$/i,
  /^tv\s+bersama$/i,
  /^kulkas\s+bersama$/i,
  /^mesin\s+cuci\s+bersama$/i,
];

function extractName(item) {
  if (typeof item === 'string') return item.trim();
  if (item && typeof item.name === 'string') return item.name.trim();
  return '';
}

export function isSharedFacilityName(name) {
  const clean = String(name || '').trim();
  if (!clean) return false;
  return SHARED_FACILITY_PATTERNS.some((pattern) => pattern.test(clean));
}

export function isSharedFacility(facility) {
  if (!facility) return false;
  if (typeof facility === 'object' && facility.scope === 'shared') return true;
  return isSharedFacilityName(extractName(facility));
}

export function filterRoomOnlyFacilities(facilities = []) {
  if (!Array.isArray(facilities)) return [];
  return facilities.filter((item) => item && !isSharedFacility(item));
}

/**
 * Normalisasi daftar fasilitas bersama dari form Profil Kost (trim, unik tanpa peka kapitalisasi, maks 30 item).
 */
export function normalizeSharedFacilityList(items = []) {
  if (!Array.isArray(items)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of items) {
    const label = String(raw ?? '').trim().replace(/\s+/g, ' ');
    if (!label) continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(label);
    if (out.length >= 30) break;
  }
  return out;
}

/**
 * Daftar fasilitas untuk semua penghuni yang ditampilkan sekali di beranda.
 * Menyertakan "Listrik termasuk harga kamar" bila electricity_included === 'termasuk' dan belum tertulis.
 */
export function buildPublicSharedFacilities(property = null) {
  const list = normalizeSharedFacilityList(property?.shared_facilities || []);
  if (
    property?.electricity_included === 'termasuk' &&
    !list.some((item) => /listrik/i.test(item))
  ) {
    list.push('Listrik termasuk harga kamar');
  }
  return list;
}
