// Helper API admin menggunakan pola request dan cookie session yang sama dengan api/auth.js
import { createAdminApiError, createNetworkError } from '../utils/adminError';

const API_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');

let unauthorizedHandler = null;

/**
 * Daftarkan callback yang dipanggil saat respons admin mengembalikan 401 (sesi berakhir).
 */
export function setAdminUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

async function requestRaw(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = isFormData
    ? { ...(options.headers || {}) }
    : { 'Content-Type': 'application/json', ...(options.headers || {}) };

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      credentials: 'include',
      ...options,
      headers,
    });
  } catch {
    throw createNetworkError();
  }

  let json = null;
  try {
    json = await res.json();
  } catch {
    // respons kosong
  }

  if (!res.ok) {
    const err = createAdminApiError(res.status, json);
    if (res.status === 401 && unauthorizedHandler) {
      unauthorizedHandler(err);
    }
    throw err;
  }

  return json;
}

async function request(path, options = {}) {
  const json = await requestRaw(path, options);
  return json?.data ?? null;
}

// GET /api/admin/summary -> { data, unconfirmed_rooms, overdue_available_rooms, wa_clicks_30d, faq_draft_count }
export async function getAdminSummary() {
  const json = await requestRaw('/api/admin/summary');
  return {
    summary: json?.data ?? {
      total_active: 0,
      available: 0,
      occupied: 0,
      unconfirmed: 0,
      last_updated: null,
    },
    unconfirmedRooms: Array.isArray(json?.unconfirmed_rooms) ? json.unconfirmed_rooms : [],
    overdueAvailableRooms: Array.isArray(json?.overdue_available_rooms)
      ? json.overdue_available_rooms
      : [],
    waClicks30d: json?.wa_clicks_30d ?? null,
    faqDraftCount: Number(json?.faq_draft_count ?? 0),
    pendingMaintenance: json?.pending_maintenance ?? { total: 0, oldest: [] },
    incompleteRooms: json?.incomplete_rooms ?? { total_incomplete: 0, rooms: [] },
  };
}

// GET /api/admin/facilities
export async function getAdminFacilities() {
  const data = await request('/api/admin/facilities');
  return Array.isArray(data) ? data : [];
}

// GET /api/admin/rooms
export async function getAdminRooms() {
  const data = await request('/api/admin/rooms');
  return Array.isArray(data) ? data : [];
}

