import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Loader2, ImagePlus, Trash2 } from 'lucide-react';
import { createAdminRoom, updateAdminRoom, uploadRoomPhotos } from '../api/admin';
import { extractApiFieldErrors, getAdminErrorMessage } from '../utils/adminError';
import {
  HOUSE_OPTIONS,
  ROOM_LIMITS,
  ROOM_STATUS_OPTIONS,
  VERIFICATION_OPTIONS,
  extractRoomFacilityIds,
  toggleFacilityId,
  validatePhotoFiles,
  validateRoomForm,
} from '../utils/adminValidation';
import {
  findAcFacilityId,
  hasAcFacilitySelected,
  mergeLegacyAcFacilityId,
  resolveAutoRoomType,
} from '../utils/roomAcHelper';
import { compressImageFiles, formatCompressionSavings } from '../utils/imageCompress';
import { addCalendarMonthsIso, wibTodayIso } from '../utils/availableFrom';
import { filterRoomOnlyFacilities } from '../utils/sharedFacilities';
import RoomPhotoManager from './RoomPhotoManager';
import RoomPriceEstimatePanel from './RoomPriceEstimatePanel';

const ROOM_FORM_FIELDS = [
  'code',
  'room_type',
  'house',
  'price_monthly',
  'size_m2',
  'description',
  'status',
  'available_from',
  'verification_status',
];

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function buildInitialValues(room) {
  if (room) {
    return {
      code: room.code ?? '',
      room_type: room.room_type ?? '',
      house: room.house ?? 'depan',
      price_monthly:
        room.price_monthly !== undefined && room.price_monthly !== null
          ? String(room.price_monthly)
          : '',
      size_m2: room.size_m2 !== undefined && room.size_m2 !== null ? String(room.size_m2) : '',
      description: room.description ?? '',
      status: room.status ?? 'unconfirmed',
      available_from: room.available_from ?? '',
      verification_status: room.verification_status ?? 'draft',
      facility_ids: extractRoomFacilityIds(room),
    };
  }
  return {
    code: '',
    room_type: '',
    house: 'depan',
    price_monthly: '',
    size_m2: '',
    description: '',
    status: 'available',
    available_from: '',
    verification_status: 'verified',
    facility_ids: [],
  };
}

function sameIdSet(a, b) {
  const sa = [...new Set(a || [])].sort((x, y) => x - y);
  const sb = [...new Set(b || [])].sort((x, y) => x - y);
  if (sa.length !== sb.length) return false;
  return sa.every((val, idx) => val === sb[idx]);
}

