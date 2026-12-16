import { Link } from 'react-router-dom';
import { formatIndonesianDate, formatPercentId } from '../../utils/indicators';
import { buttonClass } from '../ui/buttonClass';

function formatAbsDiffText(diff, trend, unit) {
  if (trend === 'same' || diff === 0) return `tetap (0 ${unit})`;
  const abs = Math.abs(Number(diff || 0));
  return trend === 'up' ? `bertambah ${abs} ${unit}` : `berkurang ${abs} ${unit}`;
}

export default function PromotionChannelInsightsSection({ data, isDemo = false }) {
  if (!data) return null;

  return (
    <section aria-labelledby="channel-comparison-title" className="space-y-4">
      <div className="space-y-1">
        <h2
          id="channel-comparison-title"
          className="text-[18px] leading-[26px] font-semibold text-ink"
        >
          Perbandingan saluran promosi (2×28 hari resmi)
        </h2>
        <p className="text-[13px] text-ink-3">
          Membandingkan 4 saluran pada dua periode 28 hari kalender WIB selesai (mengecualikan hari
          ini dan tidak dipengaruhi filter kamar di atas).
        </p>
      </div>

      {data.state === 'unset' ? (
        <div className="space-y-3 rounded-2xl border border-card-line bg-surface p-4 shadow-card">
          <p className="text-sm font-semibold text-ink">
            Tanggal mulai data resmi belum ditetapkan.
          </p>
          <p className="text-[13px] text-ink-2">
            Tetapkan tanggal mulai data resmi bersama pemilik di Profil kost agar perbandingan dua
            periode 28 hari mulai dihitung.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/properti" className={buttonClass({ variant: 'outline', size: 'md' })}>
              Buka Profil kost
            </Link>
            {!isDemo && (
              <Link
                to="/admin/indikator?demo=1"
                className={buttonClass({ variant: 'outline', size: 'md' })}
              >
                Lihat demo saluran
              </Link>
            )}
          </div>
        </div>
      ) : data.state === 'waiting' ? (
        <div className="space-y-3 rounded-2xl border border-unconfirmed-line bg-unconfirmed-bg p-4 text-unconfirmed-ink">
          <p className="text-sm font-semibold">
            Menunggu 56 hari resmi selesai sejak {formatIndonesianDate(data.official_data_from)}.
          </p>
          <p className="text-[13px]">
            Perbandingan dua periode 28 hari tersedia paling awal pada{' '}
            <strong>{formatIndonesianDate(data.available_from)} (WIB)</strong> (kurang{' '}
            <span className="tabular-nums">{data.days_remaining}</span> hari lagi).
          </p>
          {!isDemo && (
            <Link
              to="/admin/indikator?demo=1"
              className={buttonClass({ variant: 'outline', size: 'md' })}
            >
              Lihat demo saluran
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-ink-2">
            Periode sebelumnya:{' '}
            <strong className="text-ink">
              {formatIndonesianDate(data.previous?.start)} –{' '}
              {formatIndonesianDate(data.previous?.end)}
            </strong>{' '}
            · Periode terbaru:{' '}
            <strong className="text-ink">
              {formatIndonesianDate(data.latest?.start)} – {formatIndonesianDate(data.latest?.end)}
            </strong>{' '}
            (WIB)
          </p>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {(data.channels || []).map((ch) => (
              <article
                key={ch.source}
                className="space-y-3 rounded-2xl border border-card-line bg-surface p-4 shadow-card"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-base font-bold text-ink">{ch.label}</h3>
                  <span className="text-xs text-ink-3 tabular-nums">
                    Kunjungan {formatAbsDiffText(ch.visits_diff, ch.visits_trend, '')}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-card-line bg-page p-3 text-xs tabular-nums">
                  <div className="space-y-1">
                    <p className="font-semibold text-ink-3">28 hari sebelumnya</p>
                    <p className="text-ink">
                      Kunjungan: <strong>{ch.previous.visits}</strong>
                    </p>
                    <p className="text-ink">
                      Klik WA: <strong>{ch.previous.wa_clicks}</strong>
                    </p>
                    <p className="text-ink-2">
                      Klik/kunjungan:{' '}
                      <strong>
                        {ch.previous.clicks_per_visit === null
                          ? '—'
                          : formatPercentId(ch.previous.clicks_per_visit)}
                      </strong>
                    </p>
                    <p className="text-[11px] text-ink-3">
                      {ch.previous.recorded_days} hari tercatat
                    </p>
                  </div>

                  <div className="space-y-1 border-l border-card-line pl-2.5">
                    <p className="font-semibold text-ink-3">28 hari terbaru</p>
                    <p className="text-ink">
                      Kunjungan: <strong>{ch.latest.visits}</strong>
                    </p>
                    <p className="text-ink">
                      Klik WA: <strong>{ch.latest.wa_clicks}</strong>
                    </p>
                    <p className="text-ink-2">
                      Klik/kunjungan:{' '}
                      <strong>
                        {ch.latest.clicks_per_visit === null
                          ? '—'
                          : formatPercentId(ch.latest.clicks_per_visit)}
                      </strong>
                    </p>
                    <p className="text-[11px] text-ink-3">
                      {ch.latest.recorded_days} hari tercatat
                    </p>
                  </div>
                </div>

                <p className="text-xs text-ink-2">
                  Klik WhatsApp {formatAbsDiffText(ch.clicks_diff, ch.clicks_trend, 'klik')}.
                </p>

                {ch.suggestion_text && (
                  <p className="rounded-xl bg-primary-soft px-3 py-2 text-xs font-medium text-primary-strong">
                    {ch.suggestion_text}
                  </p>
                )}
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
