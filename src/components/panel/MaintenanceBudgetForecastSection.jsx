import { useMemo } from 'react';
import simulatedData from '../../data/maintenanceBudget.simulated.json';
import {
  MAINTENANCE_BUDGET_SCHEDULE_SEPARATION_NOTE,
  MAINTENANCE_BUDGET_SIMULATION_LABEL,
  MAINTENANCE_BUDGET_SIMULATION_NOTE,
  buildMaintenanceBudgetView,
  formatBudgetPercent,
  formatBudgetRupiah,
  formatIsoDayShort,
  formatYearMonthLabel,
} from '../../utils/maintenanceBudget';
import { ChevronDownIcon, InfoIcon } from '../ui/Icons';

export default function MaintenanceBudgetForecastSection() {
  const view = useMemo(() => buildMaintenanceBudgetView(simulatedData), []);

  if (!view.valid) {
    return null;
  }

  return (
    <section
      id="perkiraan-biaya-perawatan"
      aria-labelledby="maintenance-budget-heading"
      data-testid="maintenance-budget-forecast"
      className="space-y-5 border-t border-card-line pt-6"
    >
      {/* Banner SIMULASI jelas di atas */}
      <div
        role="note"
        data-testid="maintenance-budget-simulation-banner"
        className="space-y-1 rounded-2xl border border-simulated-ink/25 bg-simulated-bg px-4 py-3 text-simulated-ink"
      >
        <p className="text-xs font-bold tracking-wide uppercase">
          {MAINTENANCE_BUDGET_SIMULATION_LABEL}
        </p>
        <p className="text-xs leading-relaxed">{MAINTENANCE_BUDGET_SIMULATION_NOTE}</p>
      </div>

      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="maintenance-budget-heading" className="text-[20px] leading-7 font-bold text-ink">
            Perkiraan biaya perawatan
          </h2>
          <span className="inline-flex items-center rounded-full bg-simulated-bg px-2.5 py-0.5 text-[11px] font-bold text-simulated-ink">
            Simulasi
          </span>
        </div>
        <p className="text-sm leading-relaxed text-ink-2">
          Ringkasan contoh simulasi {view.summary.months_count} bulan ({view.summary.periodText},{' '}
          {view.summary.assets_count} kamar simulasi termasuk {view.summary.ac_assets_count} unit AC,{' '}
          {view.summary.events_count} kejadian) untuk membantu memperkirakan cadangan dana bulanan.
        </p>
      </div>

      {/* 2 Kartu Ringkas Bahasa Sehari-hari */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <article className="space-y-2 rounded-2xl border border-card-line bg-surface p-4 shadow-card">
          <p className="text-xs font-semibold text-ink-3">
            Perkiraan dana {view.headline.nextMonthLabel}
          </p>
          <p
            data-testid="maintenance-forecast-next"
            className="text-[26px] leading-8 font-bold tracking-tight text-primary tabular-nums"
          >
            {view.headline.estimateText}
          </p>
          <p className="text-xs leading-relaxed text-ink-2">
            Dihitung dari <strong>{view.headline.chosenMethod}</strong>. Pada 12 bulan uji simulasi,
            selisih rata-ratanya sekitar{' '}
            <strong className="text-ink tabular-nums">{view.headline.typicalErrorText}</strong> per
            bulan, jadi tetap siapkan dana cadangan.
          </p>
        </article>

        <article className="space-y-2 rounded-2xl border border-card-line bg-surface p-4 shadow-card">
          <p className="text-xs font-semibold text-ink-3">Pos biaya terbesar (36 bulan simulasi)</p>
          <p className="text-[26px] leading-8 font-bold tracking-tight text-ink tabular-nums">
            {view.headline.topCategoryName} · {view.headline.topCategoryShareText}
          </p>
          <p className="text-xs leading-relaxed text-ink-2">
            Total simulasi {view.summary.totalCostText} (rata-rata{' '}
            <strong className="text-ink tabular-nums">{view.summary.avgMonthlyCostText}</strong>/bulan).
            Mulai pemeriksaan dari <strong>{view.headline.topCategoryName}</strong> (
            {view.headline.topCategoryAmountText}) dan <strong>{view.headline.secondCategoryName}</strong>{' '}
            ({view.headline.secondCategoryShareText}).
          </p>
        </article>
      </div>

      {/* Grafik Batang Horizontal 0-based: Pengeluaran per Kategori */}
      <div className="space-y-4 rounded-2xl border border-card-line bg-surface p-4 shadow-card sm:p-5">
        <div className="space-y-0.5">
          <h3 className="text-sm font-bold text-ink">Pengeluaran simulasi menurut kategori</h3>
          <p className="text-xs text-ink-3">
            Diurutkan dari biaya terbesar ({view.summary.periodText}). Biaya servis terjadwal sudah
            termasuk di dalam total.
          </p>
        </div>

        <ul className="space-y-3" data-testid="maintenance-pareto-bars">
          {view.categoryBars.map((item) => (
            <li key={item.category} className="space-y-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span className="font-semibold text-ink">{item.category}</span>
                <span className="font-bold text-ink tabular-nums">
                  {item.amountText}{' '}
                  <span className="font-medium text-ink-3">({item.shareText})</span>
                </span>
              </div>
              <div
                role="img"
                aria-label={`${item.category}: ${item.amountText} (${item.shareText} dari total simulasi)`}
                className="h-5 w-full overflow-hidden rounded-lg border border-card-line bg-page"
              >
                <div
                  className={`h-full rounded-lg ${item.isTop ? 'bg-primary' : 'bg-primary/55'}`}
                  style={{ width: `${Math.max(item.widthPct, 4)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Ringkasan Pengeluaran 12 Bulan Terakhir Simulasi */}
      <div className="space-y-4 rounded-2xl border border-card-line bg-surface p-4 shadow-card sm:p-5">
        <div className="space-y-0.5">
          <h3 className="text-sm font-bold text-ink">Biaya bulanan 12 bulan terakhir (simulasi)</h3>
          <p className="text-xs text-ink-3">
            Batang penuh menunjukkan total biaya bulan tersebut; bagian biru tua adalah porsi servis
            terjadwal.
          </p>
        </div>

        <div className="space-y-2">
          {view.monthlyRecent.map((row) => (
            <div key={row.month} className="grid grid-cols-[72px_minmax(0,1fr)_84px] items-center gap-2 text-xs">
              <span className="font-medium text-ink-2 tabular-nums">{row.shortLabel}</span>
              <div
                role="img"
                aria-label={`${row.shortLabel}: total ${row.costText}, terjadwal ${row.scheduledText}`}
                className="relative h-4 w-full overflow-hidden rounded-md bg-page"
              >
                <div
                  className="absolute inset-y-0 left-0 rounded-md bg-primary/35"
                  style={{ width: `${Math.max(row.totalWidthPct, 3)}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 rounded-md bg-primary"
                  style={{ width: `${Math.max(row.scheduledWidthPct, 2)}%` }}
                />
              </div>
              <span className="text-right font-semibold text-ink tabular-nums">{row.costText}</span>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-4 border-t border-card-line pt-2.5 text-[11px] text-ink-3">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-xs bg-primary" />
            <span>Servis terjadwal</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-xs bg-primary/35" />
            <span>Total biaya bulan itu</span>
          </span>
        </div>
      </div>

      {/* Perbandingan Jadwal Servis AC (terpisah dari proyeksi uang) */}
      <div className="space-y-3 rounded-2xl border border-card-line bg-surface p-4 shadow-card sm:p-5">
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-ink">
            Perbandingan jadwal servis AC ({view.acSchedule.horizon_label})
          </h3>
          <p className="flex items-start gap-1.5 rounded-xl bg-page px-3 py-2 text-xs leading-relaxed text-ink-2">
            <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary-strong" />
            <span>{MAINTENANCE_BUDGET_SCHEDULE_SEPARATION_NOTE}</span>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-card-line bg-page p-3">
            <p className="text-ink-3">Jika servis tiap 3 bulan</p>
            <p className="mt-0.5 text-lg font-bold text-ink tabular-nums">
              {view.acSchedule.checks_3m_total} pemeriksaan
            </p>
            <p className="text-[11px] text-ink-3">dalam 6 bulan (4 unit AC simulasi)</p>
          </div>
          <div className="rounded-xl border border-card-line bg-page p-3">
            <p className="text-ink-3">Jika servis tiap 6 bulan</p>
            <p className="mt-0.5 text-lg font-bold text-ink tabular-nums">
              {view.acSchedule.checks_6m_total} pemeriksaan
            </p>
            <p className="text-[11px] text-ink-3">dalam 6 bulan (4 unit AC simulasi)</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-card-line text-ink-3">
              <tr>
                <th className="py-2 pr-3 font-semibold">Unit AC (simulasi)</th>
                <th className="py-2 pr-3 font-semibold whitespace-nowrap">Jadwal 3 bulan</th>
                <th className="py-2 font-semibold whitespace-nowrap">Jadwal 6 bulan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-card-line tabular-nums">
              {view.acSchedule.items.map((item) => (
                <tr key={item.room_code}>
                  <td className="py-2.5 pr-3 font-semibold text-ink whitespace-nowrap">
                    {item.room_code}
                  </td>
                  <td className="py-2.5 pr-3 whitespace-nowrap">
                    <span className="text-ink-2">{formatIsoDayShort(item.interval_3m_due)}</span>
                    {item.interval_3m_overdue && (
                      <span className="ml-1.5 inline-flex rounded-full bg-unconfirmed-bg px-2 py-0.5 text-[10px] font-bold text-unconfirmed-ink">
                        Lewat
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 text-ink-2 whitespace-nowrap">
                    {formatIsoDayShort(item.interval_6m_due)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bagian Teknis Tertutup Bawaan untuk Analis */}
      <details
        data-testid="maintenance-forecast-details"
        className="group rounded-2xl border border-card-line bg-surface shadow-card"
      >
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl p-4 select-none sm:p-5 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 space-y-0.5">
            <span className="block text-[15px] leading-6 font-semibold text-ink">
              Detail untuk analis
            </span>
            <span className="block text-xs leading-relaxed text-ink-2">
              Buka untuk melihat perbandingan 3 metode uji bergulir, metrik galat, dan rincian 12
              bulan uji.
            </span>
          </span>
          <ChevronDownIcon className="h-5 w-5 shrink-0 text-ink-2 transition-transform group-open:rotate-180" />
        </summary>

        <div className="space-y-5 border-t border-card-line p-4 sm:p-5">
          <p className="text-xs leading-relaxed text-ink-2">
            Latih awal 24 bulan lalu diperluas 1 bulan tiap putaran pada 12 bulan uji (Des 2025 –
            Nov 2026), seed {view.seed}. Model Ridge (α = 1) memakai lag 1, 2, 3, dan 12 bulan.
            Metode ilustrasi dipilih dari MAE terendah (seri: RMSE terendah). Galat uji historis
            tidak menjamin ketepatan pada bulan mendatang.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-card-line text-ink-3">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Metode</th>
                  <th className="py-2 pr-3 text-right font-semibold whitespace-nowrap">MAE</th>
                  <th className="py-2 pr-3 text-right font-semibold whitespace-nowrap">RMSE</th>
                  <th className="py-2 pr-3 text-right font-semibold whitespace-nowrap">WAPE</th>
                  <th className="py-2 text-right font-semibold whitespace-nowrap">
                    Estimasi {formatYearMonthLabel('2026-12', false)}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-line tabular-nums">
                {view.methodRows.map((row) => (
                  <tr key={row.name}>
                    <td className="py-2.5 pr-3 font-semibold text-ink whitespace-nowrap">
                      {row.name}
                      {row.isChosen && (
                        <span className="ml-1.5 inline-flex rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-bold text-primary-strong">
                          Pilihan ilustrasi
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-right text-ink-2 whitespace-nowrap">
                      {formatBudgetRupiah(row.mae)}
                    </td>
                    <td className="py-2.5 pr-3 text-right text-ink-2 whitespace-nowrap">
                      {formatBudgetRupiah(row.rmse)}
                    </td>
                    <td className="py-2.5 pr-3 text-right text-ink-2 whitespace-nowrap">
                      {formatBudgetPercent(row.wape, 2)}
                    </td>
                    <td className="py-2.5 text-right font-bold text-ink whitespace-nowrap">
                      {formatBudgetRupiah(row.nextEstimate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-card-line text-ink-3">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Bulan uji</th>
                  <th className="py-2 pr-3 text-right font-semibold whitespace-nowrap">Aktual</th>
                  <th className="py-2 pr-3 text-right font-semibold whitespace-nowrap">
                    Rata-rata 3 bln
                  </th>
                  <th className="py-2 pr-3 text-right font-semibold whitespace-nowrap">
                    Bulan terakhir
                  </th>
                  <th className="py-2 text-right font-semibold whitespace-nowrap">Ridge</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-line tabular-nums">
                {view.folds.map((fold) => (
                  <tr key={fold.target}>
                    <td className="py-2 pr-3 font-medium text-ink whitespace-nowrap">
                      {formatYearMonthLabel(fold.target, false)}
                    </td>
                    <td className="py-2 pr-3 text-right font-semibold text-ink whitespace-nowrap">
                      {formatBudgetRupiah(fold.actual)}
                    </td>
                    <td className="py-2 pr-3 text-right text-ink-2 whitespace-nowrap">
                      {formatBudgetRupiah(fold.predicted['Rata-rata 3 bulan'])}
                    </td>
                    <td className="py-2 pr-3 text-right text-ink-2 whitespace-nowrap">
                      {formatBudgetRupiah(fold.predicted['Bulan terakhir'])}
                    </td>
                    <td className="py-2 text-right text-ink-2 whitespace-nowrap">
                      {formatBudgetRupiah(fold.predicted.Ridge)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </details>
    </section>
  );
}
