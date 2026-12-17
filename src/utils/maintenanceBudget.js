// Helper murni untuk bagian Perkiraan Biaya Perawatan (SIMULASI) di /admin/perawatan.
// Sumber angka: data/simulated/maintenance-budget-forecast/results.json, monthly.csv, schedule.csv (seed 42).

export const MAINTENANCE_BUDGET_SIMULATION_LABEL = 'SIMULASI — bukan data usaha Kost Umik Susi';
export const MAINTENANCE_BUDGET_SIMULATION_NOTE =
  'Contoh latihan untuk membaca pos biaya perawatan terbesar, perkiraan dana bulan berikutnya, dan jadwal servis AC. Nominal simulasi tidak mewakili tarif teknisi — selalu konfirmasikan kebutuhan dan jadwal dengan teknisi sebelum dipakai sungguhan.';
export const MAINTENANCE_BUDGET_SCHEDULE_SEPARATION_NOTE =
  'Jadwal pemeriksaan AC di bawah ini terpisah dari perkiraan biaya bulanan di atas. Jangan menjumlahkan biayanya lagi ke total perkiraan.';

const MONTHS_SHORT_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

const MONTHS_LONG_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export function formatBudgetRupiah(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return 'Rp0';
  return `Rp${Math.round(num).toLocaleString('id-ID')}`;
}

export function formatBudgetPercent(ratio, digits = 1) {
  const num = Number(ratio);
  if (!Number.isFinite(num)) return '—';
  return `${(num * 100).toLocaleString('id-ID', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}%`;
}

export function formatYearMonthLabel(ym, longMonth = false) {
  const match = String(ym || '').match(/^(\d{4})-(\d{2})$/);
  if (!match) return String(ym || '—');
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const names = longMonth ? MONTHS_LONG_ID : MONTHS_SHORT_ID;
  const name = names[monthIdx] || match[2];
  return `${name} ${year}`;
}

export function formatIsoDayShort(iso) {
  const match = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return String(iso || '—');
  const day = Number(match[3]);
  const monthName = MONTHS_SHORT_ID[Number(match[2]) - 1] || match[2];
  return `${day} ${monthName} ${match[1]}`;
}

export function buildMaintenanceBudgetView(data) {
  if (!data || data.is_simulated !== true || data.label !== MAINTENANCE_BUDGET_SIMULATION_LABEL) {
    return { valid: false, error: 'Data simulasi perkiraan biaya perawatan tidak valid.' };
  }

  const pareto = Array.isArray(data.pareto) ? data.pareto : [];
  const totalCost = pareto.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const maxCategoryAmount = Math.max(1, ...pareto.map((item) => Number(item.amount) || 0));

  const categoryBars = pareto.map((item, idx) => ({
    category: item.category,
    amount: Number(item.amount) || 0,
    amountText: formatBudgetRupiah(item.amount),
    share: Number(item.share) || 0,
    shareText: formatBudgetPercent(item.share, 1),
    cumulativeText: formatBudgetPercent(item.cumulative, 2),
    widthPct: Math.round(((Number(item.amount) || 0) / maxCategoryAmount) * 100),
    isTop: idx === 0,
  }));

  const choice = data.forecast?.choice || 'Rata-rata 3 bulan';
  const nextMonth = data.forecast?.month || '2026-12';
  const chosenEstimate = Number(data.forecast?.next?.[choice] || 0);
  const chosenMae = Number(data.forecast?.scores?.[choice]?.mae || 0);

  const monthlyRecent = (Array.isArray(data.monthly_recent) ? data.monthly_recent : []).map((row) => ({
    ...row,
    shortLabel: formatYearMonthLabel(row.month, false),
    costText: formatBudgetRupiah(row.maintenance_cost),
    scheduledText: formatBudgetRupiah(row.scheduled_cost),
  }));
  const maxMonthlyCost = Math.max(1, ...monthlyRecent.map((row) => Number(row.maintenance_cost) || 0));

  const methodRows = Object.entries(data.forecast?.scores || {}).map(([name, score]) => ({
    name,
    isChosen: name === choice,
    mae: Number(score.mae) || 0,
    rmse: Number(score.rmse) || 0,
    wape: score.wape === null || score.wape === undefined ? null : Number(score.wape),
    nextEstimate: Number(data.forecast?.next?.[name] || 0),
  }));

  const topCategory = categoryBars[0] || null;
  const secondCategory = categoryBars[1] || null;

  return {
    valid: true,
    label: data.label,
    seed: data.seed,
    summary: {
      ...data.summary,
      totalCost,
      totalCostText: formatBudgetRupiah(totalCost),
      avgMonthlyCostText: formatBudgetRupiah(
        data.summary?.months_count ? totalCost / data.summary.months_count : 0,
      ),
      periodText: `${formatYearMonthLabel(data.summary?.period_start, false)} – ${formatYearMonthLabel(data.summary?.period_end, false)}`,
    },
    headline: {
      nextMonthLabel: formatYearMonthLabel(nextMonth, true),
      chosenMethod: choice,
      estimateAmount: Math.round(chosenEstimate),
      estimateText: formatBudgetRupiah(chosenEstimate),
      typicalErrorText: formatBudgetRupiah(chosenMae),
      topCategoryName: topCategory?.category || '-',
      topCategoryAmountText: topCategory?.amountText || 'Rp0',
      topCategoryShareText: topCategory?.shareText || '0%',
      secondCategoryName: secondCategory?.category || '-',
      secondCategoryShareText: secondCategory?.shareText || '0%',
    },
    categoryBars,
    monthlyRecent: monthlyRecent.map((row) => ({
      ...row,
      totalWidthPct: Math.round((row.maintenance_cost / maxMonthlyCost) * 100),
      scheduledWidthPct: Math.round((row.scheduled_cost / maxMonthlyCost) * 100),
    })),
    acSchedule: data.ac_schedule,
    methodRows,
    folds: Array.isArray(data.forecast?.folds) ? data.forecast.folds : [],
  };
}
