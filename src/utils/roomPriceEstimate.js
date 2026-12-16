// Pemetaan atribut form kamar & profil kost ke kontrak POST /api/predict-price (model AI tim).
// Khusus panel pengelola — tidak pernah dipakai di halaman publik dan tidak menulis ke DB.

export const PRICE_ESTIMATE_TITLE = 'Perkiraan harga pasar';
export const PRICE_ESTIMATE_INTERNAL_LABEL = 'Internal';
export const PRICE_ESTIMATE_NOT_OFFICIAL_BADGE = 'Perkiraan, bukan harga resmi';
export const PRICE_ESTIMATE_DISCLAIMER =
  'Perkiraan, bukan harga resmi. Angka ini adalah estimasi dari model harga sebagai bahan pertimbangan pengelola, bukan patokan wajib atau harga resmi Kost Umik Susi.';
export const PRICE_ESTIMATE_UNAVAILABLE_TEXT = 'Perkiraan harga pasar belum bisa dimuat saat ini.';
export const PRICE_ESTIMATE_NON_BLOCKING_NOTE =
  'Form tambah/edit kamar tetap dapat diisi dan disimpan seperti biasa meskipun layanan perkiraan harga lambat atau tidak tersedia.';

export const MODEL_MIN_SIZE_M2 = 4;
export const MODEL_MAX_SIZE_M2 = 100;

export const PRICE_POSITION_LABELS = {
  below: 'Di bawah kisaran',
  within: 'Dalam kisaran',
  above: 'Di atas kisaran',
  no_official_price: 'Harga belum diisi',
};

export const SIMULATION_TOGGLE_OPTIONS = [
  { key: 'has_ac', label: 'AC' },
  { key: 'has_private_bathroom', label: 'Kamar mandi dalam' },
  { key: 'has_hot_water', label: 'Air panas' },
  { key: 'tv', label: 'TV' },
  { key: 'has_car_parking', label: 'Parkir mobil' },
];

const VALID_GENDERS = new Set(['putra', 'putri', 'campur']);
const VALID_ELECTRICITY = new Set(['termasuk', 'tidak', 'tidak_diketahui']);

const GENDER_LABELS = {
  putra: 'Putra',
  putri: 'Putri',
  campur: 'Campur',
};

const ELECTRICITY_LABELS = {
  termasuk: 'Termasuk sewa',
  tidak: 'Tidak termasuk sewa',
  tidak_diketahui: 'Belum ditentukan',
};

const FACILITY_RULES = [
  {
    test: (name) => /^ac$/i.test(name) || /air\s*conditioner|pendingin/i.test(name),
    flag: 'fac_room_ac',
    core: 'has_ac',
  },
  {
    test: (name) => /kamar\s*mandi\s*dalam|k\.?\s*mandi\s*dalam|km\s*dalam/i.test(name),
    flag: 'fac_bath_k_mandi_dalam',
    core: 'has_private_bathroom',
  },
  {
    test: (name) => /wi-?fi/i.test(name),
    flag: 'fac_share_wifi',
    core: 'has_wifi',
  },
  {
    test: (name) => /lemari/i.test(name),
    flag: 'fac_room_lemari_storage',
  },
  {
    test: (name) => /kasur|tempat\s*tidur|spring\s*bed/i.test(name),
    flag: 'fac_room_kasur',
  },
  {
    test: (name) => /meja/i.test(name),
    flag: 'fac_room_meja',
  },
  {
    test: (name) => /kursi/i.test(name),
    flag: 'fac_room_kursi',
  },
  {
    test: (name) => /parkir\s*motor/i.test(name),
    flag: 'fac_park_parkir_motor',
  },
  {
    test: (name) => /parkir\s*mobil/i.test(name),
    flag: 'fac_park_parkir_mobil',
    core: 'has_car_parking',
  },
  {
    test: (name) => /dapur/i.test(name),
    flag: 'fac_share_dapur',
  },
  {
    test: (name) => /air\s*panas|water\s*heater/i.test(name),
    flag: 'fac_bath_air_panas',
    core: 'has_hot_water',
  },
  {
    test: (name) => /\btv\b|televisi/i.test(name),
    flag: 'fac_room_tv',
    core: 'tv',
  },
  {
    test: (name) => /kulkas/i.test(name),
    flag: 'fac_share_kulkas',
  },
  {
    test: (name) => /mesin\s*cuci|laundry/i.test(name),
    flag: 'fac_share_mesin_cuci',
  },
  {
    test: (name) => /cctv/i.test(name),
    flag: 'fac_share_cctv',
  },
  {
    test: (name) => /dispenser/i.test(name),
    flag: 'fac_share_dispenser',
  },
  {
    test: (name) => /jemuran/i.test(name),
    flag: 'fac_share_jemuran',
  },
  {
    test: (name) => /ruang\s*tamu/i.test(name),
    flag: 'fac_share_ruang_tamu',
  },
  {
    test: (name) => /kipas/i.test(name),
    flag: 'fac_room_kipas_angin',
  },
  {
    test: (name) => /jendela/i.test(name),
    flag: 'fac_room_jendela',
  },
];

