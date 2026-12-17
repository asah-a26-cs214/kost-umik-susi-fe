import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  downloadAdminIndicatorsCsv,
  getAdminDailyRecapCsvText,
  getAdminIndicators,
  getAdminSummary,
} from '../api/admin';
import { getAdminErrorMessage } from '../utils/adminError';
import {
  DEFAULT_INDICATOR_PERIOD,
  INDICATOR_CHATBOT_PRIVACY_NOTE,
  INDICATOR_CHATBOT_TITLE,
  INDICATOR_CSV_PRIVACY_NOTE,
  INDICATOR_DOWNLOAD_TITLE,
  INDICATOR_OCCUPANCY_TITLE,
  INDICATOR_PAGE_TITLE,
  INDICATOR_PERIOD_OPTIONS,
  INDICATOR_RECORDED_DISCLAIMER,
  INDICATOR_TRAFFIC_DISCLAIMER,
  INDICATOR_TRAFFIC_TITLE,
  INDICATOR_UNANSWERED_EMPTY_MESSAGE,
  INDICATOR_UNANSWERED_NOTE,
  formatIndonesianDate,
  formatPercentId,
  hasNonDefaultIndicatorFilter,
  houseLabelId,
  parseIndicatorSearchParams,
  vacantDaysText,
} from '../utils/indicators';
import {
  INDICATOR_SOURCE_NOTE,
  buildIndicatorActionItems,
  buildIndicatorSummaryCards,
  buildSourceClickBars,
  buildWeeklyClickSeries,
  computePrevious30dComparison,
  parseDailyRecapCsv,
} from '../utils/indicatorsOverview';
import {
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  ChevronDownIcon,
  DownloadIcon,
  InfoIcon,
  LoadingIcon,
  RotateIcon,
} from '../components/ui/Icons';
import { buttonClass } from '../components/ui/buttonClass';
import OccupancyCyclesView from '../components/indicators/OccupancyCyclesView';
import PromotionChannelInsightsSection from '../components/indicators/PromotionChannelInsightsSection';
import IndicatorSimpleCharts from '../components/indicators/IndicatorSimpleCharts';
import DemoBanner from '../components/panel/DemoBanner';
import {
  PANEL_DEMO_CSV_DISABLED_NOTE,
  getDashboardDemoData,
  getIndicatorsDemoData,
  getOccupancyCyclesDemoData,
} from '../utils/panelDemo';

const FIELD_LABEL_CLASS = 'block text-[13px] leading-[18px] font-semibold text-ink';
const FIELD_INPUT_CLASS =
  'block min-h-11 w-full rounded-xl border border-control-line bg-surface px-3 py-2 text-sm text-ink focus:border-primary';

function trendBadgeClass(direction) {
  if (direction === 'up') {
    return 'bg-available-bg text-available-ink';
  }
  if (direction === 'down') {
    return 'bg-unconfirmed-bg text-unconfirmed-ink';
  }
  return 'bg-page text-ink-2';
}

function SummaryCard({ card }) {
  const valueTone =
    card.tone === 'primary'
      ? 'text-primary'
      : card.tone === 'warning'
        ? 'text-unconfirmed-ink'
        : 'text-ink';

  return (
    <article
      data-testid={`summary-card-${card.id}`}
      className="flex flex-col justify-between gap-3 rounded-2xl border border-card-line bg-surface p-4 shadow-card"
    >
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-ink-2">{card.title}</p>
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <p className={`text-[30px] leading-9 font-extrabold tracking-tight tabular-nums ${valueTone}`}>
            {card.value}
          </p>
          {card.unit && <span className="text-xs font-semibold text-ink-3">{card.unit}</span>}
        </div>
        <p className="text-[13px] leading-relaxed text-ink-2">{card.meaning}</p>
      </div>

      <div
        className={`inline-flex w-fit max-w-full items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs leading-snug font-semibold ${trendBadgeClass(card.trend.direction)}`}
      >
        {card.trend.direction === 'up' && <ArrowUpIcon className="h-3.5 w-3.5 shrink-0" />}
        {card.trend.direction === 'down' && <ArrowDownIcon className="h-3.5 w-3.5 shrink-0" />}
        <span>{card.trend.text}</span>
      </div>
    </article>
  );
}

