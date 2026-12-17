// Utilitas murni untuk beranda panel pengelola (/admin), menyelaraskan struktur dan
// aturan tampilan web acuan sambil mempertahankan seluruh fitur repo tim.
import {
  ADMIN_ROOMS_PATH,
  COMPLETENESS_REASON_META,
  adminRoomEditPath,
  isCatalogRoom,
  partitionAdminRooms,
} from './adminRooms.js';

export const DASHBOARD_TITLE = 'Ringkasan kamar';
export const DASHBOARD_GREETING = 'Halo, Pengelola';
export const COUNTS_CAPTION = 'Kamar yang tampil di katalog.';
export const TOTAL_LABEL = 'kamar di katalog';
export const TOTAL_NOTE =
  'Kamar aktif yang sudah terverifikasi. Draf dan kamar tidak aktif tidak dihitung.';
export const STATUS_TIME_LABEL = 'Status terakhir diperbarui';
export const NO_STATUS_TIME_TEXT = 'Belum ada pembaruan status.';
export const COMPUTED_TIME_LABEL = 'Angka dihitung';
export const NO_CATALOG_ROOMS_TEXT = 'Belum ada kamar di katalog.';
export const ADD_ROOM_TEXT = 'Tambah kamar';

export const WHATSAPP_CLICKS_TITLE = 'Klik WhatsApp';
export const WHATSAPP_CLICKS_NOTE =
  'Klik dari sesi pengelola tidak dihitung. Ini bukan jumlah penyewa.';
export const WHATSAPP_CLICKS_FAILED_TEXT = 'Jumlah klik WhatsApp belum bisa dimuat.';
export const WHATSAPP_CLICKS_DETAILS_LABEL = 'Keterangan';

export const ATTENTION_TITLE = 'Perlu perhatian';
export const ATTENTION_NONE_TEXT = 'Tidak ada yang perlu diperhatikan.';
export const ATTENTION_DETAILS_LABEL = 'Lihat rincian';
export const DRAFT_BADGE_LABEL = 'draf';
export const SIMULATED_BADGE_LABEL = 'Simulasi';
export const DRAFT_COMPLETE_TEXT = 'Belum tampil di katalog sampai diverifikasi.';

export const MOST_ASKED_PANEL_TITLE = 'Paling banyak ditanyakan';
export const MOST_ASKED_PANEL_NOTE =
  'Klik dari sesi pengelola tidak dihitung. Jumlah klik, bukan jumlah penyewa.';
export const MOST_ASKED_PANEL_FAILED_TEXT = 'Kamar paling banyak ditanyakan belum bisa dimuat.';
export const MOST_ASKED_EMPTY_TEXT = 'Belum ada klik tombol WhatsApp pada periode ini.';

export const RECENT_ROOMS_TITLE = 'Kamar';
export const RECENT_ROOMS_ALL_TEXT = 'Lihat semua';

const ATTENTION_NOTES = {
  'expired-date': 'Perbarui status atau tanggal tersedia.',
  maintenance: 'Buka catatan perawatan yang belum selesai.',
  'rooms-to-finish': 'Lengkapi datanya, lalu verifikasi kamar draf.',
  'faq-draft': 'Belum tampil di halaman biaya & aturan.',
  'official-date': 'Isi di profil kost untuk indikator.',
  share: 'Bagikan ke grup kampus atau cetak poster.',
  simulated: 'Data uji coba, bukan data usaha.',
};

const ATTENTION_FAILED_NOTE = 'Muat ulang halaman ini sebentar lagi.';

export function formatWibDate(isoOrYmd) {
  if (!isoOrYmd) return null;
  const raw = String(isoOrYmd).trim();
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T12:00:00+07:00` : raw;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date);
}

export function formatWibShortDate(isoOrYmd) {
  if (!isoOrYmd) return null;
  const raw = String(isoOrYmd).trim();
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T12:00:00+07:00` : raw;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date);
}

export function draftCountText(draftCount) {
  if (!draftCount || draftCount <= 0) return 'Tidak ada draf.';
  return `${draftCount} kamar draf belum tampil di katalog.`;
}

export function normalizeDashboardWaClicks(waClicks30d) {
  if (!waClicks30d || typeof waClicks30d !== 'object') return null;
  const rawTotal = waClicks30d.total ?? waClicks30d.total_clicks;
  const total = Number(rawTotal);
  if (!Number.isFinite(total)) return null;

  const days = Number(waClicks30d.period_days ?? 30) || 30;
  const start = waClicks30d.period_start || null;
  const end = waClicks30d.period_end || null;
  const periodLabel = waClicks30d.period || waClicks30d.period_label || null;

  let rangeText = '';
  if (start && end) {
    const startFmt = formatWibShortDate(start);
    const endFmt = formatWibShortDate(end);
    rangeText = startFmt && endFmt ? `${startFmt}–${endFmt}` : `${start}–${end}`;
  } else if (periodLabel) {
    rangeText = periodLabel;
  }

  return {
    total,
    days,
    shortPeriod: `${days} hari terakhir`,
    longPeriod: rangeText
      ? `klik tombol WhatsApp di katalog, ${days} hari terakhir (${rangeText})`
      : `klik tombol WhatsApp di katalog, ${days} hari terakhir`,
  };
}

