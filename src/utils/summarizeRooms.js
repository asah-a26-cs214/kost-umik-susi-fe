// Kamar yang belum terverifikasi tidak boleh terhitung tersedia atau terisi.
export function summarizeRooms(rooms) {
  const summary = { total: 0, available: 0, occupied: 0, unconfirmed: 0, updatedAt: null };
  for (const room of rooms) {
    if (!room.is_active) continue;
    const confirmed =
      room.verification_status === 'verified' && ['available', 'occupied'].includes(room.status);
    summary.total += 1;
    summary[confirmed ? room.status : 'unconfirmed'] += 1;
    if (room.updated_at && (!summary.updatedAt || new Date(room.updated_at) > new Date(summary.updatedAt))) {
      summary.updatedAt = room.updated_at;
    }
  }
  return summary;
}

export function getUnconfirmedReasons(room) {
  if (!room || typeof room !== 'object') return [];
  const reasons = [];
  if (room.verification_status && room.verification_status !== 'verified') {
    reasons.push('Draft');
  }
  if (room.status && !['available', 'occupied'].includes(room.status)) {
    reasons.push('Status belum pasti');
  }
  return reasons;
}
