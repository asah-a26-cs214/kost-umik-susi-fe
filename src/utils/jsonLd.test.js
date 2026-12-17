import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHomeJsonLd, buildRoomJsonLd, serializeJsonLd } from './jsonLd.js';

test('serializeJsonLd meng-escape <, >, &, U+2028, dan U+2029 serta menghasilkan JSON valid', () => {
  const value = { text: '</script> & <i>tes</i>', line: 'a\u2028b\u2029c' };
  const raw = serializeJsonLd(value);

  assert.doesNotMatch(raw, /<|>|&|\u2028|\u2029/);
  assert.deepEqual(JSON.parse(raw), value);
});

test('buildHomeJsonLd menghasilkan LodgingBusiness allow-listed tanpa nomor telepon/koordinat', () => {
  const ld = buildHomeJsonLd({
    baseUrl: 'https://kostumiksusi.live',
    name: 'Kost Umik Susi',
    address: 'Jl. Medokan Asri Timur IV No.28, Surabaya',
    city: 'Surabaya',
  });

  assert.deepEqual(ld, {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    name: 'Kost Umik Susi',
    url: 'https://kostumiksusi.live/',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Jl. Medokan Asri Timur IV No.28, Surabaya',
      addressLocality: 'Surabaya',
      addressCountry: 'ID',
    },
  });
  assert.equal('telephone' in ld, false);
  assert.equal('geo' in ld, false);
  assert.equal('hasMap' in ld, false);
});

test('buildRoomJsonLd menyusun Product/Room untuk available, occupied, dan unconfirmed', () => {
  const occupied = buildRoomJsonLd(
    {
      code: 'A-1',
      room_type: 'AC',
      price_monthly: 1000000,
      size_m2: 9,
      status: 'occupied',
      available_from: '2099-03-01',
      photos: [{ url: 'https://storage.googleapis.com/bucket/a1.webp', is_cover: true }],
    },
    'https://kostumiksusi.live',
  );

  assert.deepEqual(occupied['@type'], ['Product', 'Room']);
  assert.equal(occupied.name, 'Kamar A-1 · AC');
  assert.equal(occupied.image, 'https://storage.googleapis.com/bucket/a1.webp');
  assert.deepEqual(occupied.floorSize, {
    '@type': 'QuantitativeValue',
    value: 9,
    unitCode: 'MTK',
  });
  assert.equal(occupied.offers.price, 1000000);
  assert.equal(occupied.offers.priceSpecification.unitCode, 'MON');
  assert.equal(occupied.offers.availability, 'https://schema.org/OutOfStock');
  assert.equal(occupied.offers.availabilityStarts, '2099-03-01');

  const available = buildRoomJsonLd({
    code: 'B-16',
    room_type: 'Non AC',
    price_monthly: 600000,
    size_m2: 6,
    status: 'available',
    photos: [],
  });
  assert.equal(available.offers.availability, 'https://schema.org/InStock');
  assert.equal('image' in available, false);

  const unconfirmed = buildRoomJsonLd({
    code: 'B-2',
    room_type: 'Non AC',
    price_monthly: null,
    size_m2: null,
    status: 'unconfirmed',
    photos: [],
  });
  assert.equal('availability' in unconfirmed.offers, false);
  assert.equal('price' in unconfirmed.offers, false);
  assert.equal('floorSize' in unconfirmed, false);
  assert.equal(buildRoomJsonLd(null), null);
});
