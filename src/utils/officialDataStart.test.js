import test from 'node:test';
import assert from 'node:assert/strict';
import { addWibCalendarDays, evaluateOfficialDataStartInput } from './officialDataStart.js';

test('addWibCalendarDays menambah 56 hari kalender dengan tepat', () => {
  assert.equal(addWibCalendarDays('2026-11-10', 56), '2027-01-05');
  assert.equal(addWibCalendarDays('2026-02-30', 56), null);
});

test('evaluateOfficialDataStartInput menolak tanggal masa depan dan menghitung pratinjau +56 hari', () => {
  assert.equal(evaluateOfficialDataStartInput('', '2026-12-16').status, 'empty');

  const future = evaluateOfficialDataStartInput('2026-12-17', '2026-12-16');
  assert.equal(future.valid, false);
  assert.equal(future.status, 'future');

  const ok = evaluateOfficialDataStartInput('2026-11-01', '2026-12-16');
  assert.equal(ok.valid, true);
  assert.equal(ok.firstComparisonDay, '2026-12-27');
  assert.match(ok.previewText, /27 Desember 2026/);
});
