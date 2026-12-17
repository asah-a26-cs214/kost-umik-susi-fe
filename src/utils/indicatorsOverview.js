// Utilitas murni ringkasan Indikator Usaha untuk pemilik kost awam (/admin/indikator).
// Bebas istilah statistik, memakai aritmetika kalender WIB (+07:00) tetap, tanpa dependensi DOM.

const DAY_MS = 24 * 60 * 60 * 1000;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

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

export const TRAFFIC_SOURCE_ORDER = ['poster', 'bagikan', 'tautan', 'langsung'];

export const TRAFFIC_SOURCE_PLAIN_LABELS = {
  poster: 'Poster QR',
  bagikan: 'Teks bagikan',
  tautan: 'Tautan pengunjung',
  langsung: 'Langsung',
};

export const INDICATOR_NO_COMPARISON_LABEL = 'Belum ada pembanding';
export const INDICATOR_EMPTY_CLICKS_MESSAGE = 'Belum ada klik dalam 30 hari terakhir.';
export const INDICATOR_EMPTY_VISITS_MESSAGE = 'Belum ada kunjungan dalam 30 hari terakhir.';
export const INDICATOR_SOURCE_NOTE =
  'Sumber: catatan panel kamar, kunjungan katalog, dan klik tombol WhatsApp pengunjung (bukan jumlah penyewa, aktivitas pengelola tidak dihitung).';

function isValidIsoDate(ymd) {
  if (typeof ymd !== 'string' || !ISO_DATE_RE.test(ymd.trim())) return false;
  const ms = Date.parse(`${ymd.trim()}T12:00:00.000Z`);
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === ymd.trim();
}

export function addWibDays(ymd, deltaDays) {
  if (!isValidIsoDate(ymd)) return '';
  const ms = Date.parse(`${ymd.trim()}T12:00:00.000Z`);
  return new Date(ms + deltaDays * DAY_MS).toISOString().slice(0, 10);
}

function formatDayMonthShort(ymd) {
  if (!isValidIsoDate(ymd)) return ymd || '-';
  const monthIdx = Number(ymd.slice(5, 7)) - 1;
  const day = Number(ymd.slice(8, 10));
  return `${day} ${SHORT_MONTHS_ID[monthIdx] || ''}`.trim();
}

export function formatShortWibRange(startYmd, endYmd) {
  if (!isValidIsoDate(startYmd) || !isValidIsoDate(endYmd)) return '-';
  const sYear = startYmd.slice(0, 4);
  const eYear = endYmd.slice(0, 4);
  const sMonth = Number(startYmd.slice(5, 7));
  const eMonth = Number(endYmd.slice(5, 7));
  const sDay = Number(startYmd.slice(8, 10));
  const eDay = Number(endYmd.slice(8, 10));

  if (sYear === eYear && sMonth === eMonth) {
    return `${sDay}–${eDay} ${SHORT_MONTHS_ID[eMonth - 1]}`;
  }
  return `${formatDayMonthShort(startYmd)}–${formatDayMonthShort(endYmd)}`;
}

function toSafeCount(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;
}

/**
 * Mengurai berkas CSV rekap harian (`tanggal,sumber,kunjungan,klik,saringan,masa_uji_coba`)
 * menjadi deret harian WIB terurut naik.
 */
