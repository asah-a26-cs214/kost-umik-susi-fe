import { getFacilityName } from './normalizeRoom.js';

export function hasPrivateBathroom(room) {
  const list = Array.isArray(room?.facilities) ? room.facilities : [];
  return list.some((item) => /kamar mandi dalam|km dalam/i.test(getFacilityName(item)));
}

function validPrice(room) {
  const n = Number(room?.price_monthly);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Aturan deterministik "Kamar lain yang mirip" / "Kamar yang masih tersedia" (catalog-reach R4):
 * - Hanya aktif bila kamar yang dibuka berstatus occupied atau unconfirmed.
 * - Prioritas 1 ("similar"): tersedia, has_ac sama, kamar mandi dalam sama; urut rumah sama -> selisih harga terkecil -> kode.
 * - Prioritas 2 ("available"): bila 0 yang mirip, tampilkan hingga 3 kamar tersedia termurah -> kode.
 * - Tidak pernah tampil bersamaan; tidak memakai data pengunjung.
 */
export function pickSimilarOrAvailableRooms(currentRoom, allRooms = [], limit = 3) {
  if (!currentRoom || currentRoom.status === 'available' || !Array.isArray(allRooms)) {
    return { mode: 'none', rooms: [] };
  }

  const currentCode = String(currentRoom.code || '').toLowerCase();
  const candidates = allRooms.filter(
    (room) =>
      room &&
      room.status === 'available' &&
      String(room.code || '').toLowerCase() !== currentCode,
  );

  if (candidates.length === 0) {
    return { mode: 'none', rooms: [] };
  }

  const currentHasAc = Boolean(currentRoom.has_ac);
  const currentPrivateBath = hasPrivateBathroom(currentRoom);
  const currentPrice = validPrice(currentRoom);

  const similar = candidates
    .filter(
      (room) =>
        Boolean(room.has_ac) === currentHasAc &&
        hasPrivateBathroom(room) === currentPrivateBath,
    )
    .sort((a, b) => {
      const sameHouseA = a.house && a.house === currentRoom.house ? 0 : 1;
      const sameHouseB = b.house && b.house === currentRoom.house ? 0 : 1;
      if (sameHouseA !== sameHouseB) return sameHouseA - sameHouseB;

      const pa = validPrice(a);
      const pb = validPrice(b);
      if (pa !== null && pb !== null) {
        if (currentPrice !== null) {
          const diffA = Math.abs(pa - currentPrice);
          const diffB = Math.abs(pb - currentPrice);
          if (diffA !== diffB) return diffA - diffB;
        } else if (pa !== pb) {
          return pa - pb;
        }
      } else if (pa !== null || pb !== null) {
        return pa !== null ? -1 : 1;
      }

      return String(a.code || '').localeCompare(String(b.code || ''));
    });

  if (similar.length > 0) {
    return { mode: 'similar', rooms: similar.slice(0, limit) };
  }

  const fallbackAvailable = [...candidates].sort((a, b) => {
    const pa = validPrice(a);
    const pb = validPrice(b);
    if (pa !== null && pb !== null && pa !== pb) return pa - pb;
    if (pa !== null || pb !== null) return pa !== null ? -1 : 1;
    return String(a.code || '').localeCompare(String(b.code || ''));
  });

  return { mode: 'available', rooms: fallbackAvailable.slice(0, limit) };
}
