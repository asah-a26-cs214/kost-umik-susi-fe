import { useMemo, useState } from 'react';
import {
  PROMO_LAB_DEFAULTS,
  PROMO_LAB_METHOD_NOTE,
  PROMO_LAB_SIMULATION_LABEL,
  PROMO_LAB_TITLE,
  PROMO_VARIANTS,
  buildSimulationCsv,
  formatPctId,
  formatPctPoints,
  runPromotionExperimentLab,
} from '../utils/promotionLab';
import { DownloadIcon, InfoIcon, RotateIcon } from '../components/ui/Icons';
import { buttonClass } from '../components/ui/buttonClass';

const FIELD_LABEL_CLASS = 'block text-[13px] leading-[18px] font-semibold text-ink';
const FIELD_INPUT_CLASS =
  'block min-h-11 w-full rounded-xl border border-control-line bg-surface px-3 py-2 text-sm text-ink focus:border-primary';

function triggerDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function ScenarioCard({ scenarioKey, scenario, onDownloadCsv }) {
  const ev = scenario.evaluation;
  return (
    <article className="space-y-4 rounded-2xl border border-card-line bg-surface p-5 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-ink">{scenario.title}</h3>
            <span className="inline-flex items-center rounded-full bg-simulated-bg px-2.5 py-0.5 text-[11px] font-bold text-simulated-ink">
              Simulasi
            </span>
          </div>
          <p className="text-xs text-ink-2">{scenario.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => onDownloadCsv(scenarioKey, scenario.rows)}
          className={buttonClass({ variant: 'outline', size: 'sm' })}
        >
          <DownloadIcon className="h-4 w-4" />
          <span>CSV simulasi</span>
        </button>
      </div>

      {!ev.ok ? (
        <p role="alert" className="rounded-xl bg-error-bg p-3 text-xs text-error-ink">
          {ev.integrityErrors.join(' ')}
        </p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-card-line text-ink-3">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Varian</th>
                  <th className="py-2 pr-3 text-right font-semibold">Paparan (n)</th>
                  <th className="py-2 pr-3 text-right font-semibold">Klik</th>
                  <th className="py-2 text-right font-semibold">Proporsi klik</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-line tabular-nums">
                {['A', 'B'].map((code) => {
                  const arm = ev.arms[code];
                  return (
                    <tr key={code}>
                      <td className="py-2.5 pr-3 font-semibold text-ink">
                        {PROMO_VARIANTS[code].name}
                      </td>
                      <td className="py-2.5 pr-3 text-right text-ink-2">
                        {arm.n.toLocaleString('id-ID')}
                      </td>
                      <td className="py-2.5 pr-3 text-right text-ink-2">
                        {arm.clicks.toLocaleString('id-ID')}
                      </td>
                      <td className="py-2.5 text-right font-bold text-ink">
                        {formatPctId(arm.proportion)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <dl className="grid grid-cols-1 gap-3 rounded-xl border border-card-line bg-page p-3 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-ink-3">Selisih absolut (B − A)</dt>
              <dd className="mt-0.5 text-sm font-bold text-ink tabular-nums">
                {formatPctPoints(ev.difference)}
              </dd>
            </div>
            <div>
              <dt className="text-ink-3">Perubahan relatif</dt>
              <dd className="mt-0.5 text-sm font-semibold text-ink tabular-nums">
                {ev.relativeChange === null ? '—' : formatPctId(ev.relativeChange)}
              </dd>
              {ev.relativeNote && <p className="mt-0.5 text-[11px] text-ink-3">{ev.relativeNote}</p>}
            </div>

            {ev.inference ? (
              <>
                <div>
                  <dt className="text-ink-3">
                    IK {Math.round(ev.inference.confidenceLevel * 100)}% Wald
                  </dt>
                  <dd className="mt-0.5 font-semibold text-ink tabular-nums">
                    [{formatPctPoints(ev.inference.ciLow)}, {formatPctPoints(ev.inference.ciHigh)}]
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-3">Uji z dua sisi & nilai p</dt>
                  <dd className="mt-0.5 font-semibold text-ink tabular-nums">
                    z = {ev.inference.zStat.toFixed(2)} · p ={' '}
                    {ev.inference.pValue < 0.0001
                      ? '< 0,0001'
                      : ev.inference.pValue.toLocaleString('id-ID', {
                          minimumFractionDigits: 4,
                          maximumFractionDigits: 4,
                        })}
                  </dd>
                </div>
              </>
            ) : null}
          </dl>

          {ev.holdReasons.length > 0 ? (
            <div className="space-y-1 rounded-xl border border-unconfirmed-line bg-unconfirmed-bg p-3 text-xs text-unconfirmed-ink">
              <p className="font-semibold">Inferensi statistik ditahan (guardrail aktif):</p>
              <ul className="list-disc space-y-0.5 pl-4">
                {ev.holdReasons.map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
              </ul>
            </div>
          ) : (
            <div
              className={`rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                ev.inference.rejectH0
                  ? 'border-available-ink/25 bg-available-bg text-available-ink'
                  : 'border-card-line bg-page text-ink-2'
              }`}
            >
              {ev.inference.rejectH0
                ? 'Keputusan simulasi: Tolak H₀ (terdeteksi perbedaan statistik pada data simulasi ini).'
                : 'Keputusan simulasi: Gagal menolak H₀ (belum cukup bukti perbedaan pada data simulasi ini).'}
            </div>
          )}
        </>
      )}
    </article>
  );
}

export default function AdminPromotionLabPage() {
  const [formValues, setFormValues] = useState({
    pAPct: String(PROMO_LAB_DEFAULTS.pA * 100),
    pBPct: String(PROMO_LAB_DEFAULTS.pB * 100),
    alpha: String(PROMO_LAB_DEFAULTS.alpha),
    powerPct: String(PROMO_LAB_DEFAULTS.power * 100),
    perArm: String(PROMO_LAB_DEFAULTS.perArm),
    seed: String(PROMO_LAB_DEFAULTS.seed),
  });

  const designInput = useMemo(
    () => ({
      pA: Number(formValues.pAPct) / 100,
      pB: Number(formValues.pBPct) / 100,
      alpha: Number(formValues.alpha),
      power: Number(formValues.powerPct) / 100,
      perArm: Number(formValues.perArm),
      seed: Number(formValues.seed),
    }),
    [formValues],
  );

  const labResult = useMemo(() => runPromotionExperimentLab(designInput), [designInput]);

  function handleChange(key, value) {
    setFormValues((prev) => ({ ...prev, [key]: value }));
  }

  function handleReset() {
    setFormValues({
      pAPct: String(PROMO_LAB_DEFAULTS.pA * 100),
      pBPct: String(PROMO_LAB_DEFAULTS.pB * 100),
      alpha: String(PROMO_LAB_DEFAULTS.alpha),
      powerPct: String(PROMO_LAB_DEFAULTS.power * 100),
      perArm: String(PROMO_LAB_DEFAULTS.perArm),
      seed: String(PROMO_LAB_DEFAULTS.seed),
    });
  }

  function handleDownloadCsv(scenarioKey, rows) {
    const csv = buildSimulationCsv(rows);
    triggerDownload(
      csv,
      `kost-umik-susi-simulasi-ab-${scenarioKey}-seed-${formValues.seed}.csv`,
      'text/csv;charset=utf-8',
    );
  }

  function handleDownloadJson() {
    if (!labResult.ok) return;
    const payload = {
      is_simulated: true,
      label: PROMO_LAB_SIMULATION_LABEL,
      plan: labResult.plan,
      scenarios: {
        effect: labResult.scenarios.effect.evaluation,
        null: labResult.scenarios.null.evaluation,
      },
    };
    triggerDownload(
      `${JSON.stringify(payload, null, 2)}\n`,
      `kost-umik-susi-simulasi-ab-ringkasan-seed-${formValues.seed}.json`,
      'application/json;charset=utf-8',
    );
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
      <header className="space-y-3">
        <div
          role="note"
          className="space-y-1 rounded-2xl border border-simulated-ink/25 bg-simulated-bg px-4 py-3 text-simulated-ink"
        >
          <p className="text-xs font-bold tracking-wide uppercase">
            Data simulasi · {PROMO_LAB_SIMULATION_LABEL}
          </p>
          <p className="text-xs leading-relaxed">{PROMO_LAB_METHOD_NOTE}</p>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-[24px] leading-8 font-bold tracking-tight text-ink">
              {PROMO_LAB_TITLE}
            </h1>
            <p className="text-sm text-ink-2">
              Kalkulator ukuran sampel dua proporsi dan simulasi fixed-horizon dua skenario (selisih
              rancangan & tanpa efek).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleReset}
              className={buttonClass({ variant: 'outline', size: 'md' })}
            >
              <RotateIcon className="h-4 w-4" />
              <span>Kembalikan bawaan</span>
            </button>
            {labResult.ok && (
              <button
                type="button"
                onClick={handleDownloadJson}
                className={buttonClass({ variant: 'outline', size: 'md' })}
              >
                <DownloadIcon className="h-4 w-4" />
                <span>Unduh JSON simulasi</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Varian Pesan */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {Object.values(PROMO_VARIANTS).map((variant) => (
          <div
            key={variant.code}
            className="rounded-2xl border border-card-line bg-surface p-4 shadow-card"
          >
            <p className="text-sm font-bold text-ink">{variant.name}</p>
            <p className="mt-1 text-xs text-ink-2">{variant.description}</p>
          </div>
        ))}
      </section>

      {/* Form Rancangan */}
      <section className="space-y-4 rounded-2xl border border-card-line bg-surface p-5 shadow-card">
        <div className="space-y-1">
          <h2 className="text-[17px] leading-6 font-semibold text-ink">
            Rancangan uji sebelum melihat hasil
          </h2>
          <p className="text-xs text-ink-2">
            Tentukan proporsi awal, target, alpha, daya uji, dan batas paparan tetap (fixed-horizon)
            sebelum membaca hasil simulasi.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div className="space-y-1">
            <label htmlFor="lab-pa" className={FIELD_LABEL_CLASS}>
              Proporsi awal A (%)
            </label>
            <input
              id="lab-pa"
              type="number"
              step="0.5"
              min="0.5"
              max="99"
              value={formValues.pAPct}
              onChange={(e) => handleChange('pAPct', e.target.value)}
              className={FIELD_INPUT_CLASS}
            />
            {!labResult.ok && labResult.errors?.pA && (
              <p role="alert" className="text-xs text-error-ink">
                {labResult.errors.pA}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="lab-pb" className={FIELD_LABEL_CLASS}>
              Proporsi target B (%)
            </label>
            <input
              id="lab-pb"
              type="number"
              step="0.5"
              min="0.5"
              max="99"
              value={formValues.pBPct}
              onChange={(e) => handleChange('pBPct', e.target.value)}
              className={FIELD_INPUT_CLASS}
            />
            {!labResult.ok && labResult.errors?.pB && (
              <p role="alert" className="text-xs text-error-ink">
                {labResult.errors.pB}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="lab-alpha" className={FIELD_LABEL_CLASS}>
              Alpha dua sisi
            </label>
            <input
              id="lab-alpha"
              type="number"
              step="0.01"
              min="0.001"
              max="0.5"
              value={formValues.alpha}
              onChange={(e) => handleChange('alpha', e.target.value)}
              className={FIELD_INPUT_CLASS}
            />
            {!labResult.ok && labResult.errors?.alpha && (
              <p role="alert" className="text-xs text-error-ink">
                {labResult.errors.alpha}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="lab-power" className={FIELD_LABEL_CLASS}>
              Target daya uji (%)
            </label>
            <input
              id="lab-power"
              type="number"
              step="1"
              min="51"
              max="99"
              value={formValues.powerPct}
              onChange={(e) => handleChange('powerPct', e.target.value)}
              className={FIELD_INPUT_CLASS}
            />
            {!labResult.ok && labResult.errors?.power && (
              <p role="alert" className="text-xs text-error-ink">
                {labResult.errors.power}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="lab-per-arm" className={FIELD_LABEL_CLASS}>
              Paparan tetap per varian
            </label>
            <input
              id="lab-per-arm"
              type="number"
              step="50"
              min="10"
              max="50000"
              value={formValues.perArm}
              onChange={(e) => handleChange('perArm', e.target.value)}
              className={FIELD_INPUT_CLASS}
            />
            {!labResult.ok && labResult.errors?.perArm && (
              <p role="alert" className="text-xs text-error-ink">
                {labResult.errors.perArm}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="lab-seed" className={FIELD_LABEL_CLASS}>
              Seed acak deterministik
            </label>
            <input
              id="lab-seed"
              type="number"
              step="1"
              min="0"
              max="999999"
              value={formValues.seed}
              onChange={(e) => handleChange('seed', e.target.value)}
              className={FIELD_INPUT_CLASS}
            />
            {!labResult.ok && labResult.errors?.seed && (
              <p role="alert" className="text-xs text-error-ink">
                {labResult.errors.seed}
              </p>
            )}
          </div>
        </div>

        {labResult.ok && (
          <dl className="grid grid-cols-2 gap-3 rounded-xl border border-card-line bg-page p-3.5 text-xs sm:grid-cols-4">
            <div>
              <dt className="text-ink-3">Minimum per varian</dt>
              <dd className="mt-0.5 text-base font-bold text-ink tabular-nums">
                {labResult.plan.minimumPerArm.toLocaleString('id-ID')}
              </dd>
            </div>
            <div>
              <dt className="text-ink-3">Minimum total (1:1)</dt>
              <dd className="mt-0.5 text-base font-bold text-ink tabular-nums">
                {labResult.plan.minimumTotal.toLocaleString('id-ID')}
              </dd>
            </div>
            <div>
              <dt className="text-ink-3">Rencana simulasi</dt>
              <dd className="mt-0.5 text-base font-bold text-ink tabular-nums">
                {labResult.plan.plannedTotal.toLocaleString('id-ID')} paparan
              </dd>
            </div>
            <div>
              <dt className="text-ink-3">Daya pada rencana</dt>
              <dd className="mt-0.5 text-base font-bold text-ink tabular-nums">
                {formatPctId(labResult.plan.plannedPower)}
              </dd>
            </div>
          </dl>
        )}
      </section>

      {labResult.ok ? (
        <section aria-label="Hasil dua skenario simulasi" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ScenarioCard
            scenarioKey="effect"
            scenario={labResult.scenarios.effect}
            onDownloadCsv={handleDownloadCsv}
          />
          <ScenarioCard
            scenarioKey="null"
            scenario={labResult.scenarios.null}
            onDownloadCsv={handleDownloadCsv}
          />
        </section>
      ) : (
        <section className="flex items-start gap-2 rounded-2xl border border-unconfirmed-line bg-unconfirmed-bg p-4 text-xs text-unconfirmed-ink">
          <InfoIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Perbaiki parameter rancangan di atas untuk menjalankan simulasi dua skenario.</span>
        </section>
      )}
    </main>
  );
}