export function parseDailyRecapCsv(csvText) {
  if (typeof csvText !== 'string' || !csvText.trim()) return [];

  const lines = csvText.split(/\r?\n/);
  const byDay = new Map();

  for (let i = 1; i < lines.length; i += 1) {
    const rawLine = lines[i].trim();
    if (!rawLine) continue;

    // Baris rekap harian tidak memuat koma dalam kolom tanggal/sumber/angka
    const cols = rawLine.split(',');
    if (cols.length < 4) continue;

    const day = cols[0].replace(/^"|"$/g, '').trim();
    const source = cols[1].replace(/^"|"$/g, '').trim();
    if (!isValidIsoDate(day) || !TRAFFIC_SOURCE_ORDER.includes(source)) continue;

    const visits = toSafeCount(cols[2]);
    const waClicks = toSafeCount(cols[3]);

    let entry = byDay.get(day);
    if (!entry) {
      entry = {
        day,
        visits: 0,
        waClicks: 0,
        bySource: {
          poster: { visits: 0, waClicks: 0 },
          bagikan: { visits: 0, waClicks: 0 },
          tautan: { visits: 0, waClicks: 0 },
          langsung: { visits: 0, waClicks: 0 },
        },
      };
      byDay.set(day, entry);
    }

    entry.visits += visits;
    entry.waClicks += waClicks;
    entry.bySource[source].visits += visits;
    entry.bySource[source].waClicks += waClicks;
  }

  return [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day));
}

export function normalizeDailySeries(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  const byDay = new Map();

  for (const row of rows) {
    const day = typeof row?.day === 'string' ? row.day.trim() : '';
    if (!isValidIsoDate(day)) continue;
    const visits = toSafeCount(row.visits);
    const waClicks = toSafeCount(row.waClicks ?? row.wa_clicks ?? row.clicks);
    const prev = byDay.get(day) || { day, visits: 0, waClicks: 0 };
    prev.visits += visits;
    prev.waClicks += waClicks;
    byDay.set(day, prev);
  }

  return [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day));
}

function directionOf(diff) {
  if (diff > 0) return 'up';
  if (diff < 0) return 'down';
  return 'same';
}

/**
 * Menghitung pembanding 30 hari terakhir terhadap 30 hari sebelumnya.
 * Jujur: hanya mengembalikan `hasComparison: true` bila data harian paling awal
 * sudah mencakup awal jendela 30 hari sebelumnya (>= 60 hari riwayat).
 */
export function computePrevious30dComparison(dailyRows, periodStart, periodEnd, currentTotals = null) {
  if (!isValidIsoDate(periodStart) || !isValidIsoDate(periodEnd)) {
    return { hasComparison: false };
  }

  const normalized = normalizeDailySeries(dailyRows);
  const previousEnd = addWibDays(periodStart, -1);
  const previousStart = addWibDays(periodStart, -30);

  if (normalized.length === 0 || normalized[0].day > previousStart) {
    return {
      hasComparison: false,
      previousStart,
      previousEnd,
    };
  }

  let currentVisits = 0;
  let currentClicks = 0;
  let previousVisits = 0;
  let previousClicks = 0;

  for (const row of normalized) {
    if (row.day >= periodStart && row.day <= periodEnd) {
      currentVisits += row.visits;
      currentClicks += row.waClicks;
    } else if (row.day >= previousStart && row.day <= previousEnd) {
      previousVisits += row.visits;
      previousClicks += row.waClicks;
    }
  }

  if (currentTotals && Number.isFinite(Number(currentTotals.visits))) {
    currentVisits = toSafeCount(currentTotals.visits);
  }
  if (currentTotals && Number.isFinite(Number(currentTotals.waClicks))) {
    currentClicks = toSafeCount(currentTotals.waClicks);
  }

  const visitsDiff = currentVisits - previousVisits;
  const clicksDiff = currentClicks - previousClicks;

  return {
    hasComparison: true,
    previousStart,
    previousEnd,
    currentVisits,
    previousVisits,
    visitsDiff,
    visitsDirection: directionOf(visitsDiff),
    currentClicks,
    previousClicks,
    clicksDiff,
    clicksDirection: directionOf(clicksDiff),
  };
}

/**
 * Membentuk seri klik WhatsApp mingguan untuk grafik garis (bawaan: 4 minggu × 7 hari WIB penuh)
 * agar setiap titik berdurasi sama dan tidak turun semu di minggu parsial.
 */
