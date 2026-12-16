import { useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon, ImageIcon } from './ui/Icons';

export default function RoomGallery({ photos = [], fallbackCover = '', roomCode }) {
  const photoList =
    photos.length > 0
      ? [...photos]
          .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
          .map((p) => p.url)
      : fallbackCover
        ? [fallbackCover]
        : [];

  const [activeIndex, setActiveIndex] = useState(0);
  const [failedIndexes, setFailedIndexes] = useState({});

  const hasPhotos = photoList.length > 0;
  const currentUrl = photoList[activeIndex];
  const isCurrentFailed = failedIndexes[activeIndex];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? photoList.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === photoList.length - 1 ? 0 : prev + 1));
  };

  const markFailed = (idx) => {
    setFailedIndexes((prev) => ({ ...prev, [idx]: true }));
  };

  return (
    <div className="space-y-3">
      <div className="relative h-[320px] w-full overflow-hidden bg-photo md:h-auto md:aspect-[16/10] lg:aspect-[4/3] lg:rounded-3xl">
        {hasPhotos && !isCurrentFailed ? (
          <img
            src={currentUrl}
            alt={`Foto ${activeIndex + 1} Kamar ${roomCode}`}
            decoding="async"
            fetchPriority="high"
            onError={() => markFailed(activeIndex)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-photo p-4 text-photo-ink">
            <ImageIcon className="h-10 w-10" />
            <span className="text-[13px] leading-5 font-medium">Foto kamar belum tersedia</span>
          </div>
        )}

        {photoList.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Foto sebelumnya"
              className="absolute top-1/2 left-3 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-surface text-ink shadow-card transition-colors hover:bg-primary-soft lg:flex"
            >
              <ChevronLeftIcon className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Foto berikutnya"
              className="absolute top-1/2 right-3 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-surface text-ink shadow-card transition-colors hover:bg-primary-soft lg:flex"
            >
              <ChevronRightIcon className="h-5 w-5" />
            </button>

            <span
              data-testid="gallery-counter"
              className="absolute right-4 bottom-10 z-10 rounded-full bg-surface px-2.5 py-1 text-[12px] leading-4 font-semibold text-ink shadow-card lg:bottom-4"
            >
              {activeIndex + 1} / {photoList.length}
            </span>

            <div
              role="group"
              aria-label="Pilih foto kamar"
              className="absolute bottom-10 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full bg-navy/65 px-2 py-1 lg:hidden"
            >
              {photoList.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Lihat foto ${idx + 1}`}
                  aria-current={idx === activeIndex ? 'true' : undefined}
                  className="photo-dot flex h-8 w-6 items-center justify-center"
                >
                  <span
                    className={`block h-2 w-2 rounded-full ${
                      idx === activeIndex ? 'bg-surface' : 'bg-surface/50'
                    }`}
                  />
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {photoList.length > 1 && (
        <div className="hidden gap-2.5 overflow-x-auto pb-1 lg:flex">
          {photoList.map((url, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Tampilkan foto ${idx + 1}`}
              aria-current={idx === activeIndex ? 'true' : undefined}
              className={`relative h-18 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-colors ${
                idx === activeIndex
                  ? 'border-primary'
                  : 'border-transparent opacity-75 hover:opacity-100'
              }`}
            >
              {!failedIndexes[idx] ? (
                <img
                  src={url}
                  alt={`Thumbnail ${idx + 1}`}
                  loading="lazy"
                  decoding="async"
                  onError={() => markFailed(idx)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-photo text-photo-ink">
                  <ImageIcon className="h-4 w-4" />
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
