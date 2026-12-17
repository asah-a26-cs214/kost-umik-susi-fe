import { Link } from 'react-router-dom';
import { LoadingIcon } from '../ui/Icons';
import { fieldHintClass } from '../ui/buttonClass';
import { findAcFacilityId } from '../../utils/roomAcHelper';

export default function RoomFacilityFields({
  labelledBy,
  facilities = [],
  selectedIds = [],
  loading = false,
  error = '',
  disabled = false,
  onToggle,
}) {
  // AC dikontrol lewat pilihan Pendingin di kartu Data kamar agar sinkron dengan has_ac.
  const acFacilityId = findAcFacilityId(facilities);
  const nonAcFacilities = facilities.filter((item) => Number(item.id) !== acFacilityId);

  return (
    <fieldset className="space-y-3" disabled={disabled} aria-labelledby={labelledBy}>
      {labelledBy ? null : <legend className="sr-only">Fasilitas kamar</legend>}

      {loading ? (
        <p className="inline-flex items-center gap-2 text-sm text-ink-2">
          <LoadingIcon className="h-4 w-4 animate-spin text-primary" />
          <span>Memuat daftar fasilitas…</span>
        </p>
      ) : error ? (
        <p role="alert" className="rounded-xl bg-unconfirmed-bg p-3 text-sm text-unconfirmed-ink">
          Gagal memuat daftar fasilitas ({error}). Data kamar tetap bisa disimpan.
        </p>
      ) : nonAcFacilities.length === 0 ? (
        <p className="text-sm text-ink-2">Belum ada daftar fasilitas kamar tersedia.</p>
      ) : (
        <div role="group" aria-label="Fasilitas kamar" className="grid grid-cols-1 gap-x-4 min-[340px]:grid-cols-2">
          {nonAcFacilities.map((facility) => {
            const checked = selectedIds.includes(Number(facility.id));
            return (
              <label
                key={facility.id}
                className="flex min-h-11 cursor-pointer items-center gap-3 text-[14px] leading-5 text-ink accent-primary"
              >
                <input
                  type="checkbox"
                  name="facilities"
                  value={facility.id}
                  checked={checked}
                  onChange={() => onToggle(facility.id)}
                  className="size-5 shrink-0"
                />
                <span className="break-words">{facility.name}</span>
              </label>
            );
          })}
        </div>
      )}

      <p className={fieldHintClass}>
        AC diatur lewat pilihan Pendingin di atas. Fasilitas bersama (dapur bersama, listrik,
        parkir motor, WiFi) diatur satu kali di{' '}
        <Link to="/admin/properti" className="font-semibold text-primary-strong underline underline-offset-2">
          Profil kost
        </Link>
        .
      </p>
    </fieldset>
  );
}
