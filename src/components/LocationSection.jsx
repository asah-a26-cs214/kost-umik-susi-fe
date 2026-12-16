import { useEffect, useRef, useState } from 'react';
import propertyDummy from '../data/property.dummy.json';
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
} from '../utils/mapPreview';
import mapPreviewImage from './map-preview-osm.webp';
import { MapPinIcon } from './ui/Icons';
import PanelTitle from './ui/PanelTitle';
import { buttonClass } from './ui/buttonClass';

const MAP_BOX_CLASS = 'h-[240px] w-full md:h-auto md:aspect-[16/10] md:min-h-[240px]';
const WIDE_MAP_BOX_CLASS = `${MAP_BOX_CLASS} lg:aspect-[16/7]`;

export default function LocationSection({
  property = propertyDummy,
  wideMap = false,
  className = '',
}) {
  const [showMap, setShowMap] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const imgRef = useRef(null);

  const { name, address, latitude, longitude, maps_url: mapsUrl } = property || {};
  const hasCoords = hasValidCoords(latitude, longitude);
  const embedUrl = buildGoogleMapsEmbedUrl(latitude, longitude);
  const linkUrl = buildGoogleMapsLinkUrl({ mapsUrl, latitude, longitude });
  const mapTitle = `Peta lokasi ${name || 'Kost Umik Susi'}`;
  const boxClass = wideMap ? WIDE_MAP_BOX_CLASS : MAP_BOX_CLASS;
  const showOsmAttribution = shouldShowOsmAttribution({
    hasCoords,
    showMap,
    imageFailed,
  });

  // Putar ulang src jika gagal memuat terjadi sebelum handler onError terpasang.
  useEffect(() => {
    const node = imgRef.current;
    if (node && node.complete && node.naturalWidth === 0) {
      node.src = mapPreviewImage;
    }
  }, []);

  return (
    <section
      id="lokasi"
      data-motion-section=""
      data-testid="site-location"
      aria-labelledby="lokasi-heading"
      className={`scroll-mt-20 flex h-full flex-col space-y-4 rounded-[20px] border border-card-line bg-surface p-5 shadow-card lg:p-6 ${className}`}
    >
      <PanelTitle id="lokasi-heading" icon={<MapPinIcon className="h-5 w-5" />}>
        Lokasi
      </PanelTitle>

      {/* Alamat teks selalu tampil di luar gambar/iframe agar tidak hilang walau peta gagal dimuat. */}
      <p className="flex max-w-[70ch] items-start gap-2 text-[14px] leading-6 text-ink-2">
        <MapPinIcon className="mt-1 h-4 w-4 shrink-0 text-primary" />
        <span data-testid="site-address">{address || 'Alamat belum tersedia'}</span>
      </p>

      <div className="flex-1">
        {hasCoords && embedUrl ? (
          <div>
            {showMap ? (
              <iframe
                title={mapTitle}
                src={embedUrl}
                loading="lazy"
                referrerPolicy={MAP_REFERRER_POLICY}
                className={`block ${boxClass} rounded-xl border border-card-line bg-photo`}
              />
            ) : (
              <button
                type="button"
                data-testid="map-placeholder"
                onClick={() => setShowMap(true)}
                className={`group relative block ${boxClass} cursor-pointer overflow-hidden rounded-xl border border-card-line bg-photo text-center transition-colors hover:border-primary`}
              >
                {imageFailed ? (
                  <span
                    data-testid="map-preview-failed"
                    className="map-preview-pattern flex h-full w-full flex-col items-center justify-center gap-2.5 p-4 text-photo-ink"
                  >
                    <MapPinIcon className="h-7 w-7 shrink-0 text-primary" />
                    <span className="inline-flex min-h-11 items-center rounded-xl border border-control-line bg-surface px-4 text-[14px] leading-5 font-semibold text-ink shadow-card transition-colors group-hover:border-primary group-hover:text-primary-strong">
                      {SHOW_MAP_LABEL}
                    </span>
                    <span className="text-[13px] font-medium">{MAP_PREVIEW_FAILED_TEXT}</span>
                  </span>
                ) : (
                  <>
                    <img
                      ref={imgRef}
                      src={mapPreviewImage}
                      alt=""
                      width={MAP_PREVIEW_WIDTH}
                      height={MAP_PREVIEW_HEIGHT}
                      loading="lazy"
                      decoding="async"
                      onError={() => setImageFailed(true)}
                      className="h-full w-full object-cover object-center"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-surface ring-2 ring-surface shadow-front"
                    >
                      <MapPinIcon className="h-5 w-5 shrink-0" />
                    </span>
                    <span className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3">
                      <span className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-control-line bg-surface/95 px-4 text-[14px] leading-5 font-semibold text-ink shadow-card transition-colors group-hover:border-primary group-hover:text-primary-strong">
                        {SHOW_MAP_LABEL}
                      </span>
                    </span>
                  </>
                )}
              </button>
            )}

            {(linkUrl || !showMap || showOsmAttribution) && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                {linkUrl && (
                  <a
                    href={linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="open-in-maps"
                    className={`${buttonClass({ variant: 'outline', size: 'md' })} w-full sm:w-auto`}
                  >
                    <MapPinIcon className="h-4 w-4 shrink-0" />
                    <span>{OPEN_IN_MAPS_LABEL}</span>
                  </a>
                )}

                {(!showMap || showOsmAttribution) && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0 text-[12px] text-ink-3">
                    {!showMap && <p data-testid="map-source-note">{MAP_SOURCE_TEXT_GOOGLE}</p>}
                    {showOsmAttribution && (
                      <p data-testid="map-attribution">
                        ©{' '}
                        <a
                          href={OSM_COPYRIGHT_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-11 items-center underline hover:text-ink"
                        >
                          kontributor OpenStreetMap
                        </a>
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="rounded-xl border border-dashed border-unconfirmed-line bg-unconfirmed-bg p-3.5 text-[13px] leading-5 text-unconfirmed-ink">
              Titik peta belum dikonfirmasi pengelola.
            </p>
            {linkUrl && (
              <div>
                <a
                  href={linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="open-in-maps"
                  className={`${buttonClass({ variant: 'outline', size: 'md' })} w-full sm:w-auto`}
                >
                  <MapPinIcon className="h-4 w-4 shrink-0" />
                  <span>{OPEN_IN_MAPS_LABEL}</span>
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
