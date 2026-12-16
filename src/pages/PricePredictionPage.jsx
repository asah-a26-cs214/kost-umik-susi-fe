import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calculator,
  MapPin,
  Loader2,
  AlertCircle,
  RotateCcw,
  CheckCircle2,
  Info,
  ChevronDown,
} from 'lucide-react';
import { getPriceOptions, predictRoomPrice } from '../services/api';

const ChatbotWidget = lazy(() => import('../components/ChatbotWidget'));

function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

const CORE_FLAG_MAP = {
  has_ac: 'fac_room_ac',
  has_private_bathroom: 'fac_bath_k_mandi_dalam',
  has_wifi: 'fac_share_wifi',
  has_hot_water: 'fac_bath_air_panas',
  has_car_parking: 'fac_park_parkir_mobil',
};

function buildInitialFlags(options) {
  const flags = {};
  const groups = options?.facility_groups || {};
  for (const group of Object.values(groups)) {
    for (const item of group?.items || []) {
      if (item?.key) {
        flags[item.key] = Boolean(item.default_checked);
      }
    }
  }
  return flags;
}

export default function PricePredictionPage({ embedded = false }) {
  const [options, setOptions] = useState(null);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [optionsError, setOptionsError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  const [provinceCode, setProvinceCode] = useState('35');
  const [cityCode, setCityCode] = useState('3578');
  const [subdistrict, setSubdistrict] = useState('Rungkut');
  const [nearestCampus, setNearestCampus] = useState('UPN_Veteran');
  const [distCampusKm, setDistCampusKm] = useState('1.08');

  const [genderLabel, setGenderLabel] = useState('putra');
  const [kostTypeBucket, setKostTypeBucket] = useState('standar');
  const [electricityIncluded, setElectricityIncluded] = useState('termasuk');
  const [buildingYear, setBuildingYear] = useState('');

  const [lengthM, setLengthM] = useState('3');
  const [widthM, setWidthM] = useState('4');
  const [sizeM2, setSizeM2] = useState('12');

  const [coreFlags, setCoreFlags] = useState({
    has_ac: true,
    has_private_bathroom: true,
    has_wifi: true,
    has_hot_water: false,
    has_car_parking: false,
    is_furnished: true,
  });
  const [facilityFlags, setFacilityFlags] = useState({});

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [result, setResult] = useState(null);

  const loadInitialOptions = () => {
    setLoadingOptions(true);
    setOptionsError('');
    setReloadToken((prev) => prev + 1);
  };

  useEffect(() => {
    let active = true;

    async function fetchOptions() {
      try {
        const data = await getPriceOptions();
        if (!active) return;
        setOptions(data);

        const def = data?.default_region || {};
        setProvinceCode(def.province_code || '35');
        setCityCode(def.city_code || '3578');
        setSubdistrict(def.subdistrict || 'Rungkut');
        setNearestCampus(def.nearest_campus || 'UPN_Veteran');
        setDistCampusKm(String(def.dist_nearest_campus_km ?? 1.08));
        setGenderLabel(def.gender_label || 'putra');

        const initialFlags = buildInitialFlags(data);
        setFacilityFlags(initialFlags);
        setCoreFlags({
          has_ac: Boolean(initialFlags.fac_room_ac ?? true),
          has_private_bathroom: Boolean(initialFlags.fac_bath_k_mandi_dalam ?? true),
          has_wifi: Boolean(initialFlags.fac_share_wifi || initialFlags.fac_room_wifi),
          has_hot_water: Boolean(initialFlags.fac_bath_air_panas || initialFlags.fac_room_water_heater),
          has_car_parking: Boolean(initialFlags.fac_park_parkir_mobil),
          is_furnished: Boolean(initialFlags.fac_room_kasur || initialFlags.fac_room_lemari_storage),
        });
      } catch (err) {
        if (active) {
          setOptionsError(err?.message || 'Gagal memuat konfigurasi prediksi harga dari backend.');
        }
      } finally {
        if (active) {
          setLoadingOptions(false);
        }
      }
    }

    fetchOptions();
    return () => {
      active = false;
    };
  }, [reloadToken]);

  const provinces = options?.regions?.provinces || [];
  const cities = useMemo(
    () => options?.regions?.cities_by_province?.[provinceCode] || [],
    [options, provinceCode],
  );
  const subdistricts = useMemo(
    () => options?.regions?.subdistricts_by_city?.[cityCode] || [],
    [options, cityCode],
  );

  const selectedProvince = provinces.find((p) => p.code === provinceCode);
  const selectedCity = cities.find((c) => c.code === cityCode);

  const handleProvinceChange = (nextProvCode) => {
    setProvinceCode(nextProvCode);
    const nextCities = options?.regions?.cities_by_province?.[nextProvCode] || [];
    const firstCity = nextCities[0]?.code || '';
    setCityCode(firstCity);
    const nextSubs = options?.regions?.subdistricts_by_city?.[firstCity] || [];
    if (nextSubs[0]) {
      setSubdistrict(nextSubs[0].name);
      setNearestCampus(nextSubs[0].nearest_campus);
      setDistCampusKm(String(nextSubs[0].dist_nearest_campus_km));
    }
  };

  const handleCityChange = (nextCityCode) => {
    setCityCode(nextCityCode);
    const nextSubs = options?.regions?.subdistricts_by_city?.[nextCityCode] || [];
    if (nextSubs[0]) {
      setSubdistrict(nextSubs[0].name);
      setNearestCampus(nextSubs[0].nearest_campus);
      setDistCampusKm(String(nextSubs[0].dist_nearest_campus_km));
    }
  };

  const handleSubdistrictChange = (name) => {
    setSubdistrict(name);
    const info = subdistricts.find((item) => item.name === name);
    if (info) {
      setNearestCampus(info.nearest_campus);
      setDistCampusKm(String(info.dist_nearest_campus_km));
    }
  };

  const handleDimensionChange = (nextLength, nextWidth) => {
    setLengthM(nextLength);
    setWidthM(nextWidth);
    const l = Number(nextLength);
    const w = Number(nextWidth);
    if (Number.isFinite(l) && Number.isFinite(w) && l >= 1 && w >= 1) {
      const area = Math.min(100, Math.max(4, Math.round(l * w * 10) / 10));
      setSizeM2(String(area));
    }
  };

  const handleCoreToggle = (key, checked) => {
    setCoreFlags((prev) => ({ ...prev, [key]: checked }));
    const mappedFlag = CORE_FLAG_MAP[key];
    if (mappedFlag) {
      setFacilityFlags((prev) => {
        const next = { ...prev, [mappedFlag]: checked };
        if (key === 'has_private_bathroom' && checked) {
          next.fac_bath_k_mandi_luar = false;
        }
        return next;
      });
    }
    if (key === 'is_furnished') {
      setFacilityFlags((prev) => ({
        ...prev,
        fac_room_kasur: checked,
        fac_room_lemari_storage: checked,
      }));
    }
  };

  const handleFacilityToggle = (key, checked) => {
    setFacilityFlags((prev) => {
      const next = { ...prev, [key]: checked };
      if (key === 'fac_bath_k_mandi_dalam' && checked) {
        next.fac_bath_k_mandi_luar = false;
      } else if (key === 'fac_bath_k_mandi_luar' && checked) {
        next.fac_bath_k_mandi_dalam = false;
      }
      return next;
    });

    if (key === 'fac_room_ac') setCoreFlags((prev) => ({ ...prev, has_ac: checked }));
    if (key === 'fac_bath_k_mandi_dalam') {
      setCoreFlags((prev) => ({ ...prev, has_private_bathroom: checked }));
    } else if (key === 'fac_bath_k_mandi_luar' && checked) {
      setCoreFlags((prev) => ({ ...prev, has_private_bathroom: false }));
    }
    if (key === 'fac_share_wifi' || key === 'fac_room_wifi') {
      setCoreFlags((prev) => ({ ...prev, has_wifi: checked }));
    }
    if (key === 'fac_bath_air_panas' || key === 'fac_room_water_heater') {
      setCoreFlags((prev) => ({ ...prev, has_hot_water: checked }));
    }
    if (key === 'fac_park_parkir_mobil') {
      setCoreFlags((prev) => ({ ...prev, has_car_parking: checked }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const areaNum = Number(sizeM2);
    const distNum = Number(distCampusKm);
    if (!subdistrict) {
      setSubmitError('Kecamatan wajib dipilih.');
      return;
    }
    if (!Number.isFinite(areaNum) || areaNum < 4 || areaNum > 100) {
      setSubmitError('Luas kamar harus antara 4 hingga 100 m².');
      return;
    }
    if (!Number.isFinite(distNum) || distNum < 0 || distNum > 30) {
      setSubmitError('Jarak ke kampus harus antara 0 hingga 30 km.');
      return;
    }
    if (buildingYear !== '') {
      const yr = Number(buildingYear);
      if (!Number.isInteger(yr) || yr < 1900 || yr > 2030) {
        setSubmitError('Tahun bangunan harus antara 1900 hingga 2030.');
        return;
      }
    }

    const nearKeys = (options?.facility_groups?.near?.items || [])
      .map((item) => item.key)
      .filter((key) => Boolean(facilityFlags[key]));

    const payload = {
      province: selectedProvince?.name || 'Jawa Timur',
      city: selectedCity?.name || 'Kota Surabaya',
      subdistrict,
      nearest_campus: nearestCampus || null,
      dist_nearest_campus_km: distNum,
      gender_label: genderLabel,
      kost_type_bucket: kostTypeBucket,
      electricity_included: electricityIncluded,
      size_m2: areaNum,
      length_m: lengthM ? Number(lengthM) : null,
      width_m: widthM ? Number(widthM) : null,
      building_year: buildingYear ? Number(buildingYear) : null,
      near_facilities: nearKeys,
      facility_flags: facilityFlags,
      ...coreFlags,
    };

    setSubmitting(true);
    try {
      const prediction = await predictRoomPrice(payload);
      setResult(prediction);
    } catch (err) {
      setSubmitError(err?.message || 'Gagal menghitung prediksi harga.');
    } finally {
      setSubmitting(false);
    }
  };

  const maxAbsImpact = useMemo(() => {
    const items = result?.feature_contributions || [];
    return Math.max(1, ...items.map((item) => Math.abs(Number(item.impact) || 0)));
  }, [result]);

  const groupOrder = ['room', 'bath', 'park', 'share', 'near'];

  const fieldClass =
    'min-h-11 w-full rounded-xl border border-control-line bg-page px-3 py-2 text-sm text-ink focus:border-primary focus:bg-surface';

  return (
    <div className={embedded ? '' : 'min-h-screen bg-page pb-12 text-ink'}>
      {!embedded && (
        <header className="sticky top-0 z-10 border-b border-card-line bg-surface">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                to="/"
                className="-ml-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-ink-2 transition-colors hover:bg-primary-soft hover:text-primary-strong"
                aria-label="Kembali ke katalog"
              >
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <div className="min-w-0">
                <h1 className="truncate text-[16px] leading-6 font-bold text-ink">
                  Prediksi harga pasar kost (AI)
                </h1>
                <p className="truncate text-[12px] leading-4 text-ink-3">
                  Estimasi harga sewa bulanan berdasarkan wilayah &amp; 77+ karakteristik fasilitas
                </p>
              </div>
            </div>
          </div>
        </header>
      )}

      <main className="mx-auto max-w-[960px] px-5 py-6 sm:px-6 lg:px-8 lg:py-8">
        {embedded && (
          <div className="mb-5">
            <h1 className="text-[26px] leading-[34px] font-bold text-ink lg:text-[30px] lg:leading-[38px]">
              Prediksi harga pasar kost
            </h1>
            <p className="mt-1 text-[14px] leading-5 text-ink-2">
              Simulasikan harga pasar kamar berdasarkan wilayah Surabaya dan detail fasilitas model{' '}
              <code className="rounded bg-primary-soft px-1.5 py-0.5 text-xs text-primary-strong">
                price-ensemble-v2
              </code>
              .
            </p>
          </div>
        )}

        {loadingOptions ? (
          <div className="flex flex-col items-center justify-center rounded-[20px] border border-card-line bg-surface p-10 text-ink-2 shadow-card">
            <Loader2 className="mb-2 h-7 w-7 animate-spin text-primary" />
            <p className="text-sm font-medium">Memuat katalog wilayah &amp; fitur AI…</p>
          </div>
        ) : optionsError ? (
          <div className="rounded-[20px] border border-card-line bg-surface p-8 text-center shadow-card">
            <AlertCircle className="mx-auto mb-2 h-10 w-10 text-error-ink" />
            <p className="font-semibold text-ink">{optionsError}</p>
            <button
              type="button"
              onClick={loadInitialOptions}
              className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-surface transition-colors hover:bg-primary-strong"
            >
              <RotateCcw className="h-4 w-4" /> Coba lagi
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
            <form onSubmit={handleSubmit} className="space-y-4 lg:col-span-7">
              {/* 1. Informasi Wilayah */}
              <section className="space-y-3 rounded-[20px] border border-card-line bg-surface p-4 shadow-card sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="flex items-center gap-1.5 text-[15px] leading-[22px] font-semibold text-ink">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span>1. Informasi wilayah &amp; kampus</span>
                  </h2>
                  <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[12px] font-medium text-primary-strong">
                    Default: {options?.default_region?.subdistrict} ({options?.default_region?.source})
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="block">
                    <span className="mb-1 block text-[13px] font-medium text-ink">Provinsi</span>
                    <select
                      value={provinceCode}
                      onChange={(e) => handleProvinceChange(e.target.value)}
                      className={fieldClass}
                    >
                      {provinces.map((prov) => (
                        <option key={prov.code} value={prov.code}>
                          {prov.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[13px] font-medium text-ink">Kota / Kabupaten</span>
                    <select
                      value={cityCode}
                      onChange={(e) => handleCityChange(e.target.value)}
                      className={fieldClass}
                    >
                      {cities.map((city) => (
                        <option key={city.code} value={city.code}>
                          {city.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[13px] font-medium text-ink">Kecamatan</span>
                    <select
                      value={subdistrict}
                      onChange={(e) => handleSubdistrictChange(e.target.value)}
                      className={fieldClass}
                    >
                      {subdistricts.map((sub) => (
                        <option key={sub.code} value={sub.name}>
                          {sub.name} ({sub.sample_count} data)
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-[13px] font-medium text-ink">Kampus terdekat</span>
                    <select
                      value={nearestCampus}
                      onChange={(e) => setNearestCampus(e.target.value)}
                      className={fieldClass}
                    >
                      {(options?.campuses || []).map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[13px] font-medium text-ink">
                      Jarak ke kampus (km)
                    </span>
                    <input
                      type="number"
                      min="0"
                      max="30"
                      step="0.05"
                      value={distCampusKm}
                      onChange={(e) => setDistCampusKm(e.target.value)}
                      className={fieldClass}
                    />
                  </label>
                </div>

                {options?.regions?.villages_note && (
                  <p className="flex items-start gap-1.5 rounded-xl border border-card-line bg-page p-2.5 text-[12px] text-ink-2">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-3" />
                    <span>{options.regions.villages_note}</span>
                  </p>
                )}
              </section>

              {/* 2. Tipe Kost & Ketentuan Sewa */}
              <section className="space-y-3 rounded-[20px] border border-card-line bg-surface p-4 shadow-card sm:p-5">
                <h2 className="text-[15px] leading-[22px] font-semibold text-ink">
                  2. Tipe kost &amp; ketentuan sewa
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-[13px] font-medium text-ink">Kategori penghuni</span>
                    <select
                      value={genderLabel}
                      onChange={(e) => setGenderLabel(e.target.value)}
                      className={fieldClass}
                    >
                      {(options?.genders || []).map((g) => (
                        <option key={g.value} value={g.value}>
                          {g.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[13px] font-medium text-ink">Tipe / kelas kost</span>
                    <select
                      value={kostTypeBucket}
                      onChange={(e) => setKostTypeBucket(e.target.value)}
                      className={fieldClass}
                    >
                      {(options?.kost_types || []).map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[13px] font-medium text-ink">Kebijakan listrik</span>
                    <select
                      value={electricityIncluded}
                      onChange={(e) => setElectricityIncluded(e.target.value)}
                      className={fieldClass}
                    >
                      {(options?.electricity_options || []).map((el) => (
                        <option key={el.value} value={el.value}>
                          {el.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[13px] font-medium text-ink">
                      Tahun bangunan (opsional)
                    </span>
                    <input
                      type="number"
                      min="1900"
                      max="2030"
                      placeholder="Contoh: 2018"
                      value={buildingYear}
                      onChange={(e) => setBuildingYear(e.target.value)}
                      className={fieldClass}
                    />
                  </label>
                </div>
              </section>

              {/* 3. Dimensi & Fasilitas Utama */}
              <section className="space-y-3 rounded-[20px] border border-card-line bg-surface p-4 shadow-card sm:p-5">
                <h2 className="text-[15px] leading-[22px] font-semibold text-ink">
                  3. Dimensi kamar &amp; fasilitas utama
                </h2>
                <div className="grid grid-cols-3 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-[13px] font-medium text-ink">Panjang (m)</span>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      step="0.1"
                      value={lengthM}
                      onChange={(e) => handleDimensionChange(e.target.value, widthM)}
                      className={fieldClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[13px] font-medium text-ink">Lebar (m)</span>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      step="0.1"
                      value={widthM}
                      onChange={(e) => handleDimensionChange(lengthM, e.target.value)}
                      className={fieldClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[13px] font-medium text-ink">Luas (m²)</span>
                    <input
                      type="number"
                      min="4"
                      max="100"
                      step="0.5"
                      value={sizeM2}
                      onChange={(e) => setSizeM2(e.target.value)}
                      className={`${fieldClass} font-semibold`}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-3">
                  {[
                    ['has_ac', 'AC'],
                    ['has_private_bathroom', 'Kamar mandi dalam'],
                    ['has_wifi', 'Wi-Fi'],
                    ['has_hot_water', 'Water heater'],
                    ['has_car_parking', 'Parkir mobil'],
                    ['is_furnished', 'Berperabot (kasur + lemari)'],
                  ].map(([key, label]) => (
                    <label
                      key={key}
                      className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-control-line bg-surface px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-primary"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(coreFlags[key])}
                        onChange={(e) => handleCoreToggle(key, e.target.checked)}
                        className="h-4 w-4 shrink-0 accent-primary"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </section>

              {/* 4-7. Grup Fasilitas Detail (Collapsible) */}
              {groupOrder.map((groupKey, idx) => {
                const group = options?.facility_groups?.[groupKey];
                if (!group) return null;
                const activeCount = (group.items || []).filter((item) => facilityFlags[item.key]).length;
                return (
                  <details
                    key={groupKey}
                    open={groupKey === 'room' || groupKey === 'bath'}
                    className="group rounded-[20px] border border-card-line bg-surface p-4 shadow-card sm:p-5"
                  >
                    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
                      <div>
                        <h3 className="text-[15px] leading-[22px] font-semibold text-ink">
                          {idx + 4}. {group.title}
                        </h3>
                        {group.description && (
                          <p className="mt-0.5 text-[12px] text-ink-3">{group.description}</p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[12px] font-medium text-primary-strong">
                          {activeCount}/{group.items?.length || 0} dipilih
                        </span>
                        <ChevronDown className="h-4 w-4 text-ink-2 transition-transform group-open:rotate-180" />
                      </div>
                    </summary>

                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {(group.items || []).map((item) => (
                        <label
                          key={item.key}
                          className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-card-line bg-page px-2.5 py-2 text-xs text-ink transition-colors hover:border-primary"
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(facilityFlags[item.key])}
                            onChange={(e) => handleFacilityToggle(item.key, e.target.checked)}
                            className="h-4 w-4 shrink-0 accent-primary"
                          />
                          <span className="leading-tight">{item.label}</span>
                        </label>
                      ))}
                    </div>
                  </details>
                );
              })}

              {submitError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl bg-error-bg p-3 text-sm font-medium text-error-ink"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-[14px] font-semibold text-surface transition-colors hover:bg-primary-strong disabled:bg-ink-3"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Menghitung estimasi harga…</span>
                  </>
                ) : (
                  <>
                    <Calculator className="h-4 w-4" />
                    <span>Hitung perkiraan harga pasar</span>
                  </>
                )}
              </button>
            </form>

            {/* Panel Hasil Prediksi */}
            <aside className="space-y-4 lg:sticky lg:top-8 lg:col-span-5">
              {!result ? (
                <div className="rounded-[20px] border border-card-line bg-surface p-6 text-center text-ink-2 shadow-card">
                  <Calculator className="mx-auto mb-2 h-10 w-10 text-primary" />
                  <h2 className="text-[16px] leading-6 font-semibold text-ink">Hasil estimasi harga</h2>
                  <p className="mt-1 text-[13px] leading-5">
                    Sesuaikan wilayah, ukuran kamar, kebijakan listrik, dan fasilitas di sebelah kiri lalu tekan{' '}
                    <strong className="text-ink">Hitung perkiraan harga pasar</strong>.
                  </p>
                </div>
              ) : (
                <div className="space-y-4 rounded-[20px] border border-card-line bg-surface p-5 shadow-card">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-available-bg px-2.5 py-0.5 text-[12px] font-semibold text-available-ink">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Model {result.model_version}
                    </span>
                    <p className="mt-2 text-[12px] text-ink-3">Perkiraan harga pasar / bulan</p>
                    <p className="mt-0.5 text-[28px] leading-tight font-bold text-primary tabular-nums">
                      {formatRupiah(result.predicted_price)}
                    </p>
                    <p className="mt-1 text-[13px] text-ink-2">
                      Rentang wajar (P10–P90):{' '}
                      <strong className="text-ink">
                        {formatRupiah(result.range?.low)} – {formatRupiah(result.range?.high)}
                      </strong>
                    </p>
                  </div>

                  {result.resolved_region && (
                    <div className="space-y-1 rounded-xl border border-card-line bg-page p-3 text-xs text-ink-2">
                      <p className="font-semibold text-ink">Wilayah terpetakan</p>
                      <p>
                        Kec. {result.resolved_region.subdistrict}, {result.resolved_region.city},{' '}
                        {result.resolved_region.province}
                      </p>
                      <p className="text-ink-3">
                        Kampus terdekat: {result.resolved_region.nearest_campus} (
                        {result.resolved_region.dist_nearest_campus_km} km)
                      </p>
                    </div>
                  )}

                  {Array.isArray(result.feature_contributions) && result.feature_contributions.length > 0 && (
                    <div>
                      <h3 className="mb-2 text-[13px] font-semibold text-ink">
                        Kontribusi fitur utama (estimasi marginal)
                      </h3>
                      <div className="space-y-2">
                        {result.feature_contributions.map((item) => {
                          const impact = Number(item.impact) || 0;
                          const pct = Math.min(100, Math.round((Math.abs(impact) / maxAbsImpact) * 100));
                          const positive = impact >= 0;
                          return (
                            <div key={item.feature} className="text-xs">
                              <div className="mb-0.5 flex items-center justify-between">
                                <span className="truncate pr-2 font-medium text-ink-2">
                                  {item.feature}
                                </span>
                                <span
                                  className={`shrink-0 font-semibold tabular-nums ${
                                    positive ? 'text-available-ink' : 'text-error-ink'
                                  }`}
                                >
                                  {positive ? '+' : '-'}
                                  {formatRupiah(Math.abs(impact))}
                                </span>
                              </div>
                              <div className="h-2 w-full overflow-hidden rounded-full bg-primary-soft">
                                <div
                                  style={{ width: `${pct}%` }}
                                  className={`h-full rounded-full ${
                                    positive ? 'bg-primary' : 'bg-unconfirmed-line'
                                  }`}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {result.disclaimer && (
                    <p className="rounded-xl border border-dashed border-unconfirmed-line bg-unconfirmed-bg p-3 text-[12px] leading-5 text-unconfirmed-ink">
                      {result.disclaimer}
                    </p>
                  )}
                </div>
              )}
            </aside>
          </div>
        )}
      </main>

      {!embedded && (
        <Suspense fallback={null}>
          <ChatbotWidget />
        </Suspense>
      )}
    </div>
  );
}
