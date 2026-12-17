import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, RotateCcw } from 'lucide-react';
import { predictRoomPrice } from '../services/api';
import {
  PRICE_ESTIMATE_DISCLAIMER,
  PRICE_ESTIMATE_INTERNAL_LABEL,
  PRICE_ESTIMATE_NON_BLOCKING_NOTE,
  PRICE_ESTIMATE_NOT_OFFICIAL_BADGE,
  PRICE_ESTIMATE_TITLE,
  PRICE_ESTIMATE_UNAVAILABLE_TEXT,
  PRICE_POSITION_LABELS,
  SIMULATION_TOGGLE_OPTIONS,
  buildRoomPriceRequest,
  classifyPricePosition,
  formatPriceDelta,
  formatPriceRange,
  formatRupiah,
  parseEnteredMonthlyPrice,
  roundPriceToNearest5000,
  sameSimulationToggles,
} from '../utils/roomPriceEstimate';

const PREDICT_DEBOUNCE_MS = 450;
const PREDICT_TIMEOUT_MS = 9000;

function positionBadgeClass(position) {
  switch (position) {
    case 'within':
      return 'bg-available-bg text-available-ink border-available-ink/25';
    case 'below':
    case 'above':
      return 'bg-unconfirmed-bg text-unconfirmed-ink border-unconfirmed-line';
    default:
      return 'bg-page text-ink-2 border-card-line';
  }
}

