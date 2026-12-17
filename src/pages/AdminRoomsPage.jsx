import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { getAdminRooms, updateRoomStatus } from '../api/admin';
import { getAdminErrorMessage } from '../utils/adminError';
import { wibTodayIso } from '../utils/availableFrom';
import {
  ADMIN_NEW_ROOM_PATH,
  ADMIN_ROOMS_PATH,
  COMPLETENESS_REASON_META,
  adminRoomEditPath,
  catalogCountText,
  emptyFilterText,
  formatMonthlyPriceLabel,
  formatWibDateTime,
  formatWibShortDateTime,
  parsePanelStatusFilter,
  partitionAdminRooms,
  roomFactsText,
  showHiddenRoomsText,
  summarizeAdminRoomCompleteness,
} from '../utils/adminRooms';
import { ArrowRightIcon, ChevronDownIcon, PencilIcon, PlusIcon } from '../components/ui/Icons';
import { buttonClass, pageTitleClass } from '../components/ui/buttonClass';
import StatusPill from '../components/ui/StatusPill';
import RoomStatusChips from '../components/rooms/RoomStatusChips';
import RoomStatusSegment from '../components/rooms/RoomStatusSegment';

const ROW_HINT_TEXT =
  'Ketuk status untuk mengubah langsung. Ketuk baris untuk ubah data dan foto.';
const ROW_COLUMNS = 'min-[1200px]:grid-cols-[minmax(0,1fr)_304px_136px_44px]';
const INACTIVE_ROW_COLUMNS = 'min-[1200px]:grid-cols-[minmax(0,1fr)_280px_136px_44px]';
const LINK_COLUMNS =
  'grid-cols-[56px_minmax(0,1fr)_20px] min-[1200px]:grid-cols-[56px_minmax(0,1fr)_128px]';
const CODE_COLUMN_LENGTH = 9;
const ROW_LABEL_CLASS =
  'inline-flex items-center rounded-full border border-control-line px-2.5 py-1 text-[12px] leading-none font-semibold text-ink-2';

function RoomsLoadingSkeleton() {
  return (
    <div data-testid="rooms-loading" className="space-y-5">
      <p role="status" className="sr-only">
        Memuat daftar kamar…
      </p>
      <div aria-hidden="true" className="flex items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-8 w-28 rounded-lg bg-card-line" />
          <div className="h-4 w-40 rounded bg-card-line" />
        </div>
        <div className="h-11 w-24 rounded-xl bg-card-line" />
      </div>
      <div aria-hidden="true" className="flex gap-2 overflow-hidden py-1">
        {[0, 1, 2, 3].map((idx) => (
          <div key={idx} className="h-11 w-24 shrink-0 rounded-full bg-card-line" />
        ))}
      </div>
      <div aria-hidden="true" className="space-y-3">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="h-[172px] rounded-2xl border border-card-line bg-surface min-[1200px]:h-20"
          />
        ))}
      </div>
    </div>
  );
}

function RowHeader() {
  return (
    <div
      aria-hidden="true"
      data-testid="room-list-columns"
      className={`hidden rounded-xl bg-page px-4 py-2 text-[13px] leading-[18px] font-medium text-ink-2 min-[1200px]:grid min-[1200px]:gap-4 ${ROW_COLUMNS}`}
    >
      <span className={`grid gap-x-3 ${LINK_COLUMNS}`}>
        <span className="col-span-2">Kamar</span>
        <span>Harga</span>
      </span>
      <span>Status</span>
      <span>Diperbarui</span>
      <span />
    </div>
  );
}

