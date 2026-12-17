import { useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { getAdminProperty, getAdminRooms, getAdminSummary } from '../api/admin';
import { getPopularRooms } from '../services/api';
import { getAdminErrorMessage } from '../utils/adminError';
import {
  ADMIN_NEW_ROOM_PATH,
  ROOM_STATUS_LABELS_LONG,
  formatWibDateTime,
} from '../utils/adminRooms';
import {
  ADD_ROOM_TEXT,
  COMPUTED_TIME_LABEL,
  COUNTS_CAPTION,
  DASHBOARD_TITLE,
  NO_CATALOG_ROOMS_TEXT,
  NO_STATUS_TIME_TEXT,
  STATUS_TIME_LABEL,
  TOTAL_LABEL,
  TOTAL_NOTE,
  WHATSAPP_CLICKS_DETAILS_LABEL,
  WHATSAPP_CLICKS_FAILED_TEXT,
  WHATSAPP_CLICKS_NOTE,
  WHATSAPP_CLICKS_TITLE,
  buildDashboardAttentionItems,
  computeDashboardCounts,
  draftCountText,
  normalizeDashboardMostAsked,
  normalizeDashboardWaClicks,
  selectRecentCatalogRooms,
} from '../utils/adminDashboard';
import { getDashboardDemoData } from '../utils/panelDemo';
import DemoBanner from '../components/panel/DemoBanner';
import DashboardHeader from '../components/dashboard/DashboardHeader';
import AttentionCard from '../components/dashboard/AttentionCard';
import { PromoteCard, QuickActions } from '../components/dashboard/QuickActions';
import PanelMostAsked from '../components/dashboard/PanelMostAsked';
import RecentRoomsCard from '../components/dashboard/RecentRoomsCard';
import { buttonClass, pageTitleClass } from '../components/ui/buttonClass';
import {
  CheckIcon,
  ChevronRightIcon,
  InfoIcon,
  LoadingIcon,
  LockIcon,
  MessageIcon,
  PlusIcon,
} from '../components/ui/Icons';

const STATUS_ORDER = ['available', 'unconfirmed', 'occupied'];

const STATUS_TILE = {
  available: { className: 'bg-available-bg text-available-ink', Icon: CheckIcon },
  unconfirmed: { className: 'bg-unconfirmed-bg text-unconfirmed-ink', Icon: InfoIcon },
  occupied: { className: 'bg-occupied-soft-bg text-occupied-soft-ink', Icon: LockIcon },
};

const CARD_CLASS = 'rounded-2xl border border-card-line bg-surface shadow-card';

const NO_ERRORS = Object.freeze({
  waClicks: false,
  maintenance: false,
  faqDrafts: false,
  property: false,
  popular: false,
});

function StatusBoxes({ catalogCounts, draftsCount }) {
  return (
    <section aria-labelledby="room-counts-title" className="max-lg:space-y-2 lg:contents">
      <h2 id="room-counts-title" className="text-[13px] text-ink-3 lg:col-span-4 lg:row-start-1">
        {COUNTS_CAPTION}
      </h2>
      <dl className="motion-trail grid grid-cols-3 gap-2 lg:col-span-3 lg:row-start-2 lg:gap-4">
        {STATUS_ORDER.map((status) => {
          const { className, Icon } = STATUS_TILE[status];
          return (
            <div
              key={status}
              data-testid="room-count"
              data-status={status}
              className={`${CARD_CLASS} flex flex-col-reverse justify-end gap-1 px-2 py-3 sm:p-3 lg:p-5`}
            >
              <dt className="text-[12px] leading-4 font-medium text-ink-2 sm:text-[13px] sm:leading-[18px]">
                {ROOM_STATUS_LABELS_LONG[status]}
              </dt>
              <dd className="text-[28px] leading-9 font-bold text-ink tabular-nums">
                <span
                  aria-hidden="true"
                  className={`mb-2 flex h-9 w-9 items-center justify-center rounded-full ${className}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                {catalogCounts[status] ?? 0}
              </dd>
            </div>
          );
        })}
      </dl>
      <p data-testid="draft-count" className="text-[13px] text-ink-2 lg:col-span-4 lg:row-start-3">
        {draftCountText(draftsCount)}
      </p>
    </section>
  );
}

function WhatsappClicksCard({ clicks, failed = false }) {
  return (
    <section
      aria-labelledby="whatsapp-clicks-title"
      data-testid="whatsapp-clicks-card"
      className={`${CARD_CLASS} flex items-start gap-3 p-4 lg:col-start-4 lg:row-start-2 lg:flex-col lg:gap-0 lg:p-5`}
    >
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-strong lg:mb-2 lg:h-9 lg:w-9"
      >
        <MessageIcon className="h-5 w-5 lg:h-4 lg:w-4" />
      </span>
      <div className="min-w-0 lg:w-full">
        {!failed && clicks ? (
          <p
            data-testid="whatsapp-clicks-total"
            className="text-[28px] leading-9 font-bold text-ink tabular-nums"
          >
            {clicks.total}
          </p>
        ) : null}
        <h2
          id="whatsapp-clicks-title"
          className="text-[15px] leading-[22px] font-semibold text-ink lg:mt-1"
        >
          {WHATSAPP_CLICKS_TITLE}
        </h2>
        {!failed && clicks ? (
          <>
            <p
              data-testid="whatsapp-clicks-short-period"
              className="hidden text-[13px] leading-[18px] text-ink-2 lg:block"
            >
              {clicks.shortPeriod}
            </p>
            <details
              data-testid="whatsapp-clicks-details"
              className="whatsapp-clicks-details group lg:-mb-2.5 lg:open:mb-0"
            >
              <summary
                data-testid="whatsapp-clicks-summary"
                className="hidden min-h-11 cursor-pointer list-none items-center gap-1 rounded-md text-[13px] leading-[18px] font-semibold text-primary hover:text-primary-strong lg:inline-flex [&::-webkit-details-marker]:hidden"
              >
                <span>{WHATSAPP_CLICKS_DETAILS_LABEL}</span>
                <ChevronRightIcon className="h-4 w-4 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none" />
              </summary>
              <p
                data-testid="whatsapp-clicks-period"
                className="text-[13px] leading-[18px] text-ink-2"
              >
                {clicks.longPeriod}
              </p>
              <p
                data-testid="whatsapp-clicks-note"
                className="mt-1 text-[13px] leading-[18px] text-ink-2"
              >
                {WHATSAPP_CLICKS_NOTE}
              </p>
            </details>
          </>
        ) : (
          <p
            role="alert"
            data-testid="whatsapp-clicks-failed"
            className="mt-1 text-[13px] leading-[18px] text-error-ink"
          >
            {WHATSAPP_CLICKS_FAILED_TEXT}
          </p>
        )}
      </div>
    </section>
  );
}

export default function DashboardPage() {
  const [searchParams] = useSearchParams();
  const isDemo = searchParams.get('demo') === '1';
  const outletContext = useOutletContext() || {};
  const onLogout = outletContext.onLogout;
  const demoData = useMemo(() => (isDemo ? getDashboardDemoData() : null), [isDemo]);

  const [todayIso] = useState(() => new Date().toISOString());
  const [reloadToken, setReloadToken] = useState(0);
  const [liveState, setLiveState] = useState({
    summary: null,
    overdueAvailableRooms: [],
    waClicks30d: null,
    faqDraftCount: 0,
    pendingMaintenance: { total: 0, oldest: [] },
    incompleteRooms: { total_incomplete: 0, rooms: [] },
    rooms: [],
    property: null,
    popularRooms: [],
    popularMeta: null,
    computedAt: null,
    loading: true,
    fatalError: '',
    errors: {
      waClicks: false,
      maintenance: false,
      faqDrafts: false,
      property: false,
      popular: false,
    },
  });

  useEffect(() => {
    const prev = document.title;
    document.title = 'Ringkasan Kamar | Kost Umik Susi';
    return () => {
      document.title = prev;
    };
  }, []);

  useEffect(() => {
    if (isDemo) return undefined;
    let active = true;

    async function loadDashboard() {
      const [summaryRes, roomsRes, propertyRes, popularRes] = await Promise.allSettled([
        getAdminSummary(),
        getAdminRooms(),
        getAdminProperty(),
        getPopularRooms(),
      ]);

      if (!active) return;

      const summaryOk = summaryRes.status === 'fulfilled';
      const roomsOk = roomsRes.status === 'fulfilled';

      if (!summaryOk && !roomsOk) {
        setLiveState((prev) => ({
          ...prev,
          loading: false,
          fatalError: getAdminErrorMessage(
            roomsRes.reason || summaryRes.reason,
            'Ringkasan kamar belum bisa dimuat. Periksa sambungan lalu muat ulang.',
          ),
        }));
        return;
      }

      const summaryVal = summaryOk ? summaryRes.value : null;
      const roomsVal = roomsOk && Array.isArray(roomsRes.value) ? roomsRes.value : [];
      const propertyVal = propertyRes.status === 'fulfilled' ? propertyRes.value : null;
      const popularOk = popularRes.status === 'fulfilled';
      const popularPayload = popularOk ? popularRes.value : null;
      const popList = Array.isArray(popularPayload?.rooms)
        ? popularPayload.rooms
        : Array.isArray(popularPayload?.data)
          ? popularPayload.data
          : [];

      setLiveState({
        summary: summaryVal?.summary ?? null,
        overdueAvailableRooms: summaryVal?.overdueAvailableRooms || [],
        waClicks30d: summaryVal?.waClicks30d ?? null,
        faqDraftCount: summaryVal?.faqDraftCount ?? 0,
        pendingMaintenance: summaryVal?.pendingMaintenance || { total: 0, oldest: [] },
        incompleteRooms: summaryVal?.incompleteRooms || { total_incomplete: 0, rooms: [] },
        rooms: roomsVal,
        property: propertyVal,
        popularRooms: popList,
        popularMeta: popularPayload?.meta ?? null,
        computedAt: new Date().toISOString(),
        loading: false,
        fatalError: '',
        errors: {
          waClicks: !summaryOk,
          maintenance: !summaryOk,
          faqDrafts: !summaryOk,
          property: propertyRes.status === 'rejected',
          popular: !popularOk,
        },
      });
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [reloadToken, isDemo]);

  function handleRetry() {
    setLiveState((prev) => ({ ...prev, loading: true, fatalError: '' }));
    setReloadToken((n) => n + 1);
  }

  const summary = isDemo ? demoData.summary : liveState.summary;
  const overdueAvailableRooms = isDemo
    ? demoData.overdueAvailableRooms
    : liveState.overdueAvailableRooms;
  const waClicksRaw = isDemo ? demoData.waClicks30d : liveState.waClicks30d;
  const faqDraftCount = isDemo ? demoData.faqDraftCount : liveState.faqDraftCount;
  const pendingMaintenance = isDemo ? demoData.pendingMaintenance : liveState.pendingMaintenance;
  const incompleteRooms = isDemo ? demoData.incompleteRooms : liveState.incompleteRooms;
  const rooms = isDemo ? demoData.rooms : liveState.rooms;
  const property = isDemo ? demoData.property : liveState.property;
  const popularRooms = isDemo ? demoData.popularRooms : liveState.popularRooms;
  const popularMeta = isDemo ? demoData.popularMeta : liveState.popularMeta;
  const computedAt = isDemo ? demoData.summary.last_updated : liveState.computedAt;
  const loading = isDemo ? false : liveState.loading;
  const fatalError = isDemo ? '' : liveState.fatalError;
  const errors = isDemo ? NO_ERRORS : liveState.errors;

  const counts = useMemo(() => computeDashboardCounts(rooms, summary), [rooms, summary]);
  const recentRooms = useMemo(() => selectRecentCatalogRooms(rooms, 6), [rooms]);
  const waClicks = useMemo(() => normalizeDashboardWaClicks(waClicksRaw), [waClicksRaw]);
  const mostAsked = useMemo(
    () => normalizeDashboardMostAsked(popularRooms, popularMeta, { isDemo }),
    [popularRooms, popularMeta, isDemo],
  );
  const attentionItems = useMemo(
    () =>
      buildDashboardAttentionItems({
        counts,
        overdueAvailableRooms,
        pendingMaintenance,
        incompleteRooms,
        faqDraftCount,
        property,
        isDemo,
        errors,
      }),
    [
      counts,
      overdueAvailableRooms,
      pendingMaintenance,
      incompleteRooms,
      faqDraftCount,
      property,
      isDemo,
      errors,
    ],
  );

  const kostName = property?.name?.trim() || 'Kost Umik Susi';
  const statusTimeText = formatWibDateTime(summary?.last_updated);
  const computedTimeText = formatWibDateTime(computedAt);

  return (
    <main
      id="isi-utama"
      className="mx-auto w-full max-w-[1160px] space-y-5 px-4 pt-5 pb-6 lg:px-8 lg:pt-8"
    >
      {isDemo && <DemoBanner returnTo="/admin" />}

      <DashboardHeader kostName={kostName} today={todayIso} onLogout={onLogout} />

      {loading ? (
        <div
          role="status"
          className={`${CARD_CLASS} flex flex-col items-center justify-center gap-2 p-10 text-ink-2`}
        >
          <LoadingIcon className="h-6 w-6 text-primary" />
          <p className="text-[14px] font-medium">Memuat ringkasan kamar…</p>
        </div>
      ) : fatalError ? (
        <section
          aria-labelledby="dashboard-failed-title"
          className={`${CARD_CLASS} space-y-3 p-6 text-center`}
        >
          <span
            aria-hidden="true"
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-error-bg text-error-ink"
          >
            <InfoIcon className="h-6 w-6" />
          </span>
          <h1 id="dashboard-failed-title" className="text-[18px] leading-[26px] font-semibold text-ink">
            Ringkasan kamar belum bisa dimuat
          </h1>
          <p role="alert" className="text-[14px] leading-6 text-ink-2">
            {fatalError}
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={handleRetry}
              className={buttonClass({ variant: 'primary', size: 'md' })}
            >
              Muat ulang
            </button>
          </div>
        </section>
      ) : (
        <section aria-labelledby="dashboard-title" className="space-y-5">
          {/* Baris judul + aksi kanan desktop */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 id="dashboard-title" className={pageTitleClass}>
              {DASHBOARD_TITLE}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              {!isDemo && (
                <Link
                  to="/admin?demo=1"
                  className={buttonClass({ variant: 'outline', size: 'md' })}
                >
                  Lihat mode demo
                </Link>
              )}
              <div className="hidden lg:block">
                <Link
                  to={ADMIN_NEW_ROOM_PATH}
                  data-testid="dashboard-add-room"
                  className={buttonClass({ variant: 'primary', size: 'md' })}
                >
                  <PlusIcon className="h-4 w-4 shrink-0" />
                  <span>{ADD_ROOM_TEXT}</span>
                </Link>
              </div>
            </div>
          </div>

          {/* 3 Kotak Status + Kartu Klik WhatsApp (sejajar 4 kolom mulai 1024 px) */}
          <div className="grid gap-4 lg:grid-cols-4 lg:items-stretch lg:gap-x-4 lg:gap-y-2">
            <StatusBoxes catalogCounts={counts.catalog} draftsCount={counts.draftsCount} />
            <WhatsappClicksCard clicks={waClicks} failed={errors.waClicks || !waClicks} />
          </div>

          {/* Kartu Total Katalog & Stempel Waktu */}
          <div className={`${CARD_CLASS} space-y-2 p-4 lg:p-5`}>
            <p data-testid="room-total" className="flex items-baseline gap-2 text-ink">
              <span className="text-[28px] leading-none font-bold tabular-nums">
                {counts.catalog.all}
              </span>
              <span className="text-[15px] font-semibold">{TOTAL_LABEL}</span>
            </p>
            <p className="text-[13px] text-ink-2">{TOTAL_NOTE}</p>

            {counts.catalog.all === 0 && (
              <div className="space-y-3 pt-1">
                <p data-testid="no-active-rooms" className="text-[14px] text-ink">
                  {NO_CATALOG_ROOMS_TEXT}
                </p>
                <div className="lg:hidden">
                  <Link
                    to={ADMIN_NEW_ROOM_PATH}
                    data-testid="dashboard-empty-add-room"
                    className={buttonClass({ variant: 'primary', size: 'lg' })}
                  >
                    <PlusIcon className="h-4 w-4 shrink-0" />
                    <span>{ADD_ROOM_TEXT}</span>
                  </Link>
                </div>
              </div>
            )}

            <dl className="grid gap-2 border-t border-card-line pt-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-[13px] text-ink-3">{STATUS_TIME_LABEL}</dt>
                <dd data-testid="status-updated-at" className="font-semibold text-ink">
                  {statusTimeText && summary?.last_updated ? (
                    <time dateTime={summary.last_updated}>{statusTimeText}</time>
                  ) : (
                    NO_STATUS_TIME_TEXT
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-ink-3">{COMPUTED_TIME_LABEL}</dt>
                <dd data-testid="computed-at" className="font-semibold text-ink">
                  {computedTimeText && computedAt ? (
                    <time dateTime={computedAt}>{computedTimeText}</time>
                  ) : (
                    '-'
                  )}
                </dd>
              </div>
            </dl>
          </div>

          {/* Grid Utama: 2 kolom mulai 1280 px (Kamar di kiri, Perhatian/Aksi/Populer/Promosi di kanan) */}
          <div className="grid gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:items-start">
            <RecentRoomsCard rooms={recentRooms} catalogCounts={counts.catalog} />
            <div className="space-y-5">
              <AttentionCard items={attentionItems} />
              <QuickActions />
              <PanelMostAsked data={mostAsked} failed={errors.popular} />
              {counts.catalog.available > 0 ? <PromoteCard /> : null}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
