import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { getAdminMaintenanceLogs, getAdminProperty, getAdminRooms } from '../api/admin';
import { getAdminErrorMessage } from '../utils/adminError';
import {
  COPY_TEXT_LABEL,
  EMPTY_SHARE_ROOMS_MESSAGE,
  MANUAL_SEND_NOTE,
  PROMOTION_ROUTES,
  SHARE_FAILED_MESSAGE,
  SHARE_PAGE_TITLE,
  SHARE_TEXT_LABEL,
  TEXT_COPIED_MESSAGE,
  TEXT_NOT_COPIED_MESSAGE,
  availableRoomsCountText,
  buildAvailableRoomsShareText,
  computePromotionPriority,
  filterAvailablePromotionRooms,
  missingDetailsText,
} from '../utils/promotion';
import {
  ArrowRightIcon,
  BedIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  ImageIcon,
  InfoIcon,
  LoadingIcon,
  PencilIcon,
  RotateIcon,
  ShareIcon,
  SlidersIcon,
} from '../components/ui/Icons';
import { buttonClass } from '../components/ui/buttonClass';

const subscribeNoop = () => () => {};
const getClientCanShare = () => typeof navigator !== 'undefined' && typeof navigator.share === 'function';
const getServerCanShare = () => false;

const PRIORITY_GROUPS = [
  {
    key: 'inspect',
    title: 'Periksa kondisi',
    Icon: SlidersIcon,
    tone: 'bg-unconfirmed-bg text-unconfirmed-ink',
  },
  {
    key: 'complete',
    title: 'Lengkapi informasi',
    Icon: PencilIcon,
    tone: 'bg-primary-soft text-primary-strong',
  },
  {
    key: 'ready',
    title: 'Siap dibagikan',
    Icon: CheckIcon,
    tone: 'bg-available-bg text-available-ink',
  },
];

