// Pencarian kamar dengan kalimat berbasis aturan regex deterministik (tanpa ML/AI).
// Ditulis ulang dari logika text_normalization.py, room_query.py, dan catalog_search.py
// serta skema validasi catalog-search.ts & private-contact.ts.

import { formatRupiahCompact } from './roomStatus.js';

export const MAX_QUERY_CHARS = 200;
export const MAX_CATALOG_BUDGET = 99_999_999;
export const EXAMPLE_QUERY = 'AC, kamar mandi dalam';

export const INVALID_QUERY =
  'Tulis kebutuhan kamar dalam 1–200 karakter tanpa email atau nomor kontak.';
export const SEARCH_UNCLEAR =
  'Perjelas pilihan AC, kamar mandi, ketersediaan atau satu batas harga. Saringan sebelumnya tetap berlaku.';

export const EMPTY_CATALOG_FILTERS = Object.freeze({
  ac: '',
  house: '',
  bathroom: '',
  max_price: '',
  price_operator: 'lte',
  onlyAvailable: false,
});

// --- Privasi: pola kontak pribadi (email atau deretan >= 9 digit nomor kontak) ---
export const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
export const LONG_DIGITS_PATTERN = /\+?\d(?:[\s.-]?\d){8,}/;

export function containsPrivateContact(text) {
  if (typeof text !== 'string') return false;
  return EMAIL_PATTERN.test(text) || LONG_DIGITS_PATTERN.test(text);
}

export function validateCatalogQuery(rawText) {
  if (typeof rawText !== 'string') {
    return { ok: false, error: INVALID_QUERY };
  }
  const trimmed = rawText.trim();
  const codePointLength = Array.from(trimmed).length;
  if (codePointLength < 1 || codePointLength > MAX_QUERY_CHARS || containsPrivateContact(trimmed)) {
    return { ok: false, error: INVALID_QUERY };
  }
  return { ok: true, query: trimmed };
}

// --- Normalisasi teks (setara text_normalization.py) ---
const NON_WORD_OR_UNDERSCORE_RE = /[^\p{L}\p{N}\s]|_/gu;
const WHITESPACE_RUN_RE = /\s+/g;

export function normalizeQuestionText(text) {
  if (typeof text !== 'string') return '';
  const nfc = text.normalize('NFC');
  const folded = nfc.toLowerCase();
  const spaced = folded.replace(NON_WORD_OR_UNDERSCORE_RE, ' ');
  return spaced.replace(WHITESPACE_RUN_RE, ' ').trim();
}

// --- Aturan AC (setara room_query.py) ---
const NEGATIONS = new Set([
  'tidak',
  'tdk',
  'gak',
  'ga',
  'gk',
  'nggak',
  'ngga',
  'nggk',
  'enggak',
  'engga',
  'bukan',
  'tanpa',
  'non',
  'no',
  'belum',
  'blm',
  'tak',
  'ndak',
]);

const AC_BRIDGES = new Set([
  'ada',
  'pake',
  'pakai',
  'pakek',
  'pk',
  'ber',
  'yang',
  'yg',
  'dengan',
  'dikasih',
]);

const AC_TOKENS = new Set(['ac', 'acnya']);

function parseAirConditioning(tokens) {
  let negated = false;
  let plain = false;
  for (let i = 0; i < tokens.length; i += 1) {
    if (!AC_TOKENS.has(tokens[i])) continue;
    const prev = i >= 1 ? tokens[i - 1] : '';
    const prev2 = i >= 2 ? tokens[i - 2] : '';
    if (NEGATIONS.has(prev) || (AC_BRIDGES.has(prev) && NEGATIONS.has(prev2))) {
      negated = true;
    } else {
      plain = true;
    }
  }
  if (negated && plain) return null;
  if (negated) return false;
  if (plain) return true;
  return null;
}

// --- Aturan kamar mandi, ketersediaan, topik luar, dan ambiguitas ---
const BATH_INSIDE_TEST_RE = /\b(?:kamar\s+mandi|km|toilet)\s+(?:di\s+)?(?:dalam|dalem)\b|\bkmd\b/;
const BATH_INSIDE_GLOBAL_RE = /\b(?:kamar\s+mandi|km|toilet)\s+(?:di\s+)?(?:dalam|dalem)\b|\bkmd\b/g;

