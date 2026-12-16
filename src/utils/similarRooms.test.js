import test from 'node:test';
import assert from 'node:assert/strict';
import { pickSimilarOrAvailableRooms } from './similarRooms.js';

const ROOMS = [
  { code: 'A-01', status: 'occupied', house: 'depan', has_ac: true, price_monthly: 900000, facilities: ['Kamar mandi dalam'] },
  { code: 'A-02', status: 'available', house: 'belakang', has_ac: true, price_monthly: 920000, facilities: ['Kamar mandi dalam'] },
  { code: 'A-03', status: 'available', house: 'depan', has_ac: true, price_monthly: 950000, facilities: ['Kamar mandi dalam'] },
  { code: 'B-01', status: 'available', house: 'depan', has_ac: false, price_monthly: 650000, facilities: [] },
];

test('returns mode none when current room is available', () => {
  const res = pickSimilarOrAvailableRooms(ROOMS[2], ROOMS);
  assert.equal(res.mode, 'none');
  assert.deepEqual(res.rooms, []);
});

test('picks similar rooms prioritizing same house then closest price', () => {
  const res = pickSimilarOrAvailableRooms(ROOMS[0], ROOMS);
  assert.equal(res.mode, 'similar');
  assert.deepEqual(
    res.rooms.map((r) => r.code),
    ['A-03', 'A-02'],
  );
});

test('falls back to cheapest available rooms when no similar match exists', () => {
  const target = {
    code: 'C-01',
    status: 'unconfirmed',
    house: 'belakang',
    has_ac: false,
    price_monthly: 700000,
    facilities: ['Kamar mandi dalam'],
  };
  const res = pickSimilarOrAvailableRooms(target, ROOMS);
  assert.equal(res.mode, 'available');
  assert.deepEqual(
    res.rooms.map((r) => r.code),
    ['B-01', 'A-02', 'A-03'],
  );
});
