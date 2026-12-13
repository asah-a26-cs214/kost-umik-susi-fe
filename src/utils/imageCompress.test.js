import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCompressedFileName,
  calculateScaledDimensions,
  compressImageFile,
  formatCompressionSavings,
} from './imageCompress.js';

test('calculateScaledDimensions downscales oversized images proportionally', () => {
  assert.deepEqual(calculateScaledDimensions(4000, 3000, 1600), {
    width: 1600,
    height: 1200,
    resized: true,
  });
  assert.deepEqual(calculateScaledDimensions(1200, 900, 1600), {
    width: 1200,
    height: 900,
    resized: false,
  });
});

test('buildCompressedFileName swaps extension to match compressed mime type', () => {
  assert.equal(buildCompressedFileName('kamar-a1.PNG', 'image/webp'), 'kamar-a1.webp');
  assert.equal(buildCompressedFileName('foto.jpg', 'image/jpeg'), 'foto.jpg');
});

test('formatCompressionSavings computes saved bytes and percentage', () => {
  assert.deepEqual(formatCompressionSavings(4_000_000, 400_000), {
    savedBytes: 3_600_000,
    savedPercent: 90,
  });
  assert.deepEqual(formatCompressionSavings(100_000, 120_000), {
    savedBytes: 0,
    savedPercent: 0,
  });
});

test('compressImageFile falls back safely in non-DOM environment', async () => {
  const mockFile = { name: 'a1.jpg', type: 'image/jpeg', size: 1024 };
  const result = await compressImageFile(mockFile);
  assert.equal(result.file, mockFile);
  assert.equal(result.compressed, false);
});
