import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Lock, HelpCircle, ImageOff, Camera } from 'lucide-react';
import { getFacilityName } from '../utils/normalizeRoom';

const STATUS_CONFIG = {
  available: {
    label: 'Tersedia',
    badgeClass: 'bg-[#ECFDF3] text-[#166534] border-[#BBF7D0]',
    Icon: Check,
  },
  occupied: {
    label: 'Terisi',
    badgeClass: 'bg-[#EEF2F7] text-[#475569] border-[#CBD5E1]',
    Icon: Lock,
  },
  unconfirmed: {
    label: 'Belum terkonfirmasi',
    badgeClass: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    Icon: HelpCircle,
  },
};

export default function RoomCard({ room, priority = false }) {
  const [imgError, setImgError] = useState(false);
  const statusInfo = STATUS_CONFIG[room.status] || STATUS_CONFIG.unconfirmed;
  const StatusIcon = statusInfo.Icon;

  const coverPhoto =
    room.cover_photo ||
    room.photos?.find((p) => p.is_cover)?.url ||
    room.photos?.[0]?.url ||
    '';

  const photoCount = Array.isArray(room.photos) ? room.photos.length : coverPhoto ? 1 : 0;

  const formattedPrice = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  })
    .format(room.price_monthly ?? 0)
    .replace(/\s+/g, '');

  const houseLabel = room.house === 'belakang' ? 'Rumah belakang' : 'Rumah depan';

  const facilityLabels = (room.facilities ?? [])
    .map((item) => getFacilityName(item))
    .filter(Boolean);

  const acTag = room.has_ac ? 'Dengan AC' : 'Tanpa AC';
  const tags = [
    acTag,
    ...facilityLabels.filter((label) => label.toLowerCase() !== 'ac'),
  ];

  return (
    <article className="group bg-white rounded-2xl border border-[#E2E8F0] p-3.5 sm:p-4 shadow-[var(--shadow-card)] hover:border-[#BFD4FE] transition-colors">
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Foto Sampul */}
        <Link
          to={`/kamar/${room.code}`}
          aria-label={`Lihat foto dan detail Kamar ${room.code}`}
          className="relative block sm:w-56 md:w-64 shrink-0 aspect-[4/3] sm:aspect-auto sm:min-h-[200px] rounded-xl bg-[#EEF2F7] overflow-hidden"
        >
          {coverPhoto && !imgError ? (
            <img
              src={coverPhoto}
              alt={`Kamar ${room.code} ${room.room_type}`}
              width={640}
              height={480}
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              fetchPriority={priority ? 'high' : 'auto'}
              onError={() => setImgError(true)}
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-[#475569] p-4">
              <ImageOff className="w-7 h-7 mb-1.5" aria-hidden="true" />
              <span className="text-xs font-medium">Foto belum tersedia</span>
            </div>
          )}

          {/* Badge Status */}
          <span
            className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border ${statusInfo.badgeClass}`}
          >
            <StatusIcon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{statusInfo.label}</span>
          </span>

          {/* Jumlah Foto */}
          {photoCount > 0 && (
            <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 bg-white/95 text-[#0F1E4B] text-[11px] font-semibold px-2 py-1 rounded-full border border-[#E2E8F0]">
              <Camera className="w-3 h-3 text-[#2563EB]" aria-hidden="true" />
              <span>{photoCount} foto</span>
            </span>
          )}
        </Link>

        {/* Detail & Aksi */}
        <div className="flex-1 min-w-0 flex flex-col">
          <div>
            <h3 className="text-lg font-extrabold text-[#0F1E4B] leading-snug">
              <Link
                to={`/kamar/${room.code}`}
                className="hover:text-[#1D4ED8] transition-colors"
              >
                Kamar {room.code}
              </Link>
            </h3>
            <p className="mt-0.5 text-sm text-[#475569]">
              {room.room_type}
              {room.size_m2 ? ` · ${room.size_m2} m²` : ''}
            </p>
            <p className="mt-1 text-xs font-medium text-[#475569]">
              {houseLabel}
            </p>

            {/* Chip Fasilitas */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {tags.slice(0, 4).map((label) => (
                <span
                  key={label}
                  className="text-xs font-medium bg-[#EEF4FF] text-[#1D4ED8] px-2.5 py-1 rounded-lg"
                >
                  {label}
                </span>
              ))}
              {tags.length > 4 && (
                <span className="text-xs font-medium text-[#475569] bg-[#F1F5F9] px-2.5 py-1 rounded-lg">
                  +{tags.length - 4} lainnya
                </span>
              )}
            </div>
          </div>

          {/* Harga & Tombol Lihat Kamar */}
          <div className="mt-4 pt-3.5 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xl font-extrabold text-[#1D4ED8] tabular-nums leading-tight">
                {formattedPrice}
                <span className="text-xs font-normal text-[#475569]"> / bulan</span>
              </p>
            </div>

            <Link
              to={`/kamar/${room.code}`}
              className="inline-flex items-center justify-center min-h-11 px-4 py-2 rounded-xl text-sm font-semibold bg-[#EEF4FF] text-[#1D4ED8] hover:bg-[#2563EB] hover:text-white active:bg-[#1D4ED8] transition-colors"
            >
              Lihat kamar
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
