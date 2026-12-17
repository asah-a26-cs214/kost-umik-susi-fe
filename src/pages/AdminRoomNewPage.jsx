import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { createAdminRoom, getAdminFacilities, getAdminProperty } from '../api/admin';
import { getPriceOptions } from '../services/api';
import { extractApiFieldErrors } from '../utils/adminError';
import { toggleFacilityId, validateRoomForm } from '../utils/adminValidation';
import {
  findAcFacilityId,
  resolveAutoRoomType,
} from '../utils/roomAcHelper';
import { filterRoomOnlyFacilities } from '../utils/sharedFacilities';
import {
  adminRoomEditPath,
  parseMonthlyPriceInput,
} from '../utils/adminRooms';
import { primaryButtonClass } from '../components/ui/buttonClass';
import BackToRoomsLink from '../components/rooms/BackToRoomsLink';
import EditCard from '../components/rooms/EditCard';
import RoomDataFields from '../components/rooms/RoomDataFields';
import RoomFacilityFields from '../components/rooms/RoomFacilityFields';
import RoomSaveBar from '../components/rooms/RoomSaveBar';
import RoomPriceEstimatePanel from '../components/RoomPriceEstimatePanel';

const NEW_ROOM_NOTE =
  'Kamar baru tersimpan sebagai draf dengan status belum terkonfirmasi, dan belum tampil di katalog.';
const NEW_ROOM_BAR_NOTE =
  'Kamar baru tersimpan sebagai draf. Foto ditambahkan sesudah kamar tersimpan.';
const FIX_FIELDS_MESSAGE = 'Ada isian yang perlu diperbaiki. Lihat pesan di setiap kolom.';
const FORM_FIELDS = ['code', 'room_type', 'house', 'price_monthly', 'size_m2', 'description'];

export default function AdminRoomNewPage() {
  const navigate = useNavigate();
  const outlet = useOutletContext() || {};
  const { showStatusToast } = outlet;
  const facilitiesHeadingId = useId();
  const savingRef = useRef(false);

  const [values, setValues] = useState({
    code: '',
    room_type: '',
    house: 'depan',
    price_monthly: '',
    size_m2: '',
    has_ac: false,
    description: '',
    facility_ids: [],
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // 'idle' | 'saving' | 'saved' | 'failed'
  const [message, setMessage] = useState('');

  const [facilities, setFacilities] = useState([]);
  const [facilitiesLoading, setFacilitiesLoading] = useState(true);
  const [facilitiesError, setFacilitiesError] = useState('');

  const [property, setProperty] = useState(null);
  const [propertyStatus, setPropertyStatus] = useState('loading');
  const [priceOptions, setPriceOptions] = useState(null);
  const [priceOptionsStatus, setPriceOptionsStatus] = useState('loading');
  const [priceContextToken, setPriceContextToken] = useState(0);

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

  // Sinkronkan facility_ids dengan chip Pendingin (has_ac) agar model harga & backend konsisten.
  const effectiveFacilityIds = useMemo(() => {
    const base = values.facility_ids.filter((id) => id !== acFacilityId);
    if (values.has_ac && acFacilityId !== null) {
      return [...base, acFacilityId];
    }
    return base;
  }, [values.facility_ids, values.has_ac, acFacilityId]);

  const estimateValues = useMemo(
    () => ({
      ...values,
      price_monthly: parseMonthlyPriceInput(values.price_monthly),
    }),
    [values],
  );

  function handleFieldChange(field, value) {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function handleCoolingChange(nextHasAc) {
    setValues((prev) => ({
      ...prev,
      has_ac: nextHasAc,
      room_type: resolveAutoRoomType(prev.room_type, nextHasAc),
    }));
    if (errors.room_type) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.room_type;
        return next;
      });
    }
  }

  function handleToggleFacility(facilityId) {
    setValues((prev) => ({
      ...prev,
      facility_ids: toggleFacilityId(prev.facility_ids, facilityId),
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (savingRef.current) return;

    const normalizedInput = {
      ...values,
      code: values.code.trim().toUpperCase(),
      price_monthly: parseMonthlyPriceInput(values.price_monthly),
      status: 'unconfirmed',
      verification_status: 'draft',
      facility_ids: effectiveFacilityIds,
    };

    const validation = validateRoomForm(normalizedInput);
    if (!validation.valid) {
      setErrors(validation.errors);
      setStatus('failed');
      setMessage(FIX_FIELDS_MESSAGE);
      return;
    }

    savingRef.current = true;
    setStatus('saving');
    setErrors({});
    setMessage('');

    try {
      const saved = await createAdminRoom(validation.payload);
      setStatus('saved');
      setMessage(`Kamar ${saved.code} tersimpan sebagai draf. Membuka halaman kamar…`);
      showStatusToast?.({
        kind: 'success',
        message: `Kamar ${saved.code} tersimpan sebagai draf.`,
        canUndo: false,
      });
      navigate(adminRoomEditPath(saved.code), { replace: true });
    } catch (err) {
      savingRef.current = false;
      if (err?.status === 401) return;
      const { fieldErrors, summaryError } = extractApiFieldErrors(err, FORM_FIELDS);
      setErrors(fieldErrors);
      setStatus('failed');
      setMessage(summaryError);
    }
  }

  const busy = status === 'saving' || status === 'saved';

  return (
    <main className="mx-auto w-full max-w-[640px] min-w-0 px-5 pt-6 pb-8 lg:max-w-[960px] lg:px-8 lg:pt-8 lg:pb-10">
      <section className="space-y-4">
        <header className="space-y-2">
          <div className="flex items-center gap-3 lg:flex-col lg:items-start lg:gap-5">
            <BackToRoomsLink />
            <div>
              <p className="text-[12px] leading-4 font-medium text-ink-3 lg:hidden">Kamar baru</p>
              <h1 className="text-[22px] leading-7 font-bold text-ink lg:text-[30px] lg:leading-9">
                Tambah kamar
              </h1>
            </div>
          </div>
          <p className="text-[13px] leading-[18px] text-ink-2">{NEW_ROOM_NOTE}</p>
        </header>

        <form onSubmit={handleSubmit} noValidate aria-busy={busy} className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
            <EditCard section="data" title="Data kamar">
              <RoomDataFields
                mode="create"
                values={values}
                errors={errors}
                disabled={busy}
                onChange={handleFieldChange}
                onCoolingChange={handleCoolingChange}
              />
            </EditCard>

            <div className="min-w-0 space-y-4">
              <EditCard section="facilities" title="Fasilitas kamar">
                <RoomFacilityFields
                  labelledBy={facilitiesHeadingId}
                  facilities={roomOnlyFacilities}
                  selectedIds={effectiveFacilityIds}
                  loading={facilitiesLoading}
                  error={facilitiesError}
                  disabled={busy}
                  onToggle={handleToggleFacility}
                />
              </EditCard>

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

              <EditCard section="source" title="Sumber data">
                <p className="text-[14px] leading-5 text-ink-2">
                  Sumber data dan sumber status: pengelola.
                </p>
              </EditCard>
            </div>
          </div>

          <RoomSaveBar
            message={message}
            tone={status === 'failed' ? 'error' : 'success'}
            note={NEW_ROOM_BAR_NOTE}
            button={
              <button
                type="submit"
                disabled={busy}
                className={`${primaryButtonClass} lg:w-[260px]`}
              >
                {status === 'saving' ? 'Menyimpan…' : 'Simpan kamar'}
              </button>
            }
          />
        </form>
      </section>
    </main>
  );
}
