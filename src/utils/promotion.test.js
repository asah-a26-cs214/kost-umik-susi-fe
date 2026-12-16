import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAvailableRoomsShareText,
  computePromotionPriority,
  derivePosterHighlights,
  publicAvailableCatalogUrl,
} from './promotion.js';

const NOW = new Date('2026-12-16T08:00:00.000Z');

const SAMPLE_ROOMS = [
  {
    id: 1,
    code: 'B-02',
    room_type: 'Standard Non-AC',
    price_monthly: 750000,
    has_ac: false,
    size_m2: 9,
    status: 'available',
    is_active: true,
    verification_status: 'verified',
    updated_at: '2026-12-01T05:00:00.000Z',
    photos: [{ id: 1, url: 'https://example.com/1.webp' }],
    facilities: [{ id: 1, name: 'Kasur' }, { id: 2, name: 'Lemari' }],
  },
  {
    id: 2,
    code: 'A-01',
    room_type: 'VIP AC',
    price_monthly: 1200000,
    has_ac: true,
    size_m2: null,
    status: 'available',
    is_active: true,
    verification_status: 'verified',
    updated_at: '2026-12-10T05:00:00.000Z',
    photos: [],
    facilities: [{ id: 3, name: 'Kamar mandi dalam' }, { id: 4, name: 'WiFi' }],
  },
  {
    id: 3,
    code: 'C-01',
    room_type: 'Draft Room',
    price_monthly: 900000,
    has_ac: true,
    size_m2: 9,
    status: 'available',
    is_active: true,
    verification_status: 'draft',
    updated_at: '2026-12-05T05:00:00.000Z',
    photos: [{ id: 2, url: 'https://example.com/2.webp' }],
    facilities: [{ id: 5, name: 'Meja belajar' }],
  },
];

test('buildAvailableRoomsShareText hanya memasukkan kamar aktif terverifikasi tersedia dan urut kode', () => {
  const text = buildAvailableRoomsShareText(
    SAMPLE_ROOMS,
    'Kost Umik Susi',
    'https://kostumiksusi.live',
    NOW,
  );
  assert.ok(text);
  assert.match(text, /Kamar tersedia di Kost Umik Susi \(16 Desember 2026\)/);
  assert.ok(text.indexOf('A-01') < text.indexOf('B-02'));
  assert.doesNotMatch(text, /C-01/);
  assert.match(text, /https:\/\/kostumiksusi\.live\/kamar\/A-01\?dari=bagikan/);
  assert.match(text, /https:\/\/kostumiksusi\.live\/\?tersedia=1&dari=bagikan/);
});

test('computePromotionPriority memisahkan kamar kurang info dan kamar siap dibagikan', () => {
  const groups = computePromotionPriority(SAMPLE_ROOMS, NOW);
  assert.equal(groups.inspect.length, 0);
  assert.equal(groups.complete.length, 1);
  assert.equal(groups.complete[0].code, 'A-01');
  assert.deepEqual(groups.complete[0].missing, ['no_photo', 'no_size']);
  assert.equal(groups.ready.length, 1);
  assert.equal(groups.ready[0].code, 'B-02');
  assert.equal(groups.ready[0].vacantDays, 15);
});

test('derivePosterHighlights hanya memakai kamar terverifikasi tanpa angka harga atau jumlah kamar', () => {
  const highlights = derivePosterHighlights(SAMPLE_ROOMS);
  assert.ok(highlights.includes('Tersedia kamar ber-AC'));
  assert.ok(highlights.includes('Tersedia pilihan kamar non-AC'));
  assert.ok(highlights.includes('Tersedia kamar mandi dalam'));
  assert.ok(highlights.includes('Tersedia Wi-Fi'));
  assert.ok(highlights.includes('Kamar dilengkapi kasur dan lemari'));
  assert.ok(!highlights.includes('Tersedia meja belajar'));
  assert.equal(
    publicAvailableCatalogUrl('https://kostumiksusi.live/', 'poster'),
    'https://kostumiksusi.live/?tersedia=1&dari=poster',
  );
});
