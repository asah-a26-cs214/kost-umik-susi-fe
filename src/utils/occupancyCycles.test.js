import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cycleCategoryLabel,
  formatCycleCoverageBadge,
  formatMedianVacantText,
  formatOngoingVacantText,
  formatReviewDaysNote,
} from './occupancyCycles.js';

test('formatCycleCoverageBadge membedakan masa uji coba, setahun penuh, dan cakupan terbatas', () => {
  assert.deepEqual(formatCycleCoverageBadge({ annual: true }, true), {
    label: 'Masa uji coba',
    tone: 'trial',
  });
  assert.deepEqual(formatCycleCoverageBadge({ annual: true }, false), {
    label: 'Setahun penuh',
    tone: 'annual',
  });
  assert.deepEqual(formatCycleCoverageBadge({ annual: false }, false), {
    label: 'Cakupan terbatas',
    tone: 'partial',
  });
});

test('formatMedianVacantText dan formatOngoingVacantText menangani kasus kosong & terpotong', () => {
  assert.equal(formatMedianVacantText(null), 'Belum ada siklus');
  assert.equal(formatMedianVacantText(4), '4 hari');
  assert.equal(formatMedianVacantText(3.5), '3,5 hari');

  assert.equal(formatOngoingVacantText(0, false), '—');
  assert.equal(formatOngoingVacantText(5, false), '5 hari');
  assert.equal(formatOngoingVacantText(12, true), 'Minimal 12 hari');
});

test('formatReviewDaysNote memformat tanggal Indonesia dan meringkas bila lebih dari 4 hari', () => {
  assert.equal(formatReviewDaysNote([]), '');
  const single = formatReviewDaysNote(['2026-11-03']);
  assert.match(single, /Tinjau perubahan berulang pada/);
  assert.match(single, /2026/);

  const many = formatReviewDaysNote([
    '2026-11-01',
    '2026-11-02',
    '2026-11-03',
    '2026-11-04',
    '2026-11-05',
  ]);
  assert.match(many, /dan 1 hari lainnya/);
  assert.equal(cycleCategoryLabel('electricity'), 'Listrik');
});