const BATH_OUTSIDE_TEST_RE =
  /\b(?:kamar\s+mandi|km|toilet)\s+(?:di\s+)?luar\b|\bkamar\s+mandi\s+(?:bersama|umum)\b/;
const BATH_OUTSIDE_GLOBAL_RE =
  /\b(?:kamar\s+mandi|km|toilet)\s+(?:di\s+)?luar\b|\bkamar\s+mandi\s+(?:bersama|umum)\b/g;

const AVAILABILITY_TEST_RE =
  /\b(?:masih\s+ada|masih\s+kosong|kosong|tersedia|available|ready|sisa|bisa\s+(?:ditempati|disewa))\b/;
const AVAILABILITY_GLOBAL_RE =
  /\b(?:masih\s+ada|masih\s+kosong|kosong|tersedia|available|ready|sisa|bisa\s+(?:ditempati|disewa))\b/g;

const UNSUPPORTED_RE =
  /\b(?:depan|belakang|bangunan|gedung|lantai|perabot\w*|furnish\w*|furnitur\w*|isian|kosongan)\b/;

const OTHER_LODGING_RE =
  /\b(?:penginapan|hotel|homestay|hostel|apartemen|apartmen|kontrakan|guest\s?house|(?:kost|kos|kosan|kostan|tempat)\s+lain\w*|selain\s+(?:tempat|kost|kos|di\s+sini|disini|sini))\b/;

const ASKS_OCCUPIED_RE =
  /\b(?:terisi|penuh|sudah\s+disewa|udah\s+disewa|dihuni|penghuni\w*|penyewa\w*)\b/;

const OTHER_TOPIC_RE =
  /\b(?:listrik|tok[e]n|pulsa|tagihan|tamu|jam\s+malam|rokok|merokok|hewan|kucing|anjing|peliharaan|survei|survey|sekamar|berdua|bertiga|teman|temen|deposit|dp|jaminan|uang\s+muka|nego|negosiasi|diskon|cuci|laundry|jemur|parkir|wifi|wi\s+fi|internet|galon|cctv|kunci|gerbang|aturan)\b/;

const ROOM_NOUN_RE = /\b(?:kamar|kamarnya|kmr|kost|kostnya|kos|kosnya|kosan|kostan|unit)\b/;

const FILLERS = new Set(
  (
    'cari carikan butuh perlu mau ingin nyari pengen pengin tolong saya aku dong kak ya deh ' +
    'kamar kamarnya kmr kost kos kosan kostan unit yang yg dengan dan ada masih untuk itu ini ' +
    'harga harganya sewa sewanya bulanan per bulan sebulan berapa apakah bisa minta ' +
    'aja saja pilihan pilih pakai pake pakek pk ber dilengkapi punya di'
  ).split(' '),
);

const PREFIX_TEST_RE =
  /\b(?:budget|budjet|bujet|budged|maks|maksimal|max|maximal|maksimum|di ?bawah|kurang dari|paling mahal|sampai|sampe|hingga|cuma|cuman|under)\b/;
const PREFIX_GLOBAL_RE =
  /\b(?:budget|budjet|bujet|budged|maks|maksimal|max|maximal|maksimum|di ?bawah|kurang dari|paling mahal|sampai|sampe|hingga|cuma|cuman|under)\b/g;

const AMBIGUOUS_RE =
  /\b(?:atau|ataupun|bebas|sekitar|kira|antara|minimal|lebih dari|di ?atas|murah|terjangkau|termurah|termahal|bagus|mungkin|kecuali|selain|bisa jadi|boleh|terserah|mahalan)\b/;

const SYMBOL_OPERATOR_RE = /[<>/=\u2212]|-\s*\d/;

// --- Aturan nominal harga (setara _MONEY & _budget di room_query.py) ---
const MONEY_GLOBAL_RE =
  /(?<![\w.,])(?<rp>rp\.?\s*)?(?<number>\d+(?:[.,]\d+)*)\s*(?<unit>k|rb|ribu|jt|juta)?(?![\w])/g;

const UPPER_WORDS_RE =
  /(?:budget|budjet|bujet|budged|maks|maksimal|max|maximal|maksimum|di\s?bawah|kurang\s+dari|paling\s+mahal|sampai|sampe|hingga|cuma|cuman|under)\s*$/;