export function roundPriceToNearest5000(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(num / 5000) * 5000;
}

export function formatRupiah(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return 'Rp0';
  return `Rp${Math.round(num).toLocaleString('id-ID')}`;
}

export function formatPriceRange(low, high) {
  const lo = roundPriceToNearest5000(low);
  const hi = roundPriceToNearest5000(high);
  return `${formatRupiah(lo)} – ${formatRupiah(hi)}`;
}

export function parseEnteredMonthlyPrice(rawPrice) {
  const text = String(rawPrice ?? '').trim();
  if (!text) return null;
  const num = Number(text);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num);
}

export function classifyPricePosition(enteredPrice, low, high) {
  if (enteredPrice === null || enteredPrice === undefined) return 'no_official_price';
  const num = Number(enteredPrice);
  const lo = roundPriceToNearest5000(low);
  const hi = roundPriceToNearest5000(high);
  if (!Number.isFinite(num) || num <= 0) return 'no_official_price';
  if (num < lo) return 'below';
  if (num > hi) return 'above';
  return 'within';
}

export function formatPriceDelta(delta, basePrice) {
  const d = Number(delta);
  const b = Number(basePrice);
  if (!Number.isFinite(d)) return 'Rp0';
  const rounded = Math.round(d);
  if (rounded === 0) return 'Rp0 (0%)';
  const sign = rounded > 0 ? '+' : '-';
  const absText = `${sign}${formatRupiah(Math.abs(rounded))}`;
  if (!Number.isFinite(b) || b <= 0) return absText;
  const pct = (Math.abs(rounded) / b) * 100;
  const pctStr = pct.toLocaleString('id-ID', {
    minimumFractionDigits: pct >= 10 ? 0 : 1,
    maximumFractionDigits: 1,
  });
  return `${absText} (${sign}${pctStr}%)`;
}

export function sameSimulationToggles(a, b) {
  if (!a || !b) return false;
  return (
    Boolean(a.has_ac) === Boolean(b.has_ac) &&
    Boolean(a.has_private_bathroom) === Boolean(b.has_private_bathroom) &&
    Boolean(a.has_hot_water) === Boolean(b.has_hot_water) &&
    Boolean(a.tv) === Boolean(b.tv) &&
    Boolean(a.has_car_parking) === Boolean(b.has_car_parking)
  );
}

/**
 * Memetakan nama fasilitas kamar & fasilitas bersama properti ke flag canonical model AI.
 */
export function mapFacilityNamesToModelFlags(roomFacilityNames = [], sharedFacilityNames = []) {
  const flags = {};
  const core = {
    has_ac: false,
    has_private_bathroom: false,
    has_wifi: false,
    has_hot_water: false,
    has_car_parking: false,
    tv: false,
  };
  const unmappedRoomNames = [];
  const hasElectricityFacilityLabel = [];

  const applyName = (rawName, isRoomLevel) => {
    const name = String(rawName ?? '').trim();
    if (!name) return;
    if (/^listrik$/i.test(name)) {
      if (isRoomLevel) hasElectricityFacilityLabel.push(name);
      return;
    }
    const rule = FACILITY_RULES.find((item) => item.test(name));
    if (!rule) {
      if (isRoomLevel) unmappedRoomNames.push(name);
      return;
    }
    flags[rule.flag] = true;
    if (rule.core) {
      core[rule.core] = true;
    }
  };

  for (const name of roomFacilityNames) applyName(name, true);
  for (const name of sharedFacilityNames) applyName(name, false);

  return {
    flags,
    core,
    unmappedRoomNames: [...new Set(unmappedRoomNames)],
    hasElectricityFacilityLabel: hasElectricityFacilityLabel.length > 0,
  };
}