function RoomRow({ room, completeness, updating, optimisticStatus, onSelectStatus }) {
  const coverUrl = room.photos?.find((p) => p.is_cover)?.url || room.photos?.[0]?.url || '';
  const isActive = room.is_active !== false;
  const isDraft = room.verification_status !== 'verified';
  const notInCatalog = isActive && isDraft;
  const isSimulated = room.data_source === 'simulated';
  const wideCode = String(room.code || '').length > CODE_COLUMN_LENGTH;
  const shortTime = formatWibShortDateTime(room.updated_at);
  const fullTime = formatWibDateTime(room.updated_at);
  const editPath = adminRoomEditPath(room.code);
  const missingCount = completeness && !completeness.skipped ? completeness.reasons.length : 0;

  return (
    <div
      data-testid="room-row"
      data-code={room.code}
      data-status={room.status}
      className={`grid gap-3 rounded-2xl bg-surface p-3 min-[1200px]:items-center min-[1200px]:gap-4 min-[1200px]:px-4 ${
        isActive ? ROW_COLUMNS : INACTIVE_ROW_COLUMNS
      } ${
        notInCatalog
          ? 'border-[1.5px] border-dashed border-control-line'
          : 'border border-card-line'
      }`}
    >
      <Link
        to={editPath}
        data-testid="room-row-link"
        className={`grid min-h-11 items-start gap-x-3 gap-y-1 rounded-xl ${LINK_COLUMNS} min-[1200px]:items-center`}
      >
        {coverUrl ? (
          <img
            src={coverUrl}
            alt={`Sampul kamar ${room.code}`}
            width={56}
            height={56}
            loading="lazy"
            className="row-span-3 h-14 w-14 rounded-xl object-cover min-[1200px]:row-span-2"
          />
        ) : (
          <div className="row-span-3 flex h-14 w-14 items-center justify-center rounded-xl bg-[repeating-linear-gradient(135deg,var(--color-placeholder-a)_0_8px,var(--color-placeholder-b)_8px_16px)] p-1 text-center text-[11px] leading-tight font-semibold text-placeholder-ink min-[1200px]:row-span-2">
            Belum ada foto
          </div>
        )}

        <p className={`col-start-2 break-words ${wideCode ? 'min-[1200px]:col-span-2' : ''}`}>
          <span className="text-base font-bold text-ink">{room.code}</span>
        </p>

        <p className="col-start-2 text-[13px] leading-[18px] text-ink-2">{roomFactsText(room)}</p>

        <p
          data-testid="room-price"
          className={`col-start-2 text-sm font-semibold text-ink tabular-nums min-[1200px]:col-start-3 min-[1200px]:text-primary ${
            wideCode
              ? 'min-[1200px]:row-start-2'
              : 'min-[1200px]:row-span-2 min-[1200px]:row-start-1'
          }`}
        >
          {formatMonthlyPriceLabel(room.price_monthly)}
        </p>

        <ArrowRightIcon className="col-start-3 row-start-1 mt-1 h-5 w-5 text-ink-3 min-[1200px]:hidden" />
      </Link>

      <div data-testid="room-row-status">
        {isActive ? (
          <RoomStatusSegment
            code={room.code}
            value={optimisticStatus ?? room.status}
            pending={updating}
            onSelect={(nextStatus) => onSelectStatus(room, nextStatus)}
          />
        ) : (
          <StatusPill status={room.status} />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {shortTime && room.updated_at && (
          <p className="text-xs text-ink-3 min-[1200px]:w-full min-[1200px]:text-[13px] min-[1200px]:text-ink-2">
            <time
              data-testid="status-time"
              dateTime={room.updated_at}
              title={fullTime ?? undefined}
            >
              Diperbarui {shortTime}
            </time>
          </p>
        )}
        {isDraft && (
          <span data-testid="verification" className={`${ROW_LABEL_CLASS} border-dashed`}>
            Draf
          </span>
        )}
        {isSimulated && (
          <span data-testid="simulated-label" className={ROW_LABEL_CLASS}>
            Simulasi
          </span>
        )}
        {missingCount > 0 && (
          <span
            data-testid="completeness-badge"
            className="inline-flex items-center rounded-full border border-unconfirmed-line bg-unconfirmed-bg px-2.5 py-1 text-[11px] leading-none font-semibold text-unconfirmed-ink"
          >
            {missingCount} data kurang
          </span>
        )}
        {notInCatalog && (
          <p data-testid="not-in-catalog" className="w-full text-[13px] font-semibold text-ink-2">
            Belum tampil di katalog
          </p>
        )}
      </div>

      {/* Ikon edit pada baris lebar (>= 1200 px): tujuan sama dengan tautan baris, tersembunyi dari tab order */}
      <Link
        to={editPath}
        aria-hidden="true"
        tabIndex={-1}
        className="hidden h-11 w-11 items-center justify-center rounded-xl border-[1.5px] border-transparent bg-primary-soft text-primary-strong hover:border-primary-strong min-[1200px]:inline-flex"
      >
        <PencilIcon className="h-4 w-4" />
      </Link>
    </div>
  );
}

export default function AdminRoomsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const outlet = useOutletContext() || {};
  const { showStatusToast } = outlet;

  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingRoomId, setUpdatingRoomId] = useState(null);
  const [optimisticById, setOptimisticById] = useState({});

  const filter = parsePanelStatusFilter(searchParams);

  const loadRooms = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const data = await getAdminRooms();
      setRooms(data);
      setError('');
      return data;
    } catch (err) {
      if (err?.status === 401) return null;
      const msg = getAdminErrorMessage(err, 'Daftar kamar belum bisa dimuat.');
      if (!silent) {
        setError(msg);
      } else {
        showStatusToast?.({ kind: 'error', message: msg, canUndo: false });
      }
      return null;
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [showStatusToast]);

  useEffect(() => {
    const wantCreate = searchParams.get('tambah') === '1';
    if (wantCreate) {
      navigate(ADMIN_NEW_ROOM_PATH, { replace: true });
      return undefined;
    }

    const editId = searchParams.get('edit');
    let active = true;

    async function init() {
      const data = await loadRooms();
      if (!active || !data || !editId) return;
      const target = data.find((item) => String(item.id) === String(editId));
      if (target) {
        navigate(adminRoomEditPath(target.code), { replace: true });
      }
    }

    void init();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const partitioned = useMemo(() => partitionAdminRooms(rooms), [rooms]);
  const completeness = useMemo(() => summarizeAdminRoomCompleteness(rooms), [rooms]);

  const shownCatalog = useMemo(() => {
    if (filter === null) return partitioned.catalog;
    return partitioned.catalog.filter((room) => room.status === filter);
  }, [partitioned.catalog, filter]);

  async function handleSelectStatus(room, nextStatus) {
    if (nextStatus === room.status || updatingRoomId === room.id) return;
    const prevStatus = room.status;
    const prevAvailableFrom = room.available_from || null;

    setUpdatingRoomId(room.id);
    setOptimisticById((prev) => ({ ...prev, [room.id]: nextStatus }));
    try {
      const updated = await updateRoomStatus(room.id, nextStatus, null);
      setRooms((prev) => prev.map((item) => (item.id === room.id ? updated : item)));

      const undoFn = async () => {
        const today = wibTodayIso();
        const restoreAvail =
          prevStatus === 'occupied' && prevAvailableFrom && prevAvailableFrom >= today
            ? prevAvailableFrom
            : null;
        try {
          const restored = await updateRoomStatus(room.id, prevStatus, restoreAvail);
          setRooms((prev) => prev.map((item) => (item.id === room.id ? restored : item)));
          showStatusToast?.({
            kind: 'success',
            message: `Perubahan status kamar ${room.code} diurungkan.`,
            canUndo: false,
          });
        } catch (err) {
          if (err?.status === 401) return;
          showStatusToast?.({
            kind: 'error',
            message: getAdminErrorMessage(err, 'Gagal mengurungkan perubahan status.'),
            canUndo: false,
          });
        }
      };

      showStatusToast?.(
        {
          kind: 'success',
          message: `Status kamar ${room.code} tersimpan.`,
          canUndo: true,
        },
        undoFn,
      );
    } catch (err) {
      if (err?.status === 401) return;
      if (err?.status === 404) {
        showStatusToast?.({
          kind: 'error',
          message: `Kamar ${room.code} tidak ditemukan atau sudah dihapus. Daftar dimuat ulang.`,
          canUndo: false,
        });
        await loadRooms({ silent: true });
      } else {
        showStatusToast?.({
          kind: 'error',
          message: getAdminErrorMessage(err, `Gagal mengubah status kamar ${room.code}.`),
          canUndo: false,
        });
      }
    } finally {
      setUpdatingRoomId(null);
      setOptimisticById((prev) => {
        const next = { ...prev };
        delete next[room.id];
        return next;
      });
    }
  }

  return (
    <main className="mx-auto w-full max-w-[640px] min-w-0 px-5 pt-6 pb-8 lg:max-w-[960px] lg:px-8 lg:pt-8 lg:pb-10">
      {loading ? (
        <RoomsLoadingSkeleton />
      ) : error ? (
        <section
          role="alert"
          className="rounded-2xl border border-card-line bg-surface p-4 text-error-ink"
        >
          <h1 className="text-[18px] leading-[26px] font-semibold">
            Daftar kamar belum bisa dimuat
          </h1>
          <p className="mt-2 text-sm text-ink">{error}</p>
          <button
            type="button"
            onClick={() => void loadRooms()}
            className={`mt-3 ${buttonClass({ variant: 'outline', size: 'md' })}`}
          >
            Muat ulang
          </button>
        </section>
      ) : (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <h1 className={pageTitleClass}>Kamar</h1>
              {rooms.length > 0 && (
                <p data-testid="catalog-count" className="text-[13px] text-ink-2">
                  {catalogCountText(partitioned.counts.all)}
                </p>
              )}
            </div>
            <Link
              to={ADMIN_NEW_ROOM_PATH}
              aria-label="Tambah kamar"
              className={buttonClass({ variant: 'primary', size: 'md' })}
            >
              <PlusIcon className="h-4 w-4" />
              <span className="lg:hidden">Tambah</span>
              <span className="max-lg:hidden">Tambah kamar</span>
            </Link>
          </div>

          {rooms.length === 0 ? (
            <div className="space-y-3 rounded-2xl border border-card-line bg-surface p-4">
              <p className="text-ink">Belum ada kamar.</p>
              <p className="text-sm text-ink-2">
                Tambahkan kamar pertama. Kamar baru tersimpan sebagai draf.
              </p>
            </div>
          ) : (
            <>
              <RoomStatusChips counts={partitioned.counts} active={filter} />

              {completeness.totalIncomplete > 0 && (
                <details
                  data-testid="rooms-completeness-summary"
                  className="group rounded-2xl border border-card-line bg-surface px-4 py-3"
                >
                  <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
                    <span>
                      Kelengkapan data:{' '}
                      <span className="text-unconfirmed-ink">
                        {completeness.totalIncomplete} kamar aktif perlu dilengkapi
                      </span>
                    </span>
                    <ChevronDownIcon className="h-4 w-4 shrink-0 text-ink-2 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
                  </summary>
                  <ul className="mt-3 divide-y divide-card-line border-t border-card-line pt-2 text-sm">
                    {completeness.rooms.map((item) => (
                      <li
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-1 last:pb-0"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-semibold text-ink">Kamar {item.code}</p>
                          <p className="text-xs text-ink-2">
                            {item.reasons
                              .map((r) => COMPLETENESS_REASON_META[r]?.label || r)
                              .join(' · ')}
                          </p>
                        </div>
                        <Link
                          to={adminRoomEditPath(item.code)}
                          className="inline-flex min-h-10 items-center text-[13px] font-semibold text-primary underline underline-offset-4 hover:text-primary-strong"
                        >
                          Lengkapi
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              )}

              <p data-testid="room-list-hint" className="text-[13px] text-ink-2">
                {ROW_HINT_TEXT}
              </p>

              <div className="space-y-6">
                {partitioned.catalog.length === 0 ? (
                  <p
                    data-testid="no-catalog-rooms"
                    className="rounded-2xl border border-card-line bg-surface p-4 text-ink"
                  >
                    Belum ada kamar di katalog.
                  </p>
                ) : shownCatalog.length === 0 && filter !== null ? (
                  <div
                    data-testid="room-list-filter-empty"
                    className="space-y-2 rounded-2xl border border-card-line bg-surface p-4"
                  >
                    <p className="text-ink">{emptyFilterText(filter)}</p>
                    <Link
                      to={ADMIN_ROOMS_PATH}
                      className="inline-flex min-h-11 items-center text-[14px] font-semibold text-primary underline-offset-4 hover:text-primary-strong hover:underline"
                    >
                      Lihat semua kamar
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <RowHeader />
                    <ul
                      key={filter ?? 'all'}
                      aria-label="Daftar kamar"
                      className="motion-trail space-y-3"
                    >
                      {shownCatalog.map((room) => (
                        <li key={room.id}>
                          <RoomRow
                            room={room}
                            completeness={completeness.byId.get(room.id)}
                            updating={updatingRoomId === room.id}
                            optimisticStatus={optimisticById[room.id]}
                            onSelectStatus={handleSelectStatus}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {partitioned.hiddenCount > 0 && (
                  <details data-testid="hidden-rooms" className="group space-y-3">
                    <summary
                      data-testid="hidden-rooms-toggle"
                      className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-xl border-[1.5px] border-primary bg-surface px-4 text-base font-semibold text-primary hover:bg-primary-soft hover:text-primary-strong [&::-webkit-details-marker]:hidden"
                    >
                      <span>{showHiddenRoomsText(partitioned.hiddenCount)}</span>
                      <ChevronDownIcon className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
                    </summary>
                    <div className="mt-3 space-y-3">
                      {partitioned.drafts.length > 0 && (
                        <section
                          aria-labelledby="draft-rooms-title"
                          data-testid="draft-rooms"
                          className="space-y-3"
                        >
                          <h2 id="draft-rooms-title" className="text-base font-bold text-ink">
                            Kamar draf
                          </h2>
                          <ul aria-label="Kamar draf" className="space-y-3">
                            {partitioned.drafts.map((room) => (
                              <li key={room.id}>
                                <RoomRow
                                  room={room}
                                  completeness={completeness.byId.get(room.id)}
                                  updating={updatingRoomId === room.id}
                                  optimisticStatus={optimisticById[room.id]}
                                  onSelectStatus={handleSelectStatus}
                                />
                              </li>
                            ))}
                          </ul>
                        </section>
                      )}

                      {partitioned.inactive.length > 0 && (
                        <section
                          aria-labelledby="inactive-rooms-title"
                          data-testid="inactive-rooms"
                          className="space-y-3 rounded-2xl bg-inactive-bg p-3"
                        >
                          <h2 id="inactive-rooms-title" className="text-base font-bold text-ink">
                            Tidak aktif
                          </h2>
                          <ul aria-label="Kamar tidak aktif" className="space-y-3">
                            {partitioned.inactive.map((room) => (
                              <li key={room.id}>
                                <RoomRow
                                  room={room}
                                  completeness={completeness.byId.get(room.id)}
                                  updating={false}
                                  optimisticStatus={undefined}
                                  onSelectStatus={handleSelectStatus}
                                />
                              </li>
                            ))}
                          </ul>
                        </section>
                      )}
                    </div>
                  </details>
                )}
              </div>
            </>
          )}
        </section>
      )}
    </main>
  );
}
