// Helper murni untuk halaman /admin/analisis-tunggakan (SIMULASI clustering RFM acuan).
// Nol data penghuni asli, nol pengiriman WhatsApp otomatis — hanya daftar panduan pengecekan manual.

export const ARREARS_SIMULATION_LABEL = 'SIMULASI — bukan data usaha Kost Umik Susi';
export const ARREARS_PAGE_TITLE = 'Analisis pola pembayaran';
export const ARREARS_SIMULATION_NOTE =
  'Halaman ini memakai 200 kontrak simulasi buatan (Januari–Juni 2026) untuk latihan mengelompokkan kebiasaan bayar dan menyusun daftar pengingat manual. Bukan data penghuni asli, bukan penilaian terhadap orang, dan tidak mengirim pesan WhatsApp otomatis.';
export const ARREARS_MANUAL_REMINDER_DISCLAIMER =
  'Daftar saran pengingat di bawah ini hanya panduan pengecekan manual bagi pengelola. Cocokkan terlebih dahulu bukti transfer dengan buku catatan sebelum menghubungi penyewa. Aplikasi tidak mengirim pesan WhatsApp otomatis.';

export const GROUP_META_BY_CLUSTER = {
  2: {
    key: 'berisiko',
    cluster: 2,
    title: 'Berisiko menunggak',
    shortBadge: 'Prioritas cek H-7',
    tone: 'danger',
    summaryPlain:
      'Sering terlambat dan masih memiliki sisa tagihan belum lunas cukup besar.',
    reminderTiming: '7 hari sebelum jatuh tempo (sekitar tgl 28)',
    reminderAction:
      'Cocokkan bukti bayar dan sisa nominal di buku catatan dulu, lalu hubungi secara personal untuk menyepakati jadwal pelunasan.',
    checklistSteps: [
      'Periksa bukti transfer dan sisa nominal di buku catatan sebelum menghubungi.',
      'Ingatkan secara sopan dan personal 7 hari sebelum tanggal jatuh tempo (tgl 5).',
      'Catat jadwal pelunasan yang disepakati secara manual di buku pengelola.',
    ],
  },
  1: {
    key: 'sering_telat',
    cluster: 1,
    title: 'Sering telat',
    shortBadge: 'Ingatkan H-3',
    tone: 'warning',
    summaryPlain:
      'Sering melewati tanggal jatuh tempo sekitar 2 minggu, tetapi sebagian besar akhirnya tetap dibayar lunas.',
    reminderTiming: '3–5 hari sebelum jatuh tempo (tgl 1–2)',
    reminderAction:
      'Berikan pengingat sopan secara manual beberapa hari sebelum tanggal jatuh tempo, lalu cek ulang pada hari jatuh tempo (tgl 5).',
    checklistSteps: [
      'Kirim pengingat sopan secara manual 3–5 hari sebelum tanggal jatuh tempo (tgl 5).',
      'Cek kembali catatan pembayaran pada hari jatuh tempo.',
      'Bila belum masuk H+3 setelah jatuh tempo, konfirmasi ulang secara singkat.',
    ],
  },
  0: {
    key: 'tepat_waktu',
    cluster: 0,
    title: 'Tepat waktu',
    shortBadge: 'Pemantauan rutin',
    tone: 'good',
    summaryPlain:
      'Hampir selalu membayar sebelum atau tepat pada tanggal jatuh tempo tanpa sisa tagihan.',
    reminderTiming: 'Tidak perlu pengingat khusus (opsional H-1)',
    reminderAction:
      'Cukup pencatatan rutin saat pembayaran masuk atau pengingat ringan 1 hari sebelum jatuh tempo bila diperlukan.',
    checklistSteps: [
      'Tidak perlu pengingat berulang sebelum jatuh tempo.',
      'Catat pembayaran seperti biasa begitu bukti bayar diterima.',
    ],
  },
};

export const GROUP_FILTER_OPTIONS = [
  { key: 'all', label: 'Semua kelompok' },
  { key: 'berisiko', label: 'Berisiko menunggak' },
  { key: 'sering_telat', label: 'Sering telat' },
  { key: 'tepat_waktu', label: 'Tepat waktu' },
];

export function formatRupiahId(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return 'Rp0';
  return `Rp${Math.round(num).toLocaleString('id-ID')}`;
}

export function formatPercentId(ratio, digits = 1) {
  const num = Number(ratio);
  if (!Number.isFinite(num)) return '—';
  return `${(num * 100).toLocaleString('id-ID', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}%`;
}