export default function RoomPriceEstimatePanel({
  values,
  facilityIds,
  facilities,
  property,
  propertyStatus = 'idle',
  priceOptions,
  priceOptionsStatus = 'idle',
  onRetryContext,
  className = 'mt-5',
}) {
  const [simOverrides, setSimOverrides] = useState(null);
  const [retryCounter, setRetryCounter] = useState(0);
  const [basePredictionState, setBasePredictionState] = useState({
    key: null,
    data: null,
    error: '',
  });
  const [simPredictionState, setSimPredictionState] = useState({
    key: null,
    data: null,
    error: '',
  });

  const baseRequest = useMemo(
    () =>
      buildRoomPriceRequest({
        values,
        facilityIds,
        facilities,
        property,
        priceOptions,
      }),
    [values, facilityIds, facilities, property, priceOptions],
  );

  const initialToggles = baseRequest.status === 'ready' ? baseRequest.initialToggles : null;
  const activeToggles = useMemo(() => {
    if (!initialToggles) return null;
    return simOverrides || initialToggles;
  }, [initialToggles, simOverrides]);

  const isSimModified = Boolean(
    initialToggles && activeToggles && !sameSimulationToggles(activeToggles, initialToggles),
  );

  const simRequest = useMemo(() => {
    if (!isSimModified || !activeToggles) return null;
    return buildRoomPriceRequest({
      values,
      facilityIds,
      facilities,
      property,
      priceOptions,
      overrides: activeToggles,
    });
  }, [isSimModified, activeToggles, values, facilityIds, facilities, property, priceOptions]);

  const basePayloadJson = useMemo(
    () => (baseRequest.status === 'ready' ? JSON.stringify(baseRequest.payload) : ''),
    [baseRequest],
  );
  const baseKey = basePayloadJson ? `${basePayloadJson}#${retryCounter}` : null;

  const simPayloadJson = useMemo(
    () => (simRequest?.status === 'ready' ? JSON.stringify(simRequest.payload) : ''),
    [simRequest],
  );
  const simKey = simPayloadJson ? `${simPayloadJson}#${retryCounter}` : null;

  const baseSeqRef = useRef(0);
  useEffect(() => {
    if (!baseKey || !basePayloadJson) return undefined;
    const seq = ++baseSeqRef.current;
    const controller = new AbortController();
    let timeoutId = null;

    const debounceId = window.setTimeout(async () => {
      timeoutId = window.setTimeout(() => controller.abort(), PREDICT_TIMEOUT_MS);
      try {
        const data = await predictRoomPrice(JSON.parse(basePayloadJson), {
          signal: controller.signal,
        });
        if (seq === baseSeqRef.current) {
          setBasePredictionState({ key: baseKey, data, error: '' });
        }
      } catch (err) {
        if (seq === baseSeqRef.current) {
          const msg =
            err?.name === 'AbortError'
              ? 'Layanan perkiraan harga terlalu lambat merespons.'
              : err?.message || PRICE_ESTIMATE_UNAVAILABLE_TEXT;
          setBasePredictionState({ key: baseKey, data: null, error: msg });
        }
      } finally {
        if (timeoutId) window.clearTimeout(timeoutId);
      }
    }, PREDICT_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(debounceId);
      if (timeoutId) window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [baseKey, basePayloadJson]);

  const simSeqRef = useRef(0);
  useEffect(() => {
    if (!simKey || !simPayloadJson) return undefined;
    const seq = ++simSeqRef.current;
    const controller = new AbortController();
    let timeoutId = null;

    const debounceId = window.setTimeout(async () => {
      timeoutId = window.setTimeout(() => controller.abort(), PREDICT_TIMEOUT_MS);
      try {
        const data = await predictRoomPrice(JSON.parse(simPayloadJson), {
          signal: controller.signal,
        });
        if (seq === simSeqRef.current) {
          setSimPredictionState({ key: simKey, data, error: '' });
        }
      } catch (err) {
        if (seq === simSeqRef.current) {
          const msg =
            err?.name === 'AbortError'
              ? 'Simulasi fasilitas melebihi batas waktu.'
              : err?.message || PRICE_ESTIMATE_UNAVAILABLE_TEXT;
          setSimPredictionState({ key: simKey, data: null, error: msg });
        }
      } finally {
        if (timeoutId) window.clearTimeout(timeoutId);
      }
    }, 300);

    return () => {
      window.clearTimeout(debounceId);
      if (timeoutId) window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [simKey, simPayloadJson]);

  const contextLoading = propertyStatus === 'loading' || priceOptionsStatus === 'loading';
  const contextFailed = propertyStatus === 'error' || priceOptionsStatus === 'error';

  const baseLoading = Boolean(baseKey) && basePredictionState.key !== baseKey;
  const basePrediction =
    baseKey && basePredictionState.key === baseKey ? basePredictionState.data : null;
  const baseError =
    baseKey && basePredictionState.key === baseKey ? basePredictionState.error : '';

  const simLoading = Boolean(simKey) && simPredictionState.key !== simKey;
  const simPrediction =
    simKey && simPredictionState.key === simKey ? simPredictionState.data : null;
  const simError = simKey && simPredictionState.key === simKey ? simPredictionState.error : '';

  const activePrediction = isSimModified && simPrediction ? simPrediction : basePrediction;
  const enteredPrice = parseEnteredMonthlyPrice(values?.price_monthly);
  const activeLow = activePrediction?.range?.low ?? activePrediction?.predicted_price ?? 0;
  const activeHigh = activePrediction?.range?.high ?? activePrediction?.predicted_price ?? 0;
  const activePosition = activePrediction
    ? classifyPricePosition(enteredPrice, activeLow, activeHigh)
    : 'no_official_price';

  const topContributions = useMemo(() => {
    if (!Array.isArray(activePrediction?.feature_contributions)) return [];
    return activePrediction.feature_contributions.slice(0, 3);
  }, [activePrediction]);

  function handleFocusField(href) {
    if (!href || !href.startsWith('#')) return;
    const target = document.getElementById(href.slice(1));
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target.focus();
    }
  }

  function handleToggleSim(key) {
    if (!initialToggles) return;
    const current = activeToggles || initialToggles;
    const next = { ...current, [key]: !current[key] };
    if (sameSimulationToggles(next, initialToggles)) {
      setSimOverrides(null);
    } else {
      setSimOverrides(next);
    }
  }

  function handleRetryAll() {
    if (contextFailed && onRetryContext) {
      onRetryContext();
    }
    setRetryCounter((c) => c + 1);
  }

  return (
    <section
      aria-labelledby="room-price-estimate-heading"
      data-testid="room-price-estimate-panel"
      data-edit-section="price"
      className={`${className ? `${className} ` : ''}space-y-3 rounded-2xl border border-card-line bg-surface p-4 lg:p-5`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 id="room-price-estimate-heading" className="text-sm font-bold text-ink">
            {PRICE_ESTIMATE_TITLE}
          </h3>
          <span className="inline-flex items-center rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary-strong">
            {PRICE_ESTIMATE_INTERNAL_LABEL}
          </span>
          <span className="inline-flex items-center rounded-full border border-unconfirmed-line bg-unconfirmed-bg px-2.5 py-0.5 text-[11px] font-semibold text-unconfirmed-ink">
            {PRICE_ESTIMATE_NOT_OFFICIAL_BADGE}
          </span>
        </div>
        {(baseError || contextFailed || baseRequest.status === 'unavailable') && (
          <button
            type="button"
            onClick={handleRetryAll}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-control-line bg-surface px-2.5 py-1 text-xs font-semibold text-ink hover:bg-page"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Coba lagi</span>
          </button>
        )}
      </div>

      {contextLoading ? (
        <div className="flex items-center gap-2 rounded-xl border border-card-line bg-page p-3 text-xs text-ink-2">
          <Loader2 className="h-4 w-4 animate-spin shrink-0 text-primary" aria-hidden="true" />
          <span>Menyiapkan profil kost dan opsi model harga…</span>
        </div>
      ) : contextFailed ? (
        <div className="space-y-1.5 rounded-xl border border-card-line bg-page p-3 text-xs">
          <p className="font-semibold text-ink">{PRICE_ESTIMATE_UNAVAILABLE_TEXT}</p>
          <p className="text-ink-2">{PRICE_ESTIMATE_NON_BLOCKING_NOTE}</p>
        </div>
      ) : baseRequest.status === 'incomplete' ? (
        <div className="space-y-2 rounded-xl border border-card-line bg-page p-3 text-xs">
          <p className="font-semibold text-ink">Perkiraan harga pasar belum bisa dihitung</p>
          <p className="text-ink-2">
            Lengkapi atribut berikut agar sistem tidak mengarang nilai input model:
          </p>
          <ul className="list-disc space-y-1 pl-4 text-ink">
            {baseRequest.missing.map((item) => (
              <li key={item.field}>
                {item.href?.startsWith('#') ? (
                  <button
                    type="button"
                    onClick={() => handleFocusField(item.href)}
                    className="text-left font-semibold text-primary underline underline-offset-2 hover:text-primary-strong"
                  >
                    {item.label}
                  </button>
                ) : item.href ? (
                  <Link
                    to={item.href}
                    className="font-semibold text-primary underline underline-offset-2 hover:text-primary-strong"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span>{item.label}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : baseRequest.status === 'unavailable' ? (
        <div className="space-y-1.5 rounded-xl border border-card-line bg-page p-3 text-xs">
          <p className="font-semibold text-ink">{baseRequest.reason}</p>
          <p className="text-ink-2">{PRICE_ESTIMATE_NON_BLOCKING_NOTE}</p>
        </div>
      ) : baseLoading ? (
        <div className="flex items-center gap-2 rounded-xl border border-card-line bg-page p-3 text-xs text-ink-2">
          <Loader2 className="h-4 w-4 animate-spin shrink-0 text-primary" aria-hidden="true" />
          <span>Menghitung perkiraan harga pasar… Form kamar tetap bisa langsung disimpan.</span>
        </div>
      ) : baseError || !activePrediction ? (
        <div className="space-y-1.5 rounded-xl border border-card-line bg-page p-3 text-xs">
          <p className="font-semibold text-ink">{PRICE_ESTIMATE_UNAVAILABLE_TEXT}</p>
          {baseError && <p className="text-ink-2">{baseError}</p>}
          <p className="text-ink-2">{PRICE_ESTIMATE_NON_BLOCKING_NOTE}</p>
        </div>
      ) : (
        <div className="space-y-3 rounded-xl border border-card-line bg-page p-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">
                {isSimModified && simPrediction
                  ? 'Kisaran hasil simulasi'
                  : 'Kisaran perkiraan pasar'}
              </p>
              <p className="text-base font-bold text-ink tabular-nums">
                {formatPriceRange(activeLow, activeHigh)}
              </p>
              <p className="text-xs text-ink-2 tabular-nums">
                Perkiraan tengah:{' '}
                <strong className="text-ink">
                  {formatRupiah(roundPriceToNearest5000(activePrediction.predicted_price))}
                </strong>
                /bln
                {activePrediction.resolved_region?.subdistrict
                  ? ` · Kec. ${activePrediction.resolved_region.subdistrict}`
                  : ''}
              </p>
            </div>

            <div className="space-y-1.5 sm:border-l sm:border-card-line sm:pl-3">
              <p className="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">
                Harga diisi pengelola
              </p>
              <p className="text-base font-bold text-ink tabular-nums">
                {enteredPrice === null ? 'Belum diisi' : `${formatRupiah(enteredPrice)}/bln`}
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${positionBadgeClass(activePosition)}`}
                >
                  {PRICE_POSITION_LABELS[activePosition]}
                </span>
                {enteredPrice !== null && activePrediction.predicted_price > 0 && (
                  <span className="text-[11px] text-ink-2 tabular-nums">
                    {formatPriceDelta(
                      enteredPrice - roundPriceToNearest5000(activePrediction.predicted_price),
                      roundPriceToNearest5000(activePrediction.predicted_price),
                    )}{' '}
                    vs tengah
                  </span>
                )}
              </div>
            </div>
          </div>

          {isSimModified && simPrediction && basePrediction && (
            <div className="rounded-lg border border-primary/25 bg-primary-soft px-3 py-2 text-xs text-primary-strong">
              <span className="font-semibold">Perubahan simulasi: </span>
              <span className="tabular-nums">
                {formatPriceDelta(
                  roundPriceToNearest5000(simPrediction.predicted_price) -
                    roundPriceToNearest5000(basePrediction.predicted_price),
                  roundPriceToNearest5000(basePrediction.predicted_price),
                )}
              </span>{' '}
              dibanding isian kamar saat ini (tidak disimpan ke form).
            </div>
          )}

          {topContributions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-2">
              <span className="font-semibold text-ink">Faktor utama model:</span>
              {topContributions.map((item) => (
                <span
                  key={item.feature}
                  className="inline-flex items-center rounded-full border border-card-line bg-surface px-2 py-0.5 tabular-nums"
                >
                  {item.feature} ({item.impact >= 0 ? '+' : '-'}
                  {formatRupiah(Math.abs(item.impact))})
                </span>
              ))}
            </div>
          )}

          <p className="rounded-lg border border-card-line bg-surface px-3 py-2 text-[11px] leading-relaxed text-ink-2">
            <strong className="text-ink">Catatan:</strong> {PRICE_ESTIMATE_DISCLAIMER}
            {activePrediction.model_version ? ` (Model: ${activePrediction.model_version})` : ''}
          </p>

          <details className="rounded-lg border border-card-line bg-surface px-3 py-2 text-xs">
            <summary className="cursor-pointer font-semibold text-ink">
              Keterangan pemetaan atribut & data yang tidak tercatat
            </summary>
            <div className="mt-2 space-y-2 text-[11px] text-ink-2">
              <dl className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {baseRequest.mappedSummary.map((row) => (
                  <div key={row.label}>
                    <dt className="font-semibold text-ink">{row.label}</dt>
                    <dd>{row.value}</dd>
                  </div>
                ))}
              </dl>
              {baseRequest.unmappedNotes.length > 0 && (
                <div className="border-t border-card-line pt-2">
                  <p className="font-semibold text-ink">Atribut yang tidak diisi otomatis:</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4">
                    {baseRequest.unmappedNotes.map((note, idx) => (
                      <li key={idx}>{note}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </details>

          {activeToggles && (
            <details className="rounded-lg border border-card-line bg-surface px-3 py-2 text-xs">
              <summary className="cursor-pointer font-semibold text-ink">
                Coba simulasi fasilitas (tidak mengubah isian form kamar)
              </summary>
              <div className="mt-2.5 space-y-2.5">
                <div className="flex flex-wrap gap-2">
                  {SIMULATION_TOGGLE_OPTIONS.map((opt) => {
                    const checked = Boolean(activeToggles[opt.key]);
                    return (
                      <label
                        key={opt.key}
                        className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                          checked
                            ? 'border-primary-strong bg-primary-soft font-semibold text-primary-strong'
                            : 'border-control-line bg-page text-ink'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleSim(opt.key)}
                          className="h-3.5 w-3.5 accent-primary"
                        />
                        <span>{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
                {simLoading && (
                  <p className="inline-flex items-center gap-1.5 text-[11px] text-ink-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden="true" />
                    <span>Menghitung simulasi…</span>
                  </p>
                )}
                {simError && <p className="text-[11px] text-error-ink">{simError}</p>}
                {isSimModified && (
                  <button
                    type="button"
                    onClick={() => setSimOverrides(null)}
                    className="inline-flex min-h-9 items-center rounded-lg border border-control-line bg-page px-3 py-1 text-xs font-semibold text-ink hover:bg-surface"
                  >
                    Kembalikan ke isian kamar
                  </button>
                )}
              </div>
            </details>
          )}
        </div>
      )}
    </section>
  );
}
