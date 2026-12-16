import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeRoom,
  getFacilityName,
  getRoomBathroomType,
  filterRooms,
} from './normalizeRoom.js';

test('normalizeRoom mengubah format respons backend (facilities objek & tanpa cover_photo)', () => {
  const backendRoom = {
    id: 10,
    code: 'D-01',
    room_type: 'Kamar AC',
    house: 'depan',
    price_monthly: 850000,
    has_ac: true,
    status: 'available',
    facilities: [
      { id: 1, name: 'AC', icon: 'snowflake' },
      { id: 2, name: 'WiFi', icon: 'wifi' },
    ],
    photos: [
      { id: 2, url: 'http://localhost:3000/uploads/b.jpg', is_cover: false, sort_order: 2 },
      { id: 1, url: 'http://localhost:3000/uploads/a.jpg', is_cover: true, sort_order: 1 },
    ],
    whatsapp_url: 'https://wa.me/6281234567890?text=Halo',
  };

  const normalized = normalizeRoom(backendRoom);
  assert.equal(normalized.cover_photo, 'http://localhost:3000/uploads/a.jpg');
  assert.deepEqual(
    normalized.facilities.map((f) => f.name),
    ['AC', 'WiFi'],
  );
  assert.equal(normalized.photos[0].id, 1);
  assert.equal(normalized.whatsapp_url, 'https://wa.me/6281234567890?text=Halo');
});

test('normalizeRoom mempertahankan kompatibilitas format dummy (facilities string[])', () => {
  const dummyRoom = {
    id: 1,
    code: 'B-02',
    room_type: 'Standar',
    price_monthly: 600000,
    has_ac: false,
    status: 'unconfirmed',
    cover_photo: '',
    photos: [],
    facilities: ['Kasur', 'Lemari'],
  };

  const normalized = normalizeRoom(dummyRoom);
  assert.equal(normalized.cover_photo, '');
  assert.deepEqual(
    normalized.facilities.map((f) => f.name),
    ['Kasur', 'Lemari'],
  );
});

test('getFacilityName aman untuk string maupun objek', () => {
  assert.equal(getFacilityName('WiFi'), 'WiFi');
  assert.equal(getFacilityName({ id: 1, name: 'Kamar mandi dalam', icon: 'bath' }), 'Kamar mandi dalam');
  assert.equal(getFacilityName(null), '');
});

test('filterRooms menyaring berdasarkan status, ac, bangunan, dan rentang harga', () => {
  const rooms = [
    { code: 'D-01', house: 'depan', status: 'available', has_ac: true, price_monthly: 850000 },
    { code: 'B-01', house: 'belakang', status: 'available', has_ac: false, price_monthly: 600000 },
    { code: 'D-02', house: 'depan', status: 'occupied', has_ac: true, price_monthly: 900000 },
  ];

  assert.deepEqual(
    filterRooms(rooms, { status: 'available', ac: 'true' }).map((r) => r.code),
    ['D-01'],
  );
  assert.deepEqual(
    filterRooms(rooms, { house: 'belakang' }).map((r) => r.code),
    ['B-01'],
  );
  assert.deepEqual(
    filterRooms(rooms, { min_price: 600000, max_price: 850000 }).map((r) => r.code),
    ['D-01', 'B-01'],
  );
  assert.deepEqual(
    filterRooms(rooms, { ac: 'false' }).map((r) => r.code),
    ['B-01'],
  );
});

test('getRoomBathroomType dan filterRooms membedakan kamar mandi dalam, luar eksplisit, operator lt/lte, dan harga kosong', () => {
  const rooms = [
    {
      code: 'N-1',
      house: 'depan',
      status: 'available',
      has_ac: false,
      price_monthly: 950_000,
      facilities: [{ id: 1, name: 'Kamar mandi dalam' }],
    },
    {
      code: 'N-2',
      house: 'depan',
      status: 'available',
      has_ac: true,
      price_monthly: 1_000_000,
      facilities: [{ id: 2, name: 'Kamar mandi dalam' }],
    },
    {
      code: 'N-3',
      house: 'belakang',
      status: 'available',
      has_ac: false,
      price_monthly: 875_000,
      facilities: [{ id: 3, name: 'Kamar mandi luar' }],
    },
    {
      code: 'N-4',
      house: 'belakang',
      status: 'available',
      has_ac: false,
      price_monthly: 600_000,
      facilities: [{ id: 4, name: 'Kasur' }],
    },
    {
      code: 'N-5',
      house: 'depan',
      status: 'available',
      has_ac: false,
      price_monthly: null,
      facilities: [{ id: 5, name: 'Kamar mandi dalam' }],
    },
  ];

  assert.equal(getRoomBathroomType(rooms[0]), 'inside');
  assert.equal(getRoomBathroomType(rooms[2]), 'outside');
  assert.equal(getRoomBathroomType(rooms[3]), null);

  // "di bawah 1 juta" (lt): hanya < 1.000.000, harga kosong tidak ikut
  assert.deepEqual(
    filterRooms(rooms, { bathroom: 'inside', max_price: 1_000_000, price_operator: 'lt' }).map((r) => r.code),
    ['N-1'],
  );
  // "maksimal 1 juta" (lte): <= 1.000.000 ikut cocok, harga kosong tetap tidak ikut
  assert.deepEqual(
    filterRooms(rooms, { bathroom: 'inside', max_price: 1_000_000, price_operator: 'lte' }).map((r) => r.code),
    ['N-1', 'N-2'],
  );
  // Kamar mandi luar hanya cocok bila tercatat eksplisit (N-4 tidak ikut)
  assert.deepEqual(
    filterRooms(rooms, { bathroom: 'outside' }).map((r) => r.code),
    ['N-3'],
  );
});
