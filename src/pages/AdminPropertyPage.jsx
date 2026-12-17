import { useEffect, useState } from 'react';
import { Loader2, AlertCircle, RotateCcw, Save, Plus, X } from 'lucide-react';
import { getAdminProperty, updateAdminProperty } from '../api/admin';
import { extractApiFieldErrors, getAdminErrorMessage } from '../utils/adminError';
import { validatePropertyForm } from '../utils/adminValidation';
import { wibTodayIso } from '../utils/availableFrom';
import {
  SHARED_FACILITY_OPTIONS,
  normalizeSharedFacilityList,
} from '../utils/sharedFacilities';
import {
  OFFICIAL_DATA_GUIDANCE,
  evaluateOfficialDataStartInput,
} from '../utils/officialDataStart';

const PROPERTY_FIELDS = [
  'name',
  'address',
  'maps_url',
  'latitude',
  'longitude',
  'whatsapp_number',
  'wa_message_template',
  'gender',
  'electricity_included',
  'shared_facilities',
  'official_data_from',
];

const EMPTY_FORM = {
  name: '',
  address: '',
  maps_url: '',
  latitude: '',
  longitude: '',
  whatsapp_number: '',
  wa_message_template: '',
  gender: 'putra',
  electricity_included: 'termasuk',
  shared_facilities: [],
  official_data_from: '',
};

function toFormValues(property) {
  if (!property) return { ...EMPTY_FORM };
  return {
    name: property.name ?? '',
    address: property.address ?? '',
    maps_url: property.maps_url ?? '',
    latitude: property.latitude !== null && property.latitude !== undefined ? String(property.latitude) : '',
    longitude: property.longitude !== null && property.longitude !== undefined ? String(property.longitude) : '',
    whatsapp_number: property.whatsapp_number ?? '',
    wa_message_template: property.wa_message_template ?? '',
    gender: property.gender ?? 'putra',
    electricity_included: property.electricity_included ?? 'termasuk',
    shared_facilities: normalizeSharedFacilityList(property.shared_facilities || []),
    official_data_from: property.official_data_from ?? '',
  };
}

