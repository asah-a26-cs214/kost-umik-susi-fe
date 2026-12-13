import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizePopularResponse,
  DEFAULT_UNAVAILABLE_POPULAR_MESSAGE,
} from './popularRooms.js';

test('normalizePopularResponse menangani kondisi data acuan kosong secara transparan', () => {
  const result = normalizePopularResponse({
    data: [],
    meta: null,
    message: 'Data acuan belum tersedia; kamar paling diminati belum bisa divalidasi.',
  });

  assert.deepEqual(result.rooms, []);
  assert.equal(result.meta, null);
  assert.equal(result.message, DEFAULT_UNAVAILABLE_POPULAR_MESSAGE);
});

test('normalizePopularResponse menjaga urutan, metadata acuan, dan menandai nilai seri', () => {
  const result = normalizePopularResponse({
    data: [
      {
        id: 1,
        code: 'D-01',
        room_type: 'Kamar AC',
        price_monthly: 850000,
        status: 'available',
        photos: [{ id: 1, url: 'https://example.com/1.jpg', is_cover: true, sort_order: 0 }],
        facilities: [{ id: 1, name: 'AC', icon: 'snowflake' }],
        popularity: { rank: 1, metric: 'best_seller', period: '2026-Q3', value: 12, source: 'Catatan PIC' },
      },
      {
        id: 2,
        code: 'D-02',
        room_type: 'Kamar AC',
        price_monthly: 850000,
        status: 'occupied',
        photos: [],
        facilities: [],
        popularity: { rank: 1, metric: 'best_seller', period: '2026-Q3', value: 12, source: 'Catatan PIC' },
      },
      {
        id: 3,
        code: 'B-01',
        room_type: 'Kamar Non-AC',
        price_monthly: 600000,
        status: 'available',
        photos: [],
        facilities: [],
        popularity: { rank: 3, metric: 'best_seller', period: '2026-Q3', value: 9, source: 'Catatan PIC' },
      },
    ],
    meta: {
      metric: 'best_seller',
      period: '2026-Q3',
      source: 'Catatan PIC',
      tie_rule: 'Nilai seri diberi peringkat sama dan diurutkan berdasarkan kode kamar.',
    },
    message: null,
  });

  assert.equal(result.rooms.length, 3);
  assert.equal(result.rooms[0].cover_photo, 'https://example.com/1.jpg');
  assert.equal(result.rooms[0].popularity.rank, 1);
  assert.equal(result.rooms[0].popularity.is_tied, true);
  assert.equal(result.rooms[1].popularity.rank, 1);
  assert.equal(result.rooms[1].popularity.is_tied, true);
  assert.equal(result.rooms[2].popularity.rank, 3);
  assert.equal(result.rooms[2].popularity.is_tied, false);
  assert.equal(result.meta.source, 'Catatan PIC');
  assert.equal(result.meta.period, '2026-Q3');
});

test('normalizePopularResponse tetap kompatibel dengan respons lama tanpa field popularity', () => {
  const result = normalizePopularResponse({
    data: [
      { id: 1, code: 'D-01', room_type: 'AC', price_monthly: 850000, status: 'available', photos: [], facilities: [] },
      { id: 2, code: 'B-01', room_type: 'Standar', price_monthly: 600000, status: 'available', photos: [], facilities: [] },
    ],
    message: null,
  });

  assert.equal(result.rooms[0].popularity.rank, 1);
  assert.equal(result.rooms[1].popularity.rank, 2);
  assert.equal(result.rooms[0].popularity.is_tied, false);
});
