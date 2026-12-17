import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import {
  getAdminFacilities,
  getAdminProperty,
  getAdminRooms,
  updateAdminRoom,
} from '../api/admin';
import { getPriceOptions } from '../services/api';
import { extractApiFieldErrors, getAdminErrorMessage } from '../utils/adminError';
import {
  extractRoomFacilityIds,
  toggleFacilityId,
  validateRoomForm,
} from '../utils/adminValidation';
import {
  findAcFacilityId,
  resolveAutoRoomType,
} from '../utils/roomAcHelper';
import { filterRoomOnlyFacilities } from '../utils/sharedFacilities';
import {
  ADMIN_ROOMS_PATH,
  editHeadingId,
  formatWibDateTime,
  parseMonthlyPriceInput,
  roomSourceLabel,
} from '../utils/adminRooms';
import { EyeIcon } from '../components/ui/Icons';
import { buttonClass, primaryButtonClass } from '../components/ui/buttonClass';
import BackToRoomsLink from '../components/rooms/BackToRoomsLink';
import EditCard from '../components/rooms/EditCard';
import RoomDataFields from '../components/rooms/RoomDataFields';
import RoomFacilityFields from '../components/rooms/RoomFacilityFields';
import RoomSaveBar from '../components/rooms/RoomSaveBar';
import RoomEditStatusCard from '../components/rooms/RoomEditStatusCard';
import RoomPhotoManagerCard from '../components/rooms/RoomPhotoManagerCard';
import RoomVerificationCard from '../components/rooms/RoomVerificationCard';
import RoomActivityCard from '../components/rooms/RoomActivityCard';
import RoomDeleteCard from '../components/rooms/RoomDeleteCard';
import RoomCompletenessCard from '../components/rooms/RoomCompletenessCard';
import RoomPriceEstimatePanel from '../components/RoomPriceEstimatePanel';

const FIX_FIELDS_MESSAGE = 'Ada isian yang perlu diperbaiki. Lihat pesan di setiap kolom.';
const NO_CHANGE_MESSAGE = 'Belum ada perubahan yang disimpan.';
const FORM_FIELDS = ['room_type', 'house', 'price_monthly', 'size_m2', 'description'];

function valuesFromRoom(room) {
  return {
    code: room.code ?? '',
    room_type: room.room_type ?? '',
    house: room.house ?? 'depan',
    price_monthly:
      room.price_monthly !== undefined && room.price_monthly !== null
        ? String(room.price_monthly)
        : '',
    size_m2: room.size_m2 !== undefined && room.size_m2 !== null ? String(room.size_m2) : '',
    has_ac: Boolean(room.has_ac),
    description: room.description ?? '',
    facility_ids: extractRoomFacilityIds(room),
  };
}

function sameIdSet(a, b) {
  const sa = [...new Set(a || [])].sort((x, y) => x - y);
  const sb = [...new Set(b || [])].sort((x, y) => x - y);
  if (sa.length !== sb.length) return false;
  return sa.every((val, idx) => val === sb[idx]);
}

function RoomEditLoadingSkeleton() {
  return (
    <div className="space-y-4">
      <p role="status" className="text-sm text-ink-2">
        Memuat data kamar…
      </p>
      <div
        aria-hidden="true"
        className="h-[420px] rounded-2xl border border-card-line bg-surface"
      />
    </div>
  );
}

export default function AdminRoomEditPage() {
  const { code: rawCode } = useParams();
  const decodedCode = rawCode ? decodeURIComponent(rawCode) : '';
  return <AdminRoomEditContent key={decodedCode} decodedCode={decodedCode} />;
}