// POST /api/admin/rooms
export function createAdminRoom(payload) {
  return request('/api/admin/rooms', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// PUT /api/admin/rooms/:id
export function updateAdminRoom(id, payload) {
  return request(`/api/admin/rooms/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

// DELETE /api/admin/rooms/:id
export function deleteAdminRoom(id) {
  return requestRaw(`/api/admin/rooms/${id}`, {
    method: 'DELETE',
  });
}

// PATCH /api/admin/rooms/:id/status
export function updateRoomStatus(id, status, availableFrom = undefined) {
  const body = { status };
  if (availableFrom !== undefined) {
    body.available_from = availableFrom;
  }
  return request(`/api/admin/rooms/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

// PATCH /api/admin/rooms/:id/active
export function updateRoomActive(id, isActive) {
  return request(`/api/admin/rooms/${id}/active`, {
    method: 'PATCH',
    body: JSON.stringify({ is_active: Boolean(isActive) }),
  });
}

// POST /api/admin/rooms/:id/photos (multipart field "photos")
export async function uploadRoomPhotos(roomId, files) {
  const formData = new FormData();
  for (const file of files) {
    formData.append('photos', file);
  }
  const data = await request(`/api/admin/rooms/${roomId}/photos`, {
    method: 'POST',
    body: formData,
  });
  return Array.isArray(data) ? data : [];
}

// PATCH /api/admin/rooms/:id/photos/:photoId
export function updateRoomPhoto(roomId, photoId, payload) {
  return request(`/api/admin/rooms/${roomId}/photos/${photoId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

// DELETE /api/admin/rooms/:id/photos/:photoId
export function deleteRoomPhoto(roomId, photoId) {
  return request(`/api/admin/rooms/${roomId}/photos/${photoId}`, {
    method: 'DELETE',
  });
}

// GET /api/admin/property
export function getAdminProperty() {
  return request('/api/admin/property');
}

// PUT /api/admin/property
export function updateAdminProperty(payload) {
  return request('/api/admin/property', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

// --- FAQ Biaya & Aturan (/api/admin/faqs) ---

export async function getAdminFaqs() {
  const data = await request('/api/admin/faqs');
  return Array.isArray(data) ? data : [];
}

export function createAdminFaq(payload) {
  return request('/api/admin/faqs', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateAdminFaq(id, payload) {
  return request(`/api/admin/faqs/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function updateAdminFaqStatus(id, payload) {
  return request(`/api/admin/faqs/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

// GET /api/admin/owner-summary?bulan=YYYY-MM
export function getAdminOwnerSummary(bulan = '') {
  const query = bulan ? `?bulan=${encodeURIComponent(bulan)}` : '';
  return request(`/api/admin/owner-summary${query}`);
}

// GET /api/admin/indicators?rumah=&ac=&periode=
export function getAdminIndicators(filter = {}) {
  const params = new URLSearchParams();
  if (filter.rumah) params.set('rumah', filter.rumah);
  if (filter.ac) params.set('ac', filter.ac);
  if (filter.periode) params.set('periode', filter.periode);
  const qs = params.toString();
  return request(`/api/admin/indicators${qs ? `?${qs}` : ''}`);
}

// GET /api/admin/indicators/occupancy-cycles
export function getAdminOccupancyCycles() {
  return request('/api/admin/indicators/occupancy-cycles');
}

// GET /api/admin/chat-answers (maks 50 riwayat jawaban chatbot tersamar terbaru)
export async function getAdminChatAnswers() {
  const json = await requestRaw('/api/admin/chat-answers');
  return {
    answers: Array.isArray(json?.data) ? json.data : [],
    meta: json?.meta ?? null,
  };
}

// GET /api/admin/maintenance?status=&lokasi=
export async function getAdminMaintenanceLogs({ status = '', lokasi = '' } = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (lokasi) params.set('lokasi', lokasi);
  const qs = params.toString();
  const data = await request(`/api/admin/maintenance${qs ? `?${qs}` : ''}`);
  return Array.isArray(data) ? data : [];
}

// POST /api/admin/maintenance
export function createAdminMaintenanceLog(payload) {
  return request('/api/admin/maintenance', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// PATCH /api/admin/maintenance/:id/status
export function updateAdminMaintenanceStatus(id, { status, done_day = null }) {
  return request(`/api/admin/maintenance/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, done_day }),
  });
}

// GET /api/admin/indicators/export?jenis=status|harian (unduh CSV lewat fetch dengan cookie sesi)
export async function downloadAdminIndicatorsCsv(jenis) {
  let res;
  try {
    res = await fetch(
      `${API_URL}/api/admin/indicators/export?jenis=${encodeURIComponent(jenis)}`,
      { credentials: 'include' },
    );
  } catch {
    throw createNetworkError();
  }

  if (!res.ok) {
    let json = null;
    try {
      json = await res.json();
    } catch {
      // respons bukan JSON
    }
    const err = createAdminApiError(res.status, json);
    if (res.status === 401 && unauthorizedHandler) {
      unauthorizedHandler(err);
    }
    throw err;
  }

  const blob = await res.blob();
  const disposition = res.headers.get('content-disposition') || '';
  const match = /filename="([^"]+)"/i.exec(disposition);
  const fallbackName =
    jenis === 'status'
      ? 'kost-umik-susi-riwayat-status.csv'
      : 'kost-umik-susi-rekap-harian.csv';
  return { blob, filename: match?.[1] || fallbackName };
}

// GET /api/admin/indicators/export?jenis=harian -> teks CSV UTF-8 untuk tren mingguan & pembanding 30 hari
export async function getAdminDailyRecapCsvText() {
  let res;
  try {
    res = await fetch(`${API_URL}/api/admin/indicators/export?jenis=harian`, {
      credentials: 'include',
    });
  } catch {
    throw createNetworkError();
  }

  if (!res.ok) {
    let json = null;
    try {
      json = await res.json();
    } catch {
      // respons bukan JSON
    }
    const err = createAdminApiError(res.status, json);
    if (res.status === 401 && unauthorizedHandler) {
      unauthorizedHandler(err);
    }
    throw err;
  }

  return res.text();
}