export default function AdminIndicatorsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const isCyclesView = searchParams.get('siklus') === '1';
  const isDemo = searchParams.get('demo') === '1';
  const filter = useMemo(() => parseIndicatorSearchParams(searchParams), [searchParams]);
  const nonDefault = hasNonDefaultIndicatorFilter(filter);

  const [state, setState] = useState({
    key: null,
    error: '',
    data: null,
    summaryData: null,
    dailyRows: [],
    dailyAvailable: true,
  });
  const [reloadToken, setReloadToken] = useState(0);
  const [downloading, setDownloading] = useState('');
  const [downloadError, setDownloadError] = useState('');

  const demoIndicators = useMemo(
    () => (isDemo && !isCyclesView ? getIndicatorsDemoData() : null),
    [isDemo, isCyclesView],
  );
  const demoSummary = useMemo(
    () => (isDemo && !isCyclesView ? getDashboardDemoData() : null),
    [isDemo, isCyclesView],
  );
  const demoCycles = useMemo(
    () => (isDemo && isCyclesView ? getOccupancyCyclesDemoData() : null),
    [isDemo, isCyclesView],
  );

  const requestKey = `${filter.rumah}|${filter.ac}|${filter.periode}|${reloadToken}`;
  const isLoading = !isCyclesView && !isDemo && state.key !== requestKey;

  useEffect(() => {
    if (isCyclesView || isDemo) return undefined;
    let active = true;

    async function load() {
      try {
        const [indicatorsData, summaryRes, dailyCsvRes] = await Promise.all([
          getAdminIndicators(filter),
          getAdminSummary().catch(() => null),
          getAdminDailyRecapCsvText()
            .then((text) => ({ ok: true, rows: parseDailyRecapCsv(text) }))
            .catch(() => ({ ok: false, rows: [] })),
        ]);
        if (active) {
          setState({
            key: requestKey,
            error: '',
            data: indicatorsData,
            summaryData: summaryRes,
            dailyRows: dailyCsvRes.rows,
            dailyAvailable: dailyCsvRes.ok,
          });
        }
      } catch (err) {
        if (active) {
          setState({
            key: requestKey,
            error: getAdminErrorMessage(err, 'Indikator usaha belum bisa dimuat.'),
            data: null,
            summaryData: null,
            dailyRows: [],
            dailyAvailable: false,
          });
        }
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [filter, requestKey, isCyclesView, isDemo]);

  function handleFilterSubmit(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const nextParams = new URLSearchParams();
    if (isDemo) nextParams.set('demo', '1');
    const rumah = String(fd.get('rumah') || '');
    const ac = String(fd.get('ac') || '');
    const periode = String(fd.get('periode') || DEFAULT_INDICATOR_PERIOD);
    if (rumah) nextParams.set('rumah', rumah);
    if (ac) nextParams.set('ac', ac);
    if (periode && periode !== DEFAULT_INDICATOR_PERIOD) nextParams.set('periode', periode);
    setSearchParams(nextParams);
  }

  function handleResetFilter() {
    setSearchParams(isDemo ? { demo: '1' } : {});
  }

  async function handleDownloadCsv(jenis) {
    setDownloading(jenis);
    setDownloadError('');
    try {
      const { blob, filename } = await downloadAdminIndicatorsCsv(jenis);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setDownloadError(getAdminErrorMessage(err, 'Gagal mengunduh berkas CSV.'));
    } finally {
      setDownloading('');
    }
  }

  const activeData = isDemo ? demoIndicators : state.data;
  const activeSummaryData = isDemo ? demoSummary : state.summaryData;
  const activeDailyRows = useMemo(
    () => (isDemo ? demoIndicators?.daily_series || [] : state.dailyRows),
    [isDemo, demoIndicators, state.dailyRows],
  );
  const dailyAvailable = isDemo ? true : state.dailyAvailable;

  const occupancy = activeData?.occupancy;
  const traffic = activeData?.traffic;
  const chat = activeData?.chat;
  const promotionChannels = activeData?.promotion_channels;

  const comparison = useMemo(
    () =>
      computePrevious30dComparison(
        activeDailyRows,
        traffic?.period?.start,
        traffic?.period?.end,
        traffic
          ? {
              visits: traffic.total_visits,
              waClicks: traffic.total_wa_clicks ?? traffic.total_clicks,
            }
          : null,
      ),
    [activeDailyRows, traffic],
  );

  const summaryCards = useMemo(
    () =>
      activeData
        ? buildIndicatorSummaryCards({
            occupancy,
            traffic,
            summaryData: activeSummaryData,
            comparison,
          })
        : [],
    [activeData, occupancy, traffic, activeSummaryData, comparison],
  );

  const actionItems = useMemo(
    () =>
      activeData
        ? buildIndicatorActionItems({
            summaryData: activeSummaryData,
            occupancy,
            traffic,
            chat,
          })
        : [],
    [activeData, activeSummaryData, occupancy, traffic, chat],
  );

  const sourceBars = useMemo(() => buildSourceClickBars(traffic), [traffic]);

  const weeklySeries = useMemo(
    () => buildWeeklyClickSeries(activeDailyRows, traffic?.period?.end, 4),
    [activeDailyRows, traffic?.period?.end],
  );

  if (isCyclesView) {
    return (
      <OccupancyCyclesView
        demoData={demoCycles}
        backHref={isDemo ? '/admin/indikator?demo=1' : '/admin/indikator'}
      />
    );
  }

  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 pt-6 sm:space-y-6 sm:px-6 lg:px-8 lg:pt-8">
      {isDemo && <DemoBanner returnTo="/admin/indikator" />}

      <header className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-[22px] leading-7 font-bold tracking-tight text-ink sm:text-[24px] sm:leading-8">
              {INDICATOR_PAGE_TITLE}
            </h1>
            <p className="text-sm leading-relaxed text-ink-2">
              Ringkasan cepat kondisi kamar, klik WhatsApp, dan langkah yang perlu dicek.
            </p>
          </div>
          {!isDemo && (
            <Link
              to="/admin/indikator?demo=1"
              className={buttonClass({ variant: 'outline', size: 'md' })}
            >
              <span>Lihat mode demo</span>
            </Link>
          )}
        </div>

        {activeData && (
          <div
            data-testid="indicator-source-meta"
            className="space-y-0.5 rounded-xl border border-card-line bg-surface/80 px-3.5 py-2.5 text-xs leading-relaxed text-ink-2"
          >
            <p className="font-semibold text-ink">
              Periode: {traffic?.period?.label || '30 hari terakhir (WIB)'}
              {occupancy?.data_recorded_since
                ? ` · Catatan kamar sejak ${formatIndonesianDate(occupancy.data_recorded_since)}`
                : ''}
            </p>
            <p>{INDICATOR_SOURCE_NOTE}</p>
          </div>
        )}
      </header>

      {isLoading ? (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-card-line bg-surface p-6 text-sm font-medium text-ink-2 shadow-card"
        >
          <LoadingIcon className="h-5 w-5 animate-spin text-primary" />
          <span>Memuat indikator usaha…</span>
        </div>
      ) : (!isDemo && state.error) || !activeData ? (
        <div className="space-y-4 rounded-2xl border border-card-line bg-surface p-6 text-center shadow-card">
          <span
            aria-hidden="true"
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-error-bg text-error-ink"
          >
            <InfoIcon className="h-6 w-6" />
          </span>
          <div className="space-y-1">
            <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
              Indikator usaha belum bisa dimuat
            </h2>
            <p role="alert" className="text-sm text-ink-2">
              {state.error || 'Terjadi gangguan saat memuat data indikator.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReloadToken((n) => n + 1)}
            className={buttonClass({ variant: 'primary', size: 'md' })}
          >
            <RotateIcon className="h-4 w-4" />
            <span>Coba lagi</span>
          </button>
        </div>
      ) : (
        <>
          {/* 1. Baris 4 kartu ringkas paling atas */}
          <section
            aria-label="Ringkasan utama indikator usaha"
            data-testid="indicator-summary-cards"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            {summaryCards.map((card) => (
              <SummaryCard key={card.id} card={card} />
            ))}
          </section>

          {/* 2. Yang perlu dilakukan (maksimal 3 tindakan konkret) */}
          <section
            aria-labelledby="indicator-actions-title"
            data-testid="indicator-actions"
            className="space-y-3 rounded-2xl border border-card-line bg-surface p-4 shadow-card sm:p-5"
          >
            <div className="space-y-0.5">
              <h2
                id="indicator-actions-title"
                className="text-[18px] leading-[26px] font-semibold text-ink"
              >
                Yang perlu dilakukan
              </h2>
              <p className="text-xs text-ink-2">
                Langkah paling penting berdasarkan catatan kamar, perawatan, dan katalog saat ini.
              </p>
            </div>

            {actionItems.length === 0 ? (
              <p className="rounded-xl border border-card-line bg-page px-3.5 py-3 text-sm text-ink-2">
                Tidak ada tindakan mendesak saat ini. Kondisi kamar, perawatan, dan catatan terlihat
                rapi.
              </p>
            ) : (
              <ol className="divide-y divide-card-line">
                {actionItems.map((item, idx) => (
                  <li
                    key={item.id}
                    className="flex flex-col gap-3 py-3 first:pt-1 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] bg-primary-soft text-xs font-bold text-primary-strong"
                      >
                        {idx + 1}
                      </span>
                      <p className="pt-0.5 text-sm leading-relaxed text-ink">{item.text}</p>
                    </div>
                    <Link
                      to={item.to}
                      className={`${buttonClass({ variant: 'outline', size: 'md' })} w-full shrink-0 sm:w-auto`}
                    >
                      <span>{item.actionLabel}</span>
                      <ArrowRightIcon className="h-4 w-4" />
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {/* 3. Grafik sederhana bebas istilah statistik */}
          <IndicatorSimpleCharts
            sourceBars={sourceBars}
            weeklySeries={weeklySeries}
            periodLabel={traffic?.period?.label}
            dailyAvailable={dailyAvailable}
          />

          {/* 4. Bagian "Rincian" tertutup secara bawaan */}
          <details
            data-testid="indicator-details"
            className="group rounded-2xl border border-card-line bg-surface shadow-card"
          >
            <summary className="flex min-h-11 list-none items-center justify-between gap-3 rounded-2xl p-4 select-none sm:p-5 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 space-y-0.5">
                <span className="block text-[16px] leading-6 font-semibold text-ink">Rincian</span>
                <span className="block text-xs leading-relaxed text-ink-2">
                  Buka untuk melihat saringan kamar, tabel keterisian, siklus hunian, perbandingan
                  saluran 2×28 hari, topik chatbot belum terjawab, dan unduh CSV.
                </span>
              </span>
              <ChevronDownIcon className="h-5 w-5 shrink-0 text-ink-2 transition-transform group-open:rotate-180" />
            </summary>

            <div className="space-y-6 border-t border-card-line p-4 sm:p-5">
              {/* Tautan analisis lanjutan: Siklus hunian & Lab uji promosi */}
              <div className="flex flex-wrap gap-2.5">
                <Link
                  to={isDemo ? '/admin/indikator?siklus=1&demo=1' : '/admin/indikator?siklus=1'}
                  className={buttonClass({ variant: 'outline', size: 'md' })}
                >
                  <span>Siklus hunian & perawatan per kamar</span>
                </Link>
                <Link
                  to="/admin/lab-promosi"
                  className={buttonClass({ variant: 'outline', size: 'md' })}
                >
                  <span>Lab uji promosi A/B</span>
                </Link>
              </div>

              {/* Form Filter untuk tabel keterisian */}
              <form
                key={`${filter.rumah}-${filter.ac}-${filter.periode}`}
                onSubmit={handleFilterSubmit}
                className="space-y-3 rounded-2xl border border-card-line bg-page p-4"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <label htmlFor="ind-rumah" className={FIELD_LABEL_CLASS}>
                      Rumah
                    </label>
                    <select
                      id="ind-rumah"
                      name="rumah"
                      defaultValue={filter.rumah}
                      className={FIELD_INPUT_CLASS}
                    >
                      <option value="">Semua rumah</option>
                      <option value="depan">Rumah depan</option>
                      <option value="belakang">Rumah belakang</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="ind-ac" className={FIELD_LABEL_CLASS}>
                      AC
                    </label>
                    <select
                      id="ind-ac"
                      name="ac"
                      defaultValue={filter.ac}
                      className={FIELD_INPUT_CLASS}
                    >
                      <option value="">Semua</option>
                      <option value="ya">AC</option>
                      <option value="tidak">Non-AC</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="ind-periode" className={FIELD_LABEL_CLASS}>
                      Periode keterisian
                    </label>
                    <select
                      id="ind-periode"
                      name="periode"
                      defaultValue={filter.periode}
                      className={FIELD_INPUT_CLASS}
                    >
                      {INDICATOR_PERIOD_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button type="submit" className={buttonClass({ variant: 'primary', size: 'md' })}>
                    Terapkan
                  </button>
                  {nonDefault && (
                    <button
                      type="button"
                      onClick={handleResetFilter}
                      className={buttonClass({ variant: 'outline', size: 'md' })}
                    >
                      Reset filter
                    </button>
                  )}
                </div>
              </form>

              {/* Rincian 1: Keterisian & kamar kosong */}
              <section aria-labelledby="occupancy-title" className="space-y-4">
                <h2
                  id="occupancy-title"
                  className="text-[18px] leading-[26px] font-semibold text-ink"
                >
                  {INDICATOR_OCCUPANCY_TITLE}
                </h2>

                {!occupancy.has_real_verified_rooms ? (
                  <div className="space-y-3 rounded-2xl border border-card-line bg-page p-4">
                    <p className="text-sm font-semibold text-ink">
                      Belum ada kamar asli terverifikasi untuk dihitung indikator keterisiannya.
                    </p>
                    <Link
                      to="/admin/kamar"
                      className={buttonClass({ variant: 'outline', size: 'md' })}
                    >
                      Kelola kamar
                    </Link>
                  </div>
                ) : !occupancy.has_matching_rooms ? (
                  <div className="space-y-3 rounded-2xl border border-card-line bg-page p-4">
                    <p className="text-sm font-semibold text-ink">
                      Tidak ada kamar asli terverifikasi yang cocok dengan saringan ini.
                    </p>
                    <button
                      type="button"
                      onClick={handleResetFilter}
                      className={buttonClass({ variant: 'outline', size: 'md' })}
                    >
                      Reset filter
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="space-y-1 rounded-2xl border border-card-line bg-page p-4 text-sm">
                      {occupancy.data_recorded_since && (
                        <p className="font-bold text-ink">
                          Data tercatat sejak {formatIndonesianDate(occupancy.data_recorded_since)}
                        </p>
                      )}
                      <p className="text-[13px] text-ink-2">{INDICATOR_RECORDED_DISCLAIMER}</p>
                    </div>

                    {occupancy.longest_vacant_room &&
                      occupancy.longest_vacant_room.vacant_days !== null && (
                        <div className="space-y-1 rounded-2xl border border-card-line bg-page p-4">
                          <p className="text-xs font-semibold tracking-wide text-ink-3 uppercase">
                            Kamar kosong terlama
                          </p>
                          <p className="text-base font-bold text-ink">
                            Kamar {occupancy.longest_vacant_room.code} (
                            {occupancy.longest_vacant_room.room_type})
                          </p>
                          <p className="text-sm font-semibold text-primary">
                            {vacantDaysText(occupancy.longest_vacant_room.vacant_days)}
                          </p>
                          <p className="text-xs text-ink-2">
                            {houseLabelId(occupancy.longest_vacant_room.house)} ·{' '}
                            {occupancy.longest_vacant_room.has_ac ? 'AC' : 'Non-AC'}
                          </p>
                        </div>
                      )}

                    <div className="rounded-2xl border border-card-line bg-surface p-4">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm tabular-nums">
                          <thead>
                            <tr className="border-b border-card-line text-xs text-ink-3">
                              <th className="py-2 pr-3 font-semibold">Bulan</th>
                              <th className="py-2 pr-3 text-right font-semibold">Terisi</th>
                              <th className="py-2 pr-3 text-right font-semibold">Tersedia</th>
                              <th className="py-2 pr-3 text-right font-semibold">Keterisian</th>
                              <th className="py-2 text-right font-semibold">Belum terkonfirmasi</th>
                            </tr>
                          </thead>
                          <tbody>
                            {occupancy.months.map((row) => (
                              <tr
                                key={row.month_key}
                                className="border-b border-card-line last:border-b-0"
                              >
                                <td className="py-2.5 pr-3 font-semibold text-ink">
                                  {row.month_label}
                                </td>
                                <td className="py-2.5 pr-3 text-right text-ink">
                                  {row.occupied_days} hari
                                </td>
                                <td className="py-2.5 pr-3 text-right text-ink">
                                  {row.available_days} hari
                                </td>
                                <td className="py-2.5 pr-3 text-right font-bold text-ink">
                                  {formatPercentId(row.occupancy_rate)}
                                </td>
                                <td className="py-2.5 text-right text-ink-2">
                                  {row.unconfirmed_days} hari
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="mt-3 text-xs text-ink-3">
                        Rumus keterisian: hari terisi dibagi (hari terisi + hari tersedia). Hari
                        belum terkonfirmasi ditampilkan terpisah.
                      </p>
                    </div>

                    <div className="space-y-2 rounded-2xl border border-card-line bg-surface p-4">
                      <h3 className="text-sm font-bold text-ink">Kamar tersedia saat ini</h3>
                      {occupancy.vacant_rooms.length === 0 ? (
                        <p className="text-sm text-ink-2">
                          Tidak ada kamar asli terverifikasi berstatus tersedia saat ini.
                        </p>
                      ) : (
                        <ul className="divide-y divide-card-line">
                          {occupancy.vacant_rooms.map((item) => (
                            <li
                              key={item.code}
                              className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-ink">
                                  Kamar {item.code}{' '}
                                  <span className="font-normal text-ink-2">({item.room_type})</span>
                                </p>
                                <p className="text-xs text-ink-3">
                                  {houseLabelId(item.house)} · {item.has_ac ? 'AC' : 'Non-AC'}
                                </p>
                              </div>
                              <p className="text-sm font-semibold text-ink tabular-nums">
                                {vacantDaysText(item.vacant_days)}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </section>

              {/* Rincian 2: Sumber promosi & saringan 30 hari */}
              <section aria-labelledby="traffic-title" className="space-y-4">
                <div>
                  <h2
                    id="traffic-title"
                    className="text-[18px] leading-[26px] font-semibold text-ink"
                  >
                    {INDICATOR_TRAFFIC_TITLE}
                  </h2>
                  {traffic.period?.label && (
                    <p className="text-[13px] text-ink-3">{traffic.period.label}</p>
                  )}
                </div>

                <div className="rounded-2xl border border-card-line bg-surface p-4">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm tabular-nums">
                      <thead>
                        <tr className="border-b border-card-line text-xs text-ink-3">
                          <th className="py-2 pr-3 font-semibold">Sumber</th>
                          <th className="py-2 pr-3 text-right font-semibold">Kunjungan</th>
                          <th className="py-2 pr-3 text-right font-semibold">Klik WA</th>
                          <th className="py-2 text-right font-semibold">Klik / kunjungan</th>
                        </tr>
                      </thead>
                      <tbody>
                        {traffic.by_source.map((row) => (
                          <tr key={row.source} className="border-b border-card-line last:border-b-0">
                            <td className="py-2.5 pr-3 font-semibold text-ink">{row.label}</td>
                            <td className="py-2.5 pr-3 text-right text-ink">{row.visits}</td>
                            <td className="py-2.5 pr-3 text-right text-ink">{row.wa_clicks}</td>
                            <td className="py-2.5 text-right font-semibold text-ink">
                              {formatPercentId(row.clicks_per_visit)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="space-y-2 rounded-2xl border border-card-line bg-surface p-4">
                  <h3 className="text-sm font-bold text-ink">
                    Pemakaian saringan katalog (30 hari terakhir)
                  </h3>
                  <dl className="divide-y divide-card-line text-sm">
                    {traffic.filter_usage.map((item) => (
                      <div
                        key={item.key}
                        className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                      >
                        <dt className="text-ink-2">{item.label}</dt>
                        <dd className="text-right font-bold text-ink tabular-nums">{item.count}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <p
                  role="note"
                  className="rounded-2xl border border-card-line bg-page p-4 text-[13px] text-ink-2"
                >
                  {INDICATOR_TRAFFIC_DISCLAIMER}
                </p>
              </section>

              {/* Rincian 3: Perbandingan saluran promosi (2×28 hari resmi) */}
              <PromotionChannelInsightsSection data={promotionChannels} isDemo={isDemo} />

              {/* Rincian 4: Aktivitas chatbot & topik belum terjawab */}
              <section aria-labelledby="chatbot-indicators-title" className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2
                      id="chatbot-indicators-title"
                      className="text-[18px] leading-[26px] font-semibold text-ink"
                    >
                      {INDICATOR_CHATBOT_TITLE}
                    </h2>
                    {chat.period?.label && (
                      <p className="text-[13px] text-ink-3">{chat.period.label}</p>
                    )}
                  </div>
                  <Link
                    to={isDemo ? '/admin/chatbot?demo=1' : '/admin/chatbot'}
                    className={buttonClass({ variant: 'outline', size: 'sm' })}
                  >
                    <span>Lihat riwayat jawaban chatbot</span>
                  </Link>
                </div>

                {chat.total_questions === 0 ? (
                  <div className="space-y-2 rounded-2xl border border-card-line bg-page p-4">
                    <p className="text-sm font-semibold text-ink">
                      Belum ada pertanyaan chatbot pada periode ini.
                    </p>
                    <p className="text-[13px] text-ink-2">{INDICATOR_CHATBOT_PRIVACY_NOTE}</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1 rounded-2xl border border-card-line bg-page p-4">
                        <p className="text-xs font-semibold text-ink-3">Terjawab langsung</p>
                        <p className="text-xl font-bold text-primary tabular-nums">
                          {formatPercentId(chat.answered_rate)}
                        </p>
                        <p className="text-xs text-ink-2">
                          {chat.answered_count} dari {chat.total_questions} pertanyaan
                        </p>
                      </div>
                      <div className="space-y-1 rounded-2xl border border-card-line bg-page p-4">
                        <p className="text-xs font-semibold text-ink-3">Fallback / dialihkan</p>
                        <p className="text-xl font-bold text-ink tabular-nums">
                          {formatPercentId(chat.fallback_rate)}
                        </p>
                        <p className="text-xs text-ink-2">
                          {chat.fallback_count} dari {chat.total_questions} pertanyaan
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-card-line bg-surface p-4">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm tabular-nums">
                          <thead>
                            <tr className="border-b border-card-line text-xs text-ink-3">
                              <th className="py-2 pr-3 font-semibold">Kategori pertanyaan (intent)</th>
                              <th className="py-2 text-right font-semibold">Jumlah</th>
                            </tr>
                          </thead>
                          <tbody>
                            {chat.by_intent.map((row) => (
                              <tr
                                key={row.intent}
                                className="border-b border-card-line last:border-b-0"
                              >
                                <td className="py-2 pr-3 font-medium text-ink">{row.label}</td>
                                <td className="py-2 text-right font-bold text-ink">{row.count}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="mt-3 text-xs text-ink-3">{INDICATOR_CHATBOT_PRIVACY_NOTE}</p>
                    </div>

                    <div className="space-y-3 rounded-2xl border border-card-line bg-surface p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-ink">
                          Topik chatbot yang belum terjawab (30 hari terakhir)
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          <Link
                            to={
                              isDemo
                                ? '/admin/chatbot?fallback=1&demo=1'
                                : '/admin/chatbot?fallback=1'
                            }
                            className={buttonClass({ variant: 'outline', size: 'sm' })}
                          >
                            <span>Periksa jawaban fallback</span>
                          </Link>
                          <Link
                            to="/admin/faq"
                            className={buttonClass({ variant: 'outline', size: 'sm' })}
                          >
                            <span>Kelola FAQ</span>
                          </Link>
                        </div>
                      </div>
                      {Array.isArray(chat.unanswered_topics) &&
                      chat.unanswered_topics.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-sm tabular-nums">
                            <thead>
                              <tr className="border-b border-card-line text-xs text-ink-3">
                                <th className="py-2 pr-3 font-semibold">Topik terdekat</th>
                                <th className="py-2 pr-3 text-right font-semibold">
                                  Belum ada info
                                </th>
                                <th className="py-2 pr-3 text-right font-semibold">
                                  Terjawab sebagian
                                </th>
                                <th className="py-2 text-right font-semibold">
                                  Dialihkan ke pengelola
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {chat.unanswered_topics.map((row) => (
                                <tr
                                  key={row.intent}
                                  className="border-b border-card-line last:border-b-0"
                                >
                                  <td className="py-2 pr-3 font-medium text-ink">{row.label}</td>
                                  <td className="py-2 pr-3 text-right text-ink">{row.no_info}</td>
                                  <td className="py-2 pr-3 text-right text-ink">{row.partial}</td>
                                  <td className="py-2 text-right font-bold text-ink">
                                    {row.handed_off}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-sm text-ink-2">{INDICATOR_UNANSWERED_EMPTY_MESSAGE}</p>
                      )}
                      <p className="text-xs text-ink-3">{INDICATOR_UNANSWERED_NOTE}</p>
                    </div>
                  </div>
                )}
              </section>

              {/* Rincian 5: Unduh CSV */}
              <section aria-labelledby="download-title" className="space-y-3">
                <h2
                  id="download-title"
                  className="text-[18px] leading-[26px] font-semibold text-ink"
                >
                  {INDICATOR_DOWNLOAD_TITLE}
                </h2>
                <div className="space-y-3 rounded-2xl border border-card-line bg-page p-4">
                  <p className="text-[13px] text-ink-2">
                    {isDemo ? PANEL_DEMO_CSV_DISABLED_NOTE : INDICATOR_CSV_PRIVACY_NOTE}
                  </p>
                  {downloadError && (
                    <p role="alert" className="text-xs font-semibold text-error-ink">
                      {downloadError}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={isDemo || Boolean(downloading)}
                      onClick={() => handleDownloadCsv('status')}
                      className={buttonClass({ variant: 'outline', size: 'md' })}
                    >
                      <DownloadIcon className="h-4 w-4" />
                      <span>
                        {downloading === 'status' ? 'Mengunduh…' : 'Unduh riwayat status (CSV)'}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={isDemo || Boolean(downloading)}
                      onClick={() => handleDownloadCsv('harian')}
                      className={buttonClass({ variant: 'outline', size: 'md' })}
                    >
                      <DownloadIcon className="h-4 w-4" />
                      <span>
                        {downloading === 'harian' ? 'Mengunduh…' : 'Unduh rekap harian (CSV)'}
                      </span>
                    </button>
                  </div>
                </div>
              </section>
            </div>
          </details>
        </>
      )}
    </main>
  );
}
