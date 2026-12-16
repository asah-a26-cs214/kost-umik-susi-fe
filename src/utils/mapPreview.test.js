import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MAP_PREVIEW_FAILED_TEXT,
  MAP_PREVIEW_HEIGHT,
  MAP_PREVIEW_WIDTH,
  MAP_REFERRER_POLICY,
  MAP_SOURCE_TEXT_GOOGLE,
  OPEN_IN_MAPS_LABEL,
  OSM_COPYRIGHT_URL,
  SHOW_MAP_LABEL,
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsLinkUrl,
  hasValidCoords,
  shouldShowOsmAttribution,
} from './mapPreview.js';

const here = dirname(fileURLToPath(import.meta.url));
const componentsDir = resolve(here, '../components');

describe('mapPreview utilities', () => {
  it('validates latitude and longitude bounds', () => {
    assert.equal(hasValidCoords(-7.3282045, 112.7872287), true);
    assert.equal(hasValidCoords('-7.3282045', '112.7872287'), true);
    assert.equal(hasValidCoords(0, 0), true);
    assert.equal(hasValidCoords(null, 112.78), false);
    assert.equal(hasValidCoords(-7.32, undefined), false);
    assert.equal(hasValidCoords('', '112.78'), false);
    assert.equal(hasValidCoords(91, 112.78), false);
    assert.equal(hasValidCoords(-7.32, 181), false);
    assert.equal(hasValidCoords(Number.NaN, 112.78), false);
  });

  it('builds opt-in Google Maps embed URL without API key', () => {
    const url = buildGoogleMapsEmbedUrl(-7.3282045, 112.7872287);
    assert.equal(url, 'https://maps.google.com/maps?q=-7.3282045,112.7872287&z=17&output=embed');
    assert.equal(buildGoogleMapsEmbedUrl(null, null), null);
  });

  it('prefers maps_url and falls back to coordinate search link', () => {
    assert.equal(
      buildGoogleMapsLinkUrl({
        mapsUrl: ' https://maps.app.goo.gl/contoh ',
        latitude: -7.3282045,
        longitude: 112.7872287,
      }),
      'https://maps.app.goo.gl/contoh',
    );
    assert.equal(
      buildGoogleMapsLinkUrl({
        mapsUrl: '',
        latitude: -7.3282045,
        longitude: 112.7872287,
      }),
      'https://www.google.com/maps/search/?api=1&query=-7.3282045,112.7872287',
    );
    assert.equal(buildGoogleMapsLinkUrl({}), null);
  });

  it('shows OpenStreetMap attribution only while the static OSM preview image is visible', () => {
    assert.equal(shouldShowOsmAttribution({ hasCoords: true, showMap: false, imageFailed: false }), true);
    assert.equal(shouldShowOsmAttribution({ hasCoords: true, showMap: true, imageFailed: false }), false);
    assert.equal(shouldShowOsmAttribution({ hasCoords: true, showMap: false, imageFailed: true }), false);
    assert.equal(shouldShowOsmAttribution({ hasCoords: false, showMap: false, imageFailed: false }), false);
  });

  it('exports expected Indonesian labels and metadata', () => {
    assert.equal(SHOW_MAP_LABEL, 'Tampilkan peta');
    assert.equal(OPEN_IN_MAPS_LABEL, 'Buka di Google Maps');
    assert.equal(MAP_SOURCE_TEXT_GOOGLE, 'Peta dimuat dari Google Maps.');
    assert.equal(MAP_PREVIEW_FAILED_TEXT, 'Pratinjau peta belum bisa dimuat.');
    assert.equal(MAP_REFERRER_POLICY, 'strict-origin-when-cross-origin');
    assert.equal(OSM_COPYRIGHT_URL, 'https://www.openstreetmap.org/copyright');
    assert.equal(MAP_PREVIEW_WIDTH, 800);
    assert.equal(MAP_PREVIEW_HEIGHT, 450);
  });
});

describe('LocationSection static preview guards', () => {
  it('bundles a valid local map-preview-osm.webp asset', () => {
    const webp = readFileSync(resolve(componentsDir, 'map-preview-osm.webp'));
    assert.ok(webp.length > 1000, 'map-preview-osm.webp should not be empty');
    assert.equal(webp.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(webp.subarray(8, 12).toString('ascii'), 'WEBP');
  });

  it('renders local preview first, keeps address outside preview/iframe, and loads Google Maps only on click', () => {
    const source = readFileSync(resolve(componentsDir, 'LocationSection.jsx'), 'utf8');
    assert.match(source, /import\s+mapPreviewImage\s+from\s+['"]\.\/map-preview-osm\.webp['"]/);
    assert.match(source, /data-testid="site-address"/);
    assert.match(source, /data-testid="map-placeholder"/);
    assert.match(source, /data-testid="map-preview-failed"/);
    assert.match(source, /data-testid="map-attribution"/);
    assert.match(source, /onError=\{.*setImageFailed\(true\)/);
    assert.match(source, /loading="lazy"/);
    assert.match(source, /referrerPolicy=\{MAP_REFERRER_POLICY\}/);
    assert.doesNotMatch(source, /tile\.openstreetmap\.org|maps\.googleapis\.com|embed\/v1|API_KEY/i);
  });
});
