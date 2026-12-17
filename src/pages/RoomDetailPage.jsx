import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  getPropertySettings,
  getPublicFaqs,
  getRoomByCode,
  getRooms,
  trackCatalogVisit,
  trackRoomEvent,
} from '../services/api';
import { resolveTrafficSource } from '../utils/trafficAttribution';
import { getFacilityName } from '../utils/normalizeRoom';
import { filterRoomOnlyFacilities } from '../utils/sharedFacilities';
import {
  ROOM_STATUS_LABELS,
  bathroomLabelFromFacilities,
  formatLongWibDateTime,
  formatRupiahCompact,
  houseLabel,
  normalizeStatus,
} from '../utils/roomStatus';
import { availableFromLongText, effectiveAvailableFrom } from '../utils/availableFrom';
import { pickSimilarOrAvailableRooms } from '../utils/similarRooms';
import { pickRoomKnowItems } from '../utils/faq';
import { requestOpenChatbot } from '../utils/chatOpenRequest';
import { buildNotFoundTitle, SITE_URL } from '../utils/headMeta';
import { buildRoomJsonLd } from '../utils/jsonLd';
import { useNoIndex } from '../utils/headMetaContext';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';
import JsonLdScript from '../components/JsonLdScript';
import RoomGallery from '../components/RoomGallery';
import RoomCard from '../components/RoomCard';
import WhatsAppButton from '../components/WhatsAppButton';
import LocationSection from '../components/LocationSection';
import InlineShareSection from '../components/InlineShareSection';
import SectionEntries from '../components/SectionEntries';
import StatusPill from '../components/ui/StatusPill';
import PanelTitle from '../components/ui/PanelTitle';
import { buttonClass } from '../components/ui/buttonClass';
import {
  ArrowLeftIcon,
  BanknoteIcon,
  BathIcon,
  BedIcon,
  BoltIcon,
  BotIcon,
  CheckIcon,
  HousesIcon,
  InfoIcon,
  LoadingIcon,
  MapPinIcon,
  RulerIcon,
  ShareIcon,
  SnowflakeIcon,
  UserIcon,
} from '../components/ui/Icons';

const ChatbotWidget = lazy(() => import('../components/ChatbotWidget'));

const ROUND_BUTTON_CLASS =
  'pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full bg-surface text-ink shadow-card transition-colors hover:bg-primary-soft';

function SpecTile({ label, icon, children }) {
  return (
    <div className="relative row-span-2 grid min-w-0 grid-rows-subgrid justify-items-center pt-14 text-center lg:row-span-1 lg:flex lg:min-h-12 lg:flex-col-reverse lg:items-start lg:justify-center lg:gap-0.5 lg:pt-0 lg:pl-[62px] lg:text-left">
      <dt className="row-start-2 self-start text-[12px] leading-4 text-ink-3">
        <span
          aria-hidden="true"
          className="absolute top-0 left-1/2 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full bg-primary-soft text-primary-strong lg:top-1/2 lg:left-0 lg:translate-x-0 lg:-translate-y-1/2"
        >
          {icon}
        </span>
        {label}
      </dt>
      <dd className="row-start-1 w-full self-start text-[13px] leading-5 font-semibold break-words text-ink lg:text-[15px] lg:leading-[22px]">
        {children}
      </dd>
    </div>
  );
}