export default function AdminPropertyPage() {
  const [values, setValues] = useState(EMPTY_FORM);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [customSharedInput, setCustomSharedInput] = useState('');

  useEffect(() => {
    let active = true;

    async function fetchProperty() {
      try {
        const data = await getAdminProperty();
        if (active) {
          setValues(toFormValues(data));
          setUpdatedAt(data?.updated_at ?? null);
          setLoadError('');
        }
      } catch (err) {
        if (active) {
          setLoadError(getAdminErrorMessage(err, 'Gagal memuat informasi kost.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchProperty();
    return () => {
      active = false;
    };
  }, [reloadToken]);

  function handleRetry() {
    setLoading(true);
    setLoadError('');
    setReloadToken((prev) => prev + 1);
  }

  function handleChange(name, value) {
    setValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  function handleToggleSharedFacility(label) {
    const key = label.toLowerCase();
    const current = Array.isArray(values.shared_facilities) ? values.shared_facilities : [];
    const exists = current.some((item) => item.toLowerCase() === key);
    const next = exists
      ? current.filter((item) => item.toLowerCase() !== key)
      : normalizeSharedFacilityList([...current, label]);
    handleChange('shared_facilities', next);
  }

  function handleAddCustomSharedFacility() {
    const cleaned = customSharedInput.trim().replace(/\s+/g, ' ');
    if (!cleaned) return;
    if (cleaned.length > 60) {
      setFieldErrors((prev) => ({
        ...prev,
        shared_facilities: 'Nama setiap fasilitas bersama maksimal 60 karakter.',
      }));
      return;
    }
    const next = normalizeSharedFacilityList([...(values.shared_facilities || []), cleaned]);
    handleChange('shared_facilities', next);
    setCustomSharedInput('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError('');
    setNotice('');

    const validation = validatePropertyForm(values);
    const officialCheck = evaluateOfficialDataStartInput(values.official_data_from);
    if (!validation.valid || !officialCheck.valid) {
      setFieldErrors({
        ...(validation.errors || {}),
        ...(!officialCheck.valid ? { official_data_from: officialCheck.error } : {}),
      });
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      const updated = await updateAdminProperty(validation.payload);
      setValues(toFormValues(updated));
      setUpdatedAt(updated?.updated_at ?? null);
      setNotice('Informasi kost berhasil disimpan.');
    } catch (err) {
      if (err?.status === 401) return;
      const { fieldErrors: apiFields, summaryError } = extractApiFieldErrors(err, PROPERTY_FIELDS);
      if (Object.keys(apiFields).length > 0) {
        setFieldErrors(apiFields);
      }
      setSubmitError(summaryError);
    } finally {
      setSaving(false);
    }
  }

  const formattedUpdatedAt = updatedAt
    ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(updatedAt),
      )
    : '-';

  const inputBase =
    'min-h-12 w-full rounded-xl border bg-page px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-3 focus:border-primary focus:bg-surface';
  const inputBorder = (field) => (fieldErrors[field] ? 'border-error-ink' : 'border-control-line');

  return (
    <main className="mx-auto max-w-[960px] px-5 pt-6 sm:px-6 lg:px-8 lg:pt-8">
      <div>
        <h1 className="text-[26px] leading-[34px] font-bold text-ink lg:text-[30px] lg:leading-[38px]">
          Profil kost
        </h1>
        <p className="mt-1 text-[14px] leading-5 text-ink-2">
          Informasi nama, alamat, lokasi peta, dan kontak WhatsApp yang tampil di katalog publik.
          Terakhir diperbarui: {formattedUpdatedAt}
        </p>
      </div>

      {loading ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-[20px] border border-card-line bg-surface p-10 text-ink-2 shadow-card">
          <Loader2 className="mb-2 h-7 w-7 animate-spin text-primary" aria-hidden="true" />
          <p className="text-sm font-medium">Memuat informasi kost…</p>
        </div>
      ) : loadError ? (
        <div className="mt-5 rounded-[20px] border border-card-line bg-surface p-8 text-center shadow-card">
          <AlertCircle className="mx-auto mb-2 h-10 w-10 text-error-ink" aria-hidden="true" />
          <p role="alert" className="font-semibold text-ink">
            {loadError}
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-surface transition-colors hover:bg-primary-strong"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Coba lagi</span>
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-5 space-y-4 rounded-[20px] border border-card-line bg-surface p-5 shadow-card sm:p-6"
        >
          {notice && (
            <div
              role="status"
              className="rounded-xl bg-available-bg px-3.5 py-2.5 text-sm font-medium text-available-ink"
            >
              {notice}
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="rounded-xl bg-error-bg px-3.5 py-2.5 text-sm font-medium text-error-ink"
            >
              {submitError}
            </div>
          )}

          <div>
            <label htmlFor="prop-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Kost <span className="text-rose-600">*</span>
            </label>
            <input
              id="prop-name"
              type="text"
              maxLength={120}
              value={values.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="Contoh: Kost Umik Susi"
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? 'prop-name-err' : undefined}
              className={`${inputBase} ${inputBorder('name')}`}
            />
            {fieldErrors.name && (
              <p id="prop-name-err" role="alert" className="mt-1 text-xs text-rose-600">
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="prop-address" className="block text-xs font-semibold text-slate-700 mb-1">
              Alamat Lengkap <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="prop-address"
              rows={2}
              maxLength={300}
              value={values.address}
              onChange={(e) => handleChange('address', e.target.value)}
              placeholder="Alamat lengkap lokasi kost..."
              aria-invalid={Boolean(fieldErrors.address)}
              aria-describedby={fieldErrors.address ? 'prop-address-err' : undefined}
              className={`${inputBase} ${inputBorder('address')}`}
            />
            {fieldErrors.address && (
              <p id="prop-address-err" role="alert" className="mt-1 text-xs text-rose-600">
                {fieldErrors.address}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="prop-maps" className="block text-xs font-semibold text-slate-700 mb-1">
              Tautan Google Maps
            </label>
            <input
              id="prop-maps"
              type="url"
              maxLength={500}
              value={values.maps_url}
              onChange={(e) => handleChange('maps_url', e.target.value)}
              placeholder="https://maps.google.com/..."
              aria-invalid={Boolean(fieldErrors.maps_url)}
              aria-describedby={fieldErrors.maps_url ? 'prop-maps-err' : undefined}
              className={`${inputBase} ${inputBorder('maps_url')}`}
            />
            {fieldErrors.maps_url && (
              <p id="prop-maps-err" role="alert" className="mt-1 text-xs text-rose-600">
                {fieldErrors.maps_url}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="prop-lat" className="block text-xs font-semibold text-slate-700 mb-1">
                Latitude
              </label>
              <input
                id="prop-lat"
                type="number"
                step="any"
                min={-90}
                max={90}
                value={values.latitude}
                onChange={(e) => handleChange('latitude', e.target.value)}
                placeholder="Contoh: -7.3337"
                aria-invalid={Boolean(fieldErrors.latitude)}
                aria-describedby={fieldErrors.latitude ? 'prop-lat-err' : undefined}
                className={`${inputBase} ${inputBorder('latitude')}`}
              />
              {fieldErrors.latitude && (
                <p id="prop-lat-err" role="alert" className="mt-1 text-xs text-rose-600">
                  {fieldErrors.latitude}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="prop-lng" className="block text-xs font-semibold text-slate-700 mb-1">
                Longitude
              </label>
              <input
                id="prop-lng"
                type="number"
                step="any"
                min={-180}
                max={180}
                value={values.longitude}
                onChange={(e) => handleChange('longitude', e.target.value)}
                placeholder="Contoh: 112.7883"
                aria-invalid={Boolean(fieldErrors.longitude)}
                aria-describedby={fieldErrors.longitude ? 'prop-lng-err' : undefined}
                className={`${inputBase} ${inputBorder('longitude')}`}
              />
              {fieldErrors.longitude && (
                <p id="prop-lng-err" role="alert" className="mt-1 text-xs text-rose-600">
                  {fieldErrors.longitude}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="prop-wa" className="block text-xs font-semibold text-slate-700 mb-1">
              Nomor WhatsApp Pengelola
            </label>
            <input
              id="prop-wa"
              type="text"
              inputMode="numeric"
              value={values.whatsapp_number}
              onChange={(e) => handleChange('whatsapp_number', e.target.value)}
              placeholder="Contoh: 6281234567890"
              aria-invalid={Boolean(fieldErrors.whatsapp_number)}
              aria-describedby="prop-wa-help"
              className={`${inputBase} ${inputBorder('whatsapp_number')}`}
            />
            <p id="prop-wa-help" className="mt-1 text-[11px] text-slate-500">
              Format internasional diawali 62 tanpa tanda + atau spasi.
            </p>
            {fieldErrors.whatsapp_number && (
              <p role="alert" className="mt-1 text-xs text-rose-600">
                {fieldErrors.whatsapp_number}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="prop-wa-template" className="block text-xs font-semibold text-slate-700 mb-1">
              Template Pesan WhatsApp
            </label>
            <textarea
              id="prop-wa-template"
              rows={3}
              maxLength={500}
              value={values.wa_message_template}
              onChange={(e) => handleChange('wa_message_template', e.target.value)}
              placeholder="Halo, saya ingin bertanya tentang kamar {kode} ({tipe}) di {kost}. Apakah kamar ini masih tersedia?"
              aria-invalid={Boolean(fieldErrors.wa_message_template)}
              aria-describedby="prop-wa-tpl-help"
              className={`${inputBase} ${inputBorder('wa_message_template')}`}
            />
            <p id="prop-wa-tpl-help" className="mt-1 text-[11px] text-slate-500">
              Gunakan <code>{'{kode}'}</code> dan <code>{'{tipe}'}</code> agar otomatis diisi sesuai kamar yang dibuka.
            </p>
            {fieldErrors.wa_message_template && (
              <p role="alert" className="mt-1 text-xs text-rose-600">
                {fieldErrors.wa_message_template}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="prop-gender" className="mb-1 block text-xs font-semibold text-ink">
                Jenis kost
              </label>
              <select
                id="prop-gender"
                value={values.gender}
                onChange={(e) => handleChange('gender', e.target.value)}
                className={`${inputBase} ${inputBorder('gender')}`}
              >
                <option value="putra">Putra</option>
                <option value="putri">Putri</option>
                <option value="campur">Campur</option>
              </select>
            </div>

            <div>
              <label htmlFor="prop-electricity" className="mb-1 block text-xs font-semibold text-ink">
                Kebijakan listrik
              </label>
              <select
                id="prop-electricity"
                value={values.electricity_included}
                onChange={(e) => handleChange('electricity_included', e.target.value)}
                className={`${inputBase} ${inputBorder('electricity_included')}`}
              >
                <option value="termasuk">Termasuk harga kamar</option>
                <option value="tidak">Bayar terpisah</option>
                <option value="tidak_diketahui">Belum dicatat</option>
              </select>
            </div>
          </div>

          {/* Fasilitas bersama untuk semua penghuni */}
          <fieldset className="space-y-2.5">
            <legend className="text-xs font-semibold text-ink">
              Fasilitas bersama (untuk semua penghuni)
            </legend>
            <p className="text-[11px] leading-relaxed text-ink-3">
              Tampil satu kali di beranda katalog dan dipakai chatbot sebagai fasilitas untuk semua
              penghuni, bukan fasilitas per kamar.
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {SHARED_FACILITY_OPTIONS.map((option) => {
                const checked = (values.shared_facilities || []).some(
                  (item) => item.toLowerCase() === option.toLowerCase(),
                );
                return (
                  <label
                    key={option}
                    className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs transition-colors ${
                      checked
                        ? 'border-primary-strong bg-primary-soft font-semibold text-primary-strong'
                        : 'border-control-line bg-surface text-ink hover:border-primary'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleSharedFacility(option)}
                      className="h-4 w-4 shrink-0 accent-primary"
                    />
                    <span className="truncate">{option}</span>
                  </label>
                );
              })}
            </div>

            {(() => {
              const optionSet = new Set(SHARED_FACILITY_OPTIONS.map((o) => o.toLowerCase()));
              const customItems = (values.shared_facilities || []).filter(
                (item) => !optionSet.has(item.toLowerCase()),
              );
              if (customItems.length === 0) return null;
              return (
                <ul className="flex flex-wrap gap-2 pt-1">
                  {customItems.map((item) => (
                    <li
                      key={item}
                      className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary-strong"
                    >
                      <span>{item}</span>
                      <button
                        type="button"
                        onClick={() => handleToggleSharedFacility(item)}
                        aria-label={`Hapus fasilitas bersama ${item}`}
                        className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-primary/15"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              );
            })()}

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="prop-shared-custom"
                type="text"
                maxLength={60}
                value={customSharedInput}
                onChange={(e) => setCustomSharedInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomSharedFacility();
                  }
                }}
                placeholder="Tambah fasilitas bersama lain (opsional)..."
                aria-label="Tambah fasilitas bersama lain"
                className={`${inputBase} ${inputBorder('shared_facilities')} flex-1`}
              />
              <button
                type="button"
                onClick={handleAddCustomSharedFacility}
                className="inline-flex min-h-12 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-control-line bg-surface px-4 text-xs font-semibold text-ink transition-colors hover:border-primary hover:bg-page"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Tambah</span>
              </button>
            </div>
            {fieldErrors.shared_facilities && (
              <p role="alert" className="text-xs text-error-ink">
                {fieldErrors.shared_facilities}
              </p>
            )}
          </fieldset>

          <div>
            <label htmlFor="prop-official-data" className="mb-1 block text-xs font-semibold text-ink">
              Tanggal mulai data resmi (opsional)
            </label>
            <input
              id="prop-official-data"
              type="date"
              max={wibTodayIso()}
              value={values.official_data_from}
              onChange={(e) => handleChange('official_data_from', e.target.value)}
              aria-invalid={Boolean(fieldErrors.official_data_from)}
              aria-describedby="prop-official-data-help"
              className={`${inputBase} ${inputBorder('official_data_from')}`}
            />
            <p id="prop-official-data-help" className="mt-1 text-[11px] text-ink-3">
              {OFFICIAL_DATA_GUIDANCE}
            </p>
            {(() => {
              const check = evaluateOfficialDataStartInput(values.official_data_from);
              if (check.status === 'valid' && check.previewText) {
                return (
                  <p
                    aria-live="polite"
                    className="mt-1.5 rounded-xl bg-primary-soft px-3 py-2 text-xs font-medium text-primary-strong"
                  >
                    {check.previewText}
                  </p>
                );
              }
              return null;
            })()}
            {fieldErrors.official_data_from && (
              <p role="alert" className="mt-1 text-xs text-error-ink">
                {fieldErrors.official_data_from}
              </p>
            )}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-surface transition-colors hover:bg-primary-strong disabled:bg-ink-3"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{saving ? 'Menyimpan…' : 'Simpan pengaturan'}</span>
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
