// Logika murni catatan perawatan kamar (/admin/perawatan) dengan data contoh dummy berlabel.
// Tanpa nama/kontak penghuni dan tanpa kolom biaya/uang.

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ROOM_CODE_RE = /^[A-Za-z0-9-]+$/;

// Pola deteksi kontak pribadi (email atau rangkaian >= 9 digit seperti nomor telepon).
const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const LONG_DIGITS_PATTERN = /\+?\d(?:[\s.-]?\d){8,}/g;

export const MAINTENANCE_DEMO_BANNER_TITLE = 'Data contoh (Simulasi)';
export const MAINTENANCE_DEMO_BANNER_TEXT =
  'SIMULASI — bukan data operasional Kost Umik Susi. Perubahan di halaman ini hanya tersimpan sementara di browser (sessionStorage) untuk keperluan contoh, tidak tampil di katalog publik, tidak dipakai chatbot, dan tidak dihitung di Ringkasan bulanan.';
export const MAINTENANCE_STORAGE_KEY = 'kost_umik_susi_maintenance_demo_v1';

export const SHARED_LOCATION = 'shared';
export const SHARED_LOCATION_LABEL = 'Area bersama';
export const ALL_FILTER_VALUE = 'semua';
export const SHARED_FILTER_VALUE = 'area-bersama';
export const MAX_MAINTENANCE_NOTE_LENGTH = 200;

export const MAINTENANCE_CATEGORY_OPTIONS = [
  { key: 'electricity', label: 'Listrik' },
  { key: 'water', label: 'Air' },
  { key: 'bathroom', label: 'Kamar mandi' },
  { key: 'furniture', label: 'Perabot' },
  { key: 'door_lock', label: 'Pintu/kunci' },
  { key: 'internet', label: 'Internet' },
  { key: 'other', label: 'Lainnya' },
];

export const MAINTENANCE_STATUS_OPTIONS = [
  { key: 'reported', label: 'Dilaporkan' },
  { key: 'in_progress', label: 'Dikerjakan' },
  { key: 'done', label: 'Selesai' },
];

export const MAINTENANCE_STATUS_FILTER_OPTIONS = [
  { value: 'semua', label: 'Semua status', statuses: null },
  { value: 'belum-selesai', label: 'Belum selesai', statuses: ['reported', 'in_progress'] },
  { value: 'dilaporkan', label: 'Dilaporkan', statuses: ['reported'] },
  { value: 'dikerjakan', label: 'Dikerjakan', statuses: ['in_progress'] },
  { value: 'selesai', label: 'Selesai', statuses: ['done'] },
];

const CATEGORY_LABEL_MAP = Object.fromEntries(
  MAINTENANCE_CATEGORY_OPTIONS.map((opt) => [opt.key, opt.label]),
);
const STATUS_LABEL_MAP = Object.fromEntries(
  MAINTENANCE_STATUS_OPTIONS.map((opt) => [opt.key, opt.label]),
);

export function todayWibDay(now = new Date()) {
  return new Date(now.getTime() + WIB_OFFSET_MS).toISOString().slice(0, 10);
}

