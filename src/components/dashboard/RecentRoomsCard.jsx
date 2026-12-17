import { Link } from 'react-router-dom';
import {
  ADMIN_ROOMS_PATH,
  adminRoomEditPath,
  formatMonthlyPriceLabel,
  formatWibDateTime,
  formatWibShortDateTime,
  roomFactsText,
} from '../../utils/adminRooms';
import {
  NO_CATALOG_ROOMS_TEXT,
  RECENT_ROOMS_ALL_TEXT,
  RECENT_ROOMS_TITLE,
} from '../../utils/adminDashboard';
import RoomStatusChips from '../rooms/RoomStatusChips';
import { ImageIcon, PencilIcon } from '../ui/Icons';
import StatusPill from '../ui/StatusPill';

const HEAD_CLASS = 'px-3 py-2 text-left text-[13px] leading-[18px] font-medium text-ink-2 xl:px-2';
const CELL_CLASS = 'px-3 py-3 align-middle xl:px-2';
const TIME_COLUMN_CLASS = 'xl:hidden';

export default function RecentRoomsCard({ rooms = [], catalogCounts }) {
  return (
    <section
      aria-labelledby="recent-rooms-title"
      data-testid="recent-rooms-card"
      className="hidden rounded-2xl border border-card-line bg-surface p-5 shadow-card lg:block print:hidden"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="recent-rooms-title" className="text-[18px] leading-[26px] font-semibold text-ink">
          {RECENT_ROOMS_TITLE}
        </h2>
        <Link
          to={ADMIN_ROOMS_PATH}
          className="inline-flex min-h-11 items-center text-[14px] font-semibold text-primary hover:text-primary-strong"
        >
          {RECENT_ROOMS_ALL_TEXT}
        </Link>
      </div>

      <div className="mt-3">
        <RoomStatusChips counts={catalogCounts} active={null} />
      </div>

      {rooms.length === 0 ? (
        <p data-testid="recent-rooms-empty" className="mt-4 text-[15px] leading-6 text-ink">
          {NO_CATALOG_ROOMS_TEXT}
        </p>
      ) : (
        <div data-testid="recent-rooms-scroll" className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse">
            <thead className="bg-page">
              <tr>
                <th scope="col" className={`${HEAD_CLASS} rounded-l-xl`}>
                  Kamar
                </th>
                <th scope="col" className={HEAD_CLASS}>
                  Harga
                </th>
                <th scope="col" className={HEAD_CLASS}>
                  Status
                </th>
                <th scope="col" className={`${HEAD_CLASS} ${TIME_COLUMN_CLASS}`}>
                  Diperbarui
                </th>
                <th scope="col" className={`${HEAD_CLASS} rounded-r-xl`}>
                  <span className="sr-only">Ubah</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-card-line">
              {rooms.map((room) => {
                const coverUrl =
                  room.photos?.find((p) => p.is_cover)?.url || room.photos?.[0]?.url || '';
                const shortTime = formatWibShortDateTime(room.updated_at);
                const fullTime = formatWibDateTime(room.updated_at);
                const timeNode =
                  shortTime && room.updated_at ? (
                    <time dateTime={room.updated_at} title={fullTime || undefined}>
                      {shortTime}
                    </time>
                  ) : null;

                return (
                  <tr key={room.id ?? room.code} data-testid="recent-room" data-code={room.code}>
                    <td className={CELL_CLASS}>
                      <div className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-photo text-photo-ink"
                        >
                          {coverUrl ? (
                            <img
                              src={coverUrl}
                              alt=""
                              width={40}
                              height={40}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="h-4 w-4" />
                          )}
                        </span>
                        <span className="min-w-0">
                          <span
                            className="block text-[14px] leading-5 font-semibold whitespace-nowrap text-ink"
                            translate="no"
                          >
                            {room.code}
                          </span>
                          <span className="block text-[13px] leading-[18px] text-ink-2">
                            {roomFactsText(room)}
                          </span>
                        </span>
                      </div>
                    </td>
                    <td className={`${CELL_CLASS} text-[14px] leading-5 font-semibold whitespace-nowrap text-primary tabular-nums`}>
                      {formatMonthlyPriceLabel(room.price_monthly)}
                    </td>
                    <td className={CELL_CLASS}>
                      <StatusPill status={room.status} />
                      {timeNode && (
                        <p
                          data-testid="recent-room-time"
                          className="mt-1 hidden text-[12px] leading-4 text-ink-2 xl:block"
                        >
                          Diperbarui {timeNode}
                        </p>
                      )}
                    </td>
                    <td
                      className={`${CELL_CLASS} ${TIME_COLUMN_CLASS} text-[13px] leading-[18px] text-ink-2`}
                    >
                      {timeNode ?? '–'}
                    </td>
                    <td className={`${CELL_CLASS} text-right`}>
                      <Link
                        to={adminRoomEditPath(room.code)}
                        aria-label={`Ubah ${room.code}`}
                        data-testid="recent-room-edit"
                        className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-[1.5px] border-transparent bg-primary-soft text-primary-strong transition-colors hover:border-primary-strong"
                      >
                        <PencilIcon className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
