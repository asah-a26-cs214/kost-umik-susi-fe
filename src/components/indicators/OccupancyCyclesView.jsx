import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAdminOccupancyCycles } from '../../api/admin';
import { getAdminErrorMessage } from '../../utils/adminError';
import { formatIndonesianDate, houseLabelId } from '../../utils/indicators';
import {
  OCCUPANCY_CYCLES_MAINTENANCE_PENDING_NOTE,
  OCCUPANCY_CYCLES_PRIVACY_NOTE,
  OCCUPANCY_CYCLES_SUBTITLE,
  OCCUPANCY_CYCLES_TITLE,
  cycleCategoryLabel,
  formatCycleCoverageBadge,
  formatMedianVacantText,
  formatOngoingVacantText,
  formatReviewDaysNote,
} from '../../utils/occupancyCycles';
import { ArrowLeftIcon, InfoIcon, LoadingIcon, RotateIcon } from '../ui/Icons';
import { buttonClass } from '../ui/buttonClass';
import DemoBanner from '../panel/DemoBanner';

function coverageChipClass(tone) {
  if (tone === 'annual') {
    return 'bg-available-bg text-available-ink border-available-ink/25';
  }
  if (tone === 'trial') {
    return 'bg-unconfirmed-bg text-unconfirmed-ink border-unconfirmed-line';
  }
  return 'bg-page text-ink-2 border-card-line';
}

