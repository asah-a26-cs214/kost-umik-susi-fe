import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildIndicatorQueryString,
  formatIndonesianDate,
  formatPercentId,
  hasNonDefaultIndicatorFilter,
  parseIndicatorSearchParams,
  vacantDaysText,
} from './indicators.js';

test('parseIndicatorSearchParams dan buildIndicatorQueryString menjaga filter valid', () => {
  const def = parseIndicatorSearchParams(new URLSearchParams(''));
  assert.deepEqual(def, { rumah: '', ac: '', periode: '3-bulan' });
  assert.equal(hasNonDefaultIndicatorFilter(def), false);
  assert.equal(buildIndicatorQueryString(def), '');

  const custom = parseIndicatorSearchParams(new URLSearchParams('rumah=depan&ac=ya&periode=6-bulan'));
  assert.deepEqual(custom, { rumah: 'depan', ac: 'ya', periode: '6-bulan' });
  assert.equal(hasNonDefaultIndicatorFilter(custom), true);
  assert.equal(buildIndicatorQueryString(custom), '?rumah=depan&ac=ya&periode=6-bulan');
});

test('formatPercentId, formatIndonesianDate, dan vacantDaysText memformat nilai dengan benar', () => {
  assert.equal(formatPercentId(null), '—');
  assert.equal(formatPercentId(0.5), '50%');
  assert.equal(formatPercentId(0.3333), '33,3%');
  assert.equal(formatIndonesianDate('2026-12-16'), '16 Desember 2026');
  assert.equal(vacantDaysText(0), 'Kosong sejak hari ini (0 hari)');
  assert.equal(vacantDaysText(7), 'Kosong sejak 7 hari');
});