/**
 * Membangun payload untuk POST /api/predict-price dari isian form kamar + profil kost + price-options.
 * Tidak pernah mengarang ukuran atau tipe penghuni; atribut yang tidak tersedia dicatat di unmappedNotes.
 */
export function buildRoomPriceRequest({
  values = {},
  facilityIds = [],
  facilities = [],
  property = null,
  priceOptions = null,
  overrides = null,
} = {}) {
  const missing = [];
  const rawSize = String(values.size_m2 ?? '').trim();
  const parsedSize = rawSize === '' ? null : Number(rawSize);

  if (parsedSize === null || !Number.isFinite(parsedSize)) {
    missing.push({
      field: 'size_m2',
      label: `Isi ukuran kamar terlebih dahulu (minimal ${MODEL_MIN_SIZE_M2} m²).`,
      href: '#room-size',
    });
  } else if (parsedSize < MODEL_MIN_SIZE_M2 || parsedSize > MODEL_MAX_SIZE_M2) {
    missing.push({
      field: 'size_m2',
      label: `Ukuran kamar untuk model harga harus ${MODEL_MIN_SIZE_M2}–${MODEL_MAX_SIZE_M2} m² (saat ini ${parsedSize} m²).`,
      href: '#room-size',
    });
  }

  const genderRaw = typeof property?.gender === 'string' ? property.gender.trim().toLowerCase() : '';
  const hasValidGender = VALID_GENDERS.has(genderRaw);
  if (!hasValidGender) {
    missing.push({
      field: 'gender',
      label: 'Tipe penghuni (putra/putri/campur) belum diatur di Profil kost.',
      href: '/admin/properti',
    });
  }

  if (missing.length > 0) {
    return { status: 'incomplete', missing, unmappedNotes: [] };
  }

  const defaultRegion = priceOptions?.default_region;
  const subdistrict =
    typeof defaultRegion?.subdistrict === 'string' ? defaultRegion.subdistrict.trim() : '';
  if (!subdistrict) {
    return {
      status: 'unavailable',
      reason: 'Opsi wilayah dari layanan perkiraan harga belum tersedia.',
    };
  }

  const selectedIdSet = new Set((facilityIds || []).map((id) => Number(id)));
  const selectedRoomNames = (facilities || [])
    .filter((f) => selectedIdSet.has(Number(f.id)))
    .map((f) => f.name);
  const sharedNames = Array.isArray(property?.shared_facilities) ? property.shared_facilities : [];

  const mapped = mapFacilityNamesToModelFlags(selectedRoomNames, sharedNames);

  const initialToggles = {
    has_ac: Boolean(mapped.core.has_ac),
    has_private_bathroom: Boolean(mapped.core.has_private_bathroom),
    has_hot_water: Boolean(mapped.core.has_hot_water),
    tv: Boolean(mapped.core.tv),
    has_car_parking: Boolean(mapped.core.has_car_parking),
  };

  const activeToggles = overrides
    ? {
        has_ac: Boolean(overrides.has_ac),
        has_private_bathroom: Boolean(overrides.has_private_bathroom),
        has_hot_water: Boolean(overrides.has_hot_water),
        tv: Boolean(overrides.tv),
        has_car_parking: Boolean(overrides.has_car_parking),
      }
    : initialToggles;

  const facilityFlags = { ...mapped.flags };
  if (activeToggles.has_ac) {
    facilityFlags.fac_room_ac = true;
  } else {
    delete facilityFlags.fac_room_ac;
  }

  if (activeToggles.has_private_bathroom) {
    facilityFlags.fac_bath_k_mandi_dalam = true;
    delete facilityFlags.fac_bath_k_mandi_luar;
  } else {
    delete facilityFlags.fac_bath_k_mandi_dalam;
    // Kontrak predict_price.py mensyaratkan minimal 1 flag fasilitas aktif;
    // jika kamar mandi dalam tidak dipilih, tandai eksplisit kamar mandi luar.
    facilityFlags.fac_bath_k_mandi_luar = true;
  }

  if (activeToggles.has_hot_water) {
    facilityFlags.fac_bath_air_panas = true;
  } else {
    delete facilityFlags.fac_bath_air_panas;
  }

  if (activeToggles.tv) {
    facilityFlags.fac_room_tv = true;
  } else {
    delete facilityFlags.fac_room_tv;
  }

  if (activeToggles.has_car_parking) {
    facilityFlags.fac_park_parkir_mobil = true;
  } else {
    delete facilityFlags.fac_park_parkir_mobil;
  }

  const isFurnished = Boolean(facilityFlags.fac_room_kasur && facilityFlags.fac_room_lemari_storage);
  const rawElectricity =
    typeof property?.electricity_included === 'string'
      ? property.electricity_included.trim().toLowerCase()
      : '';
  const electricityIncluded = VALID_ELECTRICITY.has(rawElectricity)
    ? rawElectricity
    : 'tidak_diketahui';

  const payload = {
    subdistrict,
    size_m2: parsedSize,
    gender_label: genderRaw,
    kost_type_bucket: 'standar',
    electricity_included: electricityIncluded,
    building_year: null,
    facility_flags: facilityFlags,
    has_ac: activeToggles.has_ac,
    has_private_bathroom: activeToggles.has_private_bathroom,
    has_wifi: Boolean(mapped.core.has_wifi),
    has_hot_water: activeToggles.has_hot_water,
    has_car_parking: activeToggles.has_car_parking,
    is_furnished: isFurnished,
  };

  if (defaultRegion?.province) payload.province = defaultRegion.province;
  if (defaultRegion?.city) payload.city = defaultRegion.city;
  if (defaultRegion?.nearest_campus) payload.nearest_campus = defaultRegion.nearest_campus;
  if (
    typeof defaultRegion?.dist_nearest_campus_km === 'number' &&
    Number.isFinite(defaultRegion.dist_nearest_campus_km)
  ) {
    payload.dist_nearest_campus_km = defaultRegion.dist_nearest_campus_km;
  }

  const unmappedNotes = [];
  if (electricityIncluded === 'tidak_diketahui') {
    unmappedNotes.push(
      'Kebijakan listrik belum diatur di Profil kost (dikirim sebagai "tidak diketahui").',
    );
  }
  if (mapped.hasElectricityFacilityLabel) {
    unmappedNotes.push(
      'Checklist "Listrik" pada kamar tidak dipetakan terpisah karena kebijakan listrik mengikuti Profil kost.',
    );
  }
  if (mapped.unmappedRoomNames.length > 0) {
    unmappedNotes.push(
      `Fasilitas kamar berikut belum punya padanan di model harga: ${mapped.unmappedRoomNames.join(', ')}.`,
    );
  }
  unmappedNotes.push(
    'Tahun bangunan, fasilitas sekitar, serta fasilitas di luar daftar kamar tidak tercatat di data kamar/profil kost sehingga tidak diisi otomatis oleh sistem.',
  );
  unmappedNotes.push(
    'Kategori tipe kost memakai nilai standar model karena "Tipe Kamar" di form berupa teks bebas.',
  );

  const mappedSummary = [
    { label: 'Wilayah (dari Profil kost)', value: subdistrict },
    { label: 'Ukuran kamar', value: `${parsedSize} m²` },
    { label: 'Tipe penghuni (Profil kost)', value: GENDER_LABELS[genderRaw] || genderRaw },
    {
      label: 'Listrik (Profil kost)',
      value: ELECTRICITY_LABELS[electricityIncluded] || electricityIncluded,
    },
    {
      label: 'Fasilitas kamar terpetakan',
      value:
        selectedRoomNames.length > 0
          ? selectedRoomNames.join(', ')
          : 'Belum ada dipilih (diasumsikan kamar mandi luar)',
    },
  ];

  return {
    status: 'ready',
    payload,
    initialToggles,
    mappedSummary,
    unmappedNotes,
  };
}