export function isValidCalendarDate(ymd) {
  if (typeof ymd !== 'string') return false;
  const match = ISO_DATE_RE.exec(ymd.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day;
}

export function formatIndonesianDate(ymd) {
  if (!isValidCalendarDate(ymd)) return ymd || '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${ymd}T00:00:00.000Z`));
}

export function containsPrivateContact(text) {
  if (typeof text !== 'string') return false;
  return text.match(EMAIL_PATTERN) !== null || text.match(LONG_DIGITS_PATTERN) !== null;
}

export function maintenanceCategoryLabel(key) {
  return CATEGORY_LABEL_MAP[key] || 'Lainnya';
}

export function maintenanceStatusLabel(key) {
  return STATUS_LABEL_MAP[key] || 'Dilaporkan';
}

export function maintenanceLocationLabel(location) {
  return location === SHARED_LOCATION ? SHARED_LOCATION_LABEL : `Kamar ${location}`;
}

export function validateNewMaintenanceLog(values, { today = todayWibDay() } = {}) {
  const errors = {};
  const location = String(values?.location ?? '').trim();
  const category = String(values?.category ?? '').trim();
  const note = String(values?.note ?? '').trim();
  const reportedDay = String(values?.reported_day ?? '').trim();

  if (location !== SHARED_LOCATION && (!location || !ROOM_CODE_RE.test(location) || location.length > 20)) {
    errors.location = 'Pilih lokasi: kode kamar yang tercatat atau Area bersama.';
  }

  if (!Object.prototype.hasOwnProperty.call(CATEGORY_LABEL_MAP, category)) {
    errors.category = 'Pilih kategori dari daftar yang tersedia.';
  }

  if (!note) {
    errors.note = 'Keterangan wajib diisi.';
  } else if (note.length > MAX_MAINTENANCE_NOTE_LENGTH) {
    errors.note = `Keterangan paling panjang ${MAX_MAINTENANCE_NOTE_LENGTH} karakter.`;
  } else if (containsPrivateContact(note)) {
    errors.note =
      'Keterangan tidak boleh memuat nomor telepon atau alamat email. Hapus nomor atau email itu, dan jangan tulis data pribadi penghuni.';
  }

  if (!isValidCalendarDate(reportedDay)) {
    errors.reported_day = 'Isi tanggal lapor dengan tanggal yang sah (tahun-bulan-tanggal).';
  } else if (reportedDay > today) {
    errors.reported_day = 'Tanggal lapor tidak boleh lebih lambat dari hari ini.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, value: null };
  }

  return {
    valid: true,
    errors: {},
    value: {
      location,
      category,
      note,
      status: 'reported',
      reported_day: reportedDay,
      done_day: null,
      is_simulated: true,
    },
  };
}

export function validateMaintenanceStatusUpdate(
  { status, done_day: doneDay, reported_day: reportedDay },
  { today = todayWibDay() } = {},
) {
  if (!Object.prototype.hasOwnProperty.call(STATUS_LABEL_MAP, status)) {
    return { valid: false, error: 'Pilih status: Dilaporkan, Dikerjakan, atau Selesai.', done_day: null };
  }
  if (status !== 'done') {
    return { valid: true, error: '', done_day: null };
  }
  const trimmed = String(doneDay ?? '').trim();
  if (!isValidCalendarDate(trimmed)) {
    return { valid: false, error: 'Isi tanggal selesai dengan tanggal yang sah.', done_day: null };
  }
  if (trimmed > today) {
    return { valid: false, error: 'Tanggal selesai tidak boleh lebih lambat dari hari ini.', done_day: null };
  }
  if (reportedDay && trimmed < reportedDay) {
    return { valid: false, error: 'Tanggal selesai tidak boleh lebih awal dari tanggal lapor.', done_day: null };
  }
  return { valid: true, error: '', done_day: trimmed };
}

export function parseMaintenanceFilter(rawStatus, rawLocation) {
  let invalid = false;
  let status = ALL_FILTER_VALUE;

  if (rawStatus) {
    const found = MAINTENANCE_STATUS_FILTER_OPTIONS.find((opt) => opt.value === rawStatus);
    if (found) status = found.value;
    else invalid = true;
  }

  let location = ALL_FILTER_VALUE;
  if (rawLocation && rawLocation !== ALL_FILTER_VALUE) {
    if (rawLocation === SHARED_FILTER_VALUE) {
      location = SHARED_FILTER_VALUE;
    } else if (ROOM_CODE_RE.test(rawLocation) && rawLocation.length <= 20) {
      location = rawLocation.toUpperCase();
    } else {
      invalid = true;
    }
  }

  return { status, location, invalid };
}

export function filterMaintenanceLogs(logs, filter) {
  const statusOption = MAINTENANCE_STATUS_FILTER_OPTIONS.find((opt) => opt.value === filter.status);
  const allowedStatuses = statusOption ? statusOption.statuses : null;

  return (logs || [])
    .filter((log) => {
      if (allowedStatuses && !allowedStatuses.includes(log.status)) return false;
      if (filter.location === ALL_FILTER_VALUE) return true;
      if (filter.location === SHARED_FILTER_VALUE) return log.location === SHARED_LOCATION;
      return String(log.location).toUpperCase() === filter.location;
    })
    .sort((a, b) => {
      if (a.reported_day !== b.reported_day) return a.reported_day > b.reported_day ? -1 : 1;
      return String(b.id).localeCompare(String(a.id));
    });
}

export function loadMaintenanceDemoLogs(defaultLogs, storage = globalThis?.sessionStorage) {
  try {
    const raw = storage?.getItem(MAINTENANCE_STORAGE_KEY);
    if (!raw) return defaultLogs.map((item) => ({ ...item, is_simulated: true }));
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return defaultLogs.map((item) => ({ ...item, is_simulated: true }));
    return parsed.map((item) => ({ ...item, is_simulated: true }));
  } catch {
    return defaultLogs.map((item) => ({ ...item, is_simulated: true }));
  }
}

export function saveMaintenanceDemoLogs(logs, storage = globalThis?.sessionStorage) {
  try {
    storage?.setItem(
      MAINTENANCE_STORAGE_KEY,
      JSON.stringify((logs || []).map((item) => ({ ...item, is_simulated: true }))),
    );
  } catch {
    // Abaikan kegagalan storage (mis. private browsing)
  }
}

export function clearMaintenanceDemoLogs(storage = globalThis?.sessionStorage) {
  try {
    storage?.removeItem(MAINTENANCE_STORAGE_KEY);
  } catch {
    // Abaikan
  }
}