export default function AdminSharePage() {
  const fieldId = useId();
  const textareaRef = useRef(null);
  const canShare = useSyncExternalStore(subscribeNoop, getClientCanShare, getServerCanShare);

  const [state, setState] = useState({
    key: null,
    error: '',
    rooms: [],
    property: null,
    pendingMaintenanceCodes: [],
  });
  const [reloadToken, setReloadToken] = useState(0);
  const [shareStatus, setShareStatus] = useState(null);

  const isLoading = state.key !== reloadToken;

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [rooms, property, pendingLogs] = await Promise.all([
          getAdminRooms(),
          getAdminProperty().catch(() => null),
          getAdminMaintenanceLogs({ status: 'belum-selesai' }).catch(() => []),
        ]);
        if (active) {
          const pendingCodes = [
            ...new Set(
              (Array.isArray(pendingLogs) ? pendingLogs : [])
                .map((item) => item.location)
                .filter((loc) => loc && loc !== '__shared__'),
            ),
          ];
          setState({
            key: reloadToken,
            error: '',
            rooms: Array.isArray(rooms) ? rooms : [],
            property,
            pendingMaintenanceCodes: pendingCodes,
          });
        }
      } catch (err) {
        if (active) {
          setState({
            key: reloadToken,
            error: getAdminErrorMessage(err, 'Daftar kamar belum bisa dimuat.'),
            rooms: [],
            property: null,
            pendingMaintenanceCodes: [],
          });
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [reloadToken]);

  const publicBaseUrl = useMemo(() => {
    const envBase = (import.meta.env.VITE_PUBLIC_WEB_URL || '').trim();
    if (envBase) return envBase.replace(/\/+$/, '');
    return typeof window !== 'undefined' ? window.location.origin : 'https://kostumiksusi.live';
  }, []);

  const kostName = state.property?.name?.trim() || 'Kost Umik Susi';
  const availableRooms = useMemo(() => filterAvailablePromotionRooms(state.rooms), [state.rooms]);
  const shareText = useMemo(
    () => buildAvailableRoomsShareText(state.rooms, kostName, publicBaseUrl),
    [state.rooms, kostName, publicBaseUrl],
  );
  const priorityGroups = useMemo(
    () => computePromotionPriority(state.rooms, new Date(), state.pendingMaintenanceCodes),
    [state.rooms, state.pendingMaintenanceCodes],
  );

  async function handleCopy() {
    if (!shareText) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('No clipboard');
      await navigator.clipboard.writeText(shareText);
      setShareStatus('copied');
    } catch {
      textareaRef.current?.focus();
      textareaRef.current?.select();
      setShareStatus('copy-failed');
    }
  }

  async function handleShare() {
    if (!shareText || typeof navigator.share !== 'function') return;
    try {
      await navigator.share({
        title: `Kamar tersedia di ${kostName}`,
        text: shareText,
      });
      setShareStatus('shared');
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setShareStatus(null);
        return;
      }
      setShareStatus('share-failed');
    }
  }

  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-[24px] leading-8 font-bold tracking-tight text-ink">
            {SHARE_PAGE_TITLE}
          </h1>
          <p className="text-sm text-ink-2">
            Susun daftar kamar terverifikasi yang sedang tersedia untuk dibagikan ke grup atau WhatsApp.
          </p>
        </div>

        <Link
          to={PROMOTION_ROUTES.poster}
          className={buttonClass({ variant: 'outline', size: 'md' })}
        >
          <ImageIcon className="h-4 w-4" />
          <span>Buka poster cetak A4</span>
        </Link>
      </header>

      {isLoading ? (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-card-line bg-surface p-6 text-sm font-medium text-ink-2 shadow-card"
        >
          <LoadingIcon className="h-5 w-5 animate-spin text-primary" />
          <span>Memuat daftar kamar tersedia…</span>
        </div>
      ) : state.error ? (
        <div className="space-y-4 rounded-2xl border border-card-line bg-surface p-6 text-center shadow-card">
          <p role="alert" className="text-sm font-semibold text-error-ink">
            {state.error}
          </p>
          <button
            type="button"
            onClick={() => setReloadToken((n) => n + 1)}
            className={buttonClass({ variant: 'primary', size: 'md' })}
          >
            <RotateIcon className="h-4 w-4" />
            <span>Coba lagi</span>
          </button>
        </div>
      ) : shareText === null ? (
        <div className="space-y-3 rounded-2xl border border-card-line bg-surface p-5 text-ink shadow-card">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary-strong">
            <BedIcon className="h-[18px] w-[18px]" />
          </span>
          <p className="text-base font-semibold">{EMPTY_SHARE_ROOMS_MESSAGE}</p>
          <p className="text-sm text-ink-2">
            Hanya kamar aktif, terverifikasi, dan berstatus Tersedia yang dimasukkan ke teks bagikan.
          </p>
          <Link to="/admin/kamar" className={buttonClass({ variant: 'outline', size: 'md' })}>
            Kelola kamar
          </Link>
        </div>
      ) : (
        <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2 lg:gap-5">
          {/* Kolom Prioritas Promosi */}
          <section
            aria-labelledby="promotion-priority-title"
            className="min-w-0 space-y-4 rounded-2xl border border-card-line bg-surface p-4 text-sm text-ink shadow-card"
          >
            <div>
              <h2 id="promotion-priority-title" className="text-[17px] leading-6 font-semibold text-ink">
                Prioritas promosi
              </h2>
              <a
                href="#teks-bagikan"
                className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary-strong hover:underline"
              >
                <span>Ke teks bagikan</span>
                <ChevronDownIcon className="h-4 w-4 lg:hidden" />
                <ArrowRightIcon className="hidden h-4 w-4 lg:block" />
              </a>
            </div>

            {PRIORITY_GROUPS.map(({ key, title, Icon: GroupIcon, tone }) => {
              const rows = priorityGroups[key] || [];
              return (
                <div key={key}>
                  <h3 className={`flex min-h-[52px] flex-wrap items-center gap-2 rounded-xl px-3 py-2 font-semibold ${tone}`}>
                    <GroupIcon className="h-[18px] w-[18px] shrink-0" />
                    <span className="flex-1">{title}</span>
                    <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-ink tabular-nums">
                      {rows.length} kamar
                    </span>
                  </h3>

                  {key === 'inspect' && rows.length === 0 && (
                    <p className="mt-2 text-[13px] leading-5 text-ink-2">
                      Tidak ada kamar tersedia yang memiliki laporan perawatan belum selesai.
                    </p>
                  )}

                  {rows.length > 0 && (
                    <>
                      {key === 'ready' && (
                        <p className="mt-2.5 text-[13px] leading-5 text-ink-2">
                          Informasi lengkap. Kamar yang lebih lama belum diperbarui statusnya didahulukan.
                        </p>
                      )}
                      <ol className="divide-y divide-card-line">
                        {rows.map((row) => (
                          <li
                            key={row.code}
                            className="flex flex-wrap items-center justify-between gap-2 py-2.5 last:pb-0"
                          >
                            <div className="min-w-0 flex-1 basis-48 space-y-0.5">
                              <strong className="font-semibold text-ink">Kamar {row.code}</strong>
                              {row.hasPendingMaintenance ? (
                                <p className="text-ink-2">
                                  Ada catatan perawatan belum selesai. Periksa kondisi sebelum dibagikan.
                                </p>
                              ) : row.missing.length > 0 ? (
                                <p className="text-ink-2">{missingDetailsText(row.missing)}.</p>
                              ) : (
                                <p className="text-ink-2 tabular-nums">
                                  {row.vacantDays === null
                                    ? 'Lama kosong belum diketahui'
                                    : `Tercatat kosong ${row.vacantDays} hari`}
                                </p>
                              )}
                            </div>

                            {row.hasPendingMaintenance ? (
                              <Link
                                to={`/admin/perawatan?lokasi=${encodeURIComponent(row.code)}`}
                                aria-label={`Lihat perawatan kamar ${row.code}`}
                                className={buttonClass({ variant: 'soft', size: 'md' })}
                              >
                                Lihat perawatan
                              </Link>
                            ) : (
                              row.missing.length > 0 && (
                                <Link
                                  to={`/admin/kamar?edit=${row.id}`}
                                  aria-label={`Ubah kamar ${row.code}`}
                                  className={buttonClass({ variant: 'soft', size: 'md' })}
                                >
                                  Ubah kamar
                                </Link>
                              )
                            )}
                          </li>
                        ))}
                      </ol>
                    </>
                  )}
                </div>
              );
            })}
          </section>

          {/* Kolom Teks Siap Bagikan */}
          <section
            id="teks-bagikan"
            tabIndex={-1}
            aria-labelledby="share-text-heading"
            className="min-w-0 scroll-mt-4 space-y-3 rounded-2xl border border-card-line bg-surface p-4 shadow-card"
          >
            <div className="space-y-1">
              <label
                id="share-text-heading"
                htmlFor={fieldId}
                className="block text-[17px] leading-6 font-semibold text-ink"
              >
                Teks siap bagikan
              </label>
              <p className="text-sm text-ink-2">{availableRoomsCountText(availableRooms.length)}</p>
            </div>

            <p className="flex items-start gap-2.5 rounded-xl bg-primary-soft p-3 text-[13px] leading-5 text-primary-strong">
              <InfoIcon className="h-[18px] w-[18px] shrink-0" />
              <span>Teks ini tetap memuat semua kamar tersedia. Periksa kembali sebelum mengirim.</span>
            </p>

            <textarea
              id={fieldId}
              ref={textareaRef}
              readOnly
              value={shareText}
              rows={12}
              onFocus={(e) => e.currentTarget.select()}
              className="block h-72 w-full rounded-xl border border-control-line bg-page p-3 text-sm leading-relaxed text-ink focus:border-primary"
            />

            <div className="flex flex-wrap gap-2 [&>button]:grow sm:[&>button]:grow-0">
              <button
                type="button"
                onClick={handleCopy}
                className={buttonClass({ variant: 'primary', size: 'md' })}
              >
                <CopyIcon className="h-[18px] w-[18px] shrink-0" />
                <span>{COPY_TEXT_LABEL}</span>
              </button>

              {canShare && (
                <button
                  type="button"
                  onClick={handleShare}
                  className={buttonClass({ variant: 'outline', size: 'md' })}
                >
                  <ShareIcon className="h-[18px] w-[18px] shrink-0" />
                  <span>{SHARE_TEXT_LABEL}</span>
                </button>
              )}
            </div>

            <p role="status" className="text-[13px] text-ink-2 empty:m-0">
              {shareStatus === 'copied'
                ? TEXT_COPIED_MESSAGE
                : shareStatus === 'copy-failed'
                  ? TEXT_NOT_COPIED_MESSAGE
                  : shareStatus === 'share-failed'
                    ? SHARE_FAILED_MESSAGE
                    : shareStatus === 'shared'
                      ? 'Menu bagikan selesai.'
                      : ''}
            </p>

            <p className="text-[13px] text-ink-2">{MANUAL_SEND_NOTE}</p>
          </section>
        </div>
      )}
    </main>
  );
}
