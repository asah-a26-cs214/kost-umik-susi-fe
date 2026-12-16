import { useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import {
  Loader2,
  AlertCircle,
  RotateCcw,
  Plus,
  Check,
  Lock,
  HelpCircle,
  Globe,
  Pencil,
  ImageOff,
  ChevronRight,
  ChevronDown,
  Clock,
  Share2,
  ExternalLink,
  Star,
} from 'lucide-react';
import { getAdminProperty, getAdminRooms, getAdminSummary } from '../api/admin';
import { getPopularRooms } from '../services/api';
import { getAdminErrorMessage } from '../utils/adminError';
import { getUnconfirmedReasons } from '../utils/summarizeRooms';
import { getDashboardDemoData } from '../utils/panelDemo';
import DemoBanner from '../components/panel/DemoBanner';

const STATUS_BADGE = {
  available: {
    label: 'Tersedia',
    className: 'bg-[#ECFDF3] text-[#166534] border-[#BBF7D0]',
    Icon: Check,
  },
  occupied: {
    label: 'Terisi',
    className: 'bg-[#EEF2F7] text-[#475569] border-[#CBD5E1]',
    Icon: Lock,
  },
  unconfirmed: {
    label: 'Belum terkonfirmasi',
    className: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    Icon: HelpCircle,
  },
};

const COMPLETENESS_LABELS = {
  no_photo: 'Belum ada foto',
  no_size: 'Ukuran belum diisi',
  no_facilities: 'Fasilitas belum diisi',
  stale: 'Belum diperbarui > 30 hari',
};

function formatRupiahCompact(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  })
    .format(amount ?? 0)
    .replace(/\s+/g, '');
}

function formatLongDateTime(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  const datePart = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
  const timePart = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
  return `${datePart} pukul ${timePart} WIB`;
}

function formatShortDateTime(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  const datePart = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
  }).format(d);
  const timePart = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
  return `${datePart}, ${timePart}`;
}

function isRoomConfirmed(room) {
  return (
    room?.verification_status === 'verified' &&
    (room?.status === 'available' || room?.status === 'occupied')
  );
}

