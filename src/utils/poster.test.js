import test from 'node:test';
import assert from 'node:assert/strict';
import {
  POSTER_CONTENT,
  POSTER_FEATURES,
  publicPosterCatalogUrl,
} from './poster.js';

test('publicPosterCatalogUrl menghasilkan https://kostumiksusi.live/?dari=poster', () => {
  assert.equal(publicPosterCatalogUrl(), 'https://kostumiksusi.live/?dari=poster');
  assert.equal(
    publicPosterCatalogUrl('https://kostumiksusi.live/'),
    'https://kostumiksusi.live/?dari=poster',
  );
  assert.equal(publicPosterCatalogUrl(''), 'https://kostumiksusi.live/?dari=poster');
  assert.doesNotMatch(publicPosterCatalogUrl(), /tersedia=1/);
});

test('teks dan 6 keunggulan poster persis seperti PDF tanpa harga atau jumlah kamar', () => {
  assert.equal(
    `${POSTER_CONTENT.headerBrand} · ${POSTER_CONTENT.headerLocation}`,
    'Kost Umik Susi · Medokan Asri Timur, Rungkut',
  );
  assert.equal(POSTER_CONTENT.heroLine1, 'Kost Putra');
  assert.equal(POSTER_CONTENT.heroLine2, 'Dekat Kampus');
  assert.equal(POSTER_CONTENT.heroHighlight, 'UPN Surabaya');
  assert.deepEqual(POSTER_CONTENT.ctaLines, ['Cek foto, harga,', 'dan kamar', 'kosong di sini']);
  assert.equal(POSTER_CONTENT.domainPill, 'kostumiksusi.live');
  assert.deepEqual(POSTER_CONTENT.qrPromptLines, ['Scan QR untuk', 'lihat katalog kamar']);

  assert.equal(POSTER_FEATURES.length, 6);
  assert.deepEqual(
    POSTER_FEATURES.map((item) => item.lines.join(' ')),
    [
      'Listrik termasuk harga kamar',
      'Tanpa DP & tanpa deposit',
      'Bebas jam malam',
      'Wi-Fi untuk semua kamar',
      'CCTV & kunci gerbang sendiri',
      'Pilihan kamar AC & non-AC',
    ],
  );

  const allText = [
    POSTER_CONTENT.headerBrand,
    POSTER_CONTENT.headerLocation,
    POSTER_CONTENT.heroLine1,
    POSTER_CONTENT.heroLine2,
    POSTER_CONTENT.heroHighlight,
    ...POSTER_CONTENT.ctaLines,
    POSTER_CONTENT.domainPill,
    ...POSTER_CONTENT.qrPromptLines,
    ...POSTER_FEATURES.flatMap((f) => f.lines),
  ].join(' ');

  assert.doesNotMatch(allText, /\bRp\b|\d{3}\.\d{3}|\b\d+\s+kamar\b/i);
});
