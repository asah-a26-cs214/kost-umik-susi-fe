const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const SHORT_MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const LONG_MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function parseIsoDate(value) {
  if (typeof value !== 'string') return null;
  const match = ISO_DATE_RE.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day, iso: `${match[1]}-${match[2]}-${match[3]}` };
}

export function wibTodayIso(now = new Date()) {
  const shifted = new Date(now.getTime() + WIB_OFFSET_MS);
  return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}`;
}

export function addCalendarMonthsIso(isoDate, months) {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return null;
  const targetMonthIndex = parsed.month - 1 + months;
  const targetYear = parsed.year + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(parsed.day, lastDay);
  return `${targetYear}-${pad2(normalizedMonth + 1)}-${pad2(clampedDay)}`;
}

export function effectiveAvailableFrom(value, status, now = new Date()) {
  if (status !== 'occupied' || !value) return null;
  const parsed = parseIsoDate(String(value));
  if (!parsed) return null;
  return parsed.iso >= wibTodayIso(now) ? parsed.iso : null;
}

export function isAvailableFromOverdue(value, status, now = new Date()) {
  if (status !== 'occupied' || !value) return false;
  const parsed = parseIsoDate(String(value));
  if (!parsed) return false;
  return parsed.iso < wibTodayIso(now);
}

export function availableFromShortText(isoDate) {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return null;
  return `Tersedia mulai ${parsed.day} ${SHORT_MONTHS_ID[parsed.month - 1]} ${parsed.year}`;
}

export function availableFromLongText(isoDate) {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return null;
  return `Tersedia mulai ${parsed.day} ${LONG_MONTHS_ID[parsed.month - 1]} ${parsed.year}`;
}

export function validateAvailableFromInput(value, status, now = new Date()) {
  const raw = String(value ?? '').trim();
  if (!raw) return { ok: true, value: null };
  if (status !== 'occupied') {
    return {
      ok: false,
      error: 'Tanggal tersedia hanya boleh diisi untuk kamar berstatus terisi.',
    };
  }
  const parsed = parseIsoDate(raw);
  if (!parsed) {
    return {
      ok: false,
      error: 'Tanggal tersedia harus berupa tanggal yang sah (tahun-bulan-tanggal).',
    };
  }
  const today = wibTodayIso(now);
  const maxDate = addCalendarMonthsIso(today, 6);
  if (parsed.iso < today || parsed.iso > maxDate) {
    return {
      ok: false,
      error: `Tanggal tersedia harus antara ${today} sampai ${maxDate} (WIB).`,
    };
  }
  return { ok: true, value: parsed.iso };
}
