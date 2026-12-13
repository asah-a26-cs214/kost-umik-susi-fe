import roomsDummy from '../data/rooms.dummy.json';
import propertyDummy from '../data/property.dummy.json';
import { normalizeRoom, filterRooms } from '../utils/normalizeRoom';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL?.trim() || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function fetchJson(endpoint) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`);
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
 * Mengambil daftar kamar paling banyak diminati/ditanyakan (GET /api/rooms/popular).
 * Mengembalikan array kosong jika data acuan belum tersedia di backend.
 */
export async function getPopularRooms() {
  if (!API_BASE_URL) {
    return { data: [], message: 'Data acuan belum tersedia pada mode simulasi.' };
  }
  try {
    const result = await fetchJson('/api/rooms/popular');
    const list = Array.isArray(result.data) ? result.data.map(normalizeRoom).filter(Boolean) : [];
    return { data: list, message: result.message ?? null };
  } catch {
    return { data: [], message: null };
  }
}

/**
 * Mengirim pertanyaan ke asisten chatbot (POST /api/chat).
 */
export async function sendChatMessage(message) {
  const trimmed = String(message || '').trim();
  if (!trimmed) {
    throw new ApiError(400, 'Pertanyaan tidak boleh kosong.');
  }

  if (!API_BASE_URL) {
    const phone = (propertyDummy?.whatsapp_number || '').replace(/[^0-9]/g, '');
    return {
      answer:
        'Asisten chatbot membutuhkan koneksi ke backend aktif. Silakan hubungi pengelola lewat WhatsApp untuk info ketersediaan terbaru.',
      fallback: true,
      whatsapp_url: phone ? `https://wa.me/${phone}` : null,
    };
  }

  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: trimmed }),
  });

  if (!response.ok) {
    throw new ApiError(response.status, 'Gagal menghubungi asisten chatbot. Silakan coba lagi.');
  }

  const result = await response.json();
  return (
    result.data ?? {
      answer: 'Maaf, asisten sedang tidak tersedia. Silakan hubungi pengelola lewat WhatsApp.',
      fallback: true,
      whatsapp_url: null,
    }
  );
}

/**
 * Mencatat interaksi publik (room_view / wa_click) ke POST /api/events (FR-10).
 * Gagal diam-diam agar tidak mengganggu pengalaman pengguna.
 */
export function trackRoomEvent(roomCode, eventType) {
  if (!API_BASE_URL || !roomCode) return;

  fetch(`${API_BASE_URL}/api/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    keepalive: true,
    body: JSON.stringify({ room_code: roomCode, event_type: eventType }),
  }).catch(() => {});
}