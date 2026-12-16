import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FAQ_TOPICS,
  groupFaqsByTopic,
  pickHomeHighlights,
  pickRoomKnowItems,
  validateFaqForm,
} from './faq.js';

test('groupFaqsByTopic groups in deterministic 15-topic order', () => {
  assert.equal(FAQ_TOPICS.length, 15);
  const groups = groupFaqsByTopic([
    { id: 3, topic: 'listrik', question: 'Q listrik', answer: 'A listrik' },
    { id: 1, topic: 'jenis_kost', question: 'Q jenis', answer: 'A jenis' },
    { id: 2, topic: 'listrik', question: 'Q listrik 2', answer: 'A listrik 2' },
  ]);
  assert.deepEqual(
    groups.map((g) => g.topic),
    ['jenis_kost', 'listrik'],
  );
  assert.deepEqual(
    groups[1].entries.map((e) => e.id),
    [2, 3],
  );
});

test('pickHomeHighlights and pickRoomKnowItems use verified FAQs and electricity profile', () => {
  const faqs = [
    { id: 1, topic: 'jaminan', question: 'Ada jaminan?', answer: 'Tidak ada jaminan KTP.' },
    { id: 2, topic: 'jam_malam', question: 'Ada jam malam?', answer: 'Bebas 24 jam.' },
    { id: 3, topic: 'sekamar_berdua', question: 'Boleh berdua?', answer: 'Konfirmasi pengelola.' },
  ];
  const highlights = pickHomeHighlights(faqs, { electricity_included: 'termasuk' });
  assert.deepEqual(
    highlights.map((h) => h.topic),
    ['jaminan', 'jam_malam', 'listrik'],
  );
  assert.equal(highlights[2].title, 'Listrik termasuk harga kamar');

  const know = pickRoomKnowItems(faqs, { electricity_included: 'termasuk' });
  assert.deepEqual(
    know.map((k) => k.topic),
    ['listrik', 'jaminan', 'sekamar_berdua'],
  );
});

test('validateFaqForm checks required fields and character limits', () => {
  const bad = validateFaqForm({ topic: 'invalid', question: '', answer: 'ok', source_note: '' });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.topic);
  assert.ok(bad.errors.question);

  const ok = validateFaqForm({
    topic: 'tamu',
    question: 'Boleh bawa tamu?',
    answer: 'Tamu berkunjung di ruang tamu.',
    source_note: 'Wawancara pengelola',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.payload.source_note, 'Wawancara pengelola');
});