export function buildWeeklyClickSeries(dailyRows, periodEnd, weeks = 4) {
  const safeWeeks = Math.max(2, Math.min(8, Math.trunc(weeks || 4)));
  if (!isValidIsoDate(periodEnd)) {
    return {
      points: [],
      totalClicks: 0,
      maxClicks: 0,
      start: '',
      end: '',
      periodLabel: '',
      hasAnyClicks: false,
    };
  }

  const normalized = normalizeDailySeries(dailyRows);
  const clicksByDay = new Map(normalized.map((r) => [r.day, r.waClicks]));

  const points = [];
  for (let idx = safeWeeks - 1; idx >= 0; idx -= 1) {
    const end = addWibDays(periodEnd, -idx * 7);
    const start = addWibDays(end, -6);
    let clicks = 0;
    for (let offset = 0; offset < 7; offset += 1) {
      const day = addWibDays(start, offset);
      clicks += clicksByDay.get(day) || 0;
    }
    const shortLabel = formatShortWibRange(start, end);
    points.push({
      start,
      end,
      shortLabel,
      label: `Minggu ${points.length + 1} (${shortLabel})`,
      clicks,
    });
  }

  const totalClicks = points.reduce((sum, p) => sum + p.clicks, 0);
  const maxClicks = points.reduce((max, p) => Math.max(max, p.clicks), 0);
  const start = points[0]?.start || '';
  const end = points[points.length - 1]?.end || '';
  const periodLabel = start && end ? `${formatShortWibRange(start, end)} (${safeWeeks} minggu × 7 hari, WIB)` : '';

  return {
    points,
    totalClicks,
    maxClicks,
    start,
    end,
    periodLabel,
    hasAnyClicks: totalClicks > 0,
  };
}

function formatNumberId(value) {
  return Number(value || 0).toLocaleString('id-ID');
}

function joinIndonesianList(parts) {
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) return `${parts[0]} dan ${parts[1]}`;
  return `${parts.slice(0, -1).join(', ')}, dan ${parts[parts.length - 1]}`;
}

function buildOccupancyTrend(occupancy) {
  const months = Array.isArray(occupancy?.months) ? occupancy.months : [];
  if (months.length < 2) {
    return { direction: 'none', text: INDICATOR_NO_COMPARISON_LABEL };
  }

  const latest = months[months.length - 1];
  const previous = months[months.length - 2];
  const latestRate = latest?.occupancy_rate;
  const previousRate = previous?.occupancy_rate;
  const latestRecorded = toSafeCount(latest?.occupied_days) + toSafeCount(latest?.available_days);
  const prevRecorded = toSafeCount(previous?.occupied_days) + toSafeCount(previous?.available_days);

  if (
    latestRate === null ||
    latestRate === undefined ||
    previousRate === null ||
    previousRate === undefined ||
    latestRecorded === 0 ||
    prevRecorded === 0
  ) {
    return { direction: 'none', text: INDICATOR_NO_COMPARISON_LABEL };
  }

  const diffPct = Math.round((Number(latestRate) - Number(previousRate)) * 1000) / 10;
  if (diffPct === 0) {
    return { direction: 'same', text: 'Keterisian sama dengan bulan lalu' };
  }
  const absText = Math.abs(diffPct).toLocaleString('id-ID', { maximumFractionDigits: 1 });
  return diffPct > 0
    ? { direction: 'up', text: `Keterisian naik ${absText}% dibanding bulan lalu` }
    : { direction: 'down', text: `Keterisian turun ${absText}% dibanding bulan lalu` };
}

function buildWindowTrend(comparison, kind, unitLabel) {
  if (!comparison?.hasComparison) {
    return { direction: 'none', text: INDICATOR_NO_COMPARISON_LABEL };
  }
  const diff = kind === 'clicks' ? comparison.clicksDiff : comparison.visitsDiff;
  const direction = kind === 'clicks' ? comparison.clicksDirection : comparison.visitsDirection;
  if (direction === 'same' || diff === 0) {
    return { direction: 'same', text: 'Sama dengan 30 hari sebelumnya' };
  }
  const absText = formatNumberId(Math.abs(diff));
  return direction === 'up'
    ? { direction: 'up', text: `Naik ${absText} ${unitLabel} dibanding 30 hari sebelumnya` }
    : { direction: 'down', text: `Turun ${absText} ${unitLabel} dibanding 30 hari sebelumnya` };
}