const LOWER_WORDS_RE = /(?:di\s?atas|lebih\s+dari|minimal|min|mulai)\s*$/;
const EXCLUSIVE_UPPER_RE = /\b(?:di\s?bawah|kurang\s+dari|under)\s*$/;
const THOUSANDS_RE = /^\d{1,3}(?:[.,]\d{3})+$/;
const SIMPLE_DECIMAL_RE = /^\d+(?:[.,]\d+)?$/;
const DIGITS_ONLY_RE = /^\d+$/;

function parseAmount(number, unit, { afterLimitWord, hasRp }) {
  if (unit === 'k' || unit === 'rb' || unit === 'ribu' || unit === 'jt' || unit === 'juta') {
    if (number.length > 15 || !SIMPLE_DECIMAL_RE.test(number)) {
      return null;
    }
    if (THOUSANDS_RE.test(number) && (unit === 'k' || unit === 'rb' || unit === 'ribu')) {
      return null;
    }
    const value = Number.parseFloat(number.replace(',', '.'));
    if (!Number.isFinite(value)) return null;
    const multiplier = unit === 'k' || unit === 'rb' || unit === 'ribu' ? 1_000 : 1_000_000;
    return Math.round(value * multiplier);
  }
  if (THOUSANDS_RE.test(number)) {
    const parsed = Number.parseInt(number.replace(/[.,]/g, ''), 10);
    return Number.isSafeInteger(parsed) ? parsed : null;
  }
  if (!DIGITS_ONLY_RE.test(number)) {
    return null;
  }
  const value = Number.parseInt(number, 10);
  if (!Number.isSafeInteger(value)) return null;
  if (value >= 10_000) {
    return value;
  }
  if ((afterLimitWord || hasRp) && value >= 100 && value <= 9_999) {
    return value * 1_000;
  }
  return null;
}

function extractBudget(rawLower) {
  let upper = null;
  let lower = null;
  let exclusive = false;

  for (const match of rawLower.matchAll(MONEY_GLOBAL_RE)) {
    const before = rawLower.slice(0, match.index);
    const isUpper = UPPER_WORDS_RE.test(before);
    const isLower = LOWER_WORDS_RE.test(before);
    const amount = parseAmount(match.groups.number, match.groups.unit, {
      afterLimitWord: isUpper || isLower,
      hasRp: Boolean(match.groups.rp),
    });
    if (amount === null) continue;
    if (isLower && !isUpper) {
      lower = lower === null ? amount : Math.max(lower, amount);
    } else {
      const strict = EXCLUSIVE_UPPER_RE.test(before);
      if (upper === null || amount < upper) {
        upper = amount;
        exclusive = strict;
      } else if (amount === upper) {
        exclusive = exclusive || strict;
      }
    }
  }

  return { upper, lower, exclusive };
}

function emptyCriteria(status) {
  return {
    status,
    ac: null,
    bathroom: null,
    price_limit: null,
    operator: null,
    available_only: false,
  };
}

/**
 * Menerjemahkan kalimat kebutuhan kamar menjadi kriteria katalog terstruktur.
 * Mengembalikan status 'ambiguous' atau 'out_of_scope' bila ada syarat tidak jelas,
 * bertentangan, atau di luar cakupan — tidak pernah menebak atau melonggarkan diam-diam.
 */
