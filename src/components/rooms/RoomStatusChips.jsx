import { Link } from 'react-router-dom';
import { chipClass } from '../ui/buttonClass';
import { ROOM_LIST_CHIPS, roomListHref } from '../../utils/adminRooms';

function chipCount(counts, status) {
  if (!counts) return 0;
  if (status === null) return counts.all ?? 0;
  return counts[status] ?? 0;
}

export default function RoomStatusChips({ counts, active = null }) {
  return (
    <div role="group" aria-label="Saring status kamar">
      <ul className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1">
        {ROOM_LIST_CHIPS.map((chip) => {
          const current = chip.status === active;
          return (
            <li key={chip.label} className="relative shrink-0">
              <Link
                to={roomListHref(chip.status)}
                data-testid="room-list-chip"
                data-status={chip.status ?? 'all'}
                aria-current={current ? 'page' : undefined}
                className={chipClass({ active: current })}
              >
                {chip.label}
                {chip.accessibleLabel !== chip.label && (
                  <span className="sr-only">{chip.accessibleLabel.slice(chip.label.length)}</span>
                )}{' '}
                <span data-testid="room-list-chip-count">{chipCount(counts, chip.status)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