/**
 * Menyusun tepat 4 kartu ringkas untuk pemilik kost awam (dibaca dalam ~10 detik).
 */
export function buildIndicatorSummaryCards({
  occupancy = null,
  traffic = null,
  summaryData = null,
  comparison = null,
} = {}) {
  // 1. Kamar tersedia / terisi
  const hasSummaryRooms = Boolean(summaryData?.summary);
  const availableCount = hasSummaryRooms
    ? toSafeCount(summaryData.summary.available)
    : Array.isArray(occupancy?.vacant_rooms)
      ? occupancy.vacant_rooms.length
      : 0;
  const occupiedCount = hasSummaryRooms ? toSafeCount(summaryData.summary.occupied) : null;
  const unconfirmedCount = hasSummaryRooms ? toSafeCount(summaryData.summary.unconfirmed) : 0;
  const totalActive = hasSummaryRooms ? toSafeCount(summaryData.summary.total_active) : availableCount;

  let roomsValue = '0';
  let roomsUnit = 'kamar aktif';
  let roomsMeaning = 'Belum ada kamar aktif terverifikasi di katalog.';

  if (hasSummaryRooms && totalActive > 0) {
    roomsValue = `${formatNumberId(availableCount)} / ${formatNumberId(occupiedCount)}`;
    roomsUnit = 'tersedia / terisi';
    roomsMeaning =
      unconfirmedCount > 0
        ? `Dari ${formatNumberId(totalActive)} kamar aktif, ${formatNumberId(availableCount)} siap disewa, ${formatNumberId(occupiedCount)} terisi, dan ${formatNumberId(unconfirmedCount)} belum dipastikan.`
        : `Dari ${formatNumberId(totalActive)} kamar aktif di katalog, ${formatNumberId(availableCount)} siap disewa dan ${formatNumberId(occupiedCount)} sedang terisi.`;
  } else if (!hasSummaryRooms && occupancy?.has_real_verified_rooms) {
    roomsValue = formatNumberId(availableCount);
    roomsUnit = 'kamar tersedia';
    roomsMeaning =
      availableCount > 0
        ? `${formatNumberId(availableCount)} kamar terverifikasi sedang kosong dan siap ditawarkan.`
        : 'Semua kamar terverifikasi saat ini tidak berstatus tersedia.';
  }

  // 2. Klik WhatsApp 30 hari
  const totalClicks = toSafeCount(traffic?.total_wa_clicks ?? traffic?.total_clicks ?? 0);
  const clicksMeaning =
    totalClicks === 0
      ? INDICATOR_EMPTY_CLICKS_MESSAGE
      : 'Orang yang menekan tombol WhatsApp dari katalog dalam 30 hari terakhir.';

  // 3. Kunjungan 30 hari
  const totalVisits = toSafeCount(traffic?.total_visits ?? 0);
  const visitsMeaning =
    totalVisits === 0
      ? INDICATOR_EMPTY_VISITS_MESSAGE
      : 'Kali halaman katalog dan detail kamar dibuka pengunjung dalam 30 hari terakhir.';

  // 4. Kamar yang perlu perhatian (data belum lengkap / tanggal tersedia lewat / perawatan terbuka)
  const hasAttentionData = Boolean(summaryData);
  const incompleteCount = toSafeCount(summaryData?.incompleteRooms?.total_incomplete);
  const overdueCount = Array.isArray(summaryData?.overdueAvailableRooms)
    ? summaryData.overdueAvailableRooms.length
    : 0;
  const openMaintenanceCount = toSafeCount(summaryData?.pendingMaintenance?.total);
  const attentionTotal = incompleteCount + overdueCount + openMaintenanceCount;

  let attentionMeaning = 'Ringkasan kelengkapan kamar dan perawatan belum bisa dimuat.';
  if (hasAttentionData) {
    if (attentionTotal === 0) {
      attentionMeaning = 'Semua data kamar lengkap, tidak ada tanggal lewat atau perawatan terbuka.';
    } else {
      const parts = [];
      if (incompleteCount > 0) parts.push(`${formatNumberId(incompleteCount)} data belum lengkap`);
      if (overdueCount > 0) parts.push(`${formatNumberId(overdueCount)} tanggal tersedia lewat`);
      if (openMaintenanceCount > 0) {
        parts.push(`${formatNumberId(openMaintenanceCount)} perawatan terbuka`);
      }
      attentionMeaning = `Perlu dicek: ${joinIndonesianList(parts)}.`;
    }
  }

  return [
    {
      id: 'rooms',
      title: 'Kamar tersedia / terisi',
      value: roomsValue,
      unit: roomsUnit,
      meaning: roomsMeaning,
      trend: buildOccupancyTrend(occupancy),
      tone: 'neutral',
    },
    {
      id: 'wa-clicks',
      title: 'Klik WhatsApp (30 hari)',
      value: formatNumberId(totalClicks),
      unit: 'klik',
      meaning: clicksMeaning,
      trend: buildWindowTrend(comparison, 'clicks', 'klik'),
      tone: totalClicks > 0 ? 'primary' : 'neutral',
    },
    {
      id: 'visits',
      title: 'Kunjungan (30 hari)',
      value: formatNumberId(totalVisits),
      unit: 'kunjungan',
      meaning: visitsMeaning,
      trend: buildWindowTrend(comparison, 'visits', 'kunjungan'),
      tone: 'neutral',
    },
    {
      id: 'attention',
      title: 'Perlu perhatian',
      value: hasAttentionData ? formatNumberId(attentionTotal) : '—',
      unit: hasAttentionData ? (attentionTotal === 0 ? 'beres' : 'hal perlu dicek') : '',
      meaning: attentionMeaning,
      trend: { direction: 'none', text: INDICATOR_NO_COMPARISON_LABEL },
      tone: hasAttentionData && attentionTotal > 0 ? 'warning' : 'good',
    },
  ];
}

