// Utilitas murni untuk halaman kelola kamar (/admin/kamar, /admin/kamar/baru, /admin/kamar/:code)
// mengikuti aturan tampilan & perilaku web acuan tanpa mengubah kontrak API tim.
import { filterRoomOnlyFacilities } from './sharedFacilities.js';

export const ADMIN_ROOMS_PATH = '/admin/kamar';
export const ADMIN_NEW_ROOM_PATH = '/admin/kamar/baru';

export function adminRoomEditPath(code) {
  return `${ADMIN_ROOMS_PATH}/${encodeURIComponent(String(code ?? ''))}`;
}

export function editHeadingId(section) {
  return `edit-${section}-heading`;
}

export const SEGMENT_STATUSES = ['available', 'occupied', 'unconfirmed'];

export const ROOM_STATUS_FILTER_VALUES = {
  available: 'tersedia',
  occupied: 'terisi',
  unconfirmed: 'belum',
};

export const ROOM_STATUS_LABELS_LONG = {
  available: 'Tersedia',
  occupied: 'Terisi',
  unconfirmed: 'Belum terkonfirmasi',
};

export const ROOM_LIST_CHIPS = [
  { status: null, label: 'Semua', accessibleLabel: 'Semua' },
  { status: 'available', label: 'Tersedia', accessibleLabel: 'Tersedia' },
  { status: 'occupied', label: 'Terisi', accessibleLabel: 'Terisi' },
  { status: 'unconfirmed', label: 'Belum', accessibleLabel: 'Belum terkonfirmasi' },
];

export const COMPLETENESS_REASON_META = {
  no_photo: {
    label: 'Belum ada foto',
    targetId: 'edit-photos-heading',
    actionLabel: 'Tambah foto',
  },
  no_size: {
    label: 'Ukuran belum diisi',
    targetId: 'room-size',
    actionLabel: 'Isi ukuran',
  },
  no_facilities: {
    label: 'Fasilitas belum diisi',
    targetId: 'edit-facilities-heading',
    actionLabel: 'Pilih fasilitas',
  },
  stale: {
    label: 'Belum diperbarui > 30 hari',
    targetId: 'edit-status-heading',
    actionLabel: 'Pastikan status',
  },
};

const STALE_DAYS_THRESHOLD = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export function roomListHref(status) {
  if (!status || !ROOM_STATUS_FILTER_VALUES[status]) {
    return ADMIN_ROOMS_PATH;
  }
  return `${ADMIN_ROOMS_PATH}?status=${ROOM_STATUS_FILTER_VALUES[status]}`;
}

export function parsePanelStatusFilter(searchParams) {
  const raw =
    typeof searchParams === 'string'
      ? searchParams
      : typeof searchParams?.get === 'function'
        ? searchParams.get('status')
        : searchParams?.status;

  if (typeof raw !== 'string') return null;
  for (const [status, queryValue] of Object.entries(ROOM_STATUS_FILTER_VALUES)) {
    if (raw === queryValue) return status;
  }
  return null;
}

export function isRoomFormPath(pathname) {
  if (typeof pathname !== 'string') return false;
  if (!pathname.startsWith(`${ADMIN_ROOMS_PATH}/`)) return false;
  const rest = pathname.slice(ADMIN_ROOMS_PATH.length + 1);
  return rest !== '' && !rest.includes('/');
}

export function isCatalogRoom(room) {
  return Boolean(room) && room.is_active !== false && room.verification_status === 'verified';
}

export function partitionAdminRooms(rooms = []) {
  const catalog = [];
  const drafts = [];
  const inactive = [];
  const byStatus = { available: 0, occupied: 0, unconfirmed: 0 };

  for (const room of rooms) {
    if (!room) continue;
    if (room.is_active === false) {
      inactive.push(room);
    } else if (room.verification_status !== 'verified') {
      drafts.push(room);
    } else {
      catalog.push(room);
      if (room.status === 'available') byStatus.available += 1;
      else if (room.status === 'occupied') byStatus.occupied += 1;
      else byStatus.unconfirmed += 1;
    }
  }

  return {
    catalog,
    drafts,
    inactive,
    hiddenCount: drafts.length + inactive.length,
    counts: {
      all: catalog.length,
      available: byStatus.available,
      occupied: byStatus.occupied,
      unconfirmed: byStatus.unconfirmed,
    },
  };
}

export function roomFactsText(room) {
  if (!room) return '';
  const typeText = room.room_type || 'Kamar';
  const acText = room.has_ac ? 'Ada AC' : 'Tanpa AC';
  const houseText = room.house === 'belakang' ? 'Rumah belakang' : 'Rumah depan';
  return `${typeText} · ${acText} · ${houseText}`;
}

