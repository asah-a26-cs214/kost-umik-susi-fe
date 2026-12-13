import { useState } from 'react';
import { MapPin, ExternalLink } from 'lucide-react';
import propertyDummy from '../data/property.dummy.json';

function hasValidCoords(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

export default function LocationSection({ property = propertyDummy }) {
  const [showMap, setShowMap] = useState(false);
  const { address, latitude, longitude, maps_url: mapsUrl } = property || {};
  const hasCoords = hasValidCoords(latitude, longitude);
  const query = `${latitude},${longitude}`;
  const linkUrl =
    mapsUrl ||
    (hasCoords ? `https://www.google.com/maps/search/?api=1&query=${query}` : null);

  return (
    <section
      id="lokasi"
      aria-labelledby="lokasi-heading"
      className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 shadow-[var(--shadow-card)] h-full flex flex-col"
    >
      <div className="flex items-center gap-2.5 mb-3">
        <span className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
          <MapPin className="w-4 h-4" aria-hidden="true" />
        </span>
        <h2 id="lokasi-heading" className="text-lg font-extrabold text-[#0F1E4B]">
          Lokasi
        </h2>
      </div>

      <p className="flex items-start gap-2 text-sm text-[#334155] leading-relaxed">
        <MapPin className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
        <span>{address || 'Alamat belum tersedia'}</span>
      </p>

      <div className="mt-4 flex-1">
        {hasCoords ? (
          showMap ? (
            <iframe
              title="Peta lokasi Kost Umik Susi"
              src={`https://maps.google.com/maps?q=${query}&z=17&output=embed`}
              width={600}
              height={360}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full aspect-[16/10] rounded-xl border border-[#E2E8F0] bg-[#EEF2F7]"
            />
          ) : (
            <div className="map-preview-pattern w-full aspect-[16/10] rounded-xl border border-[#E2E8F0] flex flex-col items-center justify-center p-4 text-center">
              <span className="w-10 h-10 rounded-full bg-white text-[#0F1E4B] border border-[#E2E8F0] flex items-center justify-center mb-2.5 shadow-xs">
                <MapPin className="w-5 h-5 text-[#2563EB]" aria-hidden="true" />
              </span>
              <button
                type="button"
                onClick={() => setShowMap(true)}
                className="min-h-11 px-5 py-2.5 rounded-xl bg-white hover:bg-[#F8FAFC] active:bg-[#EEF4FF] text-[#0F1E4B] text-sm font-bold border border-[#CBD5E1] shadow-xs transition-colors"
              >
                Tampilkan peta
              </button>
              <p className="mt-2 text-xs text-[#475569]">
                Peta dimuat dari Google Maps saat tombol ditekan.
              </p>
            </div>
          )
        ) : (
          <p className="p-3.5 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] text-xs text-[#92400E]">
            Titik peta belum dikonfirmasi pengelola.
          </p>
        )}
      </div>

      {linkUrl && (
        <div className="mt-4">
          <a
            href={linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 min-h-11 w-full sm:w-auto px-4 py-2.5 rounded-xl bg-white hover:bg-[#EEF4FF] active:bg-[#DCE7FF] text-[#0F1E4B] hover:text-[#1D4ED8] border border-[#CBD5E1] hover:border-[#93C5FD] text-sm font-semibold transition-colors"
          >
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
            <span>Buka di Google Maps</span>
          </a>
        </div>
      )}
    </section>
  );
}