export default function RoomDetailPage() {
  const { code } = useParams();
  const [room, setRoom] = useState(null);
  const [property, setProperty] = useState(null);
  const [publicFaqs, setPublicFaqs] = useState([]);
  const [catalogRooms, setCatalogRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  const handleRetry = () => {
    setLoading(true);
    setError('');
    setReloadToken((prev) => prev + 1);
  };

  useEffect(() => {
    let active = true;
    getPropertySettings()
      .then((data) => {
        if (active) setProperty(data);
      })
      .catch(() => {
        if (active) setProperty(null);
      });
    getPublicFaqs()
      .then((list) => {
        if (active) setPublicFaqs(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (active) setPublicFaqs([]);
      });
    return () => {
      active = false;
    };
  }, []);

  // Baca daftar kamar hanya jika kamar saat ini tidak berstatus available (catalog-reach R4.7)
  useEffect(() => {
    if (!room || normalizeStatus(room.status) === 'available') {
      return;
    }
    let active = true;
    getRooms()
      .then((list) => {
        if (active) setCatalogRooms(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (active) setCatalogRooms([]);
      });
    return () => {
      active = false;
    };
  }, [room]);

  useEffect(() => {
    let active = true;

    async function loadRoom() {
      setLoading(true);
      setError('');
      try {
        const data = await getRoomByCode(code);
        if (active) {
          setRoom(data);
          if (data?.code) {
            const source = resolveTrafficSource();
            trackRoomEvent(data.code, 'room_view', source);
            trackCatalogVisit({ source, page: 'kamar' });
          }
        }
      } catch {
        if (active) {
          setRoom(null);
          setError('Detail kamar belum bisa dimuat. Periksa koneksi lalu coba muat ulang.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadRoom();
    return () => {
      active = false;
    };
  }, [code, reloadToken]);

  const isNotFound = !loading && !error && !room;
  useNoIndex(isNotFound);

  useEffect(() => {
    const prevTitle = document.title;
    if (room) {
      document.title = `Kamar ${room.code} (${room.room_type}) | ${property?.name || 'Kost Umik Susi'}`;
    } else if (isNotFound) {
      document.title = buildNotFoundTitle('room', property?.name);
    } else {
      return undefined;
    }
    return () => {
      document.title = prevTitle;
    };
  }, [room, isNotFound, property]);

  const knowItems = useMemo(
    () => pickRoomKnowItems(publicFaqs, property),
    [publicFaqs, property],
  );
  const similarResult = useMemo(
    () =>
      room && normalizeStatus(room.status) !== 'available'
        ? pickSimilarOrAvailableRooms(room, catalogRooms, 3)
        : { mode: 'none', rooms: [] },
    [room, catalogRooms],
  );

  const roomJsonLdData = useMemo(
    () => (room ? buildRoomJsonLd(room, SITE_URL) : null),
    [room],
  );

  if (loading) {
    return (
      <div data-theme="public" className="flex min-h-screen flex-col bg-page text-ink">
        <PublicHeader property={property} context="room" />
        <main className="mx-auto flex w-full max-w-[480px] flex-1 items-center justify-center px-5 py-16 md:max-w-[768px] lg:max-w-[1184px]">
          <p role="status" className="flex items-center gap-2 text-[14px] leading-5 font-medium text-ink-2">
            <LoadingIcon className="h-5 w-5 shrink-0 text-primary" />
            <span>Memuat detail kamar…</span>
          </p>
        </main>
        <PublicFooter property={property} anchorBase="/" floatingSpace={false} />
      </div>
    );
  }

  if (error || !room) {
    const showNotFound = !error && !room;
    return (
      <div data-theme="public" className="flex min-h-screen flex-col bg-page text-ink">
        <PublicHeader property={property} context="room" />
        <main
          id="isi-utama"
          tabIndex={-1}
          data-testid={showNotFound ? 'room-not-found' : 'room-load-failed'}
          className="mx-auto flex w-full max-w-[480px] flex-1 items-center justify-center px-5 py-12"
        >
          <div
            role={error ? 'alert' : undefined}
            data-testid={showNotFound ? 'room-not-found-card' : 'room-load-failed-card'}
            className="w-full space-y-4 rounded-[20px] border border-card-line bg-surface p-6 text-center shadow-card"
          >
            <span
              aria-hidden="true"
              className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary-strong"
            >
              <InfoIcon className="h-6 w-6" />
            </span>
            <div className="space-y-1.5">
              <h1 className="text-[20px] leading-7 font-bold text-ink">
                {showNotFound ? 'Kamar tidak ditemukan' : 'Detail kamar belum bisa dimuat'}
              </h1>
              <p className="text-[14px] leading-6 text-ink-2">
                {showNotFound ? (
                  <>
                    Kode kamar{' '}
                    <span className="font-semibold text-ink break-all" translate="no">
                      {code}
                    </span>{' '}
                    tidak terdaftar atau sudah tidak tersedia di katalog. Pilih kamar lain yang masih
                    tersedia di halaman utama.
                  </>
                ) : (
                  error
                )}
              </p>
            </div>
            <div className="flex flex-col gap-2.5 pt-1">
              {error && (
                <button
                  type="button"
                  onClick={handleRetry}
                  className={`${buttonClass({ variant: 'primary', size: 'lg' })} w-full`}
                >
                  Muat ulang
                </button>
              )}
              <Link
                to="/"
                className={`${buttonClass({
                  variant: showNotFound ? 'primary' : 'outline',
                  size: 'lg',
                })} w-full`}
              >
                <ArrowLeftIcon className="h-4 w-4 shrink-0" />
                <span>Kembali ke katalog</span>
              </Link>
              <button
                type="button"
                onClick={requestOpenChatbot}
                className={`${buttonClass({ variant: 'outline', size: 'md' })} w-full`}
              >
                <BotIcon className="h-4 w-4 shrink-0" />
                <span>Tanya chatbot</span>
              </button>
            </div>
          </div>
        </main>
        <PublicFooter property={property} anchorBase="/" floatingSpace={false} />
        <Suspense fallback={null}>
          <ChatbotWidget property={property} hideTrigger />
        </Suspense>
      </div>
    );
  }

  const status = normalizeStatus(room.status);
  const unconfirmed = status === 'unconfirmed';
  const statusLabel = ROOM_STATUS_LABELS[status].toLowerCase();
  const effectiveAvail = effectiveAvailableFrom(room.available_from, status);
  const availLongText = effectiveAvail ? availableFromLongText(effectiveAvail) : null;
  const hasPrice = Number.isFinite(Number(room.price_monthly)) && Number(room.price_monthly) > 0;
  const formattedPrice = hasPrice ? formatRupiahCompact(room.price_monthly) : 'Harga belum dicatat';
  const formattedDate = formatLongWibDateTime(room.updated_at);
  const bathroomLabel = bathroomLabelFromFacilities(room.facilities);
  const facilities = filterRoomOnlyFacilities(room.facilities ?? [])
    .map((facility, idx) => ({
      key: facility?.id ?? idx,
      label: getFacilityName(facility),
    }))
    .filter((item) => item.label);

  return (
    <div data-theme="public" className="flex min-h-screen flex-col bg-page text-ink">
      <JsonLdScript id="room-json-ld" data={roomJsonLdData} />
      <a
        href="#isi-utama"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-xl focus:border-2 focus:border-ink focus:bg-surface focus:px-4 focus:text-sm focus:font-semibold focus:text-ink focus:underline"
      >
        Lewati ke isi utama
      </a>

      <PublicHeader property={property} context="room" className="hidden lg:block" />

      <main
        id="isi-utama"
        tabIndex={-1}
        className="mx-auto w-full max-w-[480px] flex-1 px-5 pb-6 outline-none md:max-w-[768px] md:px-6 lg:max-w-[1184px] lg:px-8 lg:pt-6 lg:pb-14"
      >
        <div className="flex flex-col gap-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-8 lg:gap-y-6">
          <article className="contents">
            {/* Baris 1 Desktop: Kembali ke katalog */}
            <Link
              to="/"
              data-testid="room-back-link"
              className="hidden min-h-11 items-center gap-1.5 text-[13px] leading-[18px] font-semibold text-primary-strong underline underline-offset-4 hover:decoration-2 lg:col-span-12 lg:row-start-1 lg:inline-flex lg:justify-self-start"
            >
              <ArrowLeftIcon className="h-[18px] w-[18px] shrink-0" />
              <span>Kembali ke katalog</span>
            </Link>

            {/* Galeri foto */}
            <div
              data-testid="room-gallery-area"
              className="relative order-1 -mx-5 md:-mx-6 lg:order-none lg:col-span-7 lg:col-start-1 lg:row-start-2 lg:mx-0"
            >
              <RoomGallery
                key={room.code}
                photos={room.photos}
                fallbackCover={room.cover_photo}
                roomCode={room.code}
              />
              <div
                data-testid="room-gallery-actions"
                className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-between px-4 lg:top-4 lg:justify-end"
              >
                <Link
                  to="/"
                  aria-label="Kembali ke katalog"
                  data-testid="room-back-button"
                  className={`${ROUND_BUTTON_CLASS} lg:hidden`}
                >
                  <ArrowLeftIcon className="h-5 w-5 shrink-0" />
                </Link>
                <a
                  href="#bagikan"
                  aria-label="Bagikan kamar ini"
                  data-testid="room-share-button"
                  className={ROUND_BUTTON_CLASS}
                >
                  <ShareIcon className="h-5 w-5 shrink-0" />
                </a>
              </div>
            </div>

            {/* Panel ringkasan kamar (5 kolom desktop; sheet menumpang di HP/tablet) */}
            <div
              data-testid="room-card-rail"
              className="contents lg:col-span-5 lg:col-start-8 lg:row-start-2 lg:flex lg:flex-col lg:self-start"
            >
              <div
                data-testid="room-summary-panel"
                className="contents lg:flex lg:flex-col lg:gap-4 lg:rounded-[20px] lg:border lg:border-card-line lg:bg-surface lg:p-7 lg:shadow-card"
              >
                <div
                  data-testid="room-sheet"
                  className="relative z-10 order-2 -mx-5 -mt-12 space-y-3 rounded-t-[28px] rounded-b-[20px] border border-card-line bg-surface px-5 pt-6 pb-5 shadow-card md:-mx-6 md:px-6 lg:order-none lg:m-0 lg:space-y-4 lg:rounded-none lg:border-0 lg:p-0 lg:shadow-none"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill status={room.status} />
                    <span
                      data-testid="room-type-pill"
                      className="inline-flex items-center rounded-full bg-primary-soft px-2.5 py-1 text-[12px] leading-4 font-medium text-primary-strong"
                    >
                      {room.room_type}
                    </span>
                  </div>

                  <h1 className="text-ink">
                    <span className="text-[26px] leading-tight font-bold lg:text-[30px]">Kamar </span>
                    <span
                      data-testid="room-code-plate"
                      className="text-[26px] leading-tight font-bold tracking-[0.01em] break-all lg:text-[30px]"
                      translate="no"
                    >
                      {room.code}
                    </span>
                    <span className="sr-only"> · </span>
                    <span
                      data-testid="room-title"
                      className="mt-1 block text-[18px] leading-[26px] font-semibold text-balance text-ink-2"
                    >
                      {room.room_type}
                    </span>
                  </h1>

                  <p data-testid="room-house" className="flex items-center gap-1.5 text-[13px] leading-5 text-ink-3">
                    <MapPinIcon className="h-4 w-4 shrink-0" />
                    <span>{houseLabel(room.house)}</span>
                  </p>

                  {formattedDate && (
                    <p className="text-[12px] leading-4 text-ink-3">
                      {unconfirmed
                        ? 'Ketersediaan belum dikonfirmasi pengelola.'
                        : `Status diperbarui ${formattedDate}`}
                    </p>
                  )}

                  {room.description && (
                    <p className="max-w-[70ch] text-[14px] leading-6 text-ink-2">
                      {room.description}
                    </p>
                  )}

                  <div aria-hidden="true" className="hidden h-px bg-card-line lg:block" />

                  <p data-testid="room-price" className="hidden lg:block">
                    {hasPrice ? (
                      <>
                        <span className="text-[28px] leading-tight font-bold text-primary tabular-nums">
                          {formattedPrice}
                        </span>{' '}
                        <span className="text-[14px] text-ink-3">per bulan</span>
                      </>
                    ) : (
                      <span className="text-lg font-semibold text-ink-2">{formattedPrice}</span>
                    )}
                  </p>

                  {availLongText && (
                    <p data-testid="available-from" className="text-[14px] leading-5 font-semibold text-ink">
                      {availLongText}
                    </p>
                  )}

                  {unconfirmed && (
                    <p className="max-w-[60ch] text-[14px] leading-5 text-ink-2">
                      Tanyakan dulu ke pengelola apakah kamar ini masih kosong sebelum datang.
                    </p>
                  )}
                </div>

                {/* Bilah bawah WhatsApp (< 1024 px sticky) / tombol aksi Desktop */}
                <div
                  data-testid="whatsapp-bar"
                  data-sticky-bar=""
                  className="sticky bottom-0 z-20 order-10 -mx-5 mt-1 rounded-t-[20px] bg-surface px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(38,69,153,0.12)] md:-mx-6 md:px-6 lg:static lg:z-auto lg:order-none lg:mx-0 lg:mt-0 lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none print:hidden"
                >
                  <div className="flex items-center gap-2 lg:flex-col lg:items-stretch lg:gap-2.5">
                    <div className="min-w-0 flex-1 lg:hidden">
                      <p
                        data-testid="whatsapp-bar-price"
                        className={
                          hasPrice
                            ? 'text-[18px] leading-6 font-bold whitespace-nowrap text-primary tabular-nums'
                            : 'text-[14px] leading-5 font-semibold text-ink-2'
                        }
                      >
                        {formattedPrice}
                      </p>
                      <p data-testid="whatsapp-bar-note" className="text-[12px] leading-4 text-ink-3">
                        {[hasPrice ? 'per bulan' : null, statusLabel].filter(Boolean).join(', ')}
                      </p>
                    </div>

                    <div className="flex shrink-0 lg:hidden">
                      <button
                        type="button"
                        onClick={requestOpenChatbot}
                        aria-label="Tanya chatbot soal kamar ini"
                        data-testid="room-chatbot-button-compact"
                        className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-transparent bg-primary-soft text-primary-strong transition-colors hover:border-primary-strong"
                      >
                        <BotIcon className="h-5 w-5 shrink-0" />
                      </button>
                    </div>

                    <WhatsAppButton
                      room={room}
                      property={property}
                      compactMobileLabel
                      className="shrink-0 lg:w-full"
                    />

                    <div className="hidden lg:block">
                      <button
                        type="button"
                        onClick={requestOpenChatbot}
                        data-testid="room-chatbot-button"
                        className={`${buttonClass({
                          variant: 'outline',
                          size: 'lg',
                        })} w-full`}
                      >
                        <BotIcon className="h-[18px] w-[18px] shrink-0" />
                        <span>Tanya chatbot soal kamar ini</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Petak spesifikasi kamar */}
            <dl
              data-testid="room-facts"
              className={`order-3 grid grid-rows-[auto_auto] gap-x-2 gap-y-1 rounded-[20px] border border-card-line bg-surface px-3 py-4 shadow-card lg:order-none lg:col-span-12 lg:col-start-1 lg:row-start-3 lg:grid-rows-1 lg:gap-4 lg:p-6 ${
                room.size_m2 ? 'grid-cols-4' : 'grid-cols-3'
              }`}
            >
              <SpecTile label="Letak" icon={<HousesIcon className="h-6 w-6" />}>
                {houseLabel(room.house)}
              </SpecTile>
              <SpecTile label="Pendingin" icon={<SnowflakeIcon className="h-6 w-6" />}>
                {room.has_ac ? 'Ada AC' : 'Tanpa AC'}
              </SpecTile>
              <SpecTile label="Kamar mandi" icon={<BathIcon className="h-6 w-6" />}>
                {bathroomLabel}
              </SpecTile>
              {room.size_m2 ? (
                <SpecTile label="Ukuran" icon={<RulerIcon className="h-6 w-6" />}>
                  {room.size_m2} m²
                </SpecTile>
              ) : null}
            </dl>

            {/* Fasilitas kamar */}
            <section
              aria-labelledby="facilities-title"
              data-motion-section=""
              className="order-4 space-y-3 rounded-[20px] border border-card-line bg-surface p-5 shadow-card lg:order-none lg:col-span-6 lg:col-start-1 lg:row-start-4 lg:space-y-4 lg:self-stretch lg:p-6"
            >
              <PanelTitle id="facilities-title" icon={<BedIcon className="h-5 w-5" />}>
                Fasilitas kamar
              </PanelTitle>
              {facilities.length > 0 ? (
                <ul className="flex flex-wrap gap-2">
                  {facilities.map((facility) => (
                    <li
                      key={facility.key}
                      data-testid="facility"
                      className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-page px-3 py-1.5 text-[13px] leading-5 font-medium text-ink-2 lg:rounded-[10px] lg:py-2"
                    >
                      <CheckIcon className="h-4 w-4 shrink-0 text-primary" />
                      <span className="min-w-0 break-words">{facility.label}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[14px] leading-6 text-ink-2">Fasilitas belum dicatat.</p>
              )}
            </section>

            {/* Yang perlu diketahui (dari profil kost & FAQ terverifikasi aktif) */}
            {knowItems.length > 0 && (
              <section
                aria-labelledby="room-know-title"
                data-testid="room-know"
                data-motion-section=""
                className="order-5 space-y-3 rounded-[20px] border border-card-line bg-surface p-5 shadow-card lg:order-none lg:col-span-6 lg:col-start-7 lg:row-start-4 lg:space-y-4 lg:self-stretch lg:p-6"
              >
                <PanelTitle id="room-know-title" icon={<InfoIcon className="h-5 w-5" />}>
                  Yang perlu diketahui
                </PanelTitle>
                <ul className="space-y-3">
                  {knowItems.map((item) => {
                    const ItemIcon =
                      item.topic === 'listrik'
                        ? BoltIcon
                        : item.topic === 'sekamar_berdua'
                          ? UserIcon
                          : BanknoteIcon;
                    return (
                      <li key={item.topic} className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-strong"
                        >
                          <ItemIcon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[14px] leading-5 font-semibold text-ink">{item.title}</p>
                          <p className="mt-0.5 max-w-[70ch] text-[13px] leading-5 text-ink-2">
                            {item.description}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {publicFaqs.length > 0 && (
                  <Link
                    to="/biaya-dan-aturan"
                    data-testid="room-faq-link"
                    className="inline-flex min-h-11 items-center text-[13px] font-semibold text-primary-strong underline underline-offset-4 hover:decoration-2"
                  >
                    Lihat semua biaya &amp; aturan
                  </Link>
                )}
              </section>
            )}

            {/* Lokasi (8 kolom desktop) */}
            <LocationSection
              property={property}
              wideMap
              className="order-6 lg:order-none lg:col-span-8 lg:col-start-1 lg:row-start-5 lg:self-stretch"
            />

            {/* Bagikan kamar ini (4 kolom desktop) */}
            <InlineShareSection
              id="bagikan"
              heading="Bagikan kamar ini"
              label="Tautan kamar"
              title={`Kamar ${room.code}`}
              path={`/kamar/${room.code}`}
              compact
              className="order-7 lg:order-none lg:col-span-4 lg:col-start-9 lg:row-start-5 lg:self-stretch"
            />
          </article>

          {/* Kamar lain yang mirip / Kamar yang masih tersedia (hanya bila kamar saat ini terisi / belum terkonfirmasi) */}
          {similarResult.mode !== 'none' && similarResult.rooms.length > 0 && (
            <section
              aria-labelledby="similar-rooms-title"
              data-testid={similarResult.mode === 'similar' ? 'similar-rooms' : 'still-available-rooms'}
              data-motion-section=""
              className="order-8 space-y-4 lg:order-none lg:col-span-12 lg:row-start-6"
            >
              <div className="space-y-1.5">
                <h2 id="similar-rooms-title" className="text-[20px] leading-7 font-bold text-ink">
                  {similarResult.mode === 'similar'
                    ? 'Kamar lain yang mirip'
                    : 'Kamar yang masih tersedia'}
                </h2>
                <p className="rounded-xl bg-primary-soft px-3.5 py-2 text-[13px] leading-5 text-primary-strong">
                  {similarResult.mode === 'similar'
                    ? 'Kamar tersedia dengan tipe pendingin dan kamar mandi yang sama.'
                    : 'Kamar lain yang saat ini tersedia di katalog.'}
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-1">
                {similarResult.rooms.map((candidate) => (
                  <RoomCard key={candidate.id ?? candidate.code} room={candidate} />
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <PublicFooter property={property} anchorBase="/" floatingSpace={false} />
      <SectionEntries watchKey={room.code} />

      <Suspense fallback={null}>
        <ChatbotWidget roomCode={room.code} property={property} hideTrigger hasStickyBar />
      </Suspense>
    </div>
  );
}
