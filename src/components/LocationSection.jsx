import { useState } from 'react';
import propertyDummy from '../data/property.dummy.json';
import { MapPinIcon } from './ui/Icons';
import PanelTitle from './ui/PanelTitle';
import { buttonClass } from './ui/buttonClass';

function hasValidCoords(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

export default function LocationSection({
  property = propertyDummy,
  wideMap = false,
  className = '',
}) {
  const [showMap, setShowMap] = useState(false);
  const { address, latitude, longitude, maps_url: mapsUrl } = property || {};
  const hasCoords = hasValidCoords(latitude, longitude);
  const query = `${latitude},${longitude}`;
  const linkUrl =
    mapsUrl ||
    (hasCoords ? `https://www.google.com/maps/search/?api=1&query=${query}` : null);

  const mapRatioClass = wideMap ? 'min-h-[240px] aspect-[16/10] lg:aspect-[16/7]' : 'min-h-[240px] aspect-[16/10]';

  return (
    <section
      id="lokasi"
      data-motion-section=""
      aria-labelledby="lokasi-heading"
      className={`scroll-mt-20 flex h-full flex-col space-y-4 rounded-[20px] border border-card-line bg-surface p-5 shadow-card lg:p-6 ${className}`}
    >
      <PanelTitle id="lokasi-heading" icon={<MapPinIcon className="h-5 w-5" />}>
        Lokasi
      </PanelTitle>

      <p className="flex max-w-[70ch] items-start gap-2 text-[14px] leading-6 text-ink-2">
        <MapPinIcon className="mt-1 h-4 w-4 shrink-0 text-primary" />
        <span>{address || 'Alamat belum tersedia'}</span>
      </p>

      <div className="flex-1">
        {hasCoords ? (
          showMap ? (
            <iframe
              title="Peta lokasi Kost Umik Susi"
              src={`https://maps.google.com/maps?q=${query}&z=17&output=embed`}
              width={600}
              height={360}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className={`w-full rounded-2xl border border-card-line bg-photo ${mapRatioClass}`}
            />
          ) : (
            <div
              className={`map-preview-pattern flex w-full flex-col items-center justify-center rounded-2xl border border-card-line p-4 text-center ${mapRatioClass}`}
            >
              <span
                aria-hidden="true"
                className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-surface text-primary shadow-card"
              >
                <MapPinIcon className="h-5 w-5" />
              </span>
              <button
                type="button"
                onClick={() => setShowMap(true)}
                className={`${buttonClass({ variant: 'outline', size: 'md' })} shadow-card`}
              >
                Tampilkan peta
              </button>
              <p className="mt-2 max-w-[40ch] text-[12px] leading-4 font-medium text-photo-ink">
                Peta dimuat dari Google Maps saat tombol ditekan.
              </p>
            </div>
          )
        ) : (
          <p className="rounded-xl border border-dashed border-unconfirmed-line bg-unconfirmed-bg p-3.5 text-[13px] leading-5 text-unconfirmed-ink">
            Titik peta belum dikonfirmasi pengelola.
          </p>
        )}
      </div>

      {linkUrl && (
        <div>
          <a
            href={linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${buttonClass({ variant: 'outline', size: 'md' })} w-full sm:w-auto`}
          >
            <MapPinIcon className="h-4 w-4 shrink-0" />
            <span>Buka di Google Maps</span>
          </a>
        </div>
      )}
    </section>
  );
}