function AdminRoomEditContent({ decodedCode }) {
  const navigate = useNavigate();
  const outlet = useOutletContext() || {};
  const { showStatusToast } = outlet;
  const savingRef = useRef(false);

  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState('');

  // Form Data kamar + Fasilitas kamar: diinisialisasi sekali saat kamar pertama dimuat,
  // tidak direset saat kartu Status/Foto/Verifikasi menyimpan.
  const initializedRef = useRef(false);
  const [baseline, setBaseline] = useState(null);
  const [values, setValues] = useState(null);
  const [errors, setErrors] = useState({});
  const [formState, setFormState] = useState({ status: 'idle', message: '' });

  const [facilities, setFacilities] = useState([]);
  const [facilitiesLoading, setFacilitiesLoading] = useState(true);
  const [facilitiesError, setFacilitiesError] = useState('');

  const [property, setProperty] = useState(null);
  const [propertyStatus, setPropertyStatus] = useState('loading');
  const [priceOptions, setPriceOptions] = useState(null);
  const [priceOptionsStatus, setPriceOptionsStatus] = useState('loading');
  const [priceContextToken, setPriceContextToken] = useState(0);

  const loadRoom = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) {
        setLoading(true);
        setLoadError('');
        setNotFound(false);
      }
      try {
        const list = await getAdminRooms();
        const found = list.find(
          (item) => String(item.code).toLowerCase() === decodedCode.toLowerCase(),
        );
        if (!found) {
          setRoom(null);
          setNotFound(true);
          return null;
        }
        setRoom(found);
        setNotFound(false);
        setLoadError('');
        if (!initializedRef.current) {
          const initial = valuesFromRoom(found);
          initializedRef.current = true;
          setBaseline(initial);
          setValues(initial);
        }
        return found;
      } catch (err) {
        if (err?.status === 401) return null;
        if (!silent) {
          setLoadError(getAdminErrorMessage(err, 'Data kamar belum bisa dimuat.'));
        }
        return null;
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [decodedCode],
  );

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const list = await getAdminRooms();
        if (!active) return;
        const found = list.find(
          (item) => String(item.code).toLowerCase() === decodedCode.toLowerCase(),
        );
        if (!found) {
          setRoom(null);
          setNotFound(true);
        } else {
          setRoom(found);
          setNotFound(false);
          setLoadError('');
          if (!initializedRef.current) {
            const initial = valuesFromRoom(found);
            initializedRef.current = true;
            setBaseline(initial);
            setValues(initial);
          }
        }
      } catch (err) {
        if (active && err?.status !== 401) {
          setLoadError(getAdminErrorMessage(err, 'Data kamar belum bisa dimuat.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [decodedCode]);

  useEffect(() => {
    let active = true;
    async function loadFacilities() {
      try {
        const list = await getAdminFacilities();
        if (active) {
          setFacilities(list);
          setFacilitiesError('');
        }
      } catch (err) {
        if (active && err?.status !== 401) {
          setFacilitiesError(err?.message || 'Gagal memuat fasilitas.');
        }
      } finally {
        if (active) setFacilitiesLoading(false);
      }
    }
    void loadFacilities();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    async function loadPriceContext() {
      const [propRes, optRes] = await Promise.allSettled([
        getAdminProperty(),
        getPriceOptions({ signal: controller.signal }),
      ]);
      if (!active) return;
      if (propRes.status === 'fulfilled') {
        setProperty(propRes.value);
        setPropertyStatus('ready');
      } else if (propRes.reason?.status !== 401) {
        setPropertyStatus('error');
      }
      if (optRes.status === 'fulfilled') {
        setPriceOptions(optRes.value);
        setPriceOptionsStatus('ready');
      } else {
        setPriceOptionsStatus('error');
      }
    }
    void loadPriceContext();
    return () => {
      active = false;
      controller.abort();
    };
  }, [priceContextToken]);

  const handleRetryPriceContext = useCallback(() => {
    setPropertyStatus('loading');
    setPriceOptionsStatus('loading');
    setPriceContextToken((n) => n + 1);
  }, []);

  const roomOnlyFacilities = useMemo(() => filterRoomOnlyFacilities(facilities), [facilities]);
  const acFacilityId = useMemo(
    () => findAcFacilityId(roomOnlyFacilities),
    [roomOnlyFacilities],
  );

  const effectiveFacilityIds = useMemo(() => {
    if (!values) return [];
    const nonAc = values.facility_ids.filter((id) => id !== acFacilityId);
    if (values.has_ac && acFacilityId !== null) {
      return [...nonAc, acFacilityId];
    }
    return nonAc;
  }, [values, acFacilityId]);

  const baselineFacilityIds = useMemo(() => {
    if (!baseline) return [];
    const nonAc = baseline.facility_ids.filter((id) => id !== acFacilityId);
    if (baseline.has_ac && acFacilityId !== null) {
      return [...nonAc, acFacilityId];
    }
    return nonAc;
  }, [baseline, acFacilityId]);

  const estimateValues = useMemo(() => {
    if (!values) return null;
    return {
      ...values,
      price_monthly: parseMonthlyPriceInput(values.price_monthly),
    };
  }, [values]);

  const handleRoomUpdated = useCallback((updated) => {
    if (updated) {
      setRoom(updated);
    }
  }, []);

  function handleFieldChange(field, value) {
    setValues((prev) => (prev ? { ...prev, [field]: value } : prev));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function handleCoolingChange(nextHasAc) {
    setValues((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        has_ac: nextHasAc,
        room_type: resolveAutoRoomType(prev.room_type, nextHasAc),
      };
    });
    if (errors.room_type) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.room_type;
        return next;
      });
    }
  }

  function handleToggleFacility(facilityId) {
    setValues((prev) =>
      prev ? { ...prev, facility_ids: toggleFacilityId(prev.facility_ids, facilityId) } : prev,
    );
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    if (!room || !values || !baseline || savingRef.current) return;

    const shouldOmitFacilities = Boolean(facilitiesError) && facilities.length === 0;
    const cleanedPrice = parseMonthlyPriceInput(values.price_monthly);
    const cleanedBasePrice = parseMonthlyPriceInput(baseline.price_monthly);

    const hasDiff =
      values.room_type.trim() !== baseline.room_type.trim() ||
      values.house !== baseline.house ||
      cleanedPrice !== cleanedBasePrice ||
      String(values.size_m2).trim() !== String(baseline.size_m2).trim() ||
      Boolean(values.has_ac) !== Boolean(baseline.has_ac) ||
      String(values.description).trim() !== String(baseline.description).trim() ||
      (!shouldOmitFacilities && !sameIdSet(effectiveFacilityIds, baselineFacilityIds));

    if (!hasDiff) {
      setErrors({});
      setFormState({ status: 'failed', message: NO_CHANGE_MESSAGE });
      return;
    }

    const candidate = {
      code: room.code,
      room_type: values.room_type,
      house: values.house,
      price_monthly: cleanedPrice,
      size_m2: values.size_m2,
      has_ac: Boolean(values.has_ac),
      description: values.description,
      status: room.status,
      verification_status: room.verification_status,
      facility_ids: shouldOmitFacilities ? undefined : effectiveFacilityIds,
    };

    const validation = validateRoomForm(candidate);
    if (!validation.valid) {
      setErrors(validation.errors);
      setFormState({ status: 'failed', message: FIX_FIELDS_MESSAGE });
      return;
    }

    // Simpan hanya kolom Data kamar & Fasilitas kamar (tidak menimpa status/verifikasi)
    const patch = {
      room_type: validation.payload.room_type,
      house: validation.payload.house,
      price_monthly: validation.payload.price_monthly,
      has_ac: validation.payload.has_ac,
      size_m2: validation.payload.size_m2,
      description: validation.payload.description,
    };
    if (!shouldOmitFacilities) {
      patch.facility_ids = validation.payload.facility_ids;
    }

    savingRef.current = true;
    setErrors({});
    setFormState({ status: 'saving', message: '' });

    try {
      const saved = await updateAdminRoom(room.id, patch);
      setRoom(saved);
      const nextBase = {
        ...values,
        price_monthly: String(saved.price_monthly ?? cleanedPrice),
        size_m2: saved.size_m2 !== null && saved.size_m2 !== undefined ? String(saved.size_m2) : '',
        room_type: saved.room_type ?? values.room_type,
        description: saved.description ?? '',
        facility_ids: shouldOmitFacilities ? values.facility_ids : effectiveFacilityIds,
      };
      setBaseline(nextBase);
      setValues(nextBase);
      setFormState({ status: 'saved', message: 'Perubahan tersimpan.' });
    } catch (err) {
      if (err?.status === 401) return;
      if (err?.status === 404) {
        setNotFound(true);
        setRoom(null);
        return;
      }
      const { fieldErrors, summaryError } = extractApiFieldErrors(err, FORM_FIELDS);
      setErrors(fieldErrors);
      setFormState({ status: 'failed', message: summaryError });
    } finally {
      savingRef.current = false;
    }
  }

  const inCatalogue = Boolean(
    room && room.is_active !== false && room.verification_status === 'verified',
  );
  const savedTime = room ? formatWibDateTime(room.updated_at) : null;
  const formBusy = formState.status === 'saving';

  return (
    <main className="mx-auto w-full max-w-[640px] min-w-0 px-5 pt-6 pb-8 lg:max-w-[960px] lg:px-8 lg:pt-8 lg:pb-10">
      {loading ? (
        <RoomEditLoadingSkeleton />
      ) : loadError ? (
        <section
          role="alert"
          className="rounded-2xl border border-card-line bg-surface p-4 text-error-ink"
        >
          <h1 className="text-[18px] leading-[26px] font-semibold">
            Data kamar belum bisa dimuat
          </h1>
          <p className="mt-2 text-sm text-ink">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadRoom()}
            className={`mt-3 ${buttonClass({ variant: 'outline', size: 'md' })}`}
          >
            Muat ulang
          </button>
        </section>
      ) : notFound || !room || !values ? (
        <section className="space-y-4 rounded-2xl border border-card-line bg-surface p-5">
          <BackToRoomsLink />
          <div className="space-y-1">
            <h1 className="text-[22px] leading-7 font-bold text-ink">Kamar tidak ditemukan</h1>
            <p className="text-sm text-ink-2">
              Kamar dengan kode <strong className="text-ink">{decodedCode || 'tersebut'}</strong>{' '}
              tidak ada atau sudah dihapus.
            </p>
          </div>
          <Link to={ADMIN_ROOMS_PATH} className={buttonClass({ variant: 'primary', size: 'md' })}>
            Kembali ke daftar kamar
          </Link>
        </section>
      ) : (
        <div className="space-y-4">
          <header className="space-y-2">
            <div className="flex items-center gap-3 lg:flex-col lg:items-start lg:gap-5">
              <BackToRoomsLink />
              <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-2 lg:w-full">
                <div className="min-w-0">
                  <p className="text-[12px] leading-4 font-medium text-ink-3 lg:hidden">
                    Ubah kamar
                  </p>
                  <h1 className="text-[22px] leading-7 font-bold text-ink lg:text-[30px] lg:leading-9">
                    Kamar {room.code}
                  </h1>
                </div>
                {inCatalogue ? (
                  <a
                    href={`/kamar/${encodeURIComponent(room.code)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="view-public"
                    className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-primary-soft px-4 text-[14px] leading-5 font-semibold text-primary-strong hover:underline hover:underline-offset-4"
                  >
                    <EyeIcon className="h-5 w-5 shrink-0" />
                    Lihat publik<span className="sr-only"> (membuka tab baru)</span>
                  </a>
                ) : (
                  <p
                    data-testid="not-in-catalogue"
                    className="text-[13px] leading-[18px] font-medium text-ink-2"
                  >
                    Belum tampil di katalog
                  </p>
                )}
              </div>
            </div>
            <p className="text-[13px] leading-[18px] text-ink-2">
              Kode kamar tidak bisa diubah. Kamar tampil di katalog bila aktif dan terverifikasi.
            </p>
          </header>

          {room.data_source === 'simulated' && (
            <div
              role="note"
              className="rounded-2xl border border-simulated-ink/20 bg-simulated-bg p-4 text-sm text-simulated-ink"
            >
              <p className="font-semibold">Data simulasi</p>
              <p className="mt-1">
                Kamar simulasi tidak diubah menjadi kamar sungguhan. Untuk kamar sungguhan, tambah
                kamar baru dengan kode lain, lalu nonaktifkan kamar ini.
              </p>
            </div>
          )}

          {/* 2 kolom di desktop (>= 1024 px), 1 kolom berurutan di HP */}
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
            <div className="min-w-0 space-y-4">
              <EditCard section="status" title="Status kamar">
                <RoomEditStatusCard
                  room={room}
                  onRoomUpdated={handleRoomUpdated}
                  onStatusToast={showStatusToast}
                />
              </EditCard>

              <EditCard section="photos" title="Foto kamar">
                <RoomPhotoManagerCard
                  room={room}
                  onRoomUpdated={handleRoomUpdated}
                  onReloadRoom={() => loadRoom({ silent: true })}
                />
              </EditCard>

              <form
                onSubmit={handleFormSubmit}
                noValidate
                aria-busy={formBusy}
                aria-label="Data kamar"
                className="space-y-4"
              >
                <EditCard section="data" title="Data kamar">
                  <RoomDataFields
                    mode="edit"
                    code={room.code}
                    values={values}
                    errors={errors}
                    disabled={formBusy}
                    onChange={handleFieldChange}
                    onCoolingChange={handleCoolingChange}
                  />
                </EditCard>

                <EditCard section="facilities" title="Fasilitas kamar">
                  <RoomFacilityFields
                    labelledBy={editHeadingId('facilities')}
                    facilities={roomOnlyFacilities}
                    selectedIds={effectiveFacilityIds}
                    loading={facilitiesLoading}
                    error={facilitiesError}
                    disabled={formBusy}
                    onToggle={handleToggleFacility}
                  />
                </EditCard>

                <RoomSaveBar
                  message={formState.message}
                  tone={formState.status === 'failed' ? 'error' : 'success'}
                  note={
                    savedTime ? (
                      <span data-testid="saved-time">Terakhir disimpan {savedTime}</span>
                    ) : (
                      'Belum ada waktu simpan.'
                    )
                  }
                  button={
                    <button
                      type="submit"
                      disabled={formBusy}
                      className={`${primaryButtonClass} lg:w-[260px]`}
                    >
                      {formBusy ? 'Menyimpan…' : 'Simpan perubahan'}
                    </button>
                  }
                />
              </form>
            </div>

            <div className="min-w-0 space-y-4">
              <EditCard section="completeness" title="Kelengkapan data">
                <RoomCompletenessCard room={room} />
              </EditCard>

              {estimateValues && (
                <RoomPriceEstimatePanel
                  className=""
                  values={estimateValues}
                  facilityIds={effectiveFacilityIds}
                  facilities={roomOnlyFacilities}
                  property={property}
                  propertyStatus={propertyStatus}
                  priceOptions={priceOptions}
                  priceOptionsStatus={priceOptionsStatus}
                  onRetryContext={handleRetryPriceContext}
                />
              )}

              <EditCard section="verification" title="Verifikasi">
                <RoomVerificationCard room={room} onRoomUpdated={handleRoomUpdated} />
              </EditCard>

              <EditCard section="activity" title="Keaktifan">
                <RoomActivityCard
                  room={room}
                  onRoomUpdated={handleRoomUpdated}
                  onStatusToast={showStatusToast}
                />
              </EditCard>

              <EditCard section="source" title="Sumber data">
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                  <dt className="text-ink-2">Sumber data</dt>
                  <dd data-testid="data-source" className="font-medium text-ink">
                    {roomSourceLabel(room.data_source)}
                  </dd>
                  <dt className="text-ink-2">Sumber status</dt>
                  <dd data-testid="status-source" className="font-medium text-ink">
                    {roomSourceLabel(room.data_source)}
                  </dd>
                </dl>
              </EditCard>

              <EditCard section="delete" title="Hapus kamar">
                <RoomDeleteCard
                  room={room}
                  onRoomUpdated={handleRoomUpdated}
                  onDeleted={() => navigate(ADMIN_ROOMS_PATH, { replace: true })}
                  onStatusToast={showStatusToast}
                />
              </EditCard>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
