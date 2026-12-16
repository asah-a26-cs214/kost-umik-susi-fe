export const SHOW_MAP_LABEL = 'Tampilkan peta';
export const OPEN_IN_MAPS_LABEL = 'Buka di Google Maps';
export const MAP_SOURCE_TEXT_GOOGLE = 'Peta dimuat dari Google Maps.';
export const MAP_PREVIEW_FAILED_TEXT = 'Pratinjau peta belum bisa dimuat.';
export const MAP_REFERRER_POLICY = 'strict-origin-when-cross-origin';
export const OSM_COPYRIGHT_URL = 'https://www.openstreetmap.org/copyright';
export const MAP_PREVIEW_WIDTH = 800;
export const MAP_PREVIEW_HEIGHT = 450;

export function toCoordNumber(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function hasValidCoords(lat, lng) {
  const latNum = toCoordNumber(lat);
  const lngNum = toCoordNumber(lng);
  return (
    latNum !== null &&
    lngNum !== null &&
    Math.abs(latNum) <= 90 &&
    Math.abs(lngNum) <= 180
  );
}

export function buildGoogleMapsEmbedUrl(lat, lng) {
  const latNum = toCoordNumber(lat);
  const lngNum = toCoordNumber(lng);
  if (!hasValidCoords(latNum, lngNum)) return null;
  return `https://maps.google.com/maps?q=${latNum},${lngNum}&z=17&output=embed`;
}

export function buildGoogleMapsLinkUrl({ mapsUrl, latitude, longitude } = {}) {
  if (typeof mapsUrl === 'string' && mapsUrl.trim()) {
    return mapsUrl.trim();
  }
  const latNum = toCoordNumber(latitude);
  const lngNum = toCoordNumber(longitude);
  if (!hasValidCoords(latNum, lngNum)) return null;
  return `https://www.google.com/maps/search/?api=1&query=${latNum},${lngNum}`;
}

export function shouldShowOsmAttribution({ hasCoords, showMap, imageFailed } = {}) {
  return Boolean(hasCoords) && !showMap && !imageFailed;
}
