import test from 'node:test';
import assert from 'node:assert/strict';
import {
  containsPrivateContact,
  filterMaintenanceLogs,
  parseMaintenanceFilter,
  validateMaintenanceStatusUpdate,
  validateNewMaintenanceLog,
} from './maintenance.js';

test('containsPrivateContact mendeteksi nomor telepon dan alamat email', () => {
  assert.equal(containsPrivateContact('Lampu kamar mandi mati.'), false);
  assert.equal(containsPrivateContact('Hubungi 0812-3456-7890 ya'), true);
  assert.equal(containsPrivateContact('WA +62 812 3456 7890'), true);
  assert.equal(containsPrivateContact('Email penyewa@example.com'), true);
});

test('validateNewMaintenanceLog menolak kontak pribadi, tanggal masa depan, dan keterangan kosong', () => {
  const ok = validateNewMaintenanceLog(
    { location: 'A-01', category: 'electricity', note: 'Saklar lampu longgar.', reported_day: '2026-12-15' },
    { today: '2026-12-16' },
  );
  assert.equal(ok.valid, true);
  assert.equal(ok.value.is_simulated, true);
  assert.equal(ok.value.status, 'reported');

  const badContact = validateNewMaintenanceLog(
    { location: 'shared', category: 'water', note: 'Hubungi 081234567890', reported_day: '2026-12-15' },
    { today: '2026-12-16' },
  );
  assert.equal(badContact.valid, false);
  assert.match(badContact.errors.note, /nomor telepon atau alamat email/i);

  const futureDate = validateNewMaintenanceLog(
    { location: 'shared', category: 'water', note: 'Keran bocor', reported_day: '2026-12-18' },
    { today: '2026-12-16' },
  );
  assert.equal(futureDate.valid, false);
  assert.match(futureDate.errors.reported_day, /lebih lambat/i);
});

test('validateMaintenanceStatusUpdate memvalidasi tanggal selesai dan mengosongkan saat belum selesai', () => {
  const okDone = validateMaintenanceStatusUpdate(
    { status: 'done', done_day: '2026-12-15', reported_day: '2026-12-14' },
    { today: '2026-12-16' },
  );
  assert.equal(okDone.valid, true);
  assert.equal(okDone.done_day, '2026-12-15');

  const tooEarly = validateMaintenanceStatusUpdate(
    { status: 'done', done_day: '2026-12-13', reported_day: '2026-12-14' },
    { today: '2026-12-16' },
  );
  assert.equal(tooEarly.valid, false);

  const backToProgress = validateMaintenanceStatusUpdate(
    { status: 'in_progress', done_day: '2026-12-15', reported_day: '2026-12-14' },
    { today: '2026-12-16' },
  );
  assert.equal(backToProgress.valid, true);
  assert.equal(backToProgress.done_day, null);
});

test('parseMaintenanceFilter dan filterMaintenanceLogs menyaring status dan lokasi dengan tepat', () => {
  const filter = parseMaintenanceFilter('belum-selesai', 'area-bersama');
  assert.equal(filter.invalid, false);

  const logs = [
    { id: '1', location: 'shared', status: 'reported', reported_day: '2026-12-14' },
    { id: '2', location: 'shared', status: 'done', reported_day: '2026-12-12' },
    { id: '3', location: 'A-01', status: 'in_progress', reported_day: '2026-12-13' },
  ];

  const filtered = filterMaintenanceLogs(logs, filter);
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, '1');

  const badFilter = parseMaintenanceFilter('acak', '$$$');
  assert.equal(badFilter.invalid, true);
  assert.equal(badFilter.status, 'semua');
  assert.equal(badFilter.location, 'semua');
});
