import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INVALID_QUERY,
  MAX_QUERY_CHARS,
  buildActiveFilterChips,
  buildCatalogFilterSearchParams,
  containsPrivateContact,
  criteriaToCatalogFilters,
  hasActiveCatalogFilter,
  isValidCatalogCriteria,
  normalizeQuestionText,
  parseCatalogFilterParams,
  parseCatalogSearch,
  validateCatalogQuery,
} from './catalogSearch.js';

test('normalizeQuestionText menormalisasi Unicode, huruf kecil, dan tanda baca', () => {
  assert.equal(normalizeQuestionText('  Non-AC, KM_dalam! Rp975.000? '), 'non ac km dalam rp975 000');
  assert.equal(normalizeQuestionText('Kamar   AC\n\tTersedia'), 'kamar ac tersedia');
  assert.equal(normalizeQuestionText(''), '');
});

test('parseCatalogSearch mengenali seluruh contoh kalimat valid dari acuan', () => {
  const cases = [
    ['kamar toilet dalam di bawah 1 juta', null, 'inside', 1_000_000, 'lt', false],
    ['kosong gak pake AC maks Rp975.000', false, null, 975_000, 'lte', true],
    ['non-AC KM dalem kurang dari 0,9 jt', false, 'inside', 900_000, 'lt', false],
    ['kamar AC toilet luar maksimal Rp 1.100.000', true, 'outside', 1_100_000, 'lte', false],
    ['cari kos tersedia', null, null, null, null, true],
    ['KMD ber-AC budget 950rb', true, 'inside', 950_000, 'lte', false],
    ['mau kamar nonAC 850k', false, null, 850_000, 'lte', false],
    ['kamar tanpa AC di bawah 1,25 jt', false, null, 1_250_000, 'lt', false],
    ['AC, kamar mandi dalam', true, 'inside', null, null, false],
    ['budget di bawah 1 juta/bulan', null, null, 1_000_000, 'lt', false],
    ['kamar tidak ada AC', false, null, null, null, false],
    ['kamar budget 700', null, null, 700_000, 'lte', false],
    ['kamar mandi bersama ready', null, 'outside', null, null, true],
    ['bujet maksimal 900 ribu', null, null, 900_000, 'lte', false],
  ];

  for (const [text, ac, bathroom, priceLimit, operator, availableOnly] of cases) {
    const parsed = parseCatalogSearch(text);
    assert.equal(parsed.status, 'parsed', `Gagal mem-parse: "${text}"`);
    assert.equal(parsed.ac, ac, `AC tidak cocok untuk: "${text}"`);
    assert.equal(parsed.bathroom, bathroom, `Kamar mandi tidak cocok untuk: "${text}"`);
    assert.equal(parsed.price_limit, priceLimit, `Batas harga tidak cocok untuk: "${text}"`);
    assert.equal(parsed.operator, operator, `Operator tidak cocok untuk: "${text}"`);
    assert.equal(parsed.available_only, availableOnly, `Ketersediaan tidak cocok untuk: "${text}"`);
    assert.equal(isValidCatalogCriteria(parsed), true);
  }
});

test('parseCatalogSearch tidak pernah menebak atau melonggarkan kalimat ambigu/di luar topik', () => {
  const rejected = [
    ['AC dan non AC', 'ambiguous'],
    ['tanpa KMD', 'ambiguous'],
    ['AC maksimal', 'ambiguous'],
    ['AC minimal 1 jt', 'ambiguous'],
    ['kamar mandi luar atau dalam', 'ambiguous'],
    ['KMD dan kamar mandi luar', 'ambiguous'],
    ['AC 1 juta 950 rb', 'ambiguous'],
    ['di bawah 1.0.1 jt', 'ambiguous'],
    ['kamar AC 0k', 'ambiguous'],
    ['kamar Rp100.000.000', 'ambiguous'],
    ['AC sekitar 700k', 'ambiguous'],
    ['tidak tersedia', 'ambiguous'],
    ['kamar harga 2', 'ambiguous'],
    ['kamar < 1 juta', 'ambiguous'],
    ['kamar 700k - 900k', 'ambiguous'],
    ['maksimal kamar 1 juta', 'ambiguous'],
    ['kamar', 'ambiguous'],
    ['kamar toilet dalam pakai kipas', 'out_of_scope'],
    ['listrik kamar AC', 'out_of_scope'],
    ['cuaca besok', 'out_of_scope'],
    ['hotel AC', 'out_of_scope'],
    ['kamar rumah depan AC', 'out_of_scope'],
    ['kamar yang terisi', 'out_of_scope'],
    ['wifi kencang', 'out_of_scope'],
    ['cari', 'out_of_scope'],
  ];

  for (const [text, expectedStatus] of rejected) {
    const result = parseCatalogSearch(text);
    assert.equal(result.status, expectedStatus, `Status salah untuk: "${text}"`);
    assert.equal(result.ac, null);
    assert.equal(result.bathroom, null);
    assert.equal(result.price_limit, null);
    assert.equal(result.operator, null);
    assert.equal(result.available_only, false);
    assert.equal(isValidCatalogCriteria(result), true);
    assert.equal(criteriaToCatalogFilters(result), null);
  }
});