export function formatMonthlyPriceLabel(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) return 'Harga belum diisi';
  const formatted = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
  }).format(num);
  return `Rp${formatted}/bln`;
}

export function formatWibShortDateTime(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const datePart = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(d);
  const timePart = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  })
    .format(d)
    .replace(':', '.');
  return `${datePart}, ${timePart} WIB`;
}

export function formatWibDateTime(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const datePart = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(d);
  const timePart = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  })
    .format(d)
    .replace(':', '.');
  return `${datePart}, ${timePart} WIB`;
}

/**
 * Membersihkan input harga yang mungkin ditulis memakai titik ribuan (mis. "850.000" -> "850000").
 */
export function parseMonthlyPriceInput(raw) {
  const str = String(raw ?? '').trim();
  if (!str) return '';
  if (/^\d{1,3}(\.\d{3})+$/.test(str)) {
    return str.replace(/\./g, '');
  }
  return str;
}

export function segmentKeyAction(key, index, length = SEGMENT_STATUSES.length) {
  if (length <= 0) return { kind: 'none' };
  if (key === 'ArrowRight' || key === 'ArrowDown') {
    return { kind: 'focus', index: (index + 1) % length };
  }
  if (key === 'ArrowLeft' || key === 'ArrowUp') {
    return { kind: 'focus', index: (index - 1 + length) % length };
  }
  if (key === 'Home') {
    return { kind: 'focus', index: 0 };
  }
  if (key === 'End') {
    return { kind: 'focus', index: length - 1 };
  }
  return { kind: 'none' };
}

/**
 * Menghitung kekurangan kelengkapan data satu kamar (setara backend roomCompleteness.js).
 */
export function getRoomCompleteness(room, now = new Date()) {
  if (!room) return { complete: true, reasons: [], skipped: true };
  if (room.is_active === false || room.data_source === 'simulated') {
    return { complete: true, reasons: [], skipped: true };
  }

  const reasons = [];
  const photoCount = Array.isArray(room.photos) ? room.photos.length : Number(room.photo_count ?? 0);
  if (photoCount <= 0) reasons.push('no_photo');

  const sizeNum = room.size_m2 === null || room.size_m2 === undefined ? null : Number(room.size_m2);
  if (sizeNum === null || !Number.isFinite(sizeNum) || sizeNum <= 0) {
    reasons.push('no_size');
  }

  const roomFacilities = Array.isArray(room.facilities)
    ? filterRoomOnlyFacilities(room.facilities)
    : [];
  const facCount =
    Array.isArray(room.facilities) ? roomFacilities.length : Number(room.facility_count ?? 0);
  if (facCount <= 0) reasons.push('no_facilities');

  if (room.updated_at) {
    const updatedMs = Date.parse(room.updated_at);
    if (Number.isFinite(updatedMs) && (now.getTime() - updatedMs) / DAY_MS > STALE_DAYS_THRESHOLD) {
      reasons.push('stale');
    }
  }

  return {
    complete: reasons.length === 0,
    reasons,
    skipped: false,
  };
}

export function summarizeAdminRoomCompleteness(rooms = [], now = new Date()) {
  const byId = new Map();
  const incomplete = [];

  for (const room of rooms) {
    if (!room) continue;
    const result = getRoomCompleteness(room, now);
    byId.set(room.id, result);
    if (!result.skipped && !result.complete) {
      incomplete.push({
        id: room.id,
        code: room.code,
        room_type: room.room_type,
        verification_status: room.verification_status,
        reasons: result.reasons,
      });
    }
  }

  incomplete.sort(
    (a, b) =>
      b.reasons.length - a.reasons.length || String(a.code).localeCompare(String(b.code), 'id'),
  );

  return {
    totalIncomplete: incomplete.length,
    rooms: incomplete,
    byId,
  };
}

export function catalogCountText(catalogCount) {
  return `${catalogCount} kamar di katalog.`;
}

export function emptyFilterText(status) {
  const label = ROOM_STATUS_LABELS_LONG[status] || status;
  return `Tidak ada kamar katalog berstatus ${label.toLowerCase()}.`;
}

export function showHiddenRoomsText(hiddenCount) {
  return `Tampilkan kamar nonaktif (${hiddenCount})`;
}

export function roomSourceLabel(dataSource) {
  if (dataSource === 'simulated') return 'Simulasi';
  return 'Pengelola';
}