/**
 * Menyusun maksimal 3 tindakan konkret bertombol langsung (gaya owner-action-brief.ts).
 */
export function buildIndicatorActionItems({
  summaryData = null,
  occupancy = null,
  traffic = null,
  chat = null,
} = {}) {
  const items = [];

  const overdueRooms = Array.isArray(summaryData?.overdueAvailableRooms)
    ? summaryData.overdueAvailableRooms
    : [];
  if (overdueRooms.length > 0) {
    const first = overdueRooms[0];
    items.push({
      id: 'overdue-available',
      text: `Perbarui status ${formatNumberId(overdueRooms.length)} kamar yang tanggal tersedianya sudah lewat.`,
      actionLabel: 'Perbarui kamar',
      to: first?.id ? `/admin/kamar?edit=${first.id}` : '/admin/kamar',
    });
  }

  const openMaintenance = toSafeCount(summaryData?.pendingMaintenance?.total);
  if (openMaintenance > 0) {
    items.push({
      id: 'maintenance',
      text: `Periksa tindak lanjut ${formatNumberId(openMaintenance)} laporan perawatan yang belum selesai.`,
      actionLabel: 'Buka perawatan',
      to: '/admin/perawatan?status=belum-selesai',
    });
  }

  const unconfirmedCount = toSafeCount(summaryData?.summary?.unconfirmed);
  const incompleteCount = toSafeCount(summaryData?.incompleteRooms?.total_incomplete);
  if (unconfirmedCount > 0) {
    items.push({
      id: 'unconfirmed',
      text: `Pastikan kembali status ${formatNumberId(unconfirmedCount)} kamar yang belum terkonfirmasi.`,
      actionLabel: 'Cek kamar',
      to: '/admin/kamar',
    });
  } else if (incompleteCount > 0) {
    items.push({
      id: 'incomplete',
      text: `Lengkapi foto, ukuran, atau fasilitas pada ${formatNumberId(incompleteCount)} kamar aktif.`,
      actionLabel: 'Lengkapi kamar',
      to: '/admin/kamar',
    });
  }

  const availableCount = summaryData?.summary
    ? toSafeCount(summaryData.summary.available)
    : Array.isArray(occupancy?.vacant_rooms)
      ? occupancy.vacant_rooms.length
      : 0;
  if (availableCount > 0) {
    const longest = occupancy?.longest_vacant_room;
    const hasLongVacant = longest?.code && Number(longest.vacant_days) >= 7;
    items.push({
      id: 'promotion',
      text: hasLongVacant
        ? `Promosikan ${formatNumberId(availableCount)} kamar kosong (Kamar ${longest.code} sudah kosong ${formatNumberId(longest.vacant_days)} hari) lewat Bagikan.`
        : `Cek kesiapan ${formatNumberId(availableCount)} kamar tersedia lalu bagikan ke calon penghuni.`,
      actionLabel: 'Buka Bagikan',
      to: '/admin/bagikan',
    });
  }

  const unansweredTotal = Array.isArray(chat?.unanswered_topics)
    ? chat.unanswered_topics.reduce((sum, row) => sum + toSafeCount(row?.total), 0)
    : 0;
  const faqDraftCount = toSafeCount(summaryData?.faqDraftCount);
  if (unansweredTotal > 0) {
    items.push({
      id: 'faq-unanswered',
      text: `Tinjau ${formatNumberId(unansweredTotal)} pertanyaan chatbot yang belum terjawab tuntas dan lengkapi FAQ.`,
      actionLabel: 'Kelola FAQ',
      to: '/admin/faq',
    });
  } else if (faqDraftCount > 0) {
    items.push({
      id: 'faq-draft',
      text: `Periksa dan terbitkan ${formatNumberId(faqDraftCount)} draf FAQ agar tampil di halaman Biaya & aturan.`,
      actionLabel: 'Kelola FAQ',
      to: '/admin/faq',
    });
  }

  const totalVisits = toSafeCount(traffic?.total_visits);
  const totalClicks = toSafeCount(traffic?.total_wa_clicks ?? traffic?.total_clicks ?? 0);
  if (totalVisits > 0 && totalClicks === 0) {
    items.push({
      id: 'visits-no-clicks',
      text: `Periksa foto kamar dan ajakan menghubungi. Ada ${formatNumberId(totalVisits)} kunjungan dalam 30 hari, tetapi belum ada klik WhatsApp.`,
      actionLabel: 'Cek kamar',
      to: '/admin/kamar',
    });
  }

  return items.slice(0, 3);
}