export function normalizeDashboardMostAsked(popularRooms, popularMeta, { isDemo = false } = {}) {
  const list = Array.isArray(popularRooms) ? popularRooms : [];
  const rooms = list
    .map((room) => {
      const clicks = Number(room?.popularity?.wa_clicks_30d ?? room?.popularity?.value ?? 0);
      return {
        code: String(room?.code ?? '').trim(),
        whatsappClicks: Number.isFinite(clicks) && clicks > 0 ? clicks : 0,
        isSimulated: Boolean(isDemo || room?.data_source === 'simulated'),
      };
    })
    .filter((item) => item.code && item.whatsappClicks > 0)
    .slice(0, 3);

  const sourceLabel =
    popularMeta?.source_label ||
    popularMeta?.source ||
    'Jumlah klik tombol WhatsApp di katalog ini';
  const periodText = popularMeta?.period || popularMeta?.period_label || '30 hari terakhir (WIB)';
  const emptyMessage = popularMeta?.empty_message || MOST_ASKED_EMPTY_TEXT;

  return {
    state: rooms.length > 0 ? 'ready' : 'empty',
    rooms,
    sourceLabel,
    periodText,
    emptyMessage,
  };
}

export function selectRecentCatalogRooms(rooms = [], limit = 6) {
  const catalog = (Array.isArray(rooms) ? rooms : []).filter((room) => isCatalogRoom(room));
  return [...catalog]
    .sort((a, b) => {
      const ta = a?.updated_at ? Date.parse(a.updated_at) : 0;
      const tb = b?.updated_at ? Date.parse(b.updated_at) : 0;
      return tb - ta || String(a?.code ?? '').localeCompare(String(b?.code ?? ''), 'id');
    })
    .slice(0, limit);
}

export function computeDashboardCounts(rooms = [], summary = null) {
  if (Array.isArray(rooms) && rooms.length > 0) {
    const partitioned = partitionAdminRooms(rooms);
    const simulatedActive = rooms.filter(
      (r) => r && r.is_active !== false && r.data_source === 'simulated',
    ).length;
    return {
      catalog: partitioned.counts,
      draftsCount: partitioned.drafts.length,
      inactiveCount: partitioned.inactive.length,
      simulatedCount: simulatedActive,
      drafts: partitioned.drafts,
    };
  }

  const available = Number(summary?.available ?? 0);
  const occupied = Number(summary?.occupied ?? 0);
  const unconfirmed = Number(summary?.unconfirmed ?? 0);
  return {
    catalog: {
      all: available + occupied + unconfirmed,
      available,
      occupied,
      unconfirmed,
    },
    draftsCount: 0,
    inactiveCount: 0,
    simulatedCount: 0,
    drafts: [],
  };
}

function completenessReasonsText(reasons = []) {
  return (reasons || [])
    .map((reason) => COMPLETENESS_REASON_META[reason]?.label || reason)
    .filter(Boolean)
    .join(', ');
}

/**
 * Menyusun daftar butir kartu "Perlu perhatian" dalam urutan prioritas tetap web acuan,
 * mempertahankan seluruh sumber data repo tim (tanggal tersedia lewat, perawatan terbuka,
 * kelengkapan data + draf kamar, FAQ draf, profil kost/tanggal resmi, kamar siap dibagikan,
 * dan data simulasi).
 */