export function formatOutOfTen(ratio) {
  const num = Number(ratio);
  if (!Number.isFinite(num)) return '—';
  const count = Math.round(num * 10);
  return `${count} dari 10`;
}

export function buildArrearsAnalysisView(data) {
  if (!data || data.is_simulated !== true || data.label !== ARREARS_SIMULATION_LABEL) {
    return { valid: false, error: 'Data simulasi analisis tunggakan tidak valid.' };
  }

  const chosenMethod = data.choice || 'K-Means';
  const chosenData = data.methods?.[chosenMethod];
  if (!chosenData || !Array.isArray(chosenData.profiles)) {
    return { valid: false, error: 'Profil kelompok simulasi tidak ditemukan.' };
  }

  const totalContracts = Number(data.n) || 0;
  const profileByCluster = new Map(chosenData.profiles.map((p) => [Number(p.cluster), p]));

  // Urutkan: Berisiko menunggak (2), Sering telat (1), Tepat waktu (0)
  const groups = [2, 1, 0].map((clusterId) => {
    const meta = GROUP_META_BY_CLUSTER[clusterId];
    const p = profileByCluster.get(clusterId);
    const size = Number(p?.size || 0);
    const share = totalContracts > 0 ? size / totalContracts : 0;
    const onTimeShare = Number(p?.on_time_share || 0);
    const laterLateShare = Number(p?.later_late_share || 0);
    const unpaidShare = Number(p?.unpaid_share || 0);
    const avgUnpaid = Number(p?.unpaid || 0);
    const avgLateCount = Number(p?.frequency || 0);
    const avgMedianLateDays = Number(p?.median_late || 0);

    return {
      ...meta,
      size,
      share,
      shareText: formatPercentId(share, 1),
      sizeBarWidthPct: totalContracts > 0 ? Math.round((size / totalContracts) * 100) : 0,
      onTimeShare,
      onTimeText: formatPercentId(onTimeShare, 1),
      laterLateShare,
      laterLatePctText: formatPercentId(laterLateShare, 1),
      laterLateOutOfTen: formatOutOfTen(laterLateShare),
      laterLateBarWidthPct: Math.round(laterLateShare * 100),
      unpaidShare,
      unpaidShareText: formatPercentId(unpaidShare, 1),
      avgUnpaid,
      avgUnpaidText: formatRupiahId(avgUnpaid),
      avgLateCountText: avgLateCount.toLocaleString('id-ID', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }),
      avgMedianLateDaysText: `${Math.round(avgMedianLateDays)} hari`,
    };
  });

  const sampleContracts = (Array.isArray(data.sample_contracts) ? data.sample_contracts : []).map(
    (item) => {
      const meta = GROUP_META_BY_CLUSTER[item.cluster] || GROUP_META_BY_CLUSTER[0];
      return {
        ...item,
        groupKey: meta.key,
        groupTitle: meta.title,
        groupTone: meta.tone,
        shortBadge: meta.shortBadge,
        reminderTiming: meta.reminderTiming,
        unpaidText: item.unpaid > 0 ? formatRupiahId(item.unpaid) : 'Lunas (Rp0)',
        habitText:
          item.frequency === 0
            ? 'Selalu tepat waktu (0 kali telat dari 5 tagihan)'
            : `${item.frequency} kali telat dari 5 tagihan · rata-rata telat ${Math.round(item.median_late)} hari`,
      };
    },
  );

  const methodComparison = Object.entries(data.methods || {}).map(([name, m]) => ({
    name,
    isChosen: name === chosenMethod,
    silhouette: Number(m.silhouette),
    daviesBouldin: Number(m.davies_bouldin),
    calinskiHarabasz: Number(m.calinski_harabasz),
    ariMean: Number(m.ari_mean),
    ariMin: Number(m.ari_min),
    matrixSha256: m.matrix_sha256,
    profiles: Array.isArray(m.profiles) ? m.profiles : [],
  }));

  return {
    valid: true,
    label: data.label,
    seed: data.seed,
    totalContracts,
    trainPeriod: data.train_period,
    holdoutPeriod: data.holdout_period,
    dueDayOfMonth: data.due_day_of_month || 5,
    chosenMethod,
    groups,
    sampleContracts,
    methodComparison,
    parameters: data.parameters || {},
    repeats: data.repeats || 20,
    fraction: data.fraction || 0.8,
  };
}

export function filterSampleContractsByGroup(contracts = [], groupKey = 'all') {
  if (!Array.isArray(contracts)) return [];
  if (!groupKey || groupKey === 'all') return contracts;
  return contracts.filter((item) => item.groupKey === groupKey);
}
