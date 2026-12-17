import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bathroomLabelFromFacilities,
  buildGeneralWaUrl,
  formatRupiahCompact,
  formatShortStatusDate,
  houseLabel,
  normalizeStatus,
} from './roomStatus.js';

test('normalizeStatus maps valid statuses and falls back to unconfirmed', () => {
  assert.equal(normalizeStatus('available'), 'available');
  assert.equal(normalizeStatus('occupied'), 'occupied');
  assert.equal(normalizeStatus('unconfirmed'), 'unconfirmed');
  assert.equal(normalizeStatus('unknown'), 'unconfirmed');
  assert.equal(normalizeStatus(null), 'unconfirmed');
});

test('formatRupiahCompact formats IDR without whitespace', () => {
  assert.equal(formatRupiahCompact(750000), 'Rp750.000');
  assert.equal(formatRupiahCompact(0), 'Rp0');
});

test('formatShortStatusDate hides date for unconfirmed rooms', () => {
  assert.equal(formatShortStatusDate('unconfirmed', '2026-12-10T08:00:00Z'), null);
  assert.equal(formatShortStatusDate('available', null), null);
  const label = formatShortStatusDate('available', '2026-12-10T08:00:00Z');
  assert.ok(label && label.startsWith('Diperbarui '));
});

test('houseLabel and bathroomLabelFromFacilities return factual Indonesian labels', () => {
  assert.equal(houseLabel('depan'), 'Rumah depan');
  assert.equal(houseLabel('belakang'), 'Rumah belakang');
  assert.equal(houseLabel(''), 'Letak belum dicatat');

  assert.equal(bathroomLabelFromFacilities([{ name: 'Kamar mandi dalam' }]), 'Dalam');
  assert.equal(bathroomLabelFromFacilities(['KM Luar']), 'Luar');
  assert.equal(bathroomLabelFromFacilities(['Kasur', 'Lemari']), 'Belum dicatat');
});

test('buildGeneralWaUrl builds wa.me link with reference general message or returns null without phone', () => {
  assert.equal(buildGeneralWaUrl(null), null);
  assert.equal(buildGeneralWaUrl({ whatsapp_number: '' }), null);
  const url = buildGeneralWaUrl({ name: 'Kost Umik Susi', whatsapp_number: '6281234567890' });
  const parsed = new URL(url);
  assert.equal(parsed.origin, 'https://wa.me');
  assert.equal(parsed.pathname, '/6281234567890');
  assert.equal(
    parsed.searchParams.get('text'),
    'Halo, saya ingin bertanya tentang kamar di Kost Umik Susi.',
  );
});
