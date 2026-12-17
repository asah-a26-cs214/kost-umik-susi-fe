import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getFacilityName } from '../utils/normalizeRoom';
import { filterRoomOnlyFacilities } from '../utils/sharedFacilities';
import {
  formatLongWibDateTime,
  formatRupiahCompact,
  formatShortStatusDate,
  houseLabel,
  normalizeStatus,
} from '../utils/roomStatus';
import { availableFromShortText, effectiveAvailableFrom } from '../utils/availableFrom';
import { ImageIcon } from './ui/Icons';
import StatusPill from './ui/StatusPill';
import { buttonClass } from './ui/buttonClass';

const CHIP_CLASS =
  'inline-flex items-center rounded-full bg-primary-soft px-2.5 py-1 text-[12px] leading-4 font-medium text-primary-strong';

export default function RoomCard({ room, priority = false }) {
  const [imgError, setImgError] = useState(false);
  const status = normalizeStatus(room.status);

  const coverPhoto =
    room.cover_photo ||
    room.photos?.find((p) => p.is_cover)?.url ||
    room.photos?.[0]?.url ||
    '';

  const statusDate = formatShortStatusDate(room.status, room.updated_at);
  const fullDate = formatLongWibDateTime(room.updated_at);
  const effectiveAvail = effectiveAvailableFrom(room.available_from, status);
  const availShortText = effectiveAvail ? availableFromShortText(effectiveAvail) : null;

  const facilityLabels = filterRoomOnlyFacilities(room.facilities ?? [])
    .map((item) => getFacilityName(item))
    .filter((label) => Boolean(label) && label.toLowerCase() !== 'ac');

  const facilitySummary =
    facilityLabels.length === 0
      ? null
      : facilityLabels.length <= 3
        ? facilityLabels.join(', ')
        : `${facilityLabels.slice(0, 3).join(', ')} dan ${facilityLabels.length - 3} lainnya`;

  const hasPrice = Number.isFinite(Number(room.price_monthly)) && Number(room.price_monthly) > 0;

  return (
    <div className="room-entry" data-motion-section="">
      <Link
        to={`/kamar/${encodeURIComponent(room.code)}`}
        data-testid="room-card"
        data-code={room.code}
        data-status={status}
        className="room-card group flex w-full flex-col gap-3 rounded-[20px] border border-card-line bg-surface p-3 text-ink shadow-card transition-colors hover:border-primary active:border-primary lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-5 xl:grid-cols-[340px_minmax(0,1fr)]"
      >
        <div className="relative overflow-hidden rounded-2xl bg-photo lg:self-start">
          {coverPhoto && !imgError ? (
            <img
              src={coverPhoto}
              alt={`Foto Kamar ${room.code} ${room.room_type || ''}`.trim()}
              width={640}
              height={480}
              sizes="(min-width: 1280px) 340px, (min-width: 1024px) 260px, (min-width: 768px) 45vw, 100vw"
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              fetchPriority={priority ? 'high' : 'auto'}
              onError={() => setImgError(true)}
              className="h-[180px] w-full rounded-2xl object-cover lg:h-[260px] lg:w-[260px] xl:w-[340px]"
            />
          ) : (
            <div className="flex h-[180px] w-full flex-col items-center justify-center gap-1.5 rounded-2xl bg-photo p-4 text-photo-ink lg:h-[260px] lg:w-[260px] xl:w-[340px]">
              <ImageIcon className="h-7 w-7" />
              <span className="text-[12px] leading-4 font-medium">Foto belum tersedia</span>
            </div>
          )}

          <span className="absolute top-3 left-3">
            <StatusPill status={room.status} />
          </span>

          <span
            data-testid="card-code"
            className="absolute top-3 right-3 max-w-[50%] truncate rounded-lg bg-surface px-2.5 py-1 text-[13px] leading-[18px] font-semibold tracking-[0.02em] text-primary shadow-front"
            translate="no"
          >
            {room.code}
          </span>
        </div>

        <div className="flex min-w-0 flex-col gap-2 px-1 pb-1 lg:py-1">
          <h3 className="text-[18px] leading-[26px] font-semibold text-ink group-hover:underline">
            Kamar <span translate="no">{room.code}</span>
          </h3>

          <p data-testid="card-type" className="text-[13px] leading-5 break-words text-ink-3">
            {room.room_type}
          </p>

          <p data-testid="card-facts" className="text-[13px] leading-5 text-ink-3">
            {houseLabel(room.house)}
            {statusDate && room.updated_at && (
              <>
                {', '}
                <time
                  data-testid="status-date"
                  dateTime={room.updated_at}
                  title={fullDate || undefined}
                >
                  {statusDate}
                </time>
              </>
            )}
          </p>

          {availShortText && (
            <p data-testid="card-available-from" className="text-[13px] leading-5 font-semibold text-ink">
              {availShortText}
            </p>
          )}

          <ul data-testid="card-chips" aria-label="Ringkasan kamar" className="flex flex-wrap gap-1.5">
            {room.size_m2 ? (
              <li data-testid="card-area" className={CHIP_CLASS}>
                {room.size_m2} m²
              </li>
            ) : null}
            <li data-testid="card-ac" className={CHIP_CLASS}>
              {room.has_ac ? 'Ada AC' : 'Tanpa AC'}
            </li>
            {facilitySummary && (
              <li data-testid="card-facilities" className={CHIP_CLASS}>
                {facilitySummary}
              </li>
            )}
          </ul>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-1">
            <p data-testid="card-price">
              {hasPrice ? (
                <>
                  <span className="text-[20px] leading-7 font-bold tracking-[-0.2px] text-primary tabular-nums">
                    {formatRupiahCompact(room.price_monthly)}
                  </span>{' '}
                  <span className="text-[13px] whitespace-nowrap text-ink-3">per bulan</span>
                </>
              ) : (
                <span className="text-[15px] font-semibold text-ink-2">Harga belum dicatat</span>
              )}
            </p>
            <span
              data-testid="card-go"
              className={`room-action ${buttonClass({ variant: 'soft', size: 'md' })}`}
            >
              Lihat kamar
            </span>
          </div>
        </div>
      </Link>
    </div>
  );
}