test('containsPrivateContact dan validateCatalogQuery menolak kontak pribadi, teks kosong, dan >200 karakter', () => {
  assert.equal(containsPrivateContact('hubungi budi@example.com'), true);
  assert.equal(containsPrivateContact('wa saya 0812-3456-7890'), true);
  assert.equal(containsPrivateContact('+62 812 3456 7890'), true);
  assert.equal(containsPrivateContact('kamar AC maks Rp1.000.000'), false);
  assert.equal(containsPrivateContact('kamar Rp99.999.999'), false);

  assert.deepEqual(validateCatalogQuery('   '), { ok: false, error: INVALID_QUERY });
  assert.deepEqual(validateCatalogQuery('a'.repeat(MAX_QUERY_CHARS + 1)), {
    ok: false,
    error: INVALID_QUERY,
  });
  assert.deepEqual(validateCatalogQuery('kamar AC hubungi 08123456789'), {
    ok: false,
    error: INVALID_QUERY,
  });
  assert.deepEqual(validateCatalogQuery('kamar AC test@mail.com'), {
    ok: false,
    error: INVALID_QUERY,
  });

  const valid = validateCatalogQuery('  kamar AC di bawah 1 juta  ');
  assert.deepEqual(valid, { ok: true, query: 'kamar AC di bawah 1 juta' });
  assert.equal(validateCatalogQuery('a'.repeat(MAX_QUERY_CHARS)).ok, true);
});

test('criteriaToCatalogFilters dan sinkronisasi URL terstruktur tidak pernah memuat teks bebas', () => {
  const parsed = parseCatalogSearch('kamar toilet dalam di bawah 1 juta');
  const filters = criteriaToCatalogFilters(parsed);
  assert.deepEqual(filters, {
    ac: '',
    house: '',
    bathroom: 'inside',
    max_price: '1000000',
    price_operator: 'lt',
    onlyAvailable: false,
  });

  const existing = new URLSearchParams('dari=poster&acak=tidak_valid');
  const params = buildCatalogFilterSearchParams(filters, existing);
  assert.equal(params.toString(), 'dari=poster&kmd=1&harga=1000000&batas=lt');

  const reparsed = parseCatalogFilterParams(params);
  assert.deepEqual(reparsed, filters);
  assert.equal(hasActiveCatalogFilter(reparsed), true);
  assert.deepEqual(buildActiveFilterChips(reparsed), [
    { key: 'bathroom', label: 'Kamar mandi dalam' },
    { key: 'max_price', label: 'Di bawah Rp1.000.000/bulan' },
  ]);
});

test('parseCatalogFilterParams mengabaikan parameter rusak atau tidak lengkap', () => {
  const invalid = new URLSearchParams('ac=mungkin&rumah=samping&kmd=9&harga=0&batas=lt');
  const parsed = parseCatalogFilterParams(invalid);
  assert.equal(hasActiveCatalogFilter(parsed), false);
  assert.equal(parsed.max_price, '');

  const missingOp = new URLSearchParams('harga=900000');
  assert.equal(parseCatalogFilterParams(missingOp).max_price, '');

  const badOp = new URLSearchParams('harga=900000&batas=gt');
  assert.equal(parseCatalogFilterParams(badOp).max_price, '');
});
