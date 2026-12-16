import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OWNER_ACTION_DEMO,
  formatWibCalendarDate,
  ownerActionText,
  summaryMonthHref,
  trialNoteText,
} from './ownerSummary.js';

test('formatWibCalendarDate memformat tanggal ISO menjadi tanggal Indonesia', () => {
  assert.equal(formatWibCalendarDate('2026-12-16'), '16 Desember 2026');
  assert.equal(formatWibCalendarDate(null), '-');
});

test('summaryMonthHref membentuk URL query bulan', () => {
  assert.equal(summaryMonthHref('2026-11'), '/admin/ringkasan?bulan=2026-11');
});

test('trialNoteText mengembalikan pesan sesuai status masa uji coba', () => {
  assert.match(trialNoteText({ trial: 'unset', official_data_from: null }), /belum diisi/i);
  assert.match(
    trialNoteText({ trial: 'trial', official_data_from: '2027-01-01' }),
    /1 Januari 2027/,
  );
  assert.match(
    trialNoteText({ trial: 'partial', official_data_from: '2026-12-10' }),
    /10 Desember 2026/,
  );
  assert.equal(trialNoteText({ trial: 'official', official_data_from: '2026-12-01' }), null);
});

test('ownerActionText memformat kalimat saran pemilik dengan benar', () => {
  assert.match(ownerActionText({ kind: 'unconfirmed', count: 2 }, true), /2 kamar/);
  assert.match(ownerActionText({ kind: 'promotion', count: 3 }, true), /Bagikan/);
  assert.match(ownerActionText({ kind: 'promotion', count: 3 }, false), /saat itu kosong/);
  assert.match(ownerActionText({ kind: 'faq', count: 4 }, true), /FAQ/);
  assert.match(ownerActionText({ kind: 'visitsWithoutClicks', count: 12 }, true), /12 kunjungan/);
  assert.equal(OWNER_ACTION_DEMO.is_simulated, true);
});
