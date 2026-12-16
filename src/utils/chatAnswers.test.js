import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterChatAnswers,
  formatConfidenceLabel,
  formatWibDateTime,
  intentLabel,
  sourceTypeLabel,
} from './chatAnswers.js';

test('intentLabel dan sourceTypeLabel mengembalikan label Indonesia yang jelas', () => {
  assert.equal(intentLabel('tanya_harga'), 'Harga & biaya kamar');
  assert.equal(intentLabel('tanya_aturan'), 'Aturan & ketentuan kost');
  assert.equal(intentLabel('keluhan'), 'Keluhan / bantuan pengelola');
  assert.equal(intentLabel(null), 'Tidak tercatat');
  assert.equal(sourceTypeLabel('dynamic_db'), 'Data kamar (langsung)');
  assert.equal(sourceTypeLabel('fallback'), 'Fallback / dialihkan');
  assert.equal(sourceTypeLabel(null), 'Tidak tercatat');
});

test('formatWibDateTime memformat ISO UTC ke tanggal dan jam WIB', () => {
  const formatted = formatWibDateTime('2026-12-16T14:30:00.000Z', '2026-12-16');
  assert.match(formatted, /16 Des 2026, 21\.30 WIB/);
  assert.equal(formatWibDateTime(null, '2026-12-16'), '2026-12-16');
  assert.equal(formatWibDateTime('invalid', ''), '—');
});

test('formatConfidenceLabel memformat skor keyakinan 0..1 ke persen', () => {
  assert.equal(formatConfidenceLabel(0.86), 'Keyakinan 86%');
  assert.equal(formatConfidenceLabel(0), 'Keyakinan 0%');
  assert.equal(formatConfidenceLabel(null), null);
  assert.equal(formatConfidenceLabel(1.5), null);
});

test('filterChatAnswers menyaring jawaban fallback secara akurat', () => {
  const sample = [
    { id: 1, is_fallback: false, source_type: 'dynamic_db' },
    { id: 2, is_fallback: true, source_type: 'fallback' },
    { id: 3, is_fallback: false, source_type: 'fallback' },
  ];
  assert.equal(filterChatAnswers(sample, false).length, 3);
  assert.deepEqual(
    filterChatAnswers(sample, true).map((x) => x.id),
    [2, 3],
  );
});
