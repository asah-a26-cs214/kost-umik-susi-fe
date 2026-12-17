import { INDICATOR_EMPTY_CLICKS_MESSAGE } from '../../utils/indicatorsOverview';

function niceMaxTick(maxVal) {
  if (maxVal <= 4) return 4;
  if (maxVal <= 10) return Math.ceil(maxVal / 2) * 2;
  if (maxVal <= 20) return Math.ceil(maxVal / 4) * 4;
  const step = Math.pow(10, Math.floor(Math.log10(maxVal))) / 2;
  return Math.ceil(maxVal / step) * step;
}

function WeeklyClicksLineChart({ weeklySeries, dailyAvailable }) {
  const points = Array.isArray(weeklySeries?.points) ? weeklySeries.points : [];

  if (!dailyAvailable) {
    return (
      <div className="rounded-xl border border-card-line bg-page p-4 text-sm text-ink-2">
        Data harian belum bisa dimuat sehingga grafik klik per minggu belum tersedia.
      </div>
    );
  }

  if (!weeklySeries?.hasAnyClicks || points.length === 0) {
    return (
      <div className="rounded-xl border border-card-line bg-page p-4 text-sm text-ink-2">
        {INDICATOR_EMPTY_CLICKS_MESSAGE} Grafik akan terisi otomatis begitu ada pengunjung menekan
        tombol WhatsApp.
      </div>
    );
  }

  // Geometri SVG 0-based yang rapi pada layar HP 360 px
  const width = 320;
  const height = 164;
  const padLeft = 34;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const yMax = niceMaxTick(weeklySeries.maxClicks);
  const yMid = Math.round(yMax / 2);
  const yTicks = [0, yMid, yMax];

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (points.length - 1)) * plotW;
    const y = padTop + plotH - (pt.clicks / yMax) * plotH;
    return { ...pt, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
    .join(' ');
  const baselineY = padTop + plotH;
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${baselineY} L ${coords[0].x} ${baselineY} Z`;

  const ariaSummary = points
    .map((p) => `${p.shortLabel}: ${p.clicks} klik`)
    .join('; ');

  return (
    <div className="space-y-2.5">
      <div className="rounded-xl border border-card-line bg-page p-3">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Grafik garis klik WhatsApp per minggu: ${ariaSummary}`}
          className="h-auto w-full overflow-visible"
        >
          {/* Garis bantu horizontal & label sumbu Y (mulai dari 0) */}
          {yTicks.map((tick) => {
            const y = padTop + plotH - (tick / yMax) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke={tick === 0 ? '#CBD5E1' : '#E2E8F0'}
                  strokeWidth={tick === 0 ? 1.25 : 1}
                  strokeDasharray={tick === 0 ? undefined : '3 3'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="#5A6A80"
                  fontSize="10"
                  fontWeight="600"
                >
                  {tick.toLocaleString('id-ID')}
                </text>
              </g>
            );
          })}

          {/* Area lembut di bawah garis */}
          <path d={areaPath} fill="#E8EFFE" fillOpacity="0.85" />

          {/* Garis tren */}
          <path
            d={linePath}
            fill="none"
            stroke="#2563EB"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Titik, nilai di atas titik, dan label rentang tanggal di bawah */}
          {coords.map((pt, idx) => {
            const anchor =
              idx === 0 ? 'start' : idx === coords.length - 1 ? 'end' : 'middle';
            const labelX =
              idx === 0 ? pt.x - 6 : idx === coords.length - 1 ? pt.x + 6 : pt.x;
            return (
              <g key={pt.start}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="4.5"
                  fill="#2563EB"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <text
                  x={pt.x}
                  y={Math.max(12, pt.y - 10)}
                  textAnchor="middle"
                  fill="#0F172A"
                  fontSize="11"
                  fontWeight="700"
                >
                  {pt.clicks.toLocaleString('id-ID')}
                </text>
                <text
                  x={labelX}
                  y={height - 10}
                  textAnchor={anchor}
                  fill="#475569"
                  fontSize="9.5"
                  fontWeight="600"
                >
                  {pt.shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <p className="text-xs text-ink-3">
        Total {weeklySeries.totalClicks.toLocaleString('id-ID')} klik pada{' '}
        {weeklySeries.periodLabel}.
      </p>
    </div>
  );
}

export default function IndicatorSimpleCharts({
  sourceBars,
  weeklySeries,
  periodLabel = '',
  dailyAvailable = true,
}) {
  const bars = Array.isArray(sourceBars?.bars) ? sourceBars.bars : [];

  return (
    <section
      aria-labelledby="simple-charts-title"
      data-testid="indicator-charts"
      className="space-y-3"
    >
      <div className="space-y-0.5">
        <h2
          id="simple-charts-title"
          className="text-[18px] leading-[26px] font-semibold text-ink"
        >
          Dari mana orang menekan WhatsApp?
        </h2>
        <p className="text-xs leading-relaxed text-ink-2">
          Membantu melihat cara promosi yang paling banyak mendatangkan pesan dan perubahannya tiap
          minggu.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Grafik 1: Batang klik WhatsApp per sumber */}
        <article
          data-testid="chart-source-bars"
          className="space-y-4 rounded-2xl border border-card-line bg-surface p-4 shadow-card"
        >
          <div className="space-y-0.5">
            <h3 className="text-[15px] leading-6 font-bold text-ink">
              Klik WhatsApp per sumber
            </h3>
            {periodLabel && <p className="text-xs text-ink-3">{periodLabel}</p>}
          </div>

          {!sourceBars?.hasAnyClicks ? (
            <div className="rounded-xl border border-card-line bg-page p-4 text-sm text-ink-2">
              {INDICATOR_EMPTY_CLICKS_MESSAGE}
            </div>
          ) : (
            <div className="space-y-3.5">
              {bars.map((bar) => (
                <div key={bar.source} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      <span className="text-sm font-semibold text-ink">{bar.label}</span>
                      {bar.isTop && (
                        <span className="inline-flex items-center rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary-strong">
                          Paling banyak
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 text-sm font-bold text-ink tabular-nums">
                      {bar.clicks.toLocaleString('id-ID')} klik
                    </span>
                  </div>

                  <div
                    role="img"
                    aria-label={`${bar.label}: ${bar.clicks} klik WhatsApp`}
                    className="h-3.5 w-full overflow-hidden rounded-full bg-page"
                  >
                    <div
                      className={`h-full rounded-full transition-[width] duration-300 ${
                        bar.isTop ? 'bg-primary' : 'bg-control-line/70'
                      }`}
                      style={{ width: `${bar.widthPct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        {/* Grafik 2: Garis klik WhatsApp per minggu */}
        <article
          data-testid="chart-weekly-line"
          className="space-y-4 rounded-2xl border border-card-line bg-surface p-4 shadow-card"
        >
          <div className="space-y-0.5">
            <h3 className="text-[15px] leading-6 font-bold text-ink">
              Klik WhatsApp per minggu
            </h3>
            <p className="text-xs text-ink-3">4 minggu terakhir (7 hari per titik, WIB)</p>
          </div>

          <WeeklyClicksLineChart weeklySeries={weeklySeries} dailyAvailable={dailyAvailable} />
        </article>
      </div>
    </section>
  );
}