export default function DashboardPage() {
  const [searchParams] = useSearchParams();
  const isDemo = searchParams.get('demo') === '1';
  const outletContext = useOutletContext() || {};
  const openShareModal = outletContext.openShareModal;
  const demoData = useMemo(() => (isDemo ? getDashboardDemoData() : null), [isDemo]);

  const [liveState, setLiveState] = useState({
    summary: null,
    unconfirmedRooms: [],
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
    error: '',
  });
  const [activeTab, setActiveTab] = useState('all');
  const [publishedHover, setPublishedHover] = useState(false);
  const [publishedPinned, setPublishedPinned] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (isDemo) return undefined;
    let active = true;

    async function loadDashboard() {
      try {
        const [summaryRes, roomsData, propertyData, popularRes] = await Promise.all([
          getAdminSummary(),
          getAdminRooms().catch(() => []),
          getAdminProperty().catch(() => null),
          getPopularRooms().catch(() => ({ rooms: [], meta: null })),
        ]);

        if (active) {
          const popList = Array.isArray(popularRes?.rooms)
            ? popularRes.rooms
            : Array.isArray(popularRes?.data)
              ? popularRes.data
              : [];
          setLiveState({
            summary: summaryRes.summary,
            unconfirmedRooms: summaryRes.unconfirmedRooms,
            overdueAvailableRooms: summaryRes.overdueAvailableRooms || [],
            waClicks30d: summaryRes.waClicks30d || null,
            faqDraftCount: summaryRes.faqDraftCount || 0,
            pendingMaintenance: summaryRes.pendingMaintenance || { total: 0, oldest: [] },
            incompleteRooms: summaryRes.incompleteRooms || { total_incomplete: 0, rooms: [] },
            rooms: Array.isArray(roomsData) ? roomsData : [],
            property: propertyData,
            popularRooms: popList,
            popularMeta: popularRes?.meta ?? null,
            computedAt: new Date().toISOString(),
            loading: false,
            error: '',
          });
        }
      } catch (err) {
        if (active) {
          setLiveState((prev) => ({
            ...prev,
            loading: false,
            error: getAdminErrorMessage(err, 'Gagal memuat ringkasan kamar.'),
          }));
        }
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [reloadToken, isDemo]);

  const summary = isDemo ? demoData.summary : liveState.summary;
  const unconfirmedRooms = isDemo ? demoData.unconfirmedRooms : liveState.unconfirmedRooms;
  const overdueAvailableRooms = isDemo
    ? demoData.overdueAvailableRooms
    : liveState.overdueAvailableRooms;
  const waClicks30d = isDemo ? demoData.waClicks30d : liveState.waClicks30d;
  const faqDraftCount = isDemo ? demoData.faqDraftCount : liveState.faqDraftCount;
  const pendingMaintenance = isDemo
    ? demoData.pendingMaintenance
    : liveState.pendingMaintenance;
  const incompleteRooms = isDemo
    ? demoData.incompleteRooms
    : liveState.incompleteRooms;
  const rooms = isDemo ? demoData.rooms : liveState.rooms;
  const property = isDemo ? demoData.property : liveState.property;
  const popularRooms = isDemo ? demoData.popularRooms : liveState.popularRooms;
  const popularMeta = isDemo ? demoData.popularMeta : liveState.popularMeta;
  const computedAt = isDemo ? demoData.summary.last_updated : liveState.computedAt;
  const loading = isDemo ? false : liveState.loading;
  const error = isDemo ? '' : liveState.error;

  function handleRetry() {
    setLiveState((prev) => ({ ...prev, loading: true, error: '' }));
    setReloadToken((prev) => prev + 1);
  }

  const activeRooms = useMemo(
    () => rooms.filter((r) => r.is_active !== false),
    [rooms],
  );

  const draftRooms = useMemo(
    () => activeRooms.filter((r) => r.verification_status !== 'verified'),
    [activeRooms],
  );

  const verifiedActiveCount = useMemo(() => {
    if (activeRooms.length > 0) {
      return activeRooms.filter((r) => r.verification_status === 'verified').length;
    }
    return (summary?.available ?? 0) + (summary?.occupied ?? 0);
  }, [activeRooms, summary]);

  const sortedRooms = useMemo(() => {
    return [...activeRooms].sort((a, b) => {
      const ta = a.updated_at ? new Date(a.updated_at).getTime() : 0;
      const tb = b.updated_at ? new Date(b.updated_at).getTime() : 0;
      return tb - ta;
    });
  }, [activeRooms]);

  const tabCounts = useMemo(() => {
    let available = 0;
    let occupied = 0;
    let unconfirmed = 0;
    for (const r of activeRooms) {
      if (!isRoomConfirmed(r)) {
        unconfirmed += 1;
      } else if (r.status === 'available') {
        available += 1;
      } else {
        occupied += 1;
      }
    }
    return { all: activeRooms.length, available, occupied, unconfirmed };
  }, [activeRooms]);

  const filteredTableRooms = useMemo(() => {
    return sortedRooms
      .filter((r) => {
        if (activeTab === 'available') return isRoomConfirmed(r) && r.status === 'available';
        if (activeTab === 'occupied') return isRoomConfirmed(r) && r.status === 'occupied';
        if (activeTab === 'unconfirmed') return !isRoomConfirmed(r);
        return true;
      })
      .slice(0, 6);
  }, [sortedRooms, activeTab]);

  const attentionItems = useMemo(() => {
    const items = [];
    if (overdueAvailableRooms.length > 0) {
      const codes = overdueAvailableRooms
        .slice(0, 3)
        .map((r) => `${r.code} (${r.available_from})`)
        .join(', ');
      const extra =
        overdueAvailableRooms.length > 3 ? ` +${overdueAvailableRooms.length - 3} lainnya` : '';
      items.push({
        id: 'overdue-available',
        icon: Clock,
        title: 'Tanggal tersedia sudah lewat, perbarui status',
        subtitle: `Periksa kamar terisi berikut: ${codes}${extra}.`,
        to: `/admin/kamar?edit=${overdueAvailableRooms[0].id}`,
      });
    }
    if (unconfirmedRooms.length > 0) {
      const previewCodes = unconfirmedRooms
        .slice(0, 3)
        .map((item) => {
          const reasons = getUnconfirmedReasons(item);
          return reasons.length > 0 ? `${item.code} (${reasons.join(', ')})` : item.code;
        })
        .join(', ');
      const extra = unconfirmedRooms.length > 3 ? ` +${unconfirmedRooms.length - 3} lainnya` : '';
      items.push({
        id: 'unconfirmed',
        icon: HelpCircle,
        title: `${unconfirmedRooms.length} kamar belum terkonfirmasi`,
        subtitle: `Perbarui status atau publikasikan draf di halaman Kamar: ${previewCodes}${extra}.`,
        to: '/admin/kamar',
      });
    }
    if ((pendingMaintenance?.total ?? 0) > 0) {
      const oldestText = (pendingMaintenance.oldest || [])
        .map((item) => {
          const loc = item.location === '__shared__' ? 'Area bersama' : `Kamar ${item.location}`;
          return `${loc} (${item.open_days} hari)`;
        })
        .join(', ');
      items.push({
        id: 'pending-maintenance',
        icon: Clock,
        title: `${pendingMaintenance.total} perawatan belum selesai`,
        subtitle: oldestText
          ? `Laporan terlama: ${oldestText}. Perbarui status di menu Perawatan.`
          : 'Tinjau dan perbarui status catatan di menu Perawatan.',
        to: '/admin/perawatan?status=belum-selesai',
      });
    }
    if (faqDraftCount > 0) {
      items.push({
        id: 'faq-drafts',
        icon: HelpCircle,
        title: `${faqDraftCount} entri FAQ masih draf`,
        subtitle: 'Tinjau dan tandai terverifikasi di menu Biaya & aturan agar tampil ke publik.',
        to: '/admin/faq',
      });
    }
    if (property && (!property.whatsapp_number || !property.maps_url)) {
      items.push({
        id: 'property-incomplete',
        icon: Clock,
        title: 'Profil kost belum lengkap',
        subtitle: 'Lengkapi nomor WhatsApp atau tautan Google Maps di Profil kost.',
        to: '/admin/properti',
      });
    }
    if ((summary?.available ?? 0) > 0 && openShareModal) {
      items.push({
        id: 'share-available',
        icon: Share2,
        title: `${summary.available} kamar tersedia siap dibagikan`,
        subtitle: 'Bagikan tautan atau kode QR katalog ke calon penghuni.',
        onClick: openShareModal,
      });
    }
    return items;
  }, [
    overdueAvailableRooms,
    unconfirmedRooms,
    pendingMaintenance,
    faqDraftCount,
    property,
    summary,
    openShareModal,
  ]);

  const maxPopularScore = useMemo(() => {
    const vals = popularRooms
      .map((r) => Number(r.popularity?.value ?? 0))
      .filter((n) => Number.isFinite(n) && n > 0);
    return vals.length > 0 ? Math.max(...vals) : 0;
  }, [popularRooms]);

  const totalActive = summary?.total_active ?? 0;

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-5">
      {isDemo && <DemoBanner returnTo="/admin" />}
      {/* Header Baris Atas */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F1E4B] tracking-tight">
            Ringkasan kamar
          </h1>
          <p className="text-sm text-[#475569] mt-0.5">Kamar yang tampil di katalog.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isDemo && (
            <Link
              to="/admin?demo=1"
              className="inline-flex items-center justify-center min-h-11 rounded-xl border border-control-line bg-surface px-3.5 py-2 text-sm font-semibold text-ink hover:bg-page transition-colors"
            >
              Lihat mode demo
            </Link>
          )}
          <Link
            to="/admin/kamar?tambah=1"
            className="inline-flex items-center justify-center gap-1.5 min-h-11 bg-[#2563EB] hover:bg-[#1D4ED8] active:bg-[#1E40AF] text-white text-sm font-bold px-4 py-2.5 rounded-xl transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Tambah kamar</span>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="mt-6 bg-white rounded-2xl border border-[#E2E8F0] p-12 flex flex-col items-center justify-center text-[#475569] shadow-[var(--shadow-card)]">
          <Loader2 className="w-7 h-7 animate-spin text-[#2563EB] mb-2" aria-hidden="true" />
          <p className="text-sm font-semibold">Memuat ringkasan kamar...</p>
        </div>
      ) : error ? (
        <div className="mt-6 bg-white rounded-2xl border border-[#FECACA] p-8 text-center shadow-[var(--shadow-card)]">
          <AlertCircle className="w-10 h-10 text-[#DC2626] mx-auto mb-2" aria-hidden="true" />
          <p role="alert" className="font-bold text-[#0F1E4B]">
            {error}
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-4 inline-flex items-center gap-1.5 min-h-11 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold px-4 py-2 rounded-xl transition-colors"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Coba lagi</span>
          </button>
        </div>
      ) : (
        <>
          {totalActive === 0 && (
            <div className="mt-5 p-4 rounded-2xl bg-[#FEF3C7] border border-[#FDE68A] text-sm text-[#92400E]">
              Belum ada data kamar aktif. Mulai tambahkan kamar melalui halaman{' '}
              <Link to="/admin/kamar?tambah=1" className="font-bold underline">
                Kamar
              </Link>
              .
            </div>
          )}

          {/* Grid Metrik Atas (4 Kartu Sejajar + Kartu Kamar Tayang Interaktif Buka-Tutup) */}
          <div className="mt-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 items-stretch">
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-[var(--shadow-card)]">
                <span className="w-9 h-9 rounded-full bg-[#ECFDF3] text-[#166534] inline-flex items-center justify-center">
                  <Check className="w-4 h-4" aria-hidden="true" />
                </span>
                <p className="mt-4 text-3xl font-extrabold text-[#0F1E4B] tabular-nums">
                  {summary?.available ?? 0}
                </p>
                <p className="mt-1 text-xs font-semibold text-[#475569]">Tersedia</p>
              </div>

              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-[var(--shadow-card)]">
                <span className="w-9 h-9 rounded-full bg-[#FEF3C7] text-[#92400E] inline-flex items-center justify-center">
                  <HelpCircle className="w-4 h-4" aria-hidden="true" />
                </span>
                <p className="mt-4 text-3xl font-extrabold text-[#0F1E4B] tabular-nums">
                  {summary?.unconfirmed ?? 0}
                </p>
                <p className="mt-1 text-xs font-semibold text-[#475569]">
                  Belum terkonfirmasi
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-[var(--shadow-card)]">
                <span className="w-9 h-9 rounded-full bg-[#EEF2F7] text-[#475569] inline-flex items-center justify-center">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                </span>
                <p className="mt-4 text-3xl font-extrabold text-[#0F1E4B] tabular-nums">
                  {summary?.occupied ?? 0}
                </p>
                <p className="mt-1 text-xs font-semibold text-[#475569]">Terisi</p>
              </div>

              {/* Kartu ke-4: Sejajar saat tertutup, menggulung terbuka saat hover / klik / fokus */}
              <div
                className="relative"
                onMouseEnter={() => setPublishedHover(true)}
                onMouseLeave={() => setPublishedHover(false)}
              >
                <button
                  type="button"
                  onClick={() => setPublishedPinned((prev) => !prev)}
                  onFocus={() => setPublishedHover(true)}
                  onBlur={() => setPublishedHover(false)}
                  aria-expanded={publishedHover || publishedPinned}
                  aria-controls="published-rooms-detail"
                  className={`w-full text-left bg-white rounded-2xl border p-5 transition-all duration-200 lg:absolute lg:inset-x-0 lg:top-0 ${
                    publishedHover || publishedPinned
                      ? 'border-[#93C5FD] shadow-[var(--shadow-floating)] z-20'
                      : 'border-[#E2E8F0] shadow-[var(--shadow-card)] z-10'
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="w-9 h-9 rounded-full bg-[#EEF4FF] text-[#1D4ED8] inline-flex items-center justify-center">
                      <Globe className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#475569] transition-transform duration-200 ${
                        publishedHover || publishedPinned ? 'rotate-180 text-[#1D4ED8]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </span>

                  <span className="block mt-4 text-3xl font-extrabold text-[#0F1E4B] tabular-nums">
                    {verifiedActiveCount}
                  </span>
                  <span className="block mt-1 text-xs font-semibold text-[#475569]">
                    Kamar tayang
                  </span>

                  <span
                    id="published-rooms-detail"
                    className={`grid transition-[grid-template-rows,opacity,margin] duration-200 ease-out ${
                      publishedHover || publishedPinned
                        ? 'grid-rows-[1fr] opacity-100 mt-3'
                        : 'grid-rows-[0fr] opacity-0 mt-0'
                    }`}
                  >
                    <span className="overflow-hidden block">
                      <span className="block pt-3 border-t border-[#F1F5F9] space-y-1.5">
                        <span className="block text-xs text-[#475569] leading-relaxed">
                          Kamar aktif berstatus terverifikasi yang tampil di katalog publik.
                        </span>
                        <span className="block text-[11px] font-medium text-[#475569]">
                          Total kamar aktif:{' '}
                          <strong className="text-[#0F1E4B]">{totalActive}</strong>
                          {draftRooms.length > 0 && (
                            <>
                              {' · '}Draf:{' '}
                              <strong className="text-[#92400E]">{draftRooms.length}</strong>
                            </>
                          )}
                        </span>
                      </span>
                    </span>
                  </span>
                </button>
              </div>
            </div>

            <p className="mt-3 text-xs text-ink-2">
              {draftRooms.length === 0
                ? 'Tidak ada draf.'
                : `${draftRooms.length} kamar draf belum tampil di katalog.`}
              {waClicks30d ? (
                <>
                  {' · '}Klik WhatsApp 30 hari terakhir:{' '}
                  <strong className="text-ink tabular-nums">{waClicks30d.total} klik</strong>
                  <span className="text-ink-3"> (bukan jumlah penyewa, klik pengelola tidak dihitung)</span>
                </>
              ) : null}
            </p>
          </div>

          {/* Kartu Info Katalog & Stempel Waktu */}
          {incompleteRooms?.total_incomplete > 0 && (
            <section
              aria-labelledby="incomplete-rooms-heading"
              className="mt-5 rounded-2xl border border-card-line bg-surface p-5 shadow-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 id="incomplete-rooms-heading" className="text-base font-extrabold text-ink">
                    Data kamar yang perlu dilengkapi
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-2">
                    <strong className="text-ink tabular-nums">
                      {incompleteRooms.total_incomplete}
                    </strong>{' '}
                    kamar aktif belum memiliki foto, ukuran, fasilitas, atau belum diperbarui lebih
                    dari 30 hari.
                  </p>
                </div>
                <Link
                  to="/admin/kamar"
                  className="text-xs font-bold text-primary-strong hover:underline"
                >
                  Kelola kamar
                </Link>
              </div>
              <details className="mt-3 rounded-xl border border-card-line bg-page px-3.5 py-2.5 text-xs">
                <summary className="cursor-pointer font-semibold text-ink">
                  Lihat rincian ({incompleteRooms.rooms.length} kamar)
                </summary>
                <ul className="mt-2.5 divide-y divide-card-line">
                  {incompleteRooms.rooms.map((item) => (
                    <li
                      key={item.code}
                      className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-ink">Kamar {item.code}</span>
                          {item.verification_status !== 'verified' && (
                            <span className="rounded-full bg-unconfirmed-bg px-2 py-0.5 text-[10px] font-bold text-unconfirmed-ink">
                              Draf
                            </span>
                          )}
                        </div>
                        <p className="text-ink-2">
                          {(item.reasons || [])
                            .map((r) => COMPLETENESS_LABELS[r] || r)
                            .join(', ')}
                        </p>
                      </div>
                      {!isDemo && (
                        <Link
                          to={`/admin/kamar?edit=${item.id}`}
                          className="font-semibold text-primary-strong hover:underline"
                        >
                          Lengkapi
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </details>
            </section>
          )}

          <section
            aria-label="Informasi katalog aktif"
            className="mt-5 bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-[var(--shadow-card)]"
          >
            <p className="text-base font-extrabold text-[#0F1E4B]">
              <span className="text-xl tabular-nums">{verifiedActiveCount}</span> kamar di katalog
            </p>
            <p className="mt-0.5 text-xs text-[#475569]">
              Kamar aktif yang sudah terverifikasi. Draf dan kamar tidak aktif tidak dihitung.
            </p>

            <div className="mt-4 pt-4 border-t border-[#F1F5F9] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-[#475569]">Status terakhir diperbarui</p>
                <p className="mt-0.5 font-bold text-[#0F1E4B]">
                  {formatLongDateTime(summary?.last_updated)}
                </p>
              </div>
              <div>
                <p className="text-[#475569]">Angka dihitung</p>
                <p className="mt-0.5 font-bold text-[#0F1E4B]">
                  {formatLongDateTime(computedAt)}
                </p>
              </div>
            </div>
          </section>

          {/* Kartu Daftar Kamar + Tab Filter */}
          <section
            aria-labelledby="dashboard-rooms-heading"
            className="mt-5 bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="dashboard-rooms-heading" className="text-base sm:text-lg font-extrabold text-[#0F1E4B]">
                Kamar
              </h2>
              <Link
                to="/admin/kamar"
                className="min-h-11 inline-flex items-center text-sm font-bold text-[#1D4ED8] hover:text-[#1E40AF] hover:underline underline-offset-2"
              >
                Lihat semua
              </Link>
            </div>

            {/* Pill Filter Tabs */}
            <div role="tablist" aria-label="Filter status kamar" className="mt-2 flex flex-wrap gap-2">
              {[
                { key: 'all', label: `Semua ${tabCounts.all}` },
                { key: 'available', label: `Tersedia ${tabCounts.available}` },
                { key: 'occupied', label: `Terisi ${tabCounts.occupied}` },
                { key: 'unconfirmed', label: `Belum ${tabCounts.unconfirmed}` },
              ].map((tab) => {
                const selected = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.key)}
                    className={`min-h-10 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                      selected
                        ? 'bg-[#EEF4FF] border-[#0F1E4B] text-[#0F1E4B]'
                        : 'bg-white border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Daftar Kamar: Kartu Bertumpuk di Mobile, Tabel 5 Kolom di Tablet/Desktop */}
            {filteredTableRooms.length === 0 ? (
              <p className="mt-5 py-6 text-center text-sm text-[#475569] bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                Tidak ada kamar pada kategori ini.
              </p>
            ) : (
              <>
                {/* Tampilan Mobile (< md): tanpa scroll horizontal */}
                <ul className="mt-4 divide-y divide-[#F1F5F9] md:hidden">
                  {filteredTableRooms.map((room) => {
                    const coverUrl =
                      room.photos?.find((p) => p.is_cover)?.url || room.photos?.[0]?.url || '';
                    const effectiveStatus = isRoomConfirmed(room) ? room.status : 'unconfirmed';
                    const badge = STATUS_BADGE[effectiveStatus] || STATUS_BADGE.unconfirmed;
                    const BadgeIcon = badge.Icon;

                    return (
                      <li key={room.id} className="py-3.5 first:pt-1 last:pb-1 space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 shrink-0 rounded-xl bg-[#EEF4FF] border border-[#DCE7FF] overflow-hidden flex items-center justify-center text-[#2563EB]">
                              {coverUrl ? (
                                <img
                                  src={coverUrl}
                                  alt={`Foto kamar ${room.code}`}
                                  width={40}
                                  height={40}
                                  loading="lazy"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <ImageOff className="w-4 h-4" aria-hidden="true" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="font-extrabold text-[#0F1E4B] text-sm">
                                  {room.code}
                                </p>
                                {room.verification_status !== 'verified' && (
                                  <span className="text-[10px] font-bold bg-[#FEF3C7] text-[#92400E] px-1.5 py-0.5 rounded">
                                    Draf
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#475569] truncate">
                                {room.room_type} · {room.has_ac ? 'Dengan AC' : 'Tanpa AC'} ·{' '}
                                {room.house}
                              </p>
                            </div>
                          </div>

                          <Link
                            to={`/admin/kamar?edit=${room.id}`}
                            aria-label={`Edit kamar ${room.code}`}
                            className="min-w-10 min-h-10 shrink-0 inline-flex items-center justify-center rounded-xl bg-[#EEF4FF] hover:bg-[#DCE7FF] text-[#1D4ED8] transition-colors"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </Link>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs text-[#475569]">
                            <span className="font-extrabold text-[#1D4ED8] text-sm tabular-nums">
                              {formatRupiahCompact(room.price_monthly)}
                            </span>{' '}
                            / bulan
                          </p>
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border ${badge.className}`}
                          >
                            <BadgeIcon className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{badge.label}</span>
                          </span>
                        </div>

                        <p className="text-[11px] text-[#475569]">
                          Diperbarui {formatShortDateTime(room.updated_at)}
                        </p>
                      </li>
                    );
                  })}
                </ul>

                {/* Tampilan Tablet/Desktop (md+) */}
                <div className="hidden md:block mt-4 overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                        <th className="py-2.5 pr-4">Kamar</th>
                        <th className="py-2.5 px-3">Harga</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">Diperbarui</th>
                        <th className="py-2.5 pl-3 text-right">
                          <span className="sr-only">Aksi</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9] text-sm">
                      {filteredTableRooms.map((room) => {
                        const coverUrl =
                          room.photos?.find((p) => p.is_cover)?.url || room.photos?.[0]?.url || '';
                        const effectiveStatus = isRoomConfirmed(room) ? room.status : 'unconfirmed';
                        const badge = STATUS_BADGE[effectiveStatus] || STATUS_BADGE.unconfirmed;
                        const BadgeIcon = badge.Icon;

                        return (
                          <tr key={room.id} className="hover:bg-[#F8FAFC] transition-colors">
                            <td className="py-3 pr-4 align-middle">
                              <div className="flex items-center gap-3 min-w-[200px]">
                                <div className="w-10 h-10 shrink-0 rounded-xl bg-[#EEF4FF] border border-[#DCE7FF] overflow-hidden flex items-center justify-center text-[#2563EB]">
                                  {coverUrl ? (
                                    <img
                                      src={coverUrl}
                                      alt={`Foto kamar ${room.code}`}
                                      width={40}
                                      height={40}
                                      loading="lazy"
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <ImageOff className="w-4 h-4" aria-hidden="true" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <p className="font-extrabold text-[#0F1E4B] text-sm">
                                      {room.code}
                                    </p>
                                    {room.verification_status !== 'verified' && (
                                      <span className="text-[10px] font-bold bg-[#FEF3C7] text-[#92400E] px-1.5 py-0.5 rounded">
                                        Draf
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-[#475569] truncate">
                                    {room.room_type} · {room.has_ac ? 'Dengan AC' : 'Tanpa AC'} ·{' '}
                                    {room.house}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="py-3 px-3 align-middle whitespace-nowrap">
                              <span className="font-extrabold text-[#1D4ED8] text-xs sm:text-sm tabular-nums">
                                {formatRupiahCompact(room.price_monthly)}
                              </span>
                              <span className="text-xs text-[#475569]"> per bulan</span>
                            </td>

                            <td className="py-3 px-3 align-middle whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border ${badge.className}`}
                              >
                                <BadgeIcon className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{badge.label}</span>
                              </span>
                            </td>

                            <td className="py-3 px-3 align-middle whitespace-nowrap text-xs text-[#475569]">
                              {formatShortDateTime(room.updated_at)}
                            </td>

                            <td className="py-3 pl-3 align-middle text-right">
                              <Link
                                to={`/admin/kamar?edit=${room.id}`}
                                aria-label={`Edit kamar ${room.code}`}
                                className="min-w-10 min-h-10 inline-flex items-center justify-center rounded-xl bg-[#EEF4FF] hover:bg-[#DCE7FF] text-[#1D4ED8] transition-colors"
                              >
                                <Pencil className="w-4 h-4" aria-hidden="true" />
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>

          {/* Kartu Perlu Perhatian */}
          {attentionItems.length > 0 && (
            <section
              aria-labelledby="attention-heading"
              className="mt-5 bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 shadow-[var(--shadow-card)]"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 id="attention-heading" className="text-base sm:text-lg font-extrabold text-[#0F1E4B]">
                  Perlu perhatian
                </h2>
                <span className="inline-flex items-center justify-center min-w-6 h-6 px-2 rounded-full bg-[#FACC15] text-[#0F1E4B] text-xs font-extrabold">
                  {attentionItems.length}
                </span>
              </div>

              <div className="divide-y divide-[#F1F5F9]">
                {attentionItems.map(({ id, icon: ItemIcon, title, subtitle, to, onClick }) => {
                  const inner = (
                    <>
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-full bg-[#EEF4FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                          <ItemIcon className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#0F1E4B] break-words">{title}</p>
                          <p className="text-xs text-[#475569] mt-0.5 break-words">{subtitle}</p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#475569] shrink-0" aria-hidden="true" />
                    </>
                  );

                  if (to) {
                    return (
                      <Link
                        key={id}
                        to={to}
                        className="py-3 flex items-center justify-between gap-3 hover:bg-[#F8FAFC] px-2 rounded-xl transition-colors"
                      >
                        {inner}
                      </Link>
                    );
                  }

                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={onClick}
                      className="w-full text-left py-3 flex items-center justify-between gap-3 hover:bg-[#F8FAFC] px-2 rounded-xl transition-colors"
                    >
                      {inner}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Kartu Paling Banyak Ditanyakan (hanya tampil jika data acuan resmi tersedia) */}
          {popularRooms.length > 0 && (
            <section
              aria-labelledby="admin-popular-heading"
              className="mt-5 bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 shadow-[var(--shadow-card)]"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-[#FEF3C7] text-[#92400E] flex items-center justify-center shrink-0">
                  <Star className="w-4 h-4" aria-hidden="true" />
                </span>
                <h2 id="admin-popular-heading" className="text-base sm:text-lg font-extrabold text-[#0F1E4B]">
                  Paling banyak ditanyakan
                </h2>
              </div>
              <p className="mt-1.5 text-xs text-[#475569]">
                Berdasarkan data acuan resmi yang disetujui pengelola
                {popularMeta?.period ? ` (Periode ${popularMeta.period})` : ''}.
              </p>

              <div className="mt-4 space-y-3">
                {popularRooms.map((room) => {
                  const val = Number(room.popularity?.value ?? 0);
                  const pct =
                    maxPopularScore > 0 && val > 0
                      ? Math.max(12, Math.round((val / maxPopularScore) * 100))
                      : 100;
                  return (
                    <div key={room.id ?? room.code} className="flex items-center gap-3">
                      <Link
                        to={`/kamar/${room.code}`}
                        className="w-12 shrink-0 text-xs font-extrabold text-[#0F1E4B] hover:text-[#1D4ED8]"
                      >
                        {room.code}
                      </Link>
                      <div className="flex-1 h-2.5 rounded-full bg-[#EEF4FF] overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-[#2563EB]"
                        />
                      </div>
                      <span className="w-16 shrink-0 text-right text-xs font-semibold text-[#475569] tabular-nums">
                        {val > 0 ? `Skor ${val}` : `#${room.popularity?.rank ?? 1}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Banner Promosikan Kamar Tersedia */}
          <section
            aria-labelledby="promo-heading"
            className="mt-5 bg-gradient-to-r from-[#225CE6] to-[#1D4ED8] rounded-3xl p-6 text-white"
          >
            <h2 id="promo-heading" className="text-lg font-extrabold text-white">
              Promosikan kamar tersedia
            </h2>
            <p className="mt-1 text-sm text-[#EFF6FF]">
              Kirim daftar kamar tersedia ke grup kampus atau unduh kode QR katalog.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              {openShareModal && (
                <button
                  type="button"
                  onClick={openShareModal}
                  className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/30 text-sm font-bold transition-colors"
                >
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                  <span>Bagikan</span>
                </button>
              )}
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-xl bg-white hover:bg-[#F8FAFC] text-[#0F1E4B] text-sm font-bold transition-colors"
              >
                <ExternalLink className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                <span>Lihat katalog</span>
              </a>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