export function parseCatalogSearch(text) {
  const raw = String(text ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .join(' ');

  const normalized = normalizeQuestionText(raw);

  if (
    OTHER_TOPIC_RE.test(normalized) ||
    OTHER_LODGING_RE.test(normalized) ||
    ASKS_OCCUPIED_RE.test(normalized) ||
    UNSUPPORTED_RE.test(normalized)
  ) {
    return emptyCriteria('out_of_scope');
  }

  if (AMBIGUOUS_RE.test(normalized) || SYMBOL_OPERATOR_RE.test(raw.replaceAll('/bulan', ''))) {
    return emptyCriteria('ambiguous');
  }

  const amounts = [...raw.matchAll(MONEY_GLOBAL_RE)];
  const { upper: ceiling, lower: floor, exclusive: strict } = extractBudget(raw);

  if (
    floor !== null ||
    amounts.length > 1 ||
    (amounts.length > 0 && (ceiling === null || ceiling < 1 || ceiling > MAX_CATALOG_BUDGET))
  ) {
    return emptyCriteria('ambiguous');
  }

  let withoutMoney = raw;
  if (amounts.length > 0) {
    const match = amounts[0];
    let prefix = raw.slice(0, match.index).trimEnd();
    const limits = [...prefix.matchAll(PREFIX_GLOBAL_RE)];
    if (limits.length > 0) {
      const lastLimit = limits[limits.length - 1];
      if (lastLimit.index + lastLimit[0].length !== prefix.length) {
        return emptyCriteria('ambiguous');
      }
      if (
        limits.length > 1 &&
        !(limits.length === 2 && (limits[0][0] === 'budget' || limits[0][0] === 'bujet'))
      ) {
        return emptyCriteria('ambiguous');
      }
      prefix = prefix.replace(PREFIX_GLOBAL_RE, ' ');
    }
    withoutMoney = `${prefix} ${raw.slice(match.index + match[0].length)}`;
  }

  let remaining = normalizeQuestionText(withoutMoney);
  if (PREFIX_TEST_RE.test(remaining) || /\d/.test(remaining)) {
    return emptyCriteria('ambiguous');
  }

  remaining = remaining.replace(/\bnonac\b/g, 'non ac').replace(/\bberac\b/g, 'ber ac');
  const tokens = remaining ? remaining.split(' ') : [];
  const ac = parseAirConditioning(tokens);
  if (ac === null && tokens.some((token) => AC_TOKENS.has(token))) {
    return emptyCriteria('ambiguous');
  }

  const negatives = tokens.filter((word) => NEGATIONS.has(word));
  if (negatives.length > 0 && (ac !== false || negatives.length !== 1)) {
    return emptyCriteria('ambiguous');
  }

  const inside = BATH_INSIDE_TEST_RE.test(remaining);
  const outside = BATH_OUTSIDE_TEST_RE.test(remaining);
  if (inside && outside) {
    return emptyCriteria('ambiguous');
  }
  const bathroom = inside ? 'inside' : outside ? 'outside' : null;

  let rest = remaining
    .replace(BATH_INSIDE_GLOBAL_RE, ' ')
    .replace(BATH_OUTSIDE_GLOBAL_RE, ' ');

  // "Tidak ada AC" menyatakan syarat AC, bukan ketersediaan kamar.
  if (ac === false) {
    rest = rest.replace(/\bada (?:ac|acnya)\b/g, 'ac');
  }

  const available = AVAILABILITY_TEST_RE.test(rest);
  const stripped = rest.replace(AVAILABILITY_GLOBAL_RE, ' ').trim();
  const words = stripped ? stripped.split(/\s+/) : [];
  const hasUnsupportedWord = words.some(
    (word) => !FILLERS.has(word) && !AC_TOKENS.has(word) && !NEGATIONS.has(word),
  );
  if (hasUnsupportedWord) {
    return emptyCriteria('out_of_scope');
  }

  if (ac === null && bathroom === null && ceiling === null && !available) {
    return emptyCriteria(ROOM_NOUN_RE.test(normalized) ? 'ambiguous' : 'out_of_scope');
  }

  return {
    status: 'parsed',
    ac,
    bathroom,
    price_limit: ceiling,
    operator: ceiling !== null ? (strict ? 'lt' : 'lte') : null,
    available_only: available,
  };
}

export function isValidCatalogCriteria(criteria) {
  if (!criteria || typeof criteria !== 'object') return false;
  if (!['parsed', 'ambiguous', 'out_of_scope'].includes(criteria.status)) return false;
  if (criteria.ac !== null && typeof criteria.ac !== 'boolean') return false;
  if (criteria.bathroom !== null && criteria.bathroom !== 'inside' && criteria.bathroom !== 'outside') {
    return false;
  }
  if (
    criteria.price_limit !== null &&
    (!Number.isSafeInteger(criteria.price_limit) ||
      criteria.price_limit < 1 ||
      criteria.price_limit > MAX_CATALOG_BUDGET)
  ) {
    return false;
  }
  if (criteria.operator !== null && criteria.operator !== 'lt' && criteria.operator !== 'lte') {
    return false;
  }
  if (typeof criteria.available_only !== 'boolean') return false;
  if ((criteria.price_limit === null) !== (criteria.operator === null)) return false;

  const hasConstraint =
    criteria.ac !== null ||
    criteria.bathroom !== null ||
    criteria.price_limit !== null ||
    criteria.available_only;

  return (criteria.status === 'parsed') === hasConstraint;
}

export function criteriaToCatalogFilters(criteria) {
  if (!isValidCatalogCriteria(criteria) || criteria.status !== 'parsed') {
    return null;
  }
  return {
    ac: criteria.ac === true ? 'true' : criteria.ac === false ? 'false' : '',
    house: '',
    bathroom: criteria.bathroom ?? '',
    max_price: criteria.price_limit !== null ? String(criteria.price_limit) : '',
    price_operator: criteria.operator ?? 'lte',
    onlyAvailable: Boolean(criteria.available_only),
  };
}

// --- Sinkronisasi parameter URL terstruktur (tanpa teks bebas) ---
const VALID_PRICE_PARAM_RE = /^[1-9]\d{0,7}$/;

export function parseCatalogFilterParams(searchParams) {
  const get = (key) => {
    if (!searchParams) return null;
    if (typeof searchParams.get === 'function') return searchParams.get(key);
    const val = searchParams[key];
    return typeof val === 'string' ? val : null;
  };

  const acRaw = get('ac');
  const houseRaw = get('rumah');
  const bathRaw = get('kmd');
  const availableRaw = get('tersedia');
  const priceRaw = get('harga');
  const opRaw = get('batas');

  const ac = acRaw === 'ya' ? 'true' : acRaw === 'tidak' ? 'false' : '';
  const house = houseRaw === 'depan' || houseRaw === 'belakang' ? houseRaw : '';
  const bathroom = bathRaw === '1' ? 'inside' : bathRaw === 'luar' ? 'outside' : '';
  const onlyAvailable = availableRaw === '1';

  let maxPrice = '';
  let priceOperator = 'lte';
  if (
    typeof priceRaw === 'string' &&
    VALID_PRICE_PARAM_RE.test(priceRaw) &&
    Number(priceRaw) <= MAX_CATALOG_BUDGET &&
    (opRaw === 'lt' || opRaw === 'lte')
  ) {
    maxPrice = priceRaw;
    priceOperator = opRaw;
  }

  return {
    ac,
    house,
    bathroom,
    max_price: maxPrice,
    price_operator: priceOperator,
    onlyAvailable,
  };
}

export function buildCatalogFilterSearchParams(filters = {}, currentSearchParams = null) {
  const next = new URLSearchParams();
  const sourceParam =
    currentSearchParams && typeof currentSearchParams.get === 'function'
      ? currentSearchParams.get('dari')
      : null;
  if (sourceParam) {
    next.set('dari', sourceParam);
  }

  if (filters.ac === 'true') next.set('ac', 'ya');
  else if (filters.ac === 'false') next.set('ac', 'tidak');

  if (filters.house === 'depan' || filters.house === 'belakang') {
    next.set('rumah', filters.house);
  }

  if (filters.bathroom === 'inside') next.set('kmd', '1');
  else if (filters.bathroom === 'outside') next.set('kmd', 'luar');

  if (filters.onlyAvailable) next.set('tersedia', '1');

  const priceStr = String(filters.max_price ?? '').trim();
  const op = filters.price_operator === 'lt' ? 'lt' : 'lte';
  if (VALID_PRICE_PARAM_RE.test(priceStr) && Number(priceStr) <= MAX_CATALOG_BUDGET) {
    next.set('harga', priceStr);
    next.set('batas', op);
  }

  return next;
}

export function hasActiveCatalogFilter(filters = {}) {
  return Boolean(
    filters.ac ||
      filters.house ||
      filters.bathroom ||
      filters.max_price ||
      filters.onlyAvailable,
  );
}

export function buildActiveFilterChips(filters = {}) {
  const chips = [];
  if (filters.ac === 'true') chips.push({ key: 'ac', label: 'AC' });
  else if (filters.ac === 'false') chips.push({ key: 'ac', label: 'Non-AC' });

  if (filters.house === 'depan') chips.push({ key: 'house', label: 'Rumah depan' });
  else if (filters.house === 'belakang') chips.push({ key: 'house', label: 'Rumah belakang' });

  if (filters.bathroom === 'inside') chips.push({ key: 'bathroom', label: 'Kamar mandi dalam' });
  else if (filters.bathroom === 'outside') chips.push({ key: 'bathroom', label: 'Kamar mandi luar' });

  if (filters.onlyAvailable) {
    chips.push({ key: 'onlyAvailable', label: 'Tersedia' });
  }

  if (filters.max_price) {
    const prefix = filters.price_operator === 'lt' ? 'Di bawah' : 'Maksimal';
    chips.push({
      key: 'max_price',
      label: `${prefix} ${formatRupiahCompact(filters.max_price)}/bulan`,
    });
  }

  return chips;
}
