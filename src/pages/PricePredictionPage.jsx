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

  return (
    <div className={embedded ? '' : 'min-h-screen bg-slate-50 pb-12'}>
      {!embedded && (
        <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
          <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                to="/"
                className="p-2 -ml-2 rounded-xl hover:bg-slate-100 text-slate-700 transition-colors shrink-0"
                aria-label="Kembali ke katalog"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div className="min-w-0">
                <h1 className="font-bold text-slate-900 text-base leading-tight truncate">
                  Prediksi Harga Pasar Kost (AI)
                </h1>
                <p className="text-xs text-slate-500 truncate">
                  Estimasi harga sewa bulanan berdasarkan wilayah & 77+ karakteristik fasilitas
                </p>
              </div>
            </div>
          </div>
        </header>
      )}

      <main className="max-w-5xl mx-auto px-4 py-6">
        {embedded && (
          <div className="mb-5">
            <h1 className="text-xl font-bold text-slate-900">Prediksi Harga Pasar Kost (AI)</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Simulasikan harga pasar kamar berdasarkan wilayah Surabaya dan detail fasilitas model{' '}
              <code>price-ensemble-v2</code>.
            </p>
          </div>
        )}

        {loadingOptions ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 flex flex-col items-center justify-center text-slate-500">
            <Loader2 className="w-7 h-7 animate-spin text-sky-600 mb-2" />
            <p className="text-sm font-medium">Memuat katalog wilayah & fitur AI...</p>
          </div>
        ) : optionsError ? (
          <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center">
            <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
            <p className="font-semibold text-slate-800">{optionsError}</p>
            <button
              type="button"
              onClick={loadInitialOptions}
              className="mt-4 inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Coba Lagi
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-4">
              {/* 1. Informasi Wilayah */}
              <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-sky-600" />
                    <span>1. Informasi Wilayah & Kampus</span>
                  </h2>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                    Default: {options?.default_region?.subdistrict} ({options?.default_region?.source})
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="block">
                    <span className="block text-xs font-semibold text-slate-700 mb-1">Provinsi</span>
                    <select
                      value={provinceCode}
                      onChange={(e) => handleProvinceChange(e.target.value)}
                      className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                    >
                      {provinces.map((prov) => (
                        <option key={prov.code} value={prov.code}>
                          {prov.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="block text-xs font-semibold text-slate-700 mb-1">Kota / Kabupaten</span>
                    <select
                      value={cityCode}
                      onChange={(e) => handleCityChange(e.target.value)}
                      className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                    >
                      {cities.map((city) => (
                        <option key={city.code} value={city.code}>
                          {city.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="block text-xs font-semibold text-slate-700 mb-1">Kecamatan</span>
                    <select
                      value={subdistrict}
                      onChange={(e) => handleSubdistrictChange(e.target.value)}
                      className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                    >
                      {subdistricts.map((sub) => (
                        <option key={sub.code} value={sub.name}>
                          {sub.name} ({sub.sample_count} data)
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="block text-xs font-semibold text-slate-700 mb-1">Kampus Terdekat</span>
                    <select
                      value={nearestCampus}
                      onChange={(e) => setNearestCampus(e.target.value)}
                      className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                    >
                      {(options?.campuses || []).map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="block text-xs font-semibold text-slate-700 mb-1">
                      Jarak ke Kampus (km)
                    </span>
                    <input
                      type="number"
                      min="0"
                      max="30"
                      step="0.05"
                      value={distCampusKm}
                      onChange={(e) => setDistCampusKm(e.target.value)}
                      className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                    />
                  </label>
                </div>

                {options?.regions?.villages_note && (
                  <p className="text-[11px] text-slate-500 flex items-start gap-1.5 bg-slate-50 border border-slate-100 rounded-xl p-2.5">
                    <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>{options.regions.villages_note}</span>
                  </p>
                )}
              </section>

              {/* 2. Tipe Kost & Ketentuan Sewa */}
              <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
                <h2 className="text-sm font-bold text-slate-900">2. Tipe Kost & Ketentuan Sewa</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="block text-xs font-semibold text-slate-700 mb-1">Kategori Penghuni</span>
                    <select
                      value={genderLabel}
                      onChange={(e) => setGenderLabel(e.target.value)}
                      className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                    >
                      {(options?.genders || []).map((g) => (
                        <option key={g.value} value={g.value}>
                          {g.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="block text-xs font-semibold text-slate-700 mb-1">Tipe / Kelas Kost</span>
                    <select
                      value={kostTypeBucket}
                      onChange={(e) => setKostTypeBucket(e.target.value)}
                      className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                    >
                      {(options?.kost_types || []).map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="block text-xs font-semibold text-slate-700 mb-1">Kebijakan Listrik</span>
                    <select
                      value={electricityIncluded}
                      onChange={(e) => setElectricityIncluded(e.target.value)}
                      className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                    >
                      {(options?.electricity_options || []).map((el) => (
                        <option key={el.value} value={el.value}>
                          {el.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="block text-xs font-semibold text-slate-700 mb-1">
                      Tahun Bangunan (Opsional)
                    </span>
                    <input
                      type="number"
                      min="1900"
                      max="2030"
                      placeholder="Contoh: 2018"
                      value={buildingYear}
                      onChange={(e) => setBuildingYear(e.target.value)}
                      className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                    />
                  </label>
                </div>
              </section>

              {/* 3. Dimensi & Fasilitas Utama */}
              <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
                <h2 className="text-sm font-bold text-slate-900">3. Dimensi Kamar & Fasilitas Utama</h2>
                <div className="grid grid-cols-3 gap-3">
                  <label className="block">
                    <span className="block text-xs font-semibold text-slate-700 mb-1">Panjang (m)</span>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      step="0.1"
                      value={lengthM}
                      onChange={(e) => handleDimensionChange(e.target.value, widthM)}
                      className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-xs font-semibold text-slate-700 mb-1">Lebar (m)</span>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      step="0.1"
                      value={widthM}
                      onChange={(e) => handleDimensionChange(lengthM, e.target.value)}
                      className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-xs font-semibold text-slate-700 mb-1">Luas (m²)</span>
                    <input
                      type="number"
                      min="4"
                      max="100"
                      step="0.5"
                      value={sizeM2}
                      onChange={(e) => setSizeM2(e.target.value)}
                      className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 font-semibold"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  {[
                    ['has_ac', 'AC'],
                    ['has_private_bathroom', 'Kamar Mandi Dalam'],
                    ['has_wifi', 'Wi-Fi'],
                    ['has_hot_water', 'Water Heater'],
                    ['has_car_parking', 'Parkir Mobil'],
                    ['is_furnished', 'Berperabot (Kasur + Lemari)'],
                  ].map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center gap-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 cursor-pointer hover:border-sky-300"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(coreFlags[key])}
                        onChange={(e) => handleCoreToggle(key, e.target.checked)}
                        className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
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
                    className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 group"
                  >
                    <summary className="flex items-center justify-between gap-2 cursor-pointer list-none">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          {idx + 4}. {group.title}
                        </h3>
                        {group.description && (
                          <p className="text-[11px] text-slate-500 mt-0.5">{group.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
                          {activeCount}/{group.items?.length || 0} dipilih
                        </span>
                        <ChevronDown className="w-4 h-4 text-slate-400 transition-transform group-open:rotate-180" />
                      </div>
                    </summary>

                    <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {(group.items || []).map((item) => (
                        <label
                          key={item.key}
                          className="flex items-center gap-2 text-xs text-slate-700 bg-slate-50 border border-slate-100 rounded-xl px-2.5 py-2 cursor-pointer hover:border-sky-300"
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(facilityFlags[item.key])}
                            onChange={(e) => handleFacilityToggle(item.key, e.target.checked)}
                            className="rounded border-slate-300 text-sky-600 focus:ring-sky-500 shrink-0"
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
                  className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium rounded-xl p-3 flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-semibold py-3 px-5 rounded-2xl transition-colors shadow-xs cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Menghitung Estimasi Harga...</span>
                  </>
                ) : (
                  <>
                    <Calculator className="w-4 h-4" />
                    <span>Hitung Perkiraan Harga Pasar</span>
                  </>
                )}
              </button>
            </form>

            {/* Panel Hasil Prediksi */}
            <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
              {!result ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-slate-500">
                  <Calculator className="w-10 h-10 text-sky-600 mx-auto mb-2 opacity-80" />
                  <h2 className="text-sm font-bold text-slate-800">Hasil Estimasi Harga</h2>
                  <p className="text-xs mt-1 leading-relaxed">
                    Sesuaikan wilayah, ukuran kamar, kebijakan listrik, dan fasilitas di sebelah kiri lalu tekan{' '}
                    <strong>Hitung Perkiraan Harga Pasar</strong>.
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                  <div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3" /> Model {result.model_version}
                    </span>
                    <p className="text-xs text-slate-500 mt-2">Perkiraan Harga Pasar / Bulan</p>
                    <p className="text-3xl font-extrabold text-sky-700 mt-0.5">
                      {formatRupiah(result.predicted_price)}
                    </p>
                    <p className="text-xs text-slate-600 mt-1">
                      Rentang wajar (P10–P90):{' '}
                      <strong>
                        {formatRupiah(result.range?.low)} – {formatRupiah(result.range?.high)}
                      </strong>
                    </p>
                  </div>

                  {result.resolved_region && (
                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs text-slate-700 space-y-1">
                      <p className="font-semibold text-slate-900">Wilayah Terpetakan</p>
                      <p>
                        Kec. {result.resolved_region.subdistrict}, {result.resolved_region.city},{' '}
                        {result.resolved_region.province}
                      </p>
                      <p className="text-slate-500">
                        Kampus terdekat: {result.resolved_region.nearest_campus} (
                        {result.resolved_region.dist_nearest_campus_km} km)
                      </p>
                    </div>
                  )}

                  {Array.isArray(result.feature_contributions) && result.feature_contributions.length > 0 && (
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 mb-2">
                        Kontribusi Fitur Utama (Estimasi Marginal)
                      </h3>
                      <div className="space-y-2">
                        {result.feature_contributions.map((item) => {
                          const impact = Number(item.impact) || 0;
                          const pct = Math.min(100, Math.round((Math.abs(impact) / maxAbsImpact) * 100));
                          const positive = impact >= 0;
                          return (
                            <div key={item.feature} className="text-xs">
                              <div className="flex items-center justify-between mb-0.5">
                                <span className="text-slate-700 font-medium truncate pr-2">
                                  {item.feature}
                                </span>
                                <span
                                  className={`font-semibold shrink-0 ${
                                    positive ? 'text-emerald-700' : 'text-rose-700'
                                  }`}
                                >
                                  {positive ? '+' : '-'}
                                  {formatRupiah(Math.abs(impact))}
                                </span>
                              </div>
                              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  style={{ width: `${pct}%` }}
                                  className={`h-full rounded-full ${
                                    positive ? 'bg-emerald-500' : 'bg-rose-500'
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
                    <p className="text-[11px] text-slate-500 bg-amber-50/70 border border-amber-200/80 rounded-xl p-2.5 leading-relaxed">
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