/**
 * Menyusun data batang horizontal klik WhatsApp per sumber (poster, bagikan, tautan, langsung).
 */
export function buildSourceClickBars(traffic) {
  const bySourceMap = new Map();
  for (const row of Array.isArray(traffic?.by_source) ? traffic.by_source : []) {
    if (TRAFFIC_SOURCE_ORDER.includes(row?.source)) {
      bySourceMap.set(row.source, toSafeCount(row.wa_clicks ?? row.clicks));
    }
  }

  const rawRows = TRAFFIC_SOURCE_ORDER.map((source) => ({
    source,
    label: TRAFFIC_SOURCE_PLAIN_LABELS[source],
    clicks: bySourceMap.get(source) || 0,
  }));

  const totalClicks = rawRows.reduce((sum, r) => sum + r.clicks, 0);
  const maxClicks = rawRows.reduce((max, r) => Math.max(max, r.clicks), 0);
  const topCount = rawRows.filter((r) => r.clicks > 0 && r.clicks === maxClicks).length;

  const bars = rawRows.map((row) => ({
    ...row,
    isTop: row.clicks > 0 && row.clicks === maxClicks && topCount === 1,
    widthPct:
      maxClicks > 0 && row.clicks > 0
        ? Math.max(6, Math.round((row.clicks / maxClicks) * 100))
        : 0,
  }));

  return {
    bars,
    totalClicks,
    maxClicks,
    hasAnyClicks: totalClicks > 0,
  };
}