export function buildDashboardAttentionItems({
  counts,
  overdueAvailableRooms = [],
  pendingMaintenance = { total: 0, oldest: [] },
  incompleteRooms = { total_incomplete: 0, rooms: [] },
  faqDraftCount = 0,
  property = null,
  isDemo = false,
  errors = {},
}) {
  const items = [];

  // (1) Tanggal tersedia sudah lewat (satu butir per kamar, tautan langsung ke halaman ubah kamar)
  for (const room of overdueAvailableRooms || []) {
    if (!room?.code) continue;
    const dateLabel = formatWibDate(room.available_from) || room.available_from || '-';
    items.push({
      kind: 'expired-date',
      code: room.code,
      text: `Kamar ${room.code}: tanggal ${dateLabel} sudah lewat`,
      note: ATTENTION_NOTES['expired-date'],
      href: adminRoomEditPath(room.code),
      failed: false,
      simulated: false,
    });
  }

  // (2) Catatan perawatan belum selesai
  if (errors.maintenance) {
    items.push({
      kind: 'maintenance',
      text: 'Catatan perawatan belum bisa dimuat.',
      note: ATTENTION_FAILED_NOTE,
      href: '/admin/perawatan?status=belum-selesai',
      failed: true,
      simulated: false,
    });
  } else if ((pendingMaintenance?.total ?? 0) > 0) {
    const oldestText = (pendingMaintenance.oldest || [])
      .slice(0, 2)
      .map((entry) => {
        const loc = entry.location === '__shared__' ? 'Area bersama' : `Kamar ${entry.location}`;
        return `${loc} (${entry.open_days} hari)`;
      })
      .join(', ');
    items.push({
      kind: 'maintenance',
      text: `${pendingMaintenance.total} catatan perawatan belum selesai`,
      note: oldestText ? `Terlama: ${oldestText}.` : ATTENTION_NOTES.maintenance,
      href: '/admin/perawatan?status=belum-selesai',
      failed: false,
      simulated: false,
    });
  }

  // (3) Kamar draf atau datanya belum lengkap (rincian per kamar di balik <details>)
  const byCode = new Map();
  for (const issue of incompleteRooms?.rooms || []) {
    if (!issue?.code) continue;
    byCode.set(issue.code, {
      code: issue.code,
      isDraft: issue.verification_status !== 'verified',
      text: completenessReasonsText(issue.reasons) || DRAFT_COMPLETE_TEXT,
      href: adminRoomEditPath(issue.code),
    });
  }
  for (const draft of counts?.drafts || []) {
    if (!draft?.code || byCode.has(draft.code)) continue;
    byCode.set(draft.code, {
      code: draft.code,
      isDraft: true,
      text: DRAFT_COMPLETE_TEXT,
      href: adminRoomEditPath(draft.code),
    });
  }
  const details = [...byCode.values()].sort((a, b) =>
    String(a.code).localeCompare(String(b.code), 'id'),
  );
  if (details.length > 0) {
    items.push({
      kind: 'rooms-to-finish',
      text: `${details.length} kamar draf atau datanya belum lengkap`,
      note: ATTENTION_NOTES['rooms-to-finish'],
      href: ADMIN_ROOMS_PATH,
      failed: false,
      simulated: false,
      details,
    });
  }

  // (4) Entri FAQ masih draf
  if (errors.faqDrafts) {
    items.push({
      kind: 'faq-draft',
      text: 'Entri FAQ belum bisa dimuat.',
      note: ATTENTION_FAILED_NOTE,
      href: '/admin/faq',
      failed: true,
      simulated: false,
    });
  } else if (Number(faqDraftCount) > 0) {
    items.push({
      kind: 'faq-draft',
      text: `${faqDraftCount} entri FAQ masih draf`,
      note: ATTENTION_NOTES['faq-draft'],
      href: '/admin/faq',
      failed: false,
      simulated: false,
    });
  }

  // (5) Profil kost / tanggal mulai data resmi belum lengkap
  if (errors.property) {
    items.push({
      kind: 'official-date',
      text: 'Profil kost belum bisa dimuat.',
      note: ATTENTION_FAILED_NOTE,
      href: '/admin/properti',
      failed: true,
      simulated: false,
    });
  } else if (property) {
    const missingContact = !property.whatsapp_number || !property.maps_url;
    const missingOfficialDate = !property.official_data_from;
    if (missingContact) {
      items.push({
        kind: 'official-date',
        text: 'Profil kost belum lengkap',
        note: 'Lengkapi nomor WhatsApp, tautan Google Maps, dan tanggal mulai data resmi.',
        href: '/admin/properti',
        failed: false,
        simulated: false,
      });
    } else if (missingOfficialDate) {
      items.push({
        kind: 'official-date',
        text: 'Tanggal mulai data resmi belum diisi',
        note: ATTENTION_NOTES['official-date'],
        href: '/admin/properti',
        failed: false,
        simulated: false,
      });
    }
  }

  // (6) Kamar tersedia siap dibagikan
  const availableCount = counts?.catalog?.available ?? 0;
  if (availableCount > 0) {
    items.push({
      kind: 'share',
      text: `${availableCount} kamar tersedia siap dibagikan`,
      note: ATTENTION_NOTES.share,
      href: '/admin/bagikan',
      failed: false,
      simulated: false,
    });
  }

  // (7) Kamar memakai data simulasi (hanya pada mode operasional non-demo bila ada baris simulasi)
  if (!isDemo && (counts?.simulatedCount ?? 0) > 0) {
    items.push({
      kind: 'simulated',
      text: `${counts.simulatedCount} kamar memakai data simulasi`,
      note: ATTENTION_NOTES.simulated,
      href: ADMIN_ROOMS_PATH,
      failed: false,
      simulated: true,
    });
  }

  return items;
}
