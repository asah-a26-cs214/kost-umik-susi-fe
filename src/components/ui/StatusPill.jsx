import { CheckIcon, InfoIcon, LockIcon } from './Icons';
import { ROOM_STATUS_LABELS, normalizeStatus } from '../../utils/roomStatus';

const STATUS_LOOK = {
  available: {
    Icon: CheckIcon,
    className: 'bg-available-bg text-available-ink',
  },
  occupied: {
    Icon: LockIcon,
    className: 'bg-occupied-bg text-occupied-ink',
  },
  unconfirmed: {
    Icon: InfoIcon,
    className:
      'border-[1.5px] border-dashed border-unconfirmed-line bg-unconfirmed-bg text-unconfirmed-ink',
  },
};

export default function StatusPill({ status, count = null }) {
  const shown = normalizeStatus(status);
  const { Icon, className } = STATUS_LOOK[shown];
  const label = count !== null ? `${ROOM_STATUS_LABELS[shown]} (${count})` : ROOM_STATUS_LABELS[shown];

  return (
    <span
      data-status={shown}
      className={`inline-flex items-center gap-1 rounded-full leading-none font-medium ${className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}
