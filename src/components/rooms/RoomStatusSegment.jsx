import { useRef } from 'react';
import { CheckIcon, InfoIcon, LockIcon } from '../ui/Icons';
import { SEGMENT_STATUSES, segmentKeyAction } from '../../utils/adminRooms';

const OPTIONS = {
  available: {
    label: 'Tersedia',
    Icon: CheckIcon,
    chosen: 'bg-available-bg border-[1.5px] border-available-ink text-available-ink',
  },
  occupied: {
    label: 'Terisi',
    Icon: LockIcon,
    chosen: 'bg-occupied-soft-bg border-[1.5px] border-occupied-soft-ink text-occupied-soft-ink',
  },
  unconfirmed: {
    label: 'Belum',
    name: 'Belum terkonfirmasi',
    Icon: InfoIcon,
    chosen:
      'bg-unconfirmed-bg border-[1.2px] border-dashed border-unconfirmed-line text-unconfirmed-ink',
  },
};

// flex-auto (bukan flex-1) agar opsi "Tersedia" + ikon tidak meluap di lebar 360 px.
const OPTION_BASE =
  'inline-flex min-h-11 flex-auto items-center justify-center gap-1 rounded-lg px-1.5 text-[13px] leading-[18px] font-semibold transition-colors disabled:cursor-not-allowed';

const UNCHOSEN = 'border border-transparent text-ink-2 enabled:hover:bg-surface';

export default function RoomStatusSegment({ code, value, onSelect, pending = false }) {
  const buttons = useRef([]);
  const disabled = typeof onSelect !== 'function' || pending;

  function handleKeyDown(event, index) {
    const action = segmentKeyAction(event.key, index, SEGMENT_STATUSES.length);
    if (action.kind !== 'focus') return;
    event.preventDefault();
    buttons.current[action.index]?.focus();
  }

  return (
    <div
      role="radiogroup"
      aria-label={`Status kamar ${code}`}
      aria-busy={pending}
      className="flex w-full gap-1 rounded-xl border border-control-line bg-page p-1"
    >
      {SEGMENT_STATUSES.map((status, index) => {
        const option = OPTIONS[status];
        const Icon = option.Icon;
        const checked = status === value;
        return (
          <button
            key={status}
            ref={(el) => {
              buttons.current[index] = el;
            }}
            type="button"
            role="radio"
            data-status={status}
            aria-checked={checked}
            aria-label={option.name}
            tabIndex={checked ? 0 : -1}
            disabled={disabled}
            onClick={() => {
              if (!checked) onSelect?.(status);
            }}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`${OPTION_BASE} ${checked ? option.chosen : UNCHOSEN}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
