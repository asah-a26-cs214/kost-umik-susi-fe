import roomsDummy from '../data/rooms.dummy.json';
import propertyDummy from '../data/property.dummy.json';
import { normalizeRoom, filterRooms } from '../utils/normalizeRoom';
import { normalizePopularResponse } from '../utils/popularRooms';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL?.trim() || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function fetchJson(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
  if (!response.ok) {
    throw new ApiError(response.status, `HTTP ${response.status}: Gagal memuat data dari ${endpoint}`);
  }
  return response.json();
}

/**
 * Mengambil daftar kamar aktif & terverifikasi (GET /api/rooms)
 * Mendukung filter: { status, ac, min_price, max_price }
 */
export async function getRooms(filters = {}) {
  if (!API_BASE_URL) {
    const publicRooms = roomsDummy
      .filter((room) => room.is_active && room.verification_status === 'verified')
      .map(normalizeRoom);
    return filterRooms(publicRooms, filters);
  }

  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.ac === 'true' || filters.ac === 'false') params.set('ac', filters.ac);
  if (filters.min_price !== undefined && filters.min_price !== '' && filters.min_price !== null) {
    params.set('min_price', String(filters.min_price));
  }
  if (filters.max_price !== undefined && filters.max_price !== '' && filters.max_price !== null) {
    params.set('max_price', String(filters.max_price));
  }

  const queryString = params.toString();
  const endpoint = queryString ? `/api/rooms?${queryString}` : '/api/rooms';
  const result = await fetchJson(endpoint);
  const list = result.data ?? result;
  return Array.isArray(list) ? list.map(normalizeRoom).filter(Boolean) : [];
}

/**
 * Mengambil detail satu kamar berdasarkan kode (GET /api/rooms/:code)
 * Mengembalikan null untuk 404, dan melempar error untuk gangguan jaringan/server.
 */
export async function getRoomByCode(code) {
  if (!code) return null;

  if (!API_BASE_URL) {
    const found = roomsDummy.find(
      (r) =>
        r.code.toLowerCase() === code.toLowerCase() &&
        r.is_active &&
        r.verification_status === 'verified',
    );
    return normalizeRoom(found);
  }

  try {
    const result = await fetchJson(`/api/rooms/${encodeURIComponent(code)}`);
    return normalizeRoom(result.data ?? result);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

/**
 * Mengambil daftar kamar paling banyak ditanyakan (GET /api/rooms/popular) dari klik tombol WhatsApp 30 hari WIB.
 * Pada mode simulasi lokal (tanpa backend), tidak membuat data peringkat buatan.
 */
export async function getPopularRooms() {
  if (!API_BASE_URL) {
    return {
      rooms: [],
      state: 'empty',
      meta: {
        metric: 'wa_click_30d',
        source_label: 'Jumlah klik tombol WhatsApp di katalog ini',
        count_label: 'klik tombol WhatsApp',
        empty_message: 'Belum ada klik tombol WhatsApp pada periode ini.',
        period: '30 hari terakhir (WIB)',
      },
      message: 'Belum ada klik tombol WhatsApp pada periode ini.',
    };
  }
  const result = await fetchJson('/api/rooms/popular');
  const normalized = normalizePopularResponse(result);
  return {
    ...normalized,
    state: result?.state || (normalized.rooms.length > 0 ? 'ready' : 'empty'),
  };
}

/**
 * Mengambil daftar entri FAQ biaya & aturan yang sudah terverifikasi dan aktif (GET /api/faqs).
 */
export async function getPublicFaqs() {
  if (!API_BASE_URL) {
    return [];
  }
  const result = await fetchJson('/api/faqs');
  return Array.isArray(result?.data) ? result.data : [];
}

/**
 * Mengambil informasi pengaturan kost & WhatsApp (GET /api/property)
 */
export async function getPropertySettings() {
  if (!API_BASE_URL) {
    return propertyDummy;
  }
  const result = await fetchJson('/api/property');
  return result.data ?? null;
}

/**
 * Mencatat interaksi publik (room_view / wa_click) ke POST /api/events (FR-10).
 * Gagal diam-diam agar tidak mengganggu pengalaman pengguna.
 */
export function trackRoomEvent(roomCode, eventType, source = undefined) {
  if (!API_BASE_URL || !roomCode) return;

  const payload = { room_code: roomCode, event_type: eventType };
  if (source) payload.source = source;

  fetch(`${API_BASE_URL}/api/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    keepalive: true,
    body: JSON.stringify(payload),
  }).catch(() => {});
}

/**
 * Mencatat kunjungan halaman atau pemakaian saringan agregat ke POST /api/visits (nol PII).
 * Gagal diam-diam bila backend belum mendukung endpoint ini.
 */
export function trackCatalogVisit({ source = 'langsung', page = null, filters = [] } = {}) {
  if (!API_BASE_URL) return;
  if (!page && (!Array.isArray(filters) || filters.length === 0)) return;

  fetch(`${API_BASE_URL}/api/visits`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    keepalive: true,
    body: JSON.stringify({ source, page, filters }),
  }).catch(() => {});
}

async function postJson(endpoint, body, options = {}) {
  if (!API_BASE_URL) {
    throw new ApiError(503, 'VITE_API_BASE_URL belum dikonfigurasi untuk terhubung ke backend.');
  }
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    ...options,
  });
  let json;
  try {
    json = await response.json();
  } catch {
    json = null;
  }
  if (!response.ok) {
    throw new ApiError(
      response.status,
      json?.error || `HTTP ${response.status}: Permintaan ke ${endpoint} gagal.`,
    );
  }
  return json;
}

/**
 * Mengambil opsi wilayah, kampus, dan fitur model AI (GET /api/price-options).
 */
export async function getPriceOptions(options = {}) {
  if (!API_BASE_URL) {
    throw new ApiError(503, 'VITE_API_BASE_URL belum dikonfigurasi untuk terhubung ke backend.');
  }
  const result = await fetchJson('/api/price-options', options);
  return result.data ?? result;
}

/**
 * Mengirim fitur kamar & wilayah ke POST /api/predict-price untuk prediksi harga AI.
 */
export async function predictRoomPrice(payload, options = {}) {
  const result = await postJson('/api/predict-price', payload, options);
  return result.data ?? result;
}

/**
 * Mengirim pertanyaan chatbot ke POST /api/chat (gabungan Dynamic DB + Static KB RAG).
 */
export async function sendChatMessage({ message, history = [], session_id, context = null }) {
  const result = await postJson('/api/chat', {
    message,
    history,
    session_id,
    context,
  });
  return result.data ?? result;
}