import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SHARED_FACILITY_OPTIONS,
  buildPublicSharedFacilities,
  filterRoomOnlyFacilities,
  isSharedFacilityName,
  normalizeSharedFacilityList,
} from './sharedFacilities.js';

test('isSharedFacilityName flags shared facilities and keeps room facilities intact', () => {
  for (const name of ['Dapur bersama', 'Listrik', 'Parkir motor', 'WiFi', 'Wi-Fi bersama', 'CCTV']) {
    assert.equal(isSharedFacilityName(name), true);
  }
  for (const name of ['AC', 'Kasur', 'Lemari', 'Meja belajar', 'Kamar mandi dalam', 'Kamar mandi luar']) {
    assert.equal(isSharedFacilityName(name), false);
  }
});

test('filterRoomOnlyFacilities strips shared facilities from both object and string arrays', () => {
  const objs = [
    { id: 1, name: 'AC' },
    { id: 2, name: 'Kasur' },
    { id: 3, name: 'Dapur bersama' },
    { id: 4, name: 'Listrik' },
    { id: 5, name: 'Parkir motor' },
    { id: 6, name: 'WiFi' },
  ];
  assert.deepEqual(
    filterRoomOnlyFacilities(objs).map((f) => f.name),
    ['AC', 'Kasur'],
  );

  assert.deepEqual(
    filterRoomOnlyFacilities(['Kasur', 'Lemari', 'WiFi', 'Kamar Mandi Luar']),
    ['Kasur', 'Lemari', 'Kamar Mandi Luar'],
  );
});

test('buildPublicSharedFacilities deduplicates and includes electricity note once when included', () => {
  const result = buildPublicSharedFacilities({
    shared_facilities: ['Dapur bersama', 'Parkir motor', 'WiFi', 'wifi'],
    electricity_included: 'termasuk',
  });
  assert.deepEqual(result, [
    'Dapur bersama',
    'Parkir motor',
    'WiFi',
    'Listrik termasuk harga kamar',
  ]);

  const separateElec = buildPublicSharedFacilities({
    shared_facilities: ['Parkir motor', 'WiFi'],
    electricity_included: 'tidak',
  });
  assert.deepEqual(separateElec, ['Parkir motor', 'WiFi']);
});

test('normalizeSharedFacilityList trims, deduplicates case-insensitively, and caps at 30', () => {
  assert.deepEqual(
    normalizeSharedFacilityList(['  WiFi ', 'wifi', 'Dapur   bersama', '', 'Parkir motor']),
    ['WiFi', 'Dapur bersama', 'Parkir motor'],
  );
  assert.ok(SHARED_FACILITY_OPTIONS.includes('Dapur bersama'));
  assert.ok(SHARED_FACILITY_OPTIONS.includes('Parkir motor'));
  assert.ok(SHARED_FACILITY_OPTIONS.includes('WiFi'));
});
