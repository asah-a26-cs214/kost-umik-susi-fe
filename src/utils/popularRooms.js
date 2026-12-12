import { normalizeRoom } from './normalizeRoom.js';

export const DEFAULT_UNAVAILABLE_POPULAR_MESSAGE =
  'Data acuan belum tersedia; kamar paling diminati belum bisa divalidasi.';

/**
 * Menormalkan respons GET /api/rooms/popular agar aman dipakai UI,
 * termasuk penghitungan peringkat seri (tie handling) dan metadata sumber/periode.
 */
export function normalizePopularResponse(payload) {
  if (!payload || typeof payload !== 'object') {
    return {
      rooms: [],
      meta: null,
      message: DEFAULT_UNAVAILABLE_POPULAR_MESSAGE,
    };
  }

  const rawList = Array.isArray(payload.data) ? payload.data : [];
  const normalizedList = rawList.map(normalizeRoom).filter(Boolean);

  if (normalizedList.length === 0) {
    return {
      rooms: [],
      meta: payload.meta ?? null,
      message: payload.message || DEFAULT_UNAVAILABLE_POPULAR_MESSAGE,
    };
  }

  let lastValue = null;
  let lastRank = 0;

  const rankedRooms = normalizedList.map((room, idx) => {
    const existingPop = room.popularity && typeof room.popularity === 'object' ? room.popularity : null;
    const rawValue = existingPop?.value;
    const hasNumericValue = typeof rawValue === 'number' && Number.isFinite(rawValue);

    let rank;
    if (typeof existingPop?.rank === 'number' && Number.isInteger(existingPop.rank) && existingPop.rank > 0) {
      rank = existingPop.rank;
    } else if (hasNumericValue) {
      rank = lastValue !== null && rawValue === lastValue ? lastRank : idx + 1;
    } else {
      rank = idx + 1;
    }

    if (hasNumericValue) {
      lastValue = rawValue;
      lastRank = rank;
    }

    return {
      ...room,
      popularity: {
        rank,
        metric: existingPop?.metric ?? payload.meta?.metric ?? null,
        period: existingPop?.period ?? payload.meta?.period ?? null,
        value: hasNumericValue ? rawValue : null,
        source: existingPop?.source ?? payload.meta?.source ?? null,
      },
    };
  });

  const rankCounts = new Map();
  for (const room of rankedRooms) {
    const r = room.popularity.rank;
    rankCounts.set(r, (rankCounts.get(r) || 0) + 1);
  }

  const rooms = rankedRooms.map((room) => ({
    ...room,
    popularity: {
      ...room.popularity,
      is_tied: (rankCounts.get(room.popularity.rank) || 0) > 1,
    },
  }));

  const firstPop = rooms[0]?.popularity;
  const meta = payload.meta ?? (firstPop?.source || firstPop?.period || firstPop?.metric
    ? {
        metric: firstPop.metric,
        period: firstPop.period,
        source: firstPop.source,
        tie_rule: 'Nilai seri diberi peringkat sama dan diurutkan berdasarkan kode kamar.',
      }
    : null);

  return {
    rooms,
    meta,
    message: payload.message ?? null,
  };
}
