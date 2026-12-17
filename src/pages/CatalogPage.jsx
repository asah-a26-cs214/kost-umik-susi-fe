import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  getPopularRooms,
  getPropertySettings,
  getPublicFaqs,
  getRooms,
  trackCatalogVisit,
} from '../services/api';
import {
  extractAppliedFilterKeys,
  resolveTrafficSource,
} from '../utils/trafficAttribution';
import {
  EMPTY_CATALOG_FILTERS,
  buildActiveFilterChips,
  buildCatalogFilterSearchParams,
  hasActiveCatalogFilter,
  parseCatalogFilterParams,
} from '../utils/catalogSearch';
import { filterRooms } from '../utils/normalizeRoom';
import { buildPublicSharedFacilities } from '../utils/sharedFacilities';
import {
  pickHomeHighlights,
  pickSurveyFaq,
  sortFaqs,
} from '../utils/faq';
import {
  WHATSAPP_MISSING_NOTE,
  buildGeneralWaUrl,
  formatRupiahCompact,
  normalizeStatus,
} from '../utils/roomStatus';
import { buildSurveyWaMessage } from '../utils/whatsapp';
import { SITE_URL } from '../utils/headMeta';
import { buildHomeJsonLd } from '../utils/jsonLd';
import { requestOpenChatbot } from '../utils/chatOpenRequest';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';
import JsonLdScript from '../components/JsonLdScript';
import CatalogSearch from '../components/CatalogSearch';
import RoomCard from '../components/RoomCard';
import LocationSection from '../components/LocationSection';
import InlineShareSection from '../components/InlineShareSection';
import SectionEntries from '../components/SectionEntries';
import StatusPill from '../components/ui/StatusPill';
import PanelTitle from '../components/ui/PanelTitle';
import { ACCENT_ON_PRIMARY_PILL, buttonClass } from '../components/ui/buttonClass';
import {
  ArrowRightIcon,
  BanknoteIcon,
  BathIcon,
  BoltIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ClockIcon,
  CloseIcon,
  HomeIcon,
  HousesIcon,
  InfoIcon,
  LoadingIcon,
  LockIcon,
  MessageIcon,
  PlusIcon,
  RotateIcon,
  SearchIcon,
  ShieldIcon,
  SlidersIcon,
  SnowflakeIcon,
  StarIcon,
  UserIcon,
} from '../components/ui/Icons';

const ChatbotWidget = lazy(() => import('../components/ChatbotWidget'));

const HIGHLIGHTS = [
  {
    Icon: UserIcon,
    title: 'Tanpa jaminan KTP',
    description: 'KTP tidak ditahan oleh pengelola; cukup tunjukkan identitas saat pendaftaran.',
  },
  {
    Icon: ClockIcon,
    title: 'Bebas jam malam',
    description: 'Tidak ada batasan jam pulang; setiap penghuni memegang kunci gerbang masing-masing.',
  },
  {
    Icon: BoltIcon,
    title: 'Listrik termasuk harga kamar',
    description:
      'Pemakaian listrik standar sudah termasuk. Perangkat berdaya besar perlu dikonfirmasi ke pengelola.',
  },
  {
    Icon: ShieldIcon,
    title: 'Keamanan lingkungan terjaga',
    description: 'Area kost dilengkapi pagar gerbang terkunci dengan akses mandiri bagi setiap penghuni.',
  },
];

const RULES_FAQ = [
  {
    id: 'gender',
    question: 'Kost ini untuk putra atau putri?',
    answer: 'Kost Umik Susi diperuntukkan khusus bagi penghuni putra (mahasiswa maupun pekerja).',
  },
  {
    id: 'double',
    question: 'Boleh tinggal sekamar berdua?',
    answer:
      'Secara standar satu kamar untuk satu penghuni. Konfirmasi langsung ke pengelola bila ada kebutuhan khusus.',
  },
  {
    id: 'curfew',
    question: 'Apakah ada jam malam?',
    answer:
      'Tidak ada jam malam. Setiap penghuni mendapatkan kunci gerbang dan tetap menjaga ketenangan lingkungan.',
  },
  {
    id: 'electricity',
    question: 'Apakah listrik termasuk harga kamar?',
    answer:
      'Ya, pemakaian listrik standar sudah termasuk biaya bulanan. Perangkat elektronik tambahan berdaya besar perlu dikonfirmasi ke pengelola.',
  },
  {
    id: 'deposit',
    question: 'Apakah ada uang muka atau jaminan?',
    answer:
      'Tanyakan langsung kepada pengelola melalui WhatsApp untuk ketentuan pembayaran awal dan jadwal masuk.',
  },
];

const STATUS_TILE_STYLE = {
  available: {
    className: 'border-[1.5px] border-available-ink bg-available-bg text-available-ink',
    Icon: CheckIcon,
    word: 'tersedia',
  },
  occupied: {
    className: 'border-[1.5px] border-transparent bg-occupied-soft-bg text-occupied-soft-ink',
    Icon: LockIcon,
    word: 'terisi',
  },
  unconfirmed: {
    className:
      'border-[1.5px] border-dashed border-unconfirmed-line bg-unconfirmed-bg text-unconfirmed-ink',
    Icon: InfoIcon,
    word: 'belum terkonfirmasi',
  },
};

function SelectRow({ id, label, Icon, value, onChange, options }) {
  return (
    <div className="relative flex min-h-14 items-center gap-3 rounded-xl border border-control-line bg-surface pr-9 pl-3 transition-colors hover:border-primary has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink">
      <span
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-strong"
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <label htmlFor={id} className="pt-1.5 text-[12px] leading-4 font-medium text-ink-3">
          {label}
        </label>
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="-mt-1 min-h-11 w-full cursor-pointer appearance-none truncate bg-transparent text-[13px] leading-[18px] font-medium text-ink focus-visible:outline-none"
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </span>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-2" />
    </div>
  );
}

