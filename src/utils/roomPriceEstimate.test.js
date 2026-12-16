import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRoomPriceRequest,
  classifyPricePosition,
  formatPriceDelta,
  formatPriceRange,
  mapFacilityNamesToModelFlags,
  parseEnteredMonthlyPrice,
  roundPriceToNearest5000,
  sameSimulationToggles,
} from './roomPriceEstimate.js';

const MASTER_FACILITIES = [
  { id: 1, name: 'AC' },
  { id: 2, name: 'Kamar mandi dalam' },
  { id: 3, name: 'WiFi' },
  { id: 4, name: 'Lemari' },
  { id: 5, name: 'Kasur' },
  { id: 6, name: 'Meja belajar' },
  { id: 7, name: 'Parkir motor' },
  { id: 8, name: 'Dapur bersama' },
  { id: 9, name: 'Listrik' },
];

const SAMPLE_PROPERTY = {
  name: 'Kost Umik Susi',
  address: 'Jl. Rungkut Asri, Rungkut, Surabaya',
  gender: 'putra',
  electricity_included: 'tidak',
  shared_facilities: ['CCTV'],
};

const SAMPLE_OPTIONS = {
  default_region: {
    province: 'Jawa Timur',
    city: 'Kota Surabaya',
    subdistrict: 'Rungkut',
    nearest_campus: 'UPN_Veteran',
    dist_nearest_campus_km: 1.08,
  },
};

test('mapFacilityNamesToModelFlags memetakan 9 fasilitas bawaan DB dengan benar', () => {
  const res = mapFacilityNamesToModelFlags(
    ['AC', 'Kamar mandi dalam', 'WiFi', 'Lemari', 'Kasur', 'Meja belajar', 'Parkir motor', 'Dapur bersama', 'Listrik'],
    ['CCTV'],
  );

  assert.equal(res.flags.fac_room_ac, true);
  assert.equal(res.flags.fac_bath_k_mandi_dalam, true);
  assert.equal(res.flags.fac_share_wifi, true);
  assert.equal(res.flags.fac_room_lemari_storage, true);
  assert.equal(res.flags.fac_room_kasur, true);
  assert.equal(res.flags.fac_room_meja, true);
  assert.equal(res.flags.fac_park_parkir_motor, true);
  assert.equal(res.flags.fac_share_dapur, true);
  assert.equal(res.flags.fac_share_cctv, true);
  assert.equal(res.core.has_ac, true);
  assert.equal(res.core.has_private_bathroom, true);
  assert.equal(res.core.has_wifi, true);
  assert.equal(res.hasElectricityFacilityLabel, true);
  assert.deepEqual(res.unmappedRoomNames, []);
});

test('buildRoomPriceRequest mengembalikan incomplete bila ukuran kosong atau < 4 m2', () => {
  const emptySize = buildRoomPriceRequest({
    values: { size_m2: '' },
    facilityIds: [1],
    facilities: MASTER_FACILITIES,
    property: SAMPLE_PROPERTY,
    priceOptions: SAMPLE_OPTIONS,
  });
  assert.equal(emptySize.status, 'incomplete');
  assert.equal(emptySize.missing[0].field, 'size_m2');

  const smallSize = buildRoomPriceRequest({
    values: { size_m2: '3.5' },
    facilityIds: [1],
    facilities: MASTER_FACILITIES,
    property: SAMPLE_PROPERTY,
    priceOptions: SAMPLE_OPTIONS,
  });
  assert.equal(smallSize.status, 'incomplete');
  assert.match(smallSize.missing[0].label, /4–100 m²/);
});

test('buildRoomPriceRequest mengembalikan incomplete bila tipe penghuni di Profil kost kosong (tidak mengarang)', () => {
  const res = buildRoomPriceRequest({
    values: { size_m2: '9' },
    facilityIds: [1],
    facilities: MASTER_FACILITIES,
    property: { ...SAMPLE_PROPERTY, gender: null },
    priceOptions: SAMPLE_OPTIONS,
  });
  assert.equal(res.status, 'incomplete');
  assert.equal(res.missing.some((m) => m.field === 'gender' && m.href === '/admin/properti'), true);
});