export default function OccupancyCyclesView({
  backHref = '/admin/indikator',
  demoData = null,
  demoHref = '/admin/indikator?siklus=1&demo=1',
  returnFromDemoHref = '/admin/indikator?siklus=1',
}) {
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState({ key: null, data: null, error: '' });

  const requestKey = demoData ? 'demo' : `live#${reloadToken}`;
  const isLoading = !demoData && state.key !== requestKey;
  const data = demoData || (state.key === requestKey ? state.data : null);
  const error = demoData ? '' : state.key === requestKey ? state.error : '';

  useEffect(() => {
    if (demoData) return undefined;
    let active = true;
    async function load() {
      try {
        const res = await getAdminOccupancyCycles();
        if (active) {
          setState({ key: requestKey, data: res, error: '' });
        }
      } catch (err) {
        if (active) {
          setState({
            key: requestKey,
            data: null,
            error: getAdminErrorMessage(err, 'Siklus hunian per kamar belum bisa dimuat.'),
          });
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [demoData, requestKey]);

  const period = data?.period;
  const rows = Array.isArray(data?.rows) ? data.rows : [];

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
      {demoData && <DemoBanner returnTo={returnFromDemoHref} />}
      <header className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-[24px] leading-8 font-bold tracking-tight text-ink">
              {OCCUPANCY_CYCLES_TITLE}
            </h1>
            <p className="text-sm text-ink-2">{OCCUPANCY_CYCLES_SUBTITLE}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!demoData && (
              <Link to={demoHref} className={buttonClass({ variant: 'outline', size: 'md' })}>
                <span>Lihat mode demo</span>
              </Link>
            )}
            <Link to={backHref} className={buttonClass({ variant: 'outline', size: 'md' })}>
              <ArrowLeftIcon className="h-4 w-4" />
              <span>Kembali ke Indikator</span>
            </Link>
          </div>
        </div>
      </header>

      {isLoading ? (
        <section className="flex items-center gap-3 rounded-2xl border border-card-line bg-surface p-6 text-sm text-ink-2 shadow-card">
          <LoadingIcon className="h-5 w-5 text-primary" />
          <span>Menghitung siklus hunian per kamar…</span>
        </section>
      ) : error ? (
        <section
          role="alert"
          className="space-y-3 rounded-2xl border border-error-ink/30 bg-error-bg p-5 text-sm text-error-ink"
        >
          <p className="font-semibold">{error}</p>
          <button
            type="button"
            onClick={() => setReloadToken((n) => n + 1)}
            className={buttonClass({ variant: 'outline', size: 'md' })}
          >
            <RotateIcon className="h-4 w-4" />
            <span>Muat ulang</span>
          </button>
        </section>
      ) : period?.status === 'waiting' || period?.status === 'invalid' ? (
        <section className="space-y-3 rounded-2xl border border-unconfirmed-line bg-unconfirmed-bg p-5 text-sm text-unconfirmed-ink">
          <p className="font-semibold">{period.message}</p>
          <p>
            Pengaturan tanggal mulai data resmi dapat diperiksa atau diubah bersama pemilik di{' '}
            <Link to="/admin/properti" className="font-semibold underline underline-offset-2">
              Profil kost
            </Link>
            .
          </p>
        </section>
      ) : (
        <>
          <section className="space-y-3 rounded-2xl border border-card-line bg-surface p-4 text-sm shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-ink">
                Jendela pengamatan:{' '}
                <span className="tabular-nums">
                  {formatIndonesianDate(period?.start)} – {formatIndonesianDate(period?.end)} (
                  {period?.days ?? 0} hari, WIB)
                </span>
              </p>
              {period?.trial && (
                <span className="inline-flex items-center rounded-full border border-unconfirmed-line bg-unconfirmed-bg px-3 py-1 text-xs font-bold text-unconfirmed-ink">
                  Masa uji coba
                </span>
              )}
            </div>
            <p className="flex items-start gap-2 text-xs text-ink-2">
              <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>{OCCUPANCY_CYCLES_PRIVACY_NOTE}</span>
            </p>
            {data && !data.maintenance_connected && (
              <p className="rounded-xl border border-card-line bg-page px-3 py-2 text-xs text-ink-2">
                {OCCUPANCY_CYCLES_MAINTENANCE_PENDING_NOTE}
              </p>
            )}
          </section>

          {rows.length === 0 ? (
            <section className="rounded-2xl border border-card-line bg-surface p-6 text-center text-sm text-ink-2 shadow-card">
              Belum ada kamar aktif terverifikasi yang dapat dihitung siklus huniannya pada periode
              ini.
            </section>
          ) : (
            <section aria-label="Daftar siklus hunian per kamar">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {rows.map((row) => {
                  const coverage = formatCycleCoverageBadge(row, Boolean(period?.trial));
                  const reviewNote = formatReviewDaysNote(row.review_days);
                  return (
                    <article
                      key={row.code}
                      className="space-y-3.5 rounded-2xl border border-card-line bg-surface p-4 shadow-card"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h2 className="text-base font-bold text-ink">Kamar {row.code}</h2>
                          <p className="text-xs text-ink-2">
                            {houseLabelId(row.house)} · {row.has_ac ? 'AC' : 'Non-AC'} · Teramati{' '}
                            <span className="tabular-nums">{row.observed_days}</span> hari
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${coverageChipClass(coverage.tone)}`}
                        >
                          {coverage.label}
                        </span>
                      </div>

                      <dl className="grid grid-cols-2 gap-2.5 rounded-xl border border-card-line bg-page p-3 text-xs sm:grid-cols-3">
                        <div>
                          <dt className="text-ink-3">Siklus selesai</dt>
                          <dd className="mt-0.5 text-base font-bold text-ink tabular-nums">
                            {row.cycles}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-ink-3">Hari tersedia</dt>
                          <dd className="mt-0.5 text-base font-bold text-ink tabular-nums">
                            {row.available_days}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-ink-3">Median hari kosong</dt>
                          <dd className="mt-0.5 text-sm font-bold text-ink tabular-nums">
                            {formatMedianVacantText(row.median_vacant_days)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-ink-3">Masih kosong</dt>
                          <dd className="mt-0.5 text-sm font-semibold text-ink tabular-nums">
                            {formatOngoingVacantText(
                              row.ongoing_vacant_days,
                              row.ongoing_truncated,
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-ink-3">Belum terkonfirmasi</dt>
                          <dd className="mt-0.5 text-sm font-semibold text-ink tabular-nums">
                            {row.unconfirmed_days} hari
                          </dd>
                        </div>
                        <div>
                          <dt className="text-ink-3">Laporan perawatan</dt>
                          <dd className="mt-0.5 text-sm font-semibold text-ink tabular-nums">
                            {row.maintenance_count}
                          </dd>
                        </div>
                      </dl>

                      {Array.isArray(row.repeated_categories) &&
                        row.repeated_categories.length > 0 && (
                          <div className="rounded-xl bg-primary-soft px-3 py-2.5 text-xs text-primary-strong">
                            <p className="font-semibold">Kategori perawatan berulang (≥2 laporan):</p>
                            <p className="mt-1">
                              {row.repeated_categories
                                .map((item) => `${cycleCategoryLabel(item.category)} (${item.count}×)`)
                                .join(' · ')}
                            </p>
                          </div>
                        )}

                      {reviewNote && (
                        <p className="rounded-xl border border-unconfirmed-line bg-unconfirmed-bg px-3 py-2 text-xs text-unconfirmed-ink">
                          {reviewNote}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
}