function roomsInfoCountText(occupiedCount, unconfirmedCount) {
  const parts = [];
  if (occupiedCount > 0) parts.push(`${occupiedCount} kamar terisi`);
  if (unconfirmedCount > 0) parts.push(`${unconfirmedCount} kamar belum terkonfirmasi`);
  if (parts.length === 0) {
    return 'Hubungi pengelola untuk menanyakan fasilitas kamar atau menjadwalkan survei lokasi.';
  }
  return `${parts.join(' dan ')} saat ini. Tanyakan ke pengelola untuk info kamar yang akan kosong.`;
}

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const appliedFilters = useMemo(() => parseCatalogFilterParams(searchParams), [searchParams]);
  const filterKey = useMemo(
    () => buildCatalogFilterSearchParams(appliedFilters).toString(),
    [appliedFilters],
  );
  const [draftState, setDraftState] = useState(null);
  const formFilters =
    draftState && draftState.key === filterKey ? draftState.values : appliedFilters;

  const updateFormFilters = (updater) => {
    setDraftState((prev) => {
      const base = prev && prev.key === filterKey ? prev.values : appliedFilters;
      return { key: filterKey, values: updater(base) };
    });
  };

  const [allRooms, setAllRooms] = useState([]);
  const [popularRooms, setPopularRooms] = useState([]);
  const [popularMeta, setPopularMeta] = useState(null);
  const [popularLoading, setPopularLoading] = useState(true);
  const [popularError, setPopularError] = useState(false);
  const [publicFaqs, setPublicFaqs] = useState([]);
  const [faqsFailed, setFaqsFailed] = useState(false);
  const [property, setProperty] = useState(undefined);
  const [reloadToken, setReloadToken] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const source = resolveTrafficSource();
    trackCatalogVisit({ source, page: 'katalog' });

    getPropertySettings()
      .then((data) => {
        if (active) setProperty(data);
      })
      .catch(() => {
        if (active) setProperty(null);
      });

    getPopularRooms()
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.rooms)
          ? res.rooms
          : Array.isArray(res?.data)
            ? res.data
            : [];
        setPopularRooms(list);
        setPopularMeta(res?.meta ?? null);
        setPopularError(false);
      })
      .catch(() => {
        if (active) {
          setPopularRooms([]);
          setPopularMeta(null);
          setPopularError(true);
        }
      })
      .finally(() => {
        if (active) setPopularLoading(false);
      });

    getPublicFaqs()
      .then((list) => {
        if (active) {
          setPublicFaqs(Array.isArray(list) ? sortFaqs(list) : []);
          setFaqsFailed(false);
        }
      })
      .catch(() => {
        if (active) {
          setPublicFaqs([]);
          setFaqsFailed(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchAllRooms() {
      try {
        const data = await getRooms();
        if (active) {
          const list = Array.isArray(data) ? data : [];
          setAllRooms(list);
          setError('');
        }
      } catch {
        if (active) {
          setError('Daftar kamar belum bisa dimuat. Periksa koneksi lalu coba muat ulang.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchAllRooms();
    return () => {
      active = false;
    };
  }, [reloadToken]);

  const availableCount = useMemo(
    () => allRooms.filter((r) => r.status === 'available').length,
    [allRooms],
  );
  const occupiedCount = useMemo(
    () => allRooms.filter((r) => r.status === 'occupied').length,
    [allRooms],
  );
  const unconfirmedCount = useMemo(
    () => allRooms.filter((r) => r.status !== 'available' && r.status !== 'occupied').length,
    [allRooms],
  );

  // Harga "Mulai dari" dari kamar tersedia dengan harga > 0
  const startingPrice = useMemo(() => {
    const prices = allRooms
      .filter((r) => r.status === 'available')
      .map((r) => Number(r.price_monthly))
      .filter((n) => Number.isFinite(n) && n > 0);
    return prices.length > 0 ? Math.min(...prices) : null;
  }, [allRooms]);

  const hasActiveFilter = useMemo(
    () => hasActiveCatalogFilter(appliedFilters),
    [appliedFilters],
  );

  const displayedRooms = useMemo(() => {
    if (!hasActiveFilter) {
      return allRooms.filter((r) => r.status === 'available');
    }
    return filterRooms(allRooms, {
      ac: appliedFilters.ac,
      house: appliedFilters.house,
      bathroom: appliedFilters.bathroom,
      max_price: appliedFilters.max_price,
      price_operator: appliedFilters.price_operator,
      status: appliedFilters.onlyAvailable ? 'available' : '',
    });
  }, [allRooms, appliedFilters, hasActiveFilter]);

  const statusGroups = useMemo(() => {
    const front = allRooms.filter((r) => r.house === 'depan');
    const back = allRooms.filter((r) => r.house === 'belakang');
    const other = allRooms.filter((r) => r.house !== 'depan' && r.house !== 'belakang');
    return [
      { key: 'depan', label: 'Rumah depan', rooms: front },
      { key: 'belakang', label: 'Rumah belakang', rooms: back },
      { key: 'lainnya', label: 'Letak belum dicatat', rooms: other },
    ].filter((g) => g.rooms.length > 0);
  }, [allRooms]);

  const activeFilterChips = useMemo(
    () => buildActiveFilterChips(appliedFilters),
    [appliedFilters],
  );
  const hasBudgetFilter = Boolean(appliedFilters.max_price);

  const propertyName = property?.name || 'Kost Umik Susi';
  const hasPublicFaqs = !faqsFailed && publicFaqs.length > 0;
  const dynamicHighlights = useMemo(
    () => (hasPublicFaqs ? pickHomeHighlights(publicFaqs, property) : []),
    [hasPublicFaqs, publicFaqs, property],
  );
  const homeFaqItems = useMemo(
    () => (hasPublicFaqs ? publicFaqs.slice(0, 5) : RULES_FAQ),
    [hasPublicFaqs, publicFaqs],
  );
  const surveyFaq = useMemo(
    () => (hasPublicFaqs ? pickSurveyFaq(publicFaqs) : null),
    [hasPublicFaqs, publicFaqs],
  );
  const sharedFacilities = useMemo(
    () => buildPublicSharedFacilities(property),
    [property],
  );
  const heroHeadingText =
    property?.gender === 'putri'
      ? 'Kost putri dekat kampus UPN Surabaya'
      : property?.gender === 'campur'
        ? 'Kost dekat kampus UPN Surabaya'
        : 'Kost putra dekat kampus UPN Surabaya';
  const waGeneralUrl = buildGeneralWaUrl(property);
  const waSurveyUrl = buildGeneralWaUrl(property, buildSurveyWaMessage(propertyName));

  const applyCatalogFilters = (nextFilters, { scrollToRooms = true } = {}) => {
    setDraftState(null);
    setSearchParams(buildCatalogFilterSearchParams(nextFilters, searchParams));
    const filterKeys = extractAppliedFilterKeys(nextFilters);
    if (filterKeys.length > 0) {
      trackCatalogVisit({ source: resolveTrafficSource(), page: null, filters: filterKeys });
    }
    if (scrollToRooms) {
      const target = document.getElementById('kamar');
      if (target) {
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
      }
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    applyCatalogFilters({
      ...formFilters,
      max_price: appliedFilters.max_price,
      price_operator: appliedFilters.price_operator,
    });
  };

  const handleSentenceSearch = (nextFilters) => {
    applyCatalogFilters(nextFilters);
  };

  const handleResetFilters = () => {
    applyCatalogFilters(EMPTY_CATALOG_FILTERS, { scrollToRooms: false });
  };

  const handleRemoveChip = (key) => {
    const nextFilters =
      key === 'max_price'
        ? { ...appliedFilters, max_price: '', price_operator: 'lte' }
        : key === 'onlyAvailable'
          ? { ...appliedFilters, onlyAvailable: false }
          : { ...appliedFilters, [key]: '' };
    applyCatalogFilters(nextFilters, { scrollToRooms: false });
  };

  const handleRetry = () => {
    setLoading(true);
    setError('');
    setReloadToken((prev) => prev + 1);
  };

  const showZeroAvailableState =
    !loading && !error && !hasActiveFilter && allRooms.length > 0 && availableCount === 0;
  const showSideInfoCard =
    !loading &&
    !error &&
    !hasActiveFilter &&
    availableCount === 1 &&
    (occupiedCount > 0 || unconfirmedCount > 0);
  const roomSectionTitle = hasActiveFilter ? 'Hasil saringan' : 'Kamar tersedia';

  const homeJsonLdData = useMemo(
    () =>
      buildHomeJsonLd({
        baseUrl: SITE_URL,
        name: property?.name || 'Kost Umik Susi',
        address:
          property?.address ||
          'Jl. Medokan Asri Timur IV No.28, Kali Rungkut, Kec. Rungkut, Surabaya, Jawa Timur 60293',
        city: 'Surabaya',
      }),
    [property],
  );

  const mobileSummaryLabel =
    activeFilterChips.length > 0 ? `Pilih saringan · ${activeFilterChips.length}` : 'Pilih saringan';

  return (
    <div data-theme="public" className="flex min-h-screen flex-col bg-page text-ink">
      <JsonLdScript id="home-json-ld" data={homeJsonLdData} />
      <a
        href="#isi-utama"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-xl focus:border-2 focus:border-ink focus:bg-surface focus:px-4 focus:text-sm focus:font-semibold focus:text-ink focus:underline"
      >
        Lewati ke isi utama
      </a>

      <PublicHeader property={property} context="catalog" />

      <main
        id="isi-utama"
        tabIndex={-1}
        className="mx-auto w-full max-w-[480px] flex-1 px-5 pt-4 pb-12 outline-none md:max-w-[960px] md:px-6 md:pt-6 lg:max-w-[1184px] lg:px-8 lg:pt-12 lg:pb-16"
      >
        {!import.meta.env.VITE_API_BASE_URL && (
          <p
            role="status"
            className="mb-4 rounded-xl bg-simulated-bg px-4 py-2.5 text-[13px] leading-5 font-medium text-simulated-ink"
          >
            Mode simulasi lokal aktif karena <code className="font-mono">VITE_API_BASE_URL</code> belum diatur.
          </p>
        )}

        {/* Banner Beranda v5 + Kartu Cari Kamar menumpang */}
        <section id="beranda" aria-labelledby="catalog-hero-title" data-testid="catalog-hero">
          <div
            data-testid="hero-banner"
            className="relative overflow-hidden rounded-3xl bg-primary px-5 pt-6 pb-16 md:grid md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-center md:gap-x-8 md:px-8 md:pt-9 md:pb-16 lg:rounded-[32px] lg:px-12 lg:pt-12 lg:pb-[104px]"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full bg-surface/10"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 left-1/3 h-32 w-32 rounded-full bg-surface/5"
            />

            <div className="on-primary relative space-y-3">
              <span
                aria-hidden="true"
                className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface/15 text-surface lg:hidden"
              >
                <HomeIcon className="h-7 w-7" />
              </span>

              {!loading && !error && availableCount > 0 && (
                <p data-testid="hero-chip-available" className={ACCENT_ON_PRIMARY_PILL}>
                  <CheckIcon className="h-4 w-4 shrink-0" />
                  <span>
                    {`${availableCount} kamar tersedia`}
                    <span className="hidden lg:inline"> sekarang</span>
                  </span>
                </p>
              )}

              <h1
                id="catalog-hero-title"
                className="text-[30px] leading-[38px] font-bold tracking-[-0.6px] text-balance text-surface lg:text-[48px] lg:leading-[58px] lg:tracking-[-1px]"
              >
                {heroHeadingText}
              </h1>

              <p className="max-w-[44ch] text-[13px] leading-5 text-surface md:text-[15px] md:leading-6">
                Cek foto, harga bulanan, fasilitas, dan status kamar sebelum datang atau menghubungi pengelola.
              </p>
            </div>

            <div data-testid="hero-facts" className="relative hidden md:block">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-0 hidden h-60 w-60 -translate-y-1/2 items-center justify-center rounded-full bg-surface/15 text-surface xl:flex"
              >
                <HousesIcon className="h-24 w-24" />
              </span>

              <div className="relative flex flex-col gap-3 lg:ml-auto lg:max-w-[240px] xl:ml-0 xl:pt-4">
                <div className="flex items-start gap-3 rounded-2xl bg-surface px-4 py-3 text-ink shadow-card">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-strong"
                  >
                    <BoltIcon className="h-5 w-5" />
                  </span>
                  <span className="flex flex-col items-start">
                    <span className="text-[15px] leading-[22px] font-semibold">
                      Listrik termasuk harga kamar
                    </span>
                    <Link
                      to="/biaya-dan-aturan"
                      data-testid="hero-electricity-faq-link"
                      className="inline-flex min-h-11 items-center text-[13px] font-medium text-primary-strong underline underline-offset-4 transition-colors hover:decoration-2"
                    >
                      Lihat biaya &amp; aturan kost
                    </Link>
                  </span>
                </div>

                {!loading && !error && startingPrice !== null && (
                  <p
                    data-testid="hero-starting-price"
                    className="flex flex-col rounded-2xl bg-surface px-4 py-3 shadow-card"
                  >
                    <span className="text-[12px] leading-4 font-medium text-ink-3">Mulai dari</span>
                    <span className="flex items-baseline gap-1">
                      <span className="text-[20px] leading-7 font-bold tracking-[-0.2px] text-primary tabular-nums">
                        {formatRupiahCompact(startingPrice)}
                      </span>
                      <span className="text-[12px] leading-4 font-medium text-ink-3">/bln</span>
                    </span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Kartu Cari Kamar (menumpang di bawah banner): Cari dengan kalimat + Pilih saringan */}
          <div
            id="catalog-search-card"
            data-testid="catalog-search-card"
            className="relative z-20 mx-0 -mt-10 space-y-4 rounded-[20px] border border-card-line bg-surface p-4 shadow-card md:mx-4 lg:mx-8 lg:-mt-14 lg:p-6"
          >
            <CatalogSearch onApplyFilters={handleSentenceSearch} />

            <div className="border-t border-card-line pt-4">
              <details className="filter-details group">
                <summary
                  data-testid="mobile-filter-toggle"
                  className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-xl border border-control-line bg-surface px-3 text-[14px] leading-5 font-semibold text-ink transition-colors hover:border-primary md:hidden [&::-webkit-details-marker]:hidden"
                >
                  <span className="inline-flex items-center gap-2">
                    <SlidersIcon className="h-4 w-4 shrink-0 text-primary-strong" />
                    <span>{mobileSummaryLabel}</span>
                  </span>
                  <ChevronDownIcon className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
                </summary>

                <form
                  onSubmit={handleSearchSubmit}
                  aria-label="Pilih saringan"
                  data-testid="room-filter-form"
                  className="mt-3 md:mt-0 md:grid md:grid-cols-3 md:items-center md:gap-3 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto_auto]"
                >
                  <h2 className="hidden text-[15px] leading-[22px] font-semibold text-ink md:col-span-full md:block">
                    Pilih saringan
                  </h2>

                  <div className="space-y-2.5 md:contents">
                    <SelectRow
                      id="filter-ac"
                      label="Pendingin"
                      Icon={SnowflakeIcon}
                      value={formFilters.ac}
                      onChange={(val) => updateFormFilters((prev) => ({ ...prev, ac: val }))}
                      options={[
                        { value: '', label: 'Semua' },
                        { value: 'true', label: 'AC' },
                        { value: 'false', label: 'Non-AC' },
                      ]}
                    />
                    <SelectRow
                      id="filter-house"
                      label="Rumah"
                      Icon={HousesIcon}
                      value={formFilters.house}
                      onChange={(val) => updateFormFilters((prev) => ({ ...prev, house: val }))}
                      options={[
                        { value: '', label: 'Semua' },
                        { value: 'depan', label: 'Rumah depan' },
                        { value: 'belakang', label: 'Rumah belakang' },
                      ]}
                    />
                    <SelectRow
                      id="filter-bathroom"
                      label="Kamar mandi"
                      Icon={BathIcon}
                      value={formFilters.bathroom}
                      onChange={(val) => updateFormFilters((prev) => ({ ...prev, bathroom: val }))}
                      options={[
                        { value: '', label: 'Semua' },
                        { value: 'inside', label: 'Kamar mandi dalam' },
                        { value: 'outside', label: 'Kamar mandi luar' },
                      ]}
                    />

                    <label
                      htmlFor="filter-only-available"
                      className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-control-line bg-surface px-3 text-[13px] leading-[18px] font-medium text-ink transition-colors hover:border-primary"
                    >
                      <input
                        id="filter-only-available"
                        type="checkbox"
                        checked={formFilters.onlyAvailable}
                        onChange={(e) =>
                          updateFormFilters((prev) => ({ ...prev, onlyAvailable: e.target.checked }))
                        }
                        className="h-5 w-5 shrink-0 accent-primary"
                      />
                      <span className="whitespace-nowrap">Hanya yang tersedia</span>
                    </label>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 md:col-span-2 md:mt-0 md:justify-end lg:col-span-1 lg:flex-nowrap">
                    {hasActiveFilter && (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className={buttonClass({ variant: 'soft', size: 'md' })}
                      >
                        Reset
                      </button>
                    )}
                    <button
                      type="submit"
                      className={`${buttonClass({ variant: 'outline', size: 'lg' })} w-full md:w-auto ${
                        hasActiveFilter ? 'flex-1 md:flex-none' : ''
                      }`}
                    >
                      Cari kamar
                    </button>
                  </div>
                </form>
              </details>

              {activeFilterChips.length > 0 && (
                <div
                  data-testid="active-filter-chips"
                  className="motion-trail mt-3 flex flex-wrap gap-2 md:hidden"
                >
                  {activeFilterChips.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() => handleRemoveChip(chip.key)}
                      aria-label={`Hapus saringan ${chip.label}`}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary-soft px-3.5 text-[13px] leading-[18px] font-medium text-primary-strong hover:underline"
                    >
                      <span>{chip.label}</span>
                      <CloseIcon className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Bagian Daftar Kamar & Grid Status */}
        <div className="mt-10 space-y-10 lg:mt-16 lg:space-y-16">
          {showZeroAvailableState ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              <div className="space-y-6 lg:col-span-8">
                <section
                  id="kamar"
                  aria-labelledby="zero-available-title"
                  className="scroll-mt-20 space-y-4 rounded-[20px] bg-primary-soft p-5 lg:p-6"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-surface text-primary-strong shadow-card"
                  >
                    <ClockIcon className="h-5 w-5" />
                  </span>
                  <div className="space-y-1.5">
                    <h2
                      id="zero-available-title"
                      className="text-[18px] leading-[26px] font-semibold text-ink"
                    >
                      Belum ada kamar yang kosong
                    </h2>
                    <p className="max-w-[70ch] text-[15px] leading-6 text-ink-2">
                      {roomsInfoCountText(occupiedCount, unconfirmedCount)}
                    </p>
                  </div>
                  <div className="flex flex-col items-start gap-2 pt-1">
                    {waGeneralUrl && (
                      <a
                        href={waGeneralUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${buttonClass({ variant: 'outline', size: 'lg' })} w-full sm:w-auto`}
                      >
                        <MessageIcon className="h-5 w-5 shrink-0" />
                        <span>Tanya pengelola</span>
                      </a>
                    )}
                    <a
                      href="#status-kamar"
                      className="inline-flex min-h-11 items-center gap-1 text-[13px] leading-[18px] font-semibold text-primary-strong underline underline-offset-4 hover:decoration-2"
                    >
                      <span>Lihat status semua kamar</span>
                      <ChevronDownIcon className="h-4 w-4 shrink-0" />
                    </a>
                  </div>
                </section>

                <StatusGridSection allRooms={allRooms} statusGroups={statusGroups} />
              </div>

              <div className="lg:col-span-4">
                <HighlightsSection items={dynamicHighlights.length > 0 ? dynamicHighlights : null} />
              </div>
            </div>
          ) : (
            <>
              {/* Daftar Kamar */}
              <section
                id="kamar"
                aria-labelledby="kamar-heading"
                className="scroll-mt-20 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
              >
                <div className={showSideInfoCard ? 'lg:col-span-8' : 'lg:col-span-12'}>
                  <div className="mb-4 space-y-1">
                    <h2
                      id="kamar-heading"
                      className="text-[22px] leading-[30px] font-bold text-ink lg:text-[26px] lg:leading-[36px]"
                    >
                      {roomSectionTitle}
                    </h2>

                    {!loading && !error && (
                      <p data-testid="filter-result-count" className="text-[13px] leading-5 text-ink-3">
                        {hasActiveFilter
                          ? `Menampilkan ${displayedRooms.length} dari ${allRooms.length} kamar.`
                          : `Menampilkan ${displayedRooms.length} kamar.`}
                      </p>
                    )}

                    {!loading && !error && hasActiveFilter && (
                      <p data-testid="catalog-criteria" className="text-[14px] leading-6 text-ink-2">
                        {activeFilterChips.map((chip) => chip.label).join(' · ')}
                        {!appliedFilters.onlyAvailable && ' · Semua status'}
                      </p>
                    )}

                    {!loading && !error && allRooms.length > 0 && (
                      <div className="flex flex-wrap items-center gap-4 pt-1">
                        {!hasActiveFilter ? (
                          <a
                            href="#status-kamar"
                            className="inline-flex min-h-11 items-center text-[14px] leading-5 font-semibold text-primary-strong underline underline-offset-4 hover:decoration-2"
                          >
                            Lihat semua {allRooms.length} kamar
                          </a>
                        ) : (
                          <>
                            {hasBudgetFilter && (
                              <button
                                type="button"
                                onClick={() => handleRemoveChip('max_price')}
                                data-testid="remove-budget-filter"
                                className="inline-flex min-h-11 items-center text-[14px] leading-5 font-semibold text-primary-strong underline underline-offset-4 hover:decoration-2"
                              >
                                Hapus batas harga
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={handleResetFilters}
                              className="inline-flex min-h-11 items-center gap-1.5 text-[14px] leading-5 font-semibold text-primary-strong underline underline-offset-4 hover:decoration-2"
                            >
                              <RotateIcon className="h-4 w-4 shrink-0" />
                              <span>Reset saringan</span>
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {loading ? (
                    <div className="min-h-[60svh] space-y-4">
                      <p
                        role="status"
                        className="flex items-center gap-2 text-[13px] leading-5 font-medium text-ink-2"
                      >
                        <LoadingIcon className="h-4 w-4 shrink-0 text-primary" />
                        <span>Memuat daftar kamar…</span>
                      </p>
                      <div aria-hidden="true" className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-1">
                        {[0, 1].map((idx) => (
                          <div
                            key={idx}
                            className="flex flex-col gap-3 rounded-[20px] border border-card-line bg-surface p-3 shadow-card lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-5 xl:grid-cols-[340px_minmax(0,1fr)]"
                          >
                            <div className="h-[180px] w-full rounded-2xl bg-photo lg:h-[220px]" />
                            <div className="space-y-3 p-1">
                              <div className="h-5 w-40 rounded-lg bg-card-line" />
                              <div className="h-4 w-56 rounded-lg bg-card-line" />
                              <div className="h-4 w-32 rounded-lg bg-card-line" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : error ? (
                    <div
                      role="alert"
                      data-testid="catalog-failed"
                      className="space-y-4 rounded-[20px] border border-card-line bg-surface p-6 text-center shadow-card"
                    >
                      <span
                        aria-hidden="true"
                        className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary-strong"
                      >
                        <InfoIcon className="h-6 w-6" />
                      </span>
                      <div className="space-y-1">
                        <h3 className="text-[18px] leading-[26px] font-semibold text-ink">
                          Daftar kamar belum bisa dimuat
                        </h3>
                        <p className="mx-auto max-w-[50ch] text-[15px] leading-6 text-ink-2">
                          {error}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleRetry}
                        className={`${buttonClass({ variant: 'outline', size: 'lg' })} w-full sm:w-auto`}
                      >
                        Muat ulang
                      </button>
                    </div>
                  ) : displayedRooms.length === 0 ? (
                    <div
                      data-testid="filter-empty"
                      className="space-y-3 rounded-[20px] border border-card-line bg-surface p-5 text-ink shadow-card"
                    >
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary-strong"
                      >
                        <SearchIcon className="h-5 w-5" />
                      </span>
                      <div className="space-y-1">
                        <h3 className="text-[16px] leading-6 font-semibold text-ink">
                          {hasActiveFilter
                            ? 'Tidak ada kamar yang cocok'
                            : 'Belum ada kamar yang bisa ditampilkan'}
                        </h3>
                        <p className="max-w-[56ch] text-[13px] leading-5 text-ink-2">
                          {hasActiveFilter
                            ? 'Coba hapus salah satu saringan atau lihat semua kamar.'
                            : 'Hubungi pengelola lewat WhatsApp untuk menanyakan ketersediaan terbaru.'}
                        </p>
                      </div>
                      {hasActiveFilter && allRooms.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {hasBudgetFilter && (
                            <button
                              type="button"
                              onClick={() => handleRemoveChip('max_price')}
                              className={buttonClass({ variant: 'outline', size: 'md' })}
                            >
                              Hapus batas harga
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleResetFilters}
                            className={buttonClass({ variant: 'soft', size: 'md' })}
                          >
                            Reset
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div
                      data-filtered={hasActiveFilter ? 'true' : undefined}
                      className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-1"
                    >
                      {displayedRooms.map((room, idx) => (
                        <RoomCard key={room.id ?? room.code} room={room} priority={idx < 3} />
                      ))}
                    </div>
                  )}
                </div>

                {showSideInfoCard && (
                  <aside className="space-y-4 rounded-[20px] bg-primary-soft p-5 lg:col-span-4 lg:mt-14 lg:p-6">
                    <span
                      aria-hidden="true"
                      className="flex h-11 w-11 items-center justify-center rounded-full bg-surface text-primary-strong shadow-card"
                    >
                      <ClockIcon className="h-5 w-5" />
                    </span>
                    <div className="space-y-1.5">
                      <h3 className="text-[18px] leading-[26px] font-semibold text-ink">
                        Kamar lain sedang terisi
                      </h3>
                      <p className="text-[14px] leading-6 text-ink-2">
                        {roomsInfoCountText(occupiedCount, unconfirmedCount)}
                      </p>
                    </div>
                    <div className="flex flex-col items-start gap-2">
                      {waGeneralUrl && (
                        <a
                          href={waGeneralUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`${buttonClass({ variant: 'outline', size: 'md' })} w-full`}
                        >
                          <MessageIcon className="h-4 w-4 shrink-0" />
                          <span>Tanya pengelola</span>
                        </a>
                      )}
                      <a
                        href="#status-kamar"
                        className="inline-flex min-h-11 items-center gap-1 text-[13px] leading-[18px] font-semibold text-primary-strong underline underline-offset-4 hover:decoration-2"
                      >
                        <span>Lihat status semua kamar</span>
                        <ChevronDownIcon className="h-4 w-4 shrink-0" />
                      </a>
                    </div>
                  </aside>
                )}
              </section>

              {/* Status semua kamar (8/12) + Kenapa di sini (4/12) */}
              {!loading && !error && allRooms.length > 0 && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                  <div className="lg:col-span-8">
                    <StatusGridSection allRooms={allRooms} statusGroups={statusGroups} />
                  </div>
                  <div className="lg:col-span-4">
                    <HighlightsSection items={dynamicHighlights.length > 0 ? dynamicHighlights : null} />
                  </div>
                </div>
              )}
            </>
          )}

          {/* Fasilitas bersama untuk semua penghuni (ditampilkan sekali di beranda, bukan per kamar) */}
          {sharedFacilities.length > 0 && (
            <section
              id="fasilitas-bersama"
              data-motion-section=""
              aria-labelledby="shared-facilities-heading"
              data-testid="shared-facilities-section"
              className="scroll-mt-20 space-y-3 rounded-[20px] border border-card-line bg-surface p-5 shadow-card lg:p-6"
            >
              <PanelTitle id="shared-facilities-heading" icon={<HousesIcon className="h-5 w-5" />}>
                Fasilitas untuk semua penghuni
              </PanelTitle>
              <p className="max-w-[70ch] text-[13px] leading-5 text-ink-2">
                Berlaku untuk seluruh penghuni di semua kamar {propertyName}.
              </p>
              <ul className="flex flex-wrap gap-2">
                {sharedFacilities.map((label) => (
                  <li
                    key={label}
                    data-testid="shared-facility-item"
                    className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-page px-3 py-1.5 text-[13px] leading-5 font-medium text-ink-2 lg:rounded-[10px] lg:py-2"
                  >
                    <CheckIcon className="h-4 w-4 shrink-0 text-primary" />
                    <span className="min-w-0 break-words">{label}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Paling banyak ditanyakan (klik tombol WhatsApp 30 hari WIB) */}
          <section
            data-motion-section=""
            aria-labelledby="most-asked-heading"
            data-testid="most-asked-rooms"
            className="min-h-32 space-y-4 rounded-[20px] border border-card-line bg-surface p-5 shadow-card lg:p-6"
          >
            <PanelTitle id="most-asked-heading" icon={<StarIcon className="h-5 w-5" />}>
              Paling banyak ditanyakan
            </PanelTitle>

            {popularLoading ? (
              <p role="status" className="flex items-center gap-2 text-[13px] leading-5 font-medium text-ink-2">
                <LoadingIcon className="h-4 w-4 shrink-0 text-primary" />
                <span>Memuat daftar paling banyak ditanyakan…</span>
              </p>
            ) : popularError ? (
              <p role="alert" className="rounded-xl bg-error-bg px-3.5 py-2.5 text-[13px] leading-5 font-medium text-error-ink">
                Daftar paling banyak ditanyakan belum bisa dimuat saat ini.
              </p>
            ) : (
              <>
                <div className="space-y-0.5 text-[13px] leading-5 text-ink-2">
                  <p>{popularMeta?.source_label || 'Jumlah klik tombol WhatsApp di katalog ini'}</p>
                  {popularMeta?.period && (
                    <p className="text-[12px] leading-4 text-ink-3">{popularMeta.period}</p>
                  )}
                </div>

                {popularRooms.length === 0 ? (
                  <p data-testid="most-asked-empty" className="text-[14px] leading-6 text-ink-2">
                    {popularMeta?.empty_message || 'Belum ada klik tombol WhatsApp pada periode ini.'}
                  </p>
                ) : (
                  <ol className="divide-y divide-card-line overflow-hidden rounded-2xl border border-card-line">
                    {popularRooms.map((room, index) => {
                      const rank = room.popularity?.rank ?? index + 1;
                      const clicks = room.popularity?.clicks ?? room.popularity?.value ?? 0;
                      const countLabel = popularMeta?.count_label || 'klik tombol WhatsApp';
                      return (
                        <li key={room.id ?? room.code}>
                          <Link
                            to={`/kamar/${encodeURIComponent(room.code)}`}
                            className="flex min-h-14 items-center justify-between gap-3 bg-surface px-4 py-3 text-ink transition-colors hover:bg-page"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-[13px] font-bold text-primary-strong">
                                {rank}
                              </span>
                              <div className="min-w-0">
                                <p className="text-[15px] leading-[22px] font-semibold text-ink">
                                  Kamar <span translate="no">{room.code}</span>
                                </p>
                                <p className="truncate text-[13px] leading-5 text-ink-2">
                                  {room.room_type}
                                </p>
                              </div>
                            </div>
                            <span className="flex shrink-0 items-center gap-2 text-[13px] font-semibold text-primary-strong tabular-nums">
                              <span>
                                {clicks} {countLabel}
                              </span>
                              <ChevronRightIcon className="h-4 w-4 shrink-0 text-ink-3" />
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </>
            )}
          </section>

          {/* Lokasi (6/12) + Biaya & aturan (6/12) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
            <div className="lg:col-span-6">
              <LocationSection property={property} wideMap />
            </div>

            <section
              id="biaya-aturan"
              data-motion-section=""
              aria-labelledby="biaya-aturan-heading"
              className="scroll-mt-20 flex flex-col space-y-4 rounded-[20px] border border-card-line bg-surface p-5 shadow-card lg:col-span-6 lg:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <PanelTitle id="biaya-aturan-heading" icon={<BanknoteIcon className="h-5 w-5" />}>
                  Biaya &amp; aturan
                </PanelTitle>
                <Link
                  to="/biaya-dan-aturan"
                  data-testid="catalog-faq-link"
                  className="inline-flex min-h-11 items-center gap-1.5 text-[14px] leading-5 font-semibold text-primary-strong underline underline-offset-4 transition-colors hover:decoration-2"
                >
                  <span>Lihat semua biaya &amp; aturan</span>
                  <ArrowRightIcon className="h-4 w-4 shrink-0" />
                </Link>
              </div>

              <div className="motion-trail flex-1 divide-y divide-card-line">
                {homeFaqItems.map((item) => (
                  <details key={item.id} name="home-faq" className="group py-1">
                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-2 text-[15px] leading-[22px] font-semibold text-ink hover:text-primary-strong [&::-webkit-details-marker]:hidden">
                      <span>{item.question}</span>
                      <span
                        aria-hidden="true"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-strong"
                      >
                        <PlusIcon className="h-4 w-4" />
                      </span>
                    </summary>
                    <p className="max-w-[70ch] pb-3 text-[13px] leading-5 text-ink-2">
                      {item.answer}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          </div>

          {/* Ajakan Survei */}
          <section
            data-motion-section=""
            data-testid="survey-invite"
            aria-labelledby="survei-heading"
            className="on-primary flex flex-col items-start justify-between gap-5 rounded-3xl bg-primary px-6 py-7 text-surface sm:flex-row sm:items-center lg:px-8 lg:py-8"
          >
            <div className="max-w-[60ch] space-y-1.5">
              <h2 id="survei-heading" className="text-[20px] leading-7 font-bold text-surface lg:text-[24px] lg:leading-8">
                {surveyFaq?.question || 'Kapan bisa survei kamar?'}
              </h2>
              <p className="text-[14px] leading-6 text-primary-soft">
                {surveyFaq?.answer ||
                  'Survei kamar biasanya antara pukul 08.00–12.00 menyesuaikan waktu pengelola. Hubungi pengelola lewat WhatsApp untuk mengatur waktunya.'}
              </p>
            </div>

            {waSurveyUrl ? (
              <a
                href={waSurveyUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="survey-invite-link"
                className="inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-xl border-[1.5px] border-surface bg-surface px-[22px] text-[14px] leading-5 font-semibold text-primary-strong transition-colors hover:bg-primary-soft sm:w-auto lg:border-transparent lg:bg-accent lg:text-ink lg:hover:bg-accent-hover"
              >
                <MessageIcon className="h-5 w-5 shrink-0" />
                <span>Tanya pengelola</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={requestOpenChatbot}
                className="inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-surface px-5 text-[14px] leading-5 font-semibold text-primary-strong transition-colors hover:bg-primary-soft sm:w-auto"
              >
                <span>Tanya chatbot</span>
              </button>
            )}
          </section>

          {/* Bagikan Katalog */}
          <InlineShareSection
            id="bagikan"
            heading="Bagikan katalog"
            label="Tautan katalog"
            title={`Katalog ${propertyName}`}
            path="/"
          />
        </div>
      </main>

      {/* Bilah bawah Beranda khusus HP (< 768 px) */}
      <div
        data-testid="home-bottom-bar"
        data-sticky-bar=""
        className="fixed inset-x-0 bottom-0 z-30 rounded-t-[20px] bg-surface px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(38,69,153,0.12)] md:hidden print:hidden"
      >
        <div className="mx-auto flex max-w-[480px] items-center justify-between gap-3">
          {!loading && !error && startingPrice !== null && (
            <p data-testid="home-bar-price" className="min-w-0 shrink-0">
              <span className="block text-[12px] leading-4 text-ink-3">Mulai dari</span>
              <span className="text-[18px] leading-6 font-bold whitespace-nowrap text-primary tabular-nums">
                {formatRupiahCompact(startingPrice)}
                <span className="text-[12px] leading-4 font-normal text-ink-3">/bln</span>
              </span>
            </p>
          )}
          {waGeneralUrl ? (
            <a
              href={waGeneralUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="home-bar-ask-link"
              className={`${buttonClass({ variant: 'primary', size: 'lg' })} min-w-0 flex-1 shadow-front`}
            >
              <MessageIcon className="h-5 w-5 shrink-0" />
              <span>Tanya pengelola</span>
            </a>
          ) : (
            <p
              data-testid="whatsapp-missing"
              className={`min-w-0 flex-1 py-2 text-[13px] leading-5 font-semibold text-ink-2 ${
                startingPrice !== null ? 'text-right' : 'text-center'
              }`}
            >
              {WHATSAPP_MISSING_NOTE}
            </p>
          )}
        </div>
      </div>

      <PublicFooter property={property} floatingSpace />
      <SectionEntries watchKey={`${allRooms.length}-${displayedRooms.length}-${loading}`} />

      <Suspense fallback={null}>
        <ChatbotWidget property={property} hasStickyBar />
      </Suspense>
    </div>
  );
}

function StatusGridSection({ allRooms, statusGroups }) {
  return (
    <section
      id="status-kamar"
      data-motion-section=""
      aria-labelledby="status-grid-title"
      data-testid="status-grid"
      className="scroll-mt-20 space-y-4 rounded-[20px] border border-card-line bg-surface p-4 shadow-card md:p-5"
    >
      <div className="space-y-2.5">
        <h2 id="status-grid-title" className="text-[20px] leading-7 font-semibold text-ink">
          Status {allRooms.length} kamar
        </h2>
        <ul aria-label="Arti warna petak" className="flex flex-wrap gap-2">
          {['available', 'occupied', 'unconfirmed'].map((status) => (
            <li key={status}>
              <StatusPill status={status} />
            </li>
          ))}
        </ul>
      </div>

      {statusGroups.map((group) => (
        <div key={group.key} data-testid="status-group" className="space-y-2">
          <h3 className="text-[14px] leading-5 font-semibold text-ink-2">
            {group.label}, {group.rooms.length} kamar
          </h3>
          <ul
            aria-label={`Kamar di ${group.label}`}
            className="motion-trail grid grid-cols-5 gap-1.5 md:grid-cols-8 lg:grid-cols-[repeat(10,51px)] xl:grid-cols-[repeat(10,54px)] xl:gap-2"
          >
            {group.rooms.map((room) => {
              const status = normalizeStatus(room.status);
              const { className, Icon, word } = STATUS_TILE_STYLE[status];
              return (
                <li key={room.id ?? room.code}>
                  <Link
                    to={`/kamar/${encodeURIComponent(room.code)}`}
                    data-testid="status-tile"
                    data-code={room.code}
                    data-status={status}
                    aria-label={`Kamar ${room.code}, ${word}`}
                    className={`flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-[10px] px-1 text-[12px] leading-4 font-medium ${className}`}
                  >
                    <Icon className="h-3 w-3 shrink-0" />
                    <span className="max-w-full truncate" translate="no">
                      {room.code}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      <p className="text-[12px] leading-4 text-ink-3">
        Ketuk kode untuk membuka halaman kamar.
      </p>
    </section>
  );
}

const HIGHLIGHT_TOPIC_ICON = {
  jaminan: UserIcon,
  jam_malam: ClockIcon,
  listrik: BoltIcon,
  keamanan: ShieldIcon,
};

function HighlightsSection({ items = null }) {
  const list = Array.isArray(items) && items.length > 0
    ? items.map((item) => ({
        Icon: HIGHLIGHT_TOPIC_ICON[item.topic] || InfoIcon,
        title: item.title,
        description: item.description,
      }))
    : HIGHLIGHTS;

  return (
    <section data-motion-section="" aria-labelledby="kenapa-heading" className="space-y-3">
      <h2 id="kenapa-heading" className="text-[18px] leading-[26px] font-semibold text-ink">
        Kenapa di sini
      </h2>
      <div className="motion-trail grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-1">
        {list.map(({ Icon, title, description }) => (
          <div
            key={title}
            className="flex flex-col items-start gap-2.5 rounded-2xl border border-card-line bg-surface p-4 shadow-card lg:flex-row lg:items-start lg:gap-3"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-strong lg:h-[42px] lg:w-[42px]"
            >
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h3 className="text-[15px] leading-[22px] font-semibold text-ink">{title}</h3>
              <p className="mt-0.5 text-[12px] leading-4 text-ink-3">{description}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
