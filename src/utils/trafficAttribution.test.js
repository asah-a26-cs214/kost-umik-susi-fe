import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractAppliedFilterKeys,
  parsePromotionSourceFromSearch,
  resolveTrafficSource,
} from './trafficAttribution.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

test('parsePromotionSourceFromSearch hanya menerima allow-list tertutup', () => {
  assert.equal(parsePromotionSourceFromSearch('?dari=poster'), 'poster');
  assert.equal(parsePromotionSourceFromSearch('?tersedia=1&dari=bagikan'), 'bagikan');
  assert.equal(parsePromotionSourceFromSearch('?dari=tautan'), 'tautan');
  assert.equal(parsePromotionSourceFromSearch('?dari=facebook'), null);
  assert.equal(parsePromotionSourceFromSearch(''), null);
});

test('resolveTrafficSource menyimpan sumber dari URL dan mempertahankan per tab', () => {
  const storage = createMemoryStorage();
  assert.equal(resolveTrafficSource('', storage), 'langsung');
  assert.equal(resolveTrafficSource('?dari=poster', storage), 'poster');
  assert.equal(resolveTrafficSource('', storage), 'poster');
  assert.equal(resolveTrafficSource('?dari=bagikan', storage), 'bagikan');
});

test('extractAppliedFilterKeys memetakan saringan katalog aktif', () => {
  assert.deepEqual(
    extractAppliedFilterKeys({ ac: 'true', bathroom: 'inside', house: 'depan', onlyAvailable: true }),
    ['ac', 'kmd', 'rumah', 'tersedia'],
  );
  assert.deepEqual(
    extractAppliedFilterKeys({ ac: '', bathroom: 'outside', house: '', onlyAvailable: false }),
    [],
  );
});
