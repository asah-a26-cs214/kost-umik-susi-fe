import { CheckIcon, InfoIcon } from '../ui/Icons';
import { COMPLETENESS_REASON_META, getRoomCompleteness } from '../../utils/adminRooms';

function scrollToTarget(targetId) {
  if (!targetId) return;
  const el = document.getElementById(targetId);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (typeof el.focus === 'function' && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) {
    el.focus();
  }
}

export default function RoomCompletenessCard({ room }) {
  const completeness = getRoomCompleteness(room);

  if (completeness.skipped) {
    return (
      <p className="text-sm text-ink-2">
        {room.is_active === false
          ? 'Kelengkapan data hanya dipantau untuk kamar yang aktif.'
          : 'Kamar simulasi tidak masuk daftar kelengkapan data.'}
      </p>
    );
  }

  if (completeness.complete) {
    return (
      <div
        data-testid="room-completeness-ok"
        className="flex items-start gap-2.5 rounded-xl bg-available-bg p-3 text-sm text-available-ink"
      >
        <CheckIcon className="mt-0.5 h-4 w-4 shrink-0" />
        <p className="font-medium">
          Data kamar sudah lengkap (memiliki foto, ukuran, fasilitas kamar, dan diperbarui dalam 30
          hari terakhir).
        </p>
      </div>
    );
  }

  return (
    <div data-testid="room-completeness-missing" className="space-y-3">
      <div className="flex items-start gap-2 rounded-xl border border-unconfirmed-line bg-unconfirmed-bg p-3 text-sm text-unconfirmed-ink">
        <InfoIcon className="mt-0.5 h-4 w-4 shrink-0" />
        <p className="font-medium">
          Masih ada {completeness.reasons.length} bagian yang perlu dilengkapi agar info katalog
          lebih jelas.
        </p>
      </div>
      <ul className="space-y-2">
        {completeness.reasons.map((reason) => {
          const meta = COMPLETENESS_REASON_META[reason] || {
            label: reason,
            targetId: '',
            actionLabel: 'Lengkapi',
          };
          return (
            <li
              key={reason}
              className="flex items-center justify-between gap-2 rounded-xl border border-card-line bg-page px-3 py-2 text-sm"
            >
              <span className="text-ink">{meta.label}</span>
              {meta.targetId && (
                <button
                  type="button"
                  onClick={() => scrollToTarget(meta.targetId)}
                  className="inline-flex min-h-9 shrink-0 items-center text-[13px] font-semibold text-primary underline underline-offset-4 hover:text-primary-strong"
                >
                  {meta.actionLabel}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
