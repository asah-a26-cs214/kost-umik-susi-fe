import { useMemo, useState } from 'react';
import simulatedData from '../data/arrearsAnalysis.simulated.json';
import {
  ARREARS_MANUAL_REMINDER_DISCLAIMER,
  ARREARS_PAGE_TITLE,
  ARREARS_SIMULATION_LABEL,
  ARREARS_SIMULATION_NOTE,
  GROUP_FILTER_OPTIONS,
  buildArrearsAnalysisView,
  filterSampleContractsByGroup,
  formatPercentId,
  formatRupiahId,
} from '../utils/arrearsAnalysis';
import { CheckIcon, ChevronDownIcon, ClockIcon, InfoIcon } from '../components/ui/Icons';

const TONE_BADGE_CLASS = {
  danger: 'bg-error-bg text-error-ink border border-error-ink/25',
  warning: 'bg-unconfirmed-bg text-unconfirmed-ink border border-unconfirmed-line',
  good: 'bg-available-bg text-available-ink border border-available-ink/25',
};

const TONE_BAR_CLASS = {
  danger: 'bg-error-ink',
  warning: 'bg-unconfirmed-ink',
  good: 'bg-available-ink',
};

const TONE_CARD_ACCENT = {
  danger: 'border-error-ink/30',
  warning: 'border-unconfirmed-line',
  good: 'border-available-ink/30',
};

