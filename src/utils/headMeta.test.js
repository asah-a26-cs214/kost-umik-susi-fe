import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCanonicalHref,
  buildNotFoundTitle,
  shouldEmitCanonical,
} from './headMeta.js';

test('buildNotFoundTitle generates clear Indonesian titles for room and generic 404', () => {
  assert.equal(buildNotFoundTitle('room', 'Kost Umik Susi'), 'Kamar tidak ditemukan | Kost Umik Susi');
  assert.equal(buildNotFoundTitle('page', ''), 'Halaman tidak ditemukan | Kost Umik Susi');
});

test('shouldEmitCanonical suppresses canonical on admin and noindex pages', () => {
  assert.equal(shouldEmitCanonical('/', false), true);
  assert.equal(shouldEmitCanonical('/kamar/C-06', false), true);
  assert.equal(shouldEmitCanonical('/kamar/TIDAKADA', true), false);
  assert.equal(shouldEmitCanonical('/admin/kamar', false), false);
  assert.equal(shouldEmitCanonical('/tidak-ada', true), false);
});

test('buildCanonicalHref trims trailing slashes except root', () => {
  assert.equal(buildCanonicalHref('/'), 'https://kostumiksusi.live/');
  assert.equal(buildCanonicalHref('/biaya-dan-aturan/'), 'https://kostumiksusi.live/biaya-dan-aturan');
});