test('buildRoomPriceRequest menyetel fac_bath_k_mandi_luar saat 0 fasilitas dipilih agar valid di kontrak AI', () => {
  const res = buildRoomPriceRequest({
    values: { size_m2: '9', price_monthly: '850000' },
    facilityIds: [],
    facilities: MASTER_FACILITIES,
    property: { ...SAMPLE_PROPERTY, shared_facilities: [], electricity_included: null },
    priceOptions: SAMPLE_OPTIONS,
  });
  assert.equal(res.status, 'ready');
  assert.equal(res.payload.subdistrict, 'Rungkut');
  assert.equal(res.payload.size_m2, 9);
  assert.equal(res.payload.gender_label, 'putra');
  assert.equal(res.payload.electricity_included, 'tidak_diketahui');
  assert.equal(res.payload.has_ac, false);
  assert.equal(res.payload.has_private_bathroom, false);
  assert.equal(res.payload.facility_flags.fac_bath_k_mandi_luar, true);
  assert.equal(res.payload.building_year, null);
  assert.equal(
    res.unmappedNotes.some((n) => n.includes('Kebijakan listrik belum diatur')),
    true,
  );
});

test('buildRoomPriceRequest menerapkan overrides simulasi tanpa mengubah initialToggles dasar', () => {
  const res = buildRoomPriceRequest({
    values: { size_m2: '9' },
    facilityIds: [4, 5],
    facilities: MASTER_FACILITIES,
    property: SAMPLE_PROPERTY,
    priceOptions: SAMPLE_OPTIONS,
    overrides: {
      has_ac: true,
      has_private_bathroom: true,
      has_hot_water: true,
      tv: true,
      has_car_parking: false,
    },
  });
  assert.equal(res.status, 'ready');
  assert.equal(res.initialToggles.has_ac, false);
  assert.equal(res.initialToggles.has_private_bathroom, false);
  assert.equal(res.payload.has_ac, true);
  assert.equal(res.payload.has_private_bathroom, true);
  assert.equal(res.payload.has_hot_water, true);
  assert.equal(res.payload.facility_flags.fac_room_tv, true);
  assert.equal(res.payload.facility_flags.fac_bath_k_mandi_luar, undefined);
  assert.equal(res.payload.is_furnished, true);
});

test('pembulatan Rp5.000, klasifikasi posisi harga, dan format selisih berjalan benar', () => {
  assert.equal(roundPriceToNearest5000(1247600), 1250000);
  assert.equal(formatPriceRange(1018770, 1525419), 'Rp1.020.000 – Rp1.525.000');
  assert.equal(parseEnteredMonthlyPrice('1200000'), 1200000);
  assert.equal(parseEnteredMonthlyPrice(''), null);

  assert.equal(classifyPricePosition(900000, 1020000, 1525000), 'below');
  assert.equal(classifyPricePosition(1250000, 1020000, 1525000), 'within');
  assert.equal(classifyPricePosition(1700000, 1020000, 1525000), 'above');
  assert.equal(classifyPricePosition(null, 1020000, 1525000), 'no_official_price');

  assert.equal(formatPriceDelta(150000, 1000000), '+Rp150.000 (+15%)');
  assert.equal(formatPriceDelta(-50000, 1000000), '-Rp50.000 (-5,0%)');
  assert.equal(
    sameSimulationToggles(
      { has_ac: true, has_private_bathroom: false, has_hot_water: false, tv: false, has_car_parking: false },
      { has_ac: true, has_private_bathroom: false, has_hot_water: false, tv: false, has_car_parking: false },
    ),
    true,
  );
});