export default function RoomFormModal({
  mode,
  room,
  facilities = [],
  facilitiesLoading = false,
  facilitiesError = '',
  property = null,
  propertyStatus = 'idle',
  priceOptions = null,
  priceOptionsStatus = 'idle',
  onRetryPriceContext,
  initialPhotoError = '',
  onClose,
  onSaved,
  onRoomUpdated,
  onRoomNotFound,
  onCreatePhotoError,
}) {
  const [initialValues] = useState(() => buildInitialValues(room));
  const [values, setValues] = useState(initialValues);
  const [acManuallyToggled, setAcManuallyToggled] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const roomOnlyFacilities = useMemo(
    () => filterRoomOnlyFacilities(facilities),
    [facilities],
  );
  const acFacilityId = findAcFacilityId(roomOnlyFacilities);
  const effectiveFacilityIds = useMemo(
    () =>
      mode === 'edit' && !acManuallyToggled
        ? mergeLegacyAcFacilityId(values.facility_ids, Boolean(room?.has_ac), roomOnlyFacilities)
        : values.facility_ids,
    [mode, acManuallyToggled, values.facility_ids, room?.has_ac, roomOnlyFacilities],
  );
  const baselineFacilityIds = useMemo(
    () =>
      mode === 'edit'
        ? mergeLegacyAcFacilityId(initialValues.facility_ids, Boolean(room?.has_ac), roomOnlyFacilities)
        : initialValues.facility_ids,
    [mode, initialValues.facility_ids, room?.has_ac, roomOnlyFacilities],
  );

  // State foto sementara (terkompresi otomatis) untuk form Tambah & Edit;
  // foto baru baru benar-benar diunggah/disimpan ke server saat admin klik Simpan Perubahan / Tambah Kamar.
  const createPhotoInputRef = useRef(null);
  const previewUrlsRef = useRef([]);
  const photoCounterRef = useRef(0);
  const [queuedPhotos, setQueuedPhotos] = useState([]);
  const [compressingPhotos, setCompressingPhotos] = useState(false);
  const [photoErrors, setPhotoErrors] = useState([]);

  const isDirty = useMemo(() => {
    if (queuedPhotos.length > 0) return true;
    const keys = [
      'code',
      'room_type',
      'house',
      'price_monthly',
      'size_m2',
      'description',
      'status',
      'available_from',
      'verification_status',
    ];
    for (const key of keys) {
      if (values[key] !== initialValues[key]) return true;
    }
    return !sameIdSet(effectiveFacilityIds, baselineFacilityIds);
  }, [values, initialValues, effectiveFacilityIds, baselineFacilityIds, queuedPhotos.length]);

  const requestClose = useCallback(() => {
    if (submitting) return;
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }
    onClose();
  }, [submitting, isDirty, onClose]);

  useEffect(() => {
    const urlsRef = previewUrlsRef;
    return () => {
      for (const url of urlsRef.current) {
        URL.revokeObjectURL(url);
      }
      urlsRef.current = [];
    };
  }, []);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape' && !submitting) {
        requestClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [requestClose, submitting]);

  function handleChange(name, value) {
    setConfirmDiscard(false);
    setValues((prev) => {
      if (name === 'status' && value !== 'occupied') {
        return { ...prev, status: value, available_from: '' };
      }
      return { ...prev, [name]: value };
    });
    if (fieldErrors[name] || (name === 'status' && fieldErrors.available_from)) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        if (name === 'status') delete next.available_from;
        return next;
      });
    }
  }

  function handleToggleFacility(facilityId) {
    setConfirmDiscard(false);
    const nextIds = toggleFacilityId(effectiveFacilityIds, facilityId);
    const isTogglingAc = acFacilityId !== null && Number(facilityId) === acFacilityId;

    if (isTogglingAc) {
      setAcManuallyToggled(true);
    }

    setValues((prev) => {
      if (!isTogglingAc) {
        return { ...prev, facility_ids: nextIds };
      }
      const nextRoomType = resolveAutoRoomType(prev.room_type, nextIds.includes(acFacilityId));
      return { ...prev, facility_ids: nextIds, room_type: nextRoomType };
    });

    if (isTogglingAc && fieldErrors.room_type) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.room_type;
        return next;
      });
    }
  }

  async function stageSelectedPhotos(pickedFiles) {
    setConfirmDiscard(false);
    setPhotoErrors([]);
    const picked = Array.from(pickedFiles || []);
    if (picked.length === 0) return;

    const combinedFiles = [...queuedPhotos.map((item) => item.file), ...picked];
    const check = validatePhotoFiles(combinedFiles);
    if (!check.valid) {
      setPhotoErrors(check.errors);
      return;
    }

    setCompressingPhotos(true);
    try {
      const compressedEntries = await compressImageFiles(picked, {
        maxBytes: ROOM_LIMITS.MAX_PHOTO_SIZE_BYTES,
      });
      const finalCheck = validatePhotoFiles([
        ...queuedPhotos.map((item) => item.file),
        ...compressedEntries.map((entry) => entry.file),
      ]);
      if (!finalCheck.valid) {
        setPhotoErrors(finalCheck.errors);
        return;
      }

      const newItems = compressedEntries.map((entry) => {
        photoCounterRef.current += 1;
        const previewUrl = URL.createObjectURL(entry.file);
        previewUrlsRef.current.push(previewUrl);
        return {
          id: `pending-${photoCounterRef.current}`,
          file: entry.file,
          originalSize: entry.originalSize,
          compressedSize: entry.compressedSize,
          compressed: entry.compressed,
          previewUrl,
        };
      });

      setQueuedPhotos((prev) => [...prev, ...newItems]);
    } finally {
      setCompressingPhotos(false);
    }
  }

  async function handleSelectCreatePhotos(e) {
    const picked = Array.from(e.target.files || []);
    if (createPhotoInputRef.current) {
      createPhotoInputRef.current.value = '';
    }
    await stageSelectedPhotos(picked);
  }

  function handleRemoveQueuedPhoto(itemId) {
    setPhotoErrors([]);
    setQueuedPhotos((prev) => {
      const target = prev.find((item) => item.id === itemId);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        previewUrlsRef.current = previewUrlsRef.current.filter((u) => u !== target.previewUrl);
      }
      return prev.filter((item) => item.id !== itemId);
    });
  }

  function handleClearQueuedPhotos() {
    setPhotoErrors([]);
    for (const item of queuedPhotos) {
      URL.revokeObjectURL(item.previewUrl);
    }
    previewUrlsRef.current = [];
    setQueuedPhotos([]);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setConfirmDiscard(false);
    setServerError('');
    setPhotoErrors([]);

    // Jika daftar fasilitas gagal dimuat saat Edit dan belum ada data fasilitas, jangan menimpa fasilitas kamar lama
    const shouldOmitFacilities =
      mode === 'edit' && Boolean(facilitiesError) && facilities.length === 0;
    const derivedHasAc = shouldOmitFacilities
      ? Boolean(room?.has_ac)
      : hasAcFacilitySelected(effectiveFacilityIds, facilities);
    const formForValidation = shouldOmitFacilities
      ? { ...values, has_ac: derivedHasAc, facility_ids: undefined }
      : { ...values, has_ac: derivedHasAc, facility_ids: effectiveFacilityIds };

    const validation = validateRoomForm(formForValidation);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    if (queuedPhotos.length > 0) {
      const photoCheck = validatePhotoFiles(queuedPhotos.map((item) => item.file));
      if (!photoCheck.valid) {
        setPhotoErrors(photoCheck.errors);
        return;
      }
    }

    setFieldErrors({});
    setSubmitting(true);
    setSubmitStatus('Menyimpan data kamar...');
    try {
      if (mode === 'edit' && room) {
        const saved = await updateAdminRoom(room.id, validation.payload);
        const uploadedPhotos = [];
        const succeededIds = new Set();

        if (queuedPhotos.length > 0) {
          for (let i = 0; i < queuedPhotos.length; i += 1) {
            const item = queuedPhotos[i];
            setSubmitStatus(`Mengunggah foto ${i + 1}/${queuedPhotos.length}...`);
            try {
              const uploaded = await uploadRoomPhotos(saved.id, [item.file]);
              uploadedPhotos.push(...uploaded);
              succeededIds.add(item.id);
            } catch (uploadErr) {
              if (uploadErr?.status === 401) return;
              const remaining = queuedPhotos.filter((q) => !succeededIds.has(q.id));
              for (const done of queuedPhotos) {
                if (succeededIds.has(done.id)) {
                  URL.revokeObjectURL(done.previewUrl);
                  previewUrlsRef.current = previewUrlsRef.current.filter((u) => u !== done.previewUrl);
                }
              }
              setQueuedPhotos(remaining);
              const updatedPartial = {
                ...saved,
                photos: [...(saved.photos || []), ...uploadedPhotos],
              };
              await onRoomUpdated?.(updatedPartial);
              const errMsg = getAdminErrorMessage(uploadErr, 'Gagal mengunggah foto');
              setPhotoErrors([
                `Data kamar ${saved.code} sudah tersimpan, tetapi gagal mengunggah foto "${item.file.name}": ${errMsg}. Klik Simpan Perubahan untuk mencoba lagi.`,
              ]);
              return;
            }
          }
        }

        handleClearQueuedPhotos();
        const finalRoom = {
          ...saved,
          photos: [...(saved.photos || []), ...uploadedPhotos],
        };
        await onSaved(finalRoom, 'edit', uploadedPhotos.length);
        return;
      }

      const savedRoom = await createAdminRoom(validation.payload);
      const uploadedPhotos = [];

      if (queuedPhotos.length > 0) {
        for (let i = 0; i < queuedPhotos.length; i += 1) {
          const item = queuedPhotos[i];
          setSubmitStatus(`Mengunggah foto ${i + 1}/${queuedPhotos.length}...`);
          try {
            const uploaded = await uploadRoomPhotos(savedRoom.id, [item.file]);
            uploadedPhotos.push(...uploaded);
          } catch (uploadErr) {
            if (uploadErr?.status === 401) return;
            const roomWithUploaded = {
              ...savedRoom,
              photos: [...(savedRoom.photos || []), ...uploadedPhotos],
            };
            const uploadedInfo =
              uploadedPhotos.length > 0 ? ` (${uploadedPhotos.length} foto terunggah)` : '';
            const errMsg = getAdminErrorMessage(uploadErr, 'Gagal mengunggah foto');
            const message = `Kamar ${savedRoom.code} sudah tersimpan${uploadedInfo}, tetapi gagal mengunggah foto "${item.file.name}": ${errMsg}. Silakan ulangi unggah foto di bawah ini.`;
            await onCreatePhotoError(roomWithUploaded, message);
            return;
          }
        }
      }

      const finalRoom = {
        ...savedRoom,
        photos: [...(savedRoom.photos || []), ...uploadedPhotos],
      };
      await onSaved(finalRoom, 'create', uploadedPhotos.length);
    } catch (err) {
      if (err?.status === 401) return;
      if (err?.status === 404) {
        setServerError('Kamar tidak ditemukan atau sudah dihapus. Daftar kamar telah dimuat ulang.');
        onRoomNotFound?.();
        return;
      }
      const { fieldErrors: apiFields, summaryError } = extractApiFieldErrors(err, ROOM_FORM_FIELDS);
      if (Object.keys(apiFields).length > 0) {
        setFieldErrors(apiFields);
      }
      setServerError(summaryError);
    } finally {
      setSubmitting(false);
      setSubmitStatus('');
    }
  }

  const inputBase =
    'min-h-11 w-full rounded-xl border bg-page px-3.5 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-primary focus:bg-surface';
  const inputBorder = (field) => (fieldErrors[field] ? 'border-error-ink' : 'border-control-line');

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl border border-slate-200 shadow-xl flex flex-col overflow-hidden">
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
          <div>
            <h2 id="room-modal-title" className="text-base font-bold text-slate-900">
              {mode === 'edit' ? `Edit Kamar ${room?.code ?? ''}` : 'Tambah Kamar Baru'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {mode === 'edit'
                ? 'Perbarui detail kamar atau gulir ke bawah untuk mengunggah dan mengelola foto kamar.'
                : 'Lengkapi detail kamar, pilih fasilitas, dan tambahkan foto kamar.'}
            </p>
          </div>
          <button
            type="button"
            onClick={requestClose}
            disabled={submitting}
            aria-label="Tutup dialog"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-ink-2 transition-colors hover:bg-page hover:text-ink disabled:opacity-40"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {confirmDiscard && (
          <div
            role="alert"
            className="shrink-0 px-5 py-3 bg-amber-50 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2"
          >
            <p className="text-xs font-medium text-amber-900">
              Ada perubahan yang belum disimpan. Yakin ingin menutup form?
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDiscard(false)}
                className="text-xs font-semibold text-amber-900 bg-white hover:bg-amber-100 border border-amber-300 px-3 py-1.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/40 cursor-pointer"
              >
                Tetap Mengedit
              </button>
              <button
                type="button"
                onClick={onClose}
                className="text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 px-3 py-1.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500/40 cursor-pointer"
              >
                Tutup Tanpa Simpan
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 pb-6">
          <form id="room-admin-form" onSubmit={handleSubmit} noValidate className="space-y-4">
            {serverError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700"
              >
                {serverError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="room-code" className="block text-xs font-semibold text-slate-700 mb-1">
                  Kode Kamar <span className="text-rose-600">*</span>
                </label>
                <input
                  id="room-code"
                  type="text"
                  value={values.code}
                  onChange={(e) => handleChange('code', e.target.value)}
                  placeholder="Contoh: D-01"
                  maxLength={20}
                  aria-invalid={Boolean(fieldErrors.code)}
                  aria-describedby={fieldErrors.code ? 'room-code-err' : undefined}
                  className={`${inputBase} ${inputBorder('code')}`}
                />
                {fieldErrors.code && (
                  <p id="room-code-err" role="alert" className="mt-1 text-xs text-rose-600">
                    {fieldErrors.code}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="room-type" className="block text-xs font-semibold text-slate-700 mb-1">
                  Tipe Kamar <span className="text-rose-600">*</span>
                </label>
                <input
                  id="room-type"
                  type="text"
                  value={values.room_type}
                  onChange={(e) => handleChange('room_type', e.target.value)}
                  placeholder="Contoh: Kamar AC"
                  maxLength={50}
                  aria-invalid={Boolean(fieldErrors.room_type)}
                  aria-describedby={fieldErrors.room_type ? 'room-type-err' : undefined}
                  className={`${inputBase} ${inputBorder('room_type')}`}
                />
                {fieldErrors.room_type && (
                  <p id="room-type-err" role="alert" className="mt-1 text-xs text-rose-600">
                    {fieldErrors.room_type}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label htmlFor="room-house" className="block text-xs font-semibold text-slate-700 mb-1">
                  Bangunan <span className="text-rose-600">*</span>
                </label>
                <select
                  id="room-house"
                  value={values.house}
                  onChange={(e) => handleChange('house', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.house)}
                  className={`${inputBase} ${inputBorder('house')}`}
                >
                  {HOUSE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {fieldErrors.house && (
                  <p role="alert" className="mt-1 text-xs text-rose-600">
                    {fieldErrors.house}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="room-price" className="block text-xs font-semibold text-slate-700 mb-1">
                  Harga / Bulan (Rp) <span className="text-rose-600">*</span>
                </label>
                <input
                  id="room-price"
                  type="number"
                  min={ROOM_LIMITS.MIN_PRICE_MONTHLY}
                  max={ROOM_LIMITS.MAX_PRICE_MONTHLY}
                  step={1000}
                  inputMode="numeric"
                  value={values.price_monthly}
                  onChange={(e) => handleChange('price_monthly', e.target.value)}
                  placeholder="Maks. 6.000.000"
                  aria-invalid={Boolean(fieldErrors.price_monthly)}
                  aria-describedby={fieldErrors.price_monthly ? 'room-price-err' : undefined}
                  className={`${inputBase} ${inputBorder('price_monthly')}`}
                />
                {fieldErrors.price_monthly && (
                  <p id="room-price-err" role="alert" className="mt-1 text-xs text-rose-600">
                    {fieldErrors.price_monthly}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="room-size" className="block text-xs font-semibold text-slate-700 mb-1">
                  Ukuran (m²)
                </label>
                <input
                  id="room-size"
                  type="number"
                  min={0.1}
                  max={ROOM_LIMITS.MAX_SIZE_M2}
                  step="0.1"
                  inputMode="numeric"
                  value={values.size_m2}
                  onChange={(e) => handleChange('size_m2', e.target.value)}
                  placeholder="Opsional, maks. 10"
                  aria-invalid={Boolean(fieldErrors.size_m2)}
                  aria-describedby={fieldErrors.size_m2 ? 'room-size-err' : undefined}
                  className={`${inputBase} ${inputBorder('size_m2')}`}
                />
                {fieldErrors.size_m2 && (
                  <p id="room-size-err" role="alert" className="mt-1 text-xs text-rose-600">
                    {fieldErrors.size_m2}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="room-status" className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Ketersediaan
                </label>
                <select
                  id="room-status"
                  value={values.status}
                  onChange={(e) => handleChange('status', e.target.value)}
                  className={`${inputBase} ${inputBorder('status')}`}
                >
                  {ROOM_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {fieldErrors.status && (
                  <p role="alert" className="mt-1 text-xs text-rose-600">
                    {fieldErrors.status}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="room-verification" className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Publikasi
                </label>
                <select
                  id="room-verification"
                  value={values.verification_status}
                  onChange={(e) => handleChange('verification_status', e.target.value)}
                  className={`${inputBase} ${inputBorder('verification_status')}`}
                >
                  {VERIFICATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {fieldErrors.verification_status && (
                  <p role="alert" className="mt-1 text-xs text-rose-600">
                    {fieldErrors.verification_status}
                  </p>
                )}
              </div>
            </div>

            {values.status === 'occupied' && (
              <div>
                <label
                  htmlFor="room-available-from"
                  className="mb-1 block text-xs font-semibold text-ink"
                >
                  Tersedia mulai (opsional)
                </label>
                <input
                  id="room-available-from"
                  type="date"
                  min={wibTodayIso()}
                  max={addCalendarMonthsIso(wibTodayIso(), 6) || undefined}
                  value={values.available_from}
                  onChange={(e) => handleChange('available_from', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.available_from)}
                  aria-describedby="room-available-from-hint"
                  className={`${inputBase} ${inputBorder('available_from')}`}
                />
                <p id="room-available-from-hint" className="mt-1 text-[11px] text-ink-3">
                  Perkiraan tanggal kamar terisi ini kosong lagi (hari ini s.d. 6 bulan ke depan, WIB). Status tidak berubah otomatis.
                </p>
                {fieldErrors.available_from && (
                  <p role="alert" className="mt-1 text-xs font-medium text-error-ink">
                    {fieldErrors.available_from}
                  </p>
                )}
              </div>
            )}

            {/* Checklist Fasilitas Kamar (2 kolom) */}
            <fieldset>
              <legend className="text-xs font-semibold text-slate-700 mb-1.5">Fasilitas Kamar</legend>
              {facilitiesLoading ? (
                <p className="text-xs text-slate-500 inline-flex items-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden="true" />
                  <span>Memuat daftar fasilitas...</span>
                </p>
              ) : facilitiesError ? (
                <p role="alert" className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  Gagal memuat daftar fasilitas ({facilitiesError}). Anda tetap dapat menyimpan data kamar.
                </p>
              ) : roomOnlyFacilities.length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada daftar fasilitas kamar tersedia.</p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {roomOnlyFacilities.map((facility) => {
                    const checked = (effectiveFacilityIds || []).includes(facility.id);
                    return (
                      <label
                        key={facility.id}
                        className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs transition-colors ${
                          checked
                            ? 'border-primary-strong bg-primary-soft font-semibold text-primary-strong'
                            : 'border-control-line bg-surface text-ink hover:border-primary'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleFacility(facility.id)}
                          className="h-4 w-4 shrink-0 accent-primary"
                        />
                        <span className="truncate">{facility.name}</span>
                      </label>
                    );
                  })}
                </div>
              )}
              <p className="mt-1.5 text-[11px] text-ink-3">
                Fasilitas bersama (dapur bersama, listrik, parkir motor, WiFi) diatur satu kali di{' '}
                <Link to="/admin/properti" className="font-semibold text-primary-strong underline">
                  Profil kost
                </Link>
                .
              </p>
            </fieldset>

            <div>
              <label htmlFor="room-description" className="block text-xs font-semibold text-slate-700 mb-1">
                Deskripsi
              </label>
              <textarea
                id="room-description"
                rows={3}
                maxLength={2000}
                value={values.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Catatan tambahan tentang fasilitas atau kondisi kamar..."
                aria-invalid={Boolean(fieldErrors.description)}
                aria-describedby={fieldErrors.description ? 'room-desc-err' : undefined}
                className={`${inputBase} ${inputBorder('description')}`}
              />
              {fieldErrors.description && (
                <p id="room-desc-err" role="alert" className="mt-1 text-xs text-rose-600">
                  {fieldErrors.description}
                </p>
              )}
            </div>

            {/* Pilih Foto di Form Tambah */}
            {mode === 'create' && (
              <div className="pt-2">
                <p className="text-xs font-semibold text-slate-700 mb-1.5">
                  Foto Kamar ({queuedPhotos.length}/{ROOM_LIMITS.MAX_PHOTOS_PER_UPLOAD})
                </p>
                <div className="rounded-xl bg-slate-50 border-2 border-dashed border-slate-300 p-3.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      ref={createPhotoInputRef}
                      id="create-room-photo-upload"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handleSelectCreatePhotos}
                      disabled={
                        submitting ||
                        compressingPhotos ||
                        queuedPhotos.length >= ROOM_LIMITS.MAX_PHOTOS_PER_UPLOAD
                      }
                      className="sr-only peer"
                    />
                    <label
                      htmlFor="create-room-photo-upload"
                      className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-[1.5px] px-4 py-2 text-xs font-semibold transition-colors peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink ${
                        submitting ||
                        compressingPhotos ||
                        queuedPhotos.length >= ROOM_LIMITS.MAX_PHOTOS_PER_UPLOAD
                          ? 'pointer-events-none cursor-not-allowed border-card-line bg-inactive-bg text-ink-3'
                          : 'cursor-pointer border-primary bg-surface text-primary hover:bg-primary-soft hover:text-primary-strong'
                      }`}
                    >
                      <ImagePlus className="w-4 h-4" aria-hidden="true" />
                      <span>Pilih Foto</span>
                    </label>
                    <span className="text-[11px] text-slate-500">
                      JPG, PNG, atau WEBP · maks. 5 MB/file (otomatis dikompresi), maks.{' '}
                      {ROOM_LIMITS.MAX_PHOTOS_PER_UPLOAD} foto
                    </span>
                  </div>

                  {compressingPhotos && (
                    <div className="mt-2.5 flex items-center gap-2 rounded-lg bg-primary-soft p-2.5 text-xs text-primary-strong">
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                      <span>Mengompresi foto agar ukuran lebih ringan...</span>
                    </div>
                  )}

                  {photoErrors.length > 0 && (
                    <div
                      role="alert"
                      className="mt-2.5 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700"
                    >
                      {photoErrors.length === 1 ? (
                        <p>{photoErrors[0]}</p>
                      ) : (
                        <ul className="list-disc pl-4 space-y-0.5">
                          {photoErrors.map((msg, idx) => (
                            <li key={idx}>{msg}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {queuedPhotos.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {queuedPhotos.map((item, idx) => {
                        const { savedPercent } = formatCompressionSavings(
                          item.originalSize,
                          item.compressedSize,
                        );
                        return (
                          <div
                            key={item.id}
                            className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col"
                          >
                            <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                              <img
                                src={item.previewUrl}
                                alt={`Pratinjau foto ${idx + 1}: ${item.file.name}`}
                                className="w-full h-full object-cover"
                              />
                              {idx === 0 && (
                                <span className="absolute top-1.5 left-1.5 bg-emerald-600 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded-full">
                                  Utama
                                </span>
                              )}
                            </div>
                            <div className="p-2 flex items-center justify-between gap-1.5">
                              <div className="min-w-0">
                                <p className="text-[11px] font-medium text-slate-800 truncate">
                                  {item.file.name}
                                </p>
                                <p className="text-[10px] text-slate-500">
                                  {item.compressed && savedPercent > 0 ? (
                                    <>
                                      <span className="line-through text-slate-400 mr-1">
                                        {formatFileSize(item.originalSize)}
                                      </span>
                                      <span className="font-semibold text-emerald-700">
                                        {formatFileSize(item.compressedSize)} (-{savedPercent}%)
                                      </span>
                                    </>
                                  ) : (
                                    formatFileSize(item.compressedSize ?? item.file.size)
                                  )}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveQueuedPhoto(item.id)}
                                disabled={submitting || compressingPhotos}
                                aria-label={`Hapus foto ${item.file.name}`}
                                title="Hapus foto"
                                className="shrink-0 p-1.5 rounded-lg text-rose-700 hover:bg-rose-50 border border-rose-200 focus:outline-none focus:ring-2 focus:ring-rose-500/30 cursor-pointer disabled:opacity-40"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </form>

          <RoomPriceEstimatePanel
            values={values}
            facilityIds={effectiveFacilityIds}
            facilities={facilities}
            property={property}
            propertyStatus={propertyStatus}
            priceOptions={priceOptions}
            priceOptionsStatus={priceOptionsStatus}
            onRetryContext={onRetryPriceContext}
          />

          {mode === 'edit' && room && (
            <RoomPhotoManager
              room={room}
              pendingPhotos={queuedPhotos}
              compressing={compressingPhotos}
              pendingErrors={photoErrors}
              disabled={submitting}
              onSelectPendingPhotos={stageSelectedPhotos}
              onRemovePendingPhoto={handleRemoveQueuedPhoto}
              onClearPendingPhotos={handleClearQueuedPhotos}
              onRoomUpdated={onRoomUpdated}
              onRoomNotFound={onRoomNotFound}
              initialError={initialPhotoError}
            />
          )}
        </div>

        {/* Footer aksi selalu di paling bawah (setelah section foto) */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-card-line bg-surface px-5 py-3.5">
          <button
            type="button"
            onClick={requestClose}
            disabled={submitting || compressingPhotos}
            className="min-h-11 rounded-xl border-[1.5px] border-primary bg-surface px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft hover:text-primary-strong disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            form="room-admin-form"
            disabled={submitting || compressingPhotos}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-surface transition-colors hover:bg-primary-strong disabled:bg-ink-3"
          >
            {(submitting || compressingPhotos) && (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {compressingPhotos
                ? 'Mengompresi foto...'
                : submitting
                  ? submitStatus || 'Menyimpan...'
                  : mode === 'edit'
                    ? 'Simpan Perubahan'
                    : 'Tambah Kamar'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