export default function AdminArrearsAnalysisPage() {
  const [selectedGroup, setSelectedGroup] = useState('all');
  const view = useMemo(() => buildArrearsAnalysisView(simulatedData), []);

  const visibleSamples = useMemo(
    () => (view.valid ? filterSampleContractsByGroup(view.sampleContracts, selectedGroup) : []),
    [view, selectedGroup],
  );

  if (!view.valid) {
    return (
      <main className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
        <p role="alert" className="rounded-2xl bg-error-bg p-4 text-sm font-medium text-error-ink">
          {view.error}
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 pt-6 sm:space-y-6 sm:px-6 lg:px-8 lg:pt-8">
      {/* Banner SIMULASI jelas di bagian paling atas */}
      <header className="space-y-3">
        <div
          role="note"
          data-testid="arrears-simulation-banner"
          className="space-y-1 rounded-2xl border border-simulated-ink/25 bg-simulated-bg px-4 py-3 text-simulated-ink"
        >
          <p className="text-xs font-bold tracking-wide uppercase">{ARREARS_SIMULATION_LABEL}</p>
          <p className="text-xs leading-relaxed">{ARREARS_SIMULATION_NOTE}</p>
        </div>

        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[22px] leading-7 font-bold tracking-tight text-ink sm:text-[24px] sm:leading-8">
              {ARREARS_PAGE_TITLE}
            </h1>
            <span className="inline-flex items-center rounded-full bg-simulated-bg px-2.5 py-0.5 text-[11px] font-bold text-simulated-ink">
              Simulasi
            </span>
          </div>
          <p className="text-sm leading-relaxed text-ink-2">
            Contoh pengelompokan {view.totalContracts} kontrak simulasi berdasarkan kebiasaan bayar (
            {view.trainPeriod}) untuk membantu pengelola menyiapkan daftar pengingat manual sebelum
            tanggal jatuh tempo (tanggal {view.dueDayOfMonth}).
          </p>
        </div>
      </header>

      {/* 3 Kartu Kelompok Penyewa dalam Bahasa Sehari-hari */}
      <section aria-labelledby="arrears-groups-heading" className="space-y-3">
        <h2 id="arrears-groups-heading" className="text-base font-bold text-ink">
          Tiga kelompok kebiasaan bayar (data simulasi)
        </h2>

        <div
          data-testid="arrears-group-cards"
          className="grid grid-cols-1 gap-3.5 lg:grid-cols-3"
        >
          {view.groups.map((group) => (
            <article
              key={group.key}
              data-testid={`arrears-group-${group.key}`}
              className={`flex flex-col justify-between space-y-3.5 rounded-2xl border bg-surface p-4 shadow-card ${TONE_CARD_ACCENT[group.tone]}`}
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-ink">{group.title}</h3>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${TONE_BADGE_CLASS[group.tone]}`}
                  >
                    {group.shortBadge}
                  </span>
                </div>

                <p className="flex items-baseline gap-1.5">
                  <span className="text-[28px] leading-8 font-bold text-ink tabular-nums">
                    {group.size}
                  </span>
                  <span className="text-xs font-medium text-ink-3 tabular-nums">
                    kontrak simulasi ({group.shareText})
                  </span>
                </p>

                <p className="text-xs leading-relaxed text-ink-2">{group.summaryPlain}</p>

                <dl className="grid grid-cols-2 gap-2 rounded-xl border border-card-line bg-page p-2.5 text-xs">
                  <div>
                    <dt className="text-[11px] text-ink-3">Tepat waktu (Jan–Mei)</dt>
                    <dd className="mt-0.5 font-bold text-ink tabular-nums">{group.onTimeText}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-ink-3">Rata-rata sisa belum lunas</dt>
                    <dd className="mt-0.5 font-bold text-ink tabular-nums">
                      {group.avgUnpaidText}
                    </dd>
                  </div>
                  <div className="col-span-2 border-t border-card-line pt-2">
                    <dt className="text-[11px] text-ink-3">
                      Terlambat lagi di bulan berikutnya ({view.holdoutPeriod})
                    </dt>
                    <dd className="mt-0.5 font-bold text-ink tabular-nums">
                      Sekitar {group.laterLateOutOfTen} ({group.laterLatePctText})
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="space-y-1 rounded-xl bg-page p-3 text-xs">
                <p className="flex items-center gap-1.5 font-semibold text-ink">
                  <ClockIcon className="h-3.5 w-3.5 shrink-0 text-primary-strong" />
                  <span>Saran waktu ingatkan: {group.reminderTiming}</span>
                </p>
                <p className="leading-relaxed text-ink-2">{group.reminderAction}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Grafik Batang Sederhana: Porsi Kelompok & Keterlambatan Bulan Berikutnya */}
      <section
        aria-labelledby="arrears-chart-heading"
        data-testid="arrears-simple-charts"
        className="grid grid-cols-1 gap-4 lg:grid-cols-2"
      >
        <div className="space-y-3 rounded-2xl border border-card-line bg-surface p-4 shadow-card sm:p-5">
          <div className="space-y-0.5">
            <h2 id="arrears-chart-heading" className="text-sm font-bold text-ink">
              Porsi tiap kelompok (dari {view.totalContracts} kontrak simulasi)
            </h2>
            <p className="text-xs text-ink-3">Skala mulai dari 0% sampai 100%.</p>
          </div>
          <ul className="space-y-3">
            {view.groups.map((group) => (
              <li key={group.key} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold text-ink">{group.title}</span>
                  <span className="font-bold text-ink tabular-nums">
                    {group.size} ({group.shareText})
                  </span>
                </div>
                <div
                  role="img"
                  aria-label={`${group.title}: ${group.size} dari ${view.totalContracts} kontrak simulasi (${group.shareText})`}
                  className="h-5 w-full overflow-hidden rounded-lg border border-card-line bg-page"
                >
                  <div
                    className={`h-full rounded-lg ${TONE_BAR_CLASS[group.tone]}`}
                    style={{ width: `${Math.max(group.sizeBarWidthPct, 4)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3 rounded-2xl border border-card-line bg-surface p-4 shadow-card sm:p-5">
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold text-ink">
              Berapa yang kembali telat di {view.holdoutPeriod}?
            </h2>
            <p className="text-xs text-ink-3">
              Pengecekan satu bulan setelah pengelompokan (ilustrasi simulasi, bukan jaminan).
            </p>
          </div>
          <ul className="space-y-3">
            {view.groups.map((group) => (
              <li key={group.key} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold text-ink">{group.title}</span>
                  <span className="font-bold text-ink tabular-nums">
                    {group.laterLateOutOfTen} ({group.laterLatePctText})
                  </span>
                </div>
                <div
                  role="img"
                  aria-label={`${group.title}: sekitar ${group.laterLateOutOfTen} terlambat pada ${view.holdoutPeriod}`}
                  className="h-5 w-full overflow-hidden rounded-lg border border-card-line bg-page"
                >
                  <div
                    className={`h-full rounded-lg ${TONE_BAR_CLASS[group.tone]}`}
                    style={{ width: `${Math.max(group.laterLateBarWidthPct, 4)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Saran Pengingat Manual Sebelum Jatuh Tempo (Hanya Daftar, Tanpa WhatsApp Otomatis) */}
      <section
        aria-labelledby="arrears-reminders-heading"
        data-testid="arrears-reminder-guide"
        className="space-y-4 rounded-2xl border border-card-line bg-surface p-4 shadow-card sm:p-5"
      >
        <div className="space-y-1.5">
          <h2 id="arrears-reminders-heading" className="text-base font-bold text-ink">
            Saran daftar pengingat sebelum jatuh tempo (manual)
          </h2>
          <p className="flex items-start gap-2 rounded-xl bg-page px-3 py-2.5 text-xs leading-relaxed text-ink-2">
            <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary-strong" />
            <span>{ARREARS_MANUAL_REMINDER_DISCLAIMER}</span>
          </p>
        </div>

        <ol className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {view.groups.map((group) => (
            <li
              key={group.key}
              className="space-y-2 rounded-xl border border-card-line bg-page p-3.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="font-bold text-ink">{group.title}</span>
                <span
                  className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${TONE_BADGE_CLASS[group.tone]}`}
                >
                  {group.shortBadge}
                </span>
              </div>
              <p className="font-semibold text-primary-strong">{group.reminderTiming}</p>
              <ul className="space-y-1.5 text-ink-2">
                {group.checklistSteps.map((step) => (
                  <li key={step} className="flex items-start gap-1.5 leading-relaxed">
                    <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>

        {/* Contoh Daftar Kontrak Simulasi untuk Latihan Pengecekan Manual */}
        <div className="space-y-3 border-t border-card-line pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-ink">
                Contoh daftar pengecekan (15 kode kontrak simulasi)
              </h3>
              <p className="text-xs text-ink-3">
                Semua kode berawalan <code>SIM-</code> adalah kontrak buatan tanpa nama/identitas
                penghuni asli. Tidak ada tombol kirim pesan otomatis.
              </p>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Saring contoh kontrak simulasi menurut kelompok"
            className="flex flex-wrap gap-2"
          >
            {GROUP_FILTER_OPTIONS.map((opt) => {
              const active = selectedGroup === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedGroup(opt.key)}
                  className={
                    active
                      ? 'on-primary inline-flex min-h-10 items-center rounded-xl bg-primary px-3.5 text-xs font-semibold text-surface'
                      : 'inline-flex min-h-10 items-center rounded-xl border border-control-line bg-surface px-3.5 text-xs font-semibold text-ink-2 hover:bg-page hover:text-ink'
                  }
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <ul className="divide-y divide-card-line overflow-hidden rounded-xl border border-card-line">
            {visibleSamples.map((item) => (
              <li
                key={item.contract_id}
                data-testid="arrears-sample-row"
                className="flex flex-col gap-2 bg-surface px-3.5 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-ink" translate="no">
                      {item.contract_id}
                    </span>
                    <span className="inline-flex rounded-full bg-simulated-bg px-2 py-0.5 text-[10px] font-bold text-simulated-ink">
                      Simulasi
                    </span>
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${TONE_BADGE_CLASS[item.groupTone]}`}
                    >
                      {item.groupTitle}
                    </span>
                  </div>
                  <p className="text-ink-2">{item.habitText}</p>
                  <p className="text-[11px] text-ink-3">
                    Sisa belum lunas simulasi:{' '}
                    <strong className="text-ink tabular-nums">{item.unpaidText}</strong>
                  </p>
                </div>

                <div className="shrink-0 rounded-lg bg-page px-3 py-2 text-[11px] sm:max-w-[230px] sm:text-right">
                  <p className="font-semibold text-ink">{item.shortBadge}</p>
                  <p className="text-ink-2">{item.reminderTiming}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Bagian Teknis Tertutup Bawaan untuk Analis */}
      <details
        data-testid="arrears-analyst-details"
        className="group rounded-2xl border border-card-line bg-surface shadow-card"
      >
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl p-4 select-none sm:p-5 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 space-y-0.5">
            <span className="block text-[15px] leading-6 font-semibold text-ink">
              Detail untuk analis
            </span>
            <span className="block text-xs leading-relaxed text-ink-2">
              Buka untuk melihat fitur RFM, perbandingan K-Means vs Agglomerative, metrik evaluasi,
              dan profil numerik tiap cluster.
            </span>
          </span>
          <ChevronDownIcon className="h-5 w-5 shrink-0 text-ink-2 transition-transform group-open:rotate-180" />
        </summary>

        <div className="space-y-5 border-t border-card-line p-4 sm:p-5">
          <div className="space-y-1.5 text-xs leading-relaxed text-ink-2">
            <p>
              <strong>Fitur RFM per 31 Mei 2026:</strong> <strong>R</strong> (recency: hari sejak
              jatuh tempo terlewat terakhir; 152 jika selalu tepat waktu), <strong>F</strong>{' '}
              (frequency: jumlah tagihan terlambat dari 5 tagihan), <strong>M</strong>{' '}
              (unpaid_share: rasio sisa belum lunas terhadap total tagihan), dan{' '}
              <strong>median_late</strong> (median hari keterlambatan positif). Bulan Juni 2026
              dipisahkan seluruhnya sebagai pemeriksaan deskriptif pasca-pengelompokan.
            </p>
            <p>
              <strong>Konfigurasi:</strong> {view.parameters.scaler} satu kali pada 4 fitur identik
              (seed {view.seed}, k = 3, jarak {view.parameters.metric}). K-Means (n_init ={' '}
              {view.parameters.n_init}) vs Agglomerative (linkage = {view.parameters.linkage}).
              Stabilitas diukur dengan Adjusted Rand Index (ARI) pada {view.repeats} subsampel{' '}
              {Math.round(view.fraction * 100)}% kontrak.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-card-line text-ink-3">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Metode</th>
                  <th className="py-2 pr-3 text-right font-semibold whitespace-nowrap">
                    Silhouette ↑
                  </th>
                  <th className="py-2 pr-3 text-right font-semibold whitespace-nowrap">
                    Davies-Bouldin ↓
                  </th>
                  <th className="py-2 pr-3 text-right font-semibold whitespace-nowrap">
                    Calinski-Harabasz ↑
                  </th>
                  <th className="py-2 pr-3 text-right font-semibold whitespace-nowrap">
                    ARI rata-rata
                  </th>
                  <th className="py-2 text-right font-semibold whitespace-nowrap">ARI terendah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-line tabular-nums">
                {view.methodComparison.map((m) => (
                  <tr key={m.name}>
                    <td className="py-2.5 pr-3 font-semibold text-ink whitespace-nowrap">
                      {m.name}
                      {m.isChosen && (
                        <span className="ml-1.5 inline-flex rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-bold text-primary-strong">
                          Pilihan ilustrasi
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-right text-ink-2">
                      {m.silhouette.toLocaleString('id-ID', {
                        minimumFractionDigits: 3,
                        maximumFractionDigits: 3,
                      })}
                    </td>
                    <td className="py-2.5 pr-3 text-right text-ink-2">
                      {m.daviesBouldin.toLocaleString('id-ID', {
                        minimumFractionDigits: 3,
                        maximumFractionDigits: 3,
                      })}
                    </td>
                    <td className="py-2.5 pr-3 text-right text-ink-2">
                      {m.calinskiHarabasz.toLocaleString('id-ID', {
                        minimumFractionDigits: 3,
                        maximumFractionDigits: 3,
                      })}
                    </td>
                    <td className="py-2.5 pr-3 text-right text-ink-2">
                      {m.ariMean.toLocaleString('id-ID', {
                        minimumFractionDigits: 3,
                        maximumFractionDigits: 3,
                      })}
                    </td>
                    <td className="py-2.5 text-right text-ink-2">
                      {m.ariMin.toLocaleString('id-ID', {
                        minimumFractionDigits: 3,
                        maximumFractionDigits: 3,
                      })}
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
                  <th className="py-2 pr-3 font-semibold">Metode · Grup</th>
                  <th className="py-2 pr-3 text-right font-semibold">n</th>
                  <th className="py-2 pr-3 text-right font-semibold">R (hari)</th>
                  <th className="py-2 pr-3 text-right font-semibold">F</th>
                  <th className="py-2 pr-3 text-right font-semibold">M (%)</th>
                  <th className="py-2 pr-3 text-right font-semibold whitespace-nowrap">
                    Median hari
                  </th>
                  <th className="py-2 pr-3 text-right font-semibold whitespace-nowrap">
                    Sisa rata-rata
                  </th>
                  <th className="py-2 text-right font-semibold whitespace-nowrap">Telat Jun</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-line tabular-nums">
                {view.methodComparison.flatMap((m) =>
                  m.profiles.map((p) => (
                    <tr key={`${m.name}-G${p.cluster}`}>
                      <td className="py-2 pr-3 font-medium text-ink whitespace-nowrap">
                        {m.name} · G{p.cluster}
                      </td>
                      <td className="py-2 pr-3 text-right text-ink-2">{p.size}</td>
                      <td className="py-2 pr-3 text-right text-ink-2">
                        {p.recency.toLocaleString('id-ID', { maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-2 pr-3 text-right text-ink-2">
                        {p.frequency.toLocaleString('id-ID', { maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-2 pr-3 text-right text-ink-2">
                        {formatPercentId(p.unpaid_share, 2)}
                      </td>
                      <td className="py-2 pr-3 text-right text-ink-2">
                        {p.median_late.toLocaleString('id-ID', { maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-2 pr-3 text-right text-ink-2 whitespace-nowrap">
                        {formatRupiahId(p.unpaid)}
                      </td>
                      <td className="py-2 text-right font-semibold text-ink whitespace-nowrap">
                        {formatPercentId(p.later_late_share, 2)}
                      </td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>

          <p className="text-[11px] break-all text-ink-3">
            Sidik matriks terstandar (SHA-256, identik untuk kedua metode):{' '}
            <code className="font-mono">{view.methodComparison[0]?.matrixSha256}</code>
          </p>
        </div>
      </details>
    </main>
  );
}
