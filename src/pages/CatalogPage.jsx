import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Home,
  MessageSquare,
  MessageCircle,
  Zap,
  Wind,
  Wallet,
  Check,
  Lock,
  HelpCircle,
  Info,
  ShieldCheck,
  Clock,
  IdCard,
  Plus,
  Minus,
  Loader2,
  AlertCircle,
  RotateCcw,
  Menu,
  X,
  TrendingUp,
  ChevronRight,
  Calculator,
} from 'lucide-react';
import { getRooms, getPropertySettings, getPopularRooms } from '../services/api';
import { filterRooms } from '../utils/normalizeRoom';
import RoomCard from '../components/RoomCard';
import LocationSection from '../components/LocationSection';
import InlineShareSection from '../components/InlineShareSection';
import ChatbotWidget from '../components/ChatbotWidget';

const INITIAL_FORM_FILTERS = {
  ac: '',
  house: '',
  max_price: '',
  onlyAvailable: true,
};

const HIGHLIGHTS = [
  {
    icon: IdCard,
    title: 'Apakah perlu menyerahkan KTP sebagai jaminan?',
    description: 'Saat ini tidak menahan jaminan KTP; cukup menunjukkan identitas saat pendaftaran.',
  },
  {
    icon: Clock,
    title: 'Apakah ada jam malam?',
    description: 'Tidak ada jam malam; setiap penghuni memegang kunci gerbang sendiri.',
  },
  {
    icon: Zap,
    title: 'Listrik termasuk harga kamar',
    description:
      'Ya, termasuk. Jika membawa barang elektronik tambahan berdaya besar, ada penyesuaian biaya.',
  },
  {
    icon: ShieldCheck,
    title: 'Bagaimana keamanannya?',
    description: 'Area kost dilengkapi pagar gerbang dan setiap penghuni memegang kunci gerbang.',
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
    question: 'Apakah listrik termasuk kamar?',
    answer:
      'Ya, pemakaian listrik standar sudah termasuk biaya bulanan. Perangkat elektronik tambahan berdaya besar perlu dikonfirmasi ke pengelola.',
  },
  {
    id: 'deposit',
    question: 'Apakah ada uang muka?',
    answer:
      'Tanyakan langsung kepada pengelola melalui WhatsApp untuk ketentuan pembayaran awal dan ketersediaan jadwal masuk.',
  },
];

function formatRupiahCompact(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  })
    .format(amount ?? 0)
    .replace(/\s+/g, '');
}

function buildGeneralWaUrl(property, text) {
  const phone = (property?.whatsapp_number || '').replace(/[^0-9]/g, '');
  if (!phone) return null;
  const message =
    text ||
    'Halo pengelola Kost Umik Susi, saya ingin menanyakan informasi kamar yang tersedia.';
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export default function CatalogPage() {
  const [allRooms, setAllRooms] = useState([]);
  const [popularRooms, setPopularRooms] = useState([]);
  const [popularMeta, setPopularMeta] = useState(null);
  const [property, setProperty] = useState(undefined);
  const [formFilters, setFormFilters] = useState(INITIAL_FORM_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(INITIAL_FORM_FILTERS);
  const [reloadToken, setReloadToken] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [openFaqIds, setOpenFaqIds] = useState([]);

  useEffect(() => {
    let active = true;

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
      })
      .catch(() => {
        if (active) {
          setPopularRooms([]);
          setPopularMeta(null);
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
          if (list.length > 0 && !list.some((r) => r.status === 'available')) {
            setFormFilters((prev) => ({ ...prev, onlyAvailable: false }));
            setAppliedFilters((prev) => ({ ...prev, onlyAvailable: false }));
          }
        }
      } catch {
        if (active) {
          setError('Gagal memuat data kamar. Pastikan koneksi internet stabil lalu coba lagi.');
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

  useEffect(() => {
    if (!mobileMenuOpen) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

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

  const minPrice = useMemo(() => {
    const prices = allRooms
      .map((r) => Number(r.price_monthly))
      .filter((n) => Number.isFinite(n) && n > 0);
    return prices.length > 0 ? Math.min(...prices) : null;
  }, [allRooms]);

  const displayedRooms = useMemo(() => {
    return filterRooms(allRooms, {
      ac: appliedFilters.ac,
      house: appliedFilters.house,
      max_price: appliedFilters.max_price,
      status: appliedFilters.onlyAvailable ? 'available' : '',
    });
  }, [allRooms, appliedFilters]);

  const frontRooms = useMemo(
    () => allRooms.filter((r) => r.house === 'depan'),
    [allRooms],
  );
  const backRooms = useMemo(
    () => allRooms.filter((r) => r.house === 'belakang'),
    [allRooms],
  );

  const hasCustomFilters = Boolean(
    appliedFilters.ac || appliedFilters.house || appliedFilters.max_price,
  );

  const propertyName = property?.name || 'Kost Umik Susi';
  const waGeneralUrl = buildGeneralWaUrl(property);
  const waSurveyUrl = buildGeneralWaUrl(
    property,
    'Halo pengelola Kost Umik Susi, saya ingin menanyakan jadwal survei kamar.',
  );

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setAppliedFilters({ ...formFilters });
    document.getElementById('kamar')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleResetFilters = () => {
    const reset = { ac: '', house: '', max_price: '', onlyAvailable: false };
    setFormFilters(reset);
    setAppliedFilters(reset);
  };

  const handleToggleShowAll = () => {
    const nextOnlyAvailable = !appliedFilters.onlyAvailable;
    setFormFilters((prev) => ({ ...prev, onlyAvailable: nextOnlyAvailable }));
    setAppliedFilters((prev) => ({ ...prev, onlyAvailable: nextOnlyAvailable }));
  };

  const handleRetry = () => {
    setLoading(true);
    setError('');
    setReloadToken((prev) => prev + 1);
  };

  const allFaqOpen = openFaqIds.length === RULES_FAQ.length;
  const toggleFaqItem = (id) => {
    setOpenFaqIds((prev) => (prev.length === 1 && prev[0] === id ? [] : [id]));
  };
  const toggleAllFaq = () => {
    setOpenFaqIds(allFaqOpen ? [] : RULES_FAQ.map((item) => item.id));
  };

  const roomSectionTitle = hasCustomFilters
    ? 'Hasil pencarian kamar'
    : appliedFilters.onlyAvailable
      ? 'Kamar tersedia'
      : 'Semua kamar';

  return (
    <div className="min-h-screen bg-[#F4F7FE] text-[#334155] flex flex-col">
      {/* Top Sticky Navbar */}
      <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <a href="#beranda" className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 shrink-0 rounded-xl bg-[#2563EB] text-white flex items-center justify-center">
              <Home className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block font-extrabold text-[#0F1E4B] text-sm sm:text-base leading-tight truncate">
                {propertyName}
              </span>
              <span className="flex items-center gap-1 text-xs text-[#475569] truncate">
                <MapPin className="w-3 h-3 text-[#2563EB] shrink-0" aria-hidden="true" />
                <span>Surabaya</span>
              </span>
            </span>
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden lg:flex items-center gap-5 text-sm font-semibold text-[#334155]"
          >
            <a href="#beranda" className="hover:text-[#1D4ED8] transition-colors py-2">
              Beranda
            </a>
            <a href="#kamar" className="hover:text-[#1D4ED8] transition-colors py-2">
              Kamar
            </a>
            <a href="#lokasi" className="hover:text-[#1D4ED8] transition-colors py-2">
              Lokasi
            </a>
            <a href="#biaya-aturan" className="hover:text-[#1D4ED8] transition-colors py-2">
              Biaya &amp; aturan
            </a>
            <Link
              to="/prediksi-harga"
              className="inline-flex items-center gap-1.5 hover:text-[#1D4ED8] transition-colors py-2"
            >
              <Calculator className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
              <span>Prediksi harga</span>
            </Link>
          </nav>

          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setChatOpen(true)}
              className="min-h-11 px-4 py-2 rounded-xl bg-white hover:bg-[#EEF4FF] text-[#1D4ED8] border border-[#BFD4FE] text-sm font-semibold transition-colors"
            >
              Tanya chatbot
            </button>
            {waGeneralUrl ? (
              <a
                href={waGeneralUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-11 px-4 py-2 rounded-xl bg-white hover:bg-[#EEF4FF] text-[#0F1E4B] hover:text-[#1D4ED8] border border-[#CBD5E1] hover:border-[#93C5FD] text-sm font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                <span>Tanya pengelola</span>
              </a>
            ) : (
              <a
                href="#lokasi"
                className="inline-flex items-center gap-1.5 min-h-11 px-4 py-2 rounded-xl bg-white hover:bg-[#EEF4FF] text-[#0F1E4B] border border-[#CBD5E1] text-sm font-semibold transition-colors"
              >
                <span>Lihat lokasi</span>
              </a>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-menu"
            className="lg:hidden inline-flex items-center gap-1.5 min-h-11 px-3.5 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F1E4B] text-sm font-semibold"
          >
            {mobileMenuOpen ? (
              <X className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Menu className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{mobileMenuOpen ? 'Tutup' : 'Menu'}</span>
          </button>
        </div>

        {/* Menu Navigasi Mobile & Tablet */}
        {mobileMenuOpen && (
          <div
            id="mobile-nav-menu"
            className="lg:hidden bg-white border-t border-[#E2E8F0] px-4 py-3 space-y-2"
          >
            <nav aria-label="Navigasi mobile" className="grid grid-cols-2 gap-2">
              {[
                { href: '#beranda', label: 'Beranda' },
                { href: '#kamar', label: 'Kamar' },
                { href: '#lokasi', label: 'Lokasi' },
                { href: '#biaya-aturan', label: 'Biaya & aturan' },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-11 px-3.5 rounded-xl bg-[#F8FAFC] hover:bg-[#EEF4FF] text-[#0F1E4B] hover:text-[#1D4ED8] text-sm font-semibold flex items-center"
                >
                  {item.label}
                </a>
              ))}
              <Link
                to="/prediksi-harga"
                onClick={() => setMobileMenuOpen(false)}
                className="col-span-2 min-h-11 px-3.5 rounded-xl bg-[#F8FAFC] hover:bg-[#EEF4FF] text-[#0F1E4B] hover:text-[#1D4ED8] text-sm font-semibold flex items-center gap-2"
              >
                <Calculator className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                <span>Prediksi harga</span>
              </Link>
            </nav>
            <div className="pt-2 border-t border-[#F1F5F9] grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setChatOpen(true);
                }}
                className="min-h-11 px-3 rounded-xl bg-[#EEF4FF] text-[#1D4ED8] text-sm font-semibold"
              >
                Tanya chatbot
              </button>
              {waGeneralUrl && (
                <a
                  href={waGeneralUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-11 px-3 rounded-xl bg-[#2563EB] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-14">
        {!import.meta.env.VITE_API_BASE_URL && (
          <div className="mb-4 p-3.5 rounded-2xl bg-[#FEF3C7] border border-[#FDE68A] text-xs sm:text-sm text-[#92400E]">
            <strong>Mode simulasi lokal:</strong> Data yang tampil menggunakan data contoh sementara karena VITE_API_BASE_URL belum diisi.
          </div>
        )}

        {/* Hero Banner + Overlapping Floating Filter Bar */}
        <section id="beranda" aria-labelledby="hero-heading">
          <div className="relative bg-gradient-to-br from-[#225CE6] to-[#1D4ED8] rounded-3xl px-5 pt-7 pb-12 sm:px-10 sm:pt-10 sm:pb-16 text-white overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-12 w-56 h-56 rounded-full bg-white/10"
            />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              <div className="lg:col-span-8">
                <span className="inline-flex items-center gap-1.5 bg-[#FACC15] text-[#0F1E4B] text-xs font-bold px-3.5 py-1.5 rounded-full">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {loading
                      ? 'Memeriksa ketersediaan kamar...'
                      : availableCount > 0
                        ? `${availableCount} kamar tersedia sekarang`
                        : `${allRooms.length} kamar terdaftar di katalog`}
                  </span>
                </span>

                <h1
                  id="hero-heading"
                  className="mt-4 font-extrabold tracking-tight leading-[1.12] text-white"
                  style={{ fontSize: 'clamp(1.75rem, 3.8vw, 2.75rem)' }}
                >
                  Kost putra dekat kampus UPN Surabaya
                </h1>

                <p className="mt-3 text-sm sm:text-base text-[#EFF6FF] max-w-xl leading-relaxed">
                  Cek foto, harga bulanan, fasilitas, dan status setiap kamar sebelum datang atau menghubungi pengelola.
                </p>
              </div>

              {/* 2 Kartu Info Kanan Hero */}
              <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                <a
                  href="#biaya-aturan"
                  className="bg-white rounded-2xl p-4 text-[#0F1E4B] flex items-start gap-3 hover:bg-[#F8FAFC] transition-colors"
                >
                  <span className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                    <Zap className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold leading-snug">
                      Listrik termasuk harga kamar
                    </span>
                    <span className="block mt-0.5 text-xs font-medium text-[#1D4ED8]">
                      Lihat biaya &amp; aturan kost
                    </span>
                  </span>
                </a>

                <div className="bg-white rounded-2xl p-4 text-[#0F1E4B]">
                  <p className="text-xs font-semibold text-[#475569]">Mulai dari</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#1D4ED8] tabular-nums leading-none">
                    {loading ? '...' : minPrice ? formatRupiahCompact(minPrice) : '-'}
                    <span className="text-xs font-medium text-[#475569]"> / bln</span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Floating Filter Bar */}
          <form
            onSubmit={handleSearchSubmit}
            aria-label="Filter pencarian kamar"
            className="-mt-7 sm:-mt-9 mx-1 sm:mx-6 relative z-20 bg-white rounded-2xl border border-[#E2E8F0] p-3.5 sm:p-4 shadow-[var(--shadow-floating)]"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto_auto] gap-3 items-end">
              <div className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 flex items-center gap-2.5 focus-within:border-[#2563EB]">
                <span className="w-8 h-8 rounded-lg bg-[#EEF4FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                  <Wind className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="flex-1 min-w-0">
                  <label htmlFor="filter-ac" className="block text-[11px] font-semibold text-[#475569]">
                    Pendingin
                  </label>
                  <select
                    id="filter-ac"
                    value={formFilters.ac}
                    onChange={(e) => setFormFilters((prev) => ({ ...prev, ac: e.target.value }))}
                    className="w-full text-sm font-bold text-[#0F1E4B] bg-transparent focus:outline-none"
                  >
                    <option value="">Semua</option>
                    <option value="true">Dengan AC</option>
                    <option value="false">Tanpa AC</option>
                  </select>
                </div>
              </div>

              <div className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 flex items-center gap-2.5 focus-within:border-[#2563EB]">
                <span className="w-8 h-8 rounded-lg bg-[#EEF4FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                  <Home className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="flex-1 min-w-0">
                  <label htmlFor="filter-house" className="block text-[11px] font-semibold text-[#475569]">
                    Rumah
                  </label>
                  <select
                    id="filter-house"
                    value={formFilters.house}
                    onChange={(e) => setFormFilters((prev) => ({ ...prev, house: e.target.value }))}
                    className="w-full text-sm font-bold text-[#0F1E4B] bg-transparent focus:outline-none"
                  >
                    <option value="">Semua</option>
                    <option value="depan">Rumah depan</option>
                    <option value="belakang">Rumah belakang</option>
                  </select>
                </div>
              </div>

              <div className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 flex items-center gap-2.5 focus-within:border-[#2563EB]">
                <span className="w-8 h-8 rounded-lg bg-[#EEF4FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                  <Wallet className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="flex-1 min-w-0">
                  <label htmlFor="filter-price" className="block text-[11px] font-semibold text-[#475569]">
                    Harga maksimal
                  </label>
                  <select
                    id="filter-price"
                    value={formFilters.max_price}
                    onChange={(e) =>
                      setFormFilters((prev) => ({ ...prev, max_price: e.target.value }))
                    }
                    className="w-full text-sm font-bold text-[#0F1E4B] bg-transparent focus:outline-none"
                  >
                    <option value="">Semua</option>
                    <option value="600000">Maks. Rp600.000</option>
                    <option value="750000">Maks. Rp750.000</option>
                    <option value="850000">Maks. Rp850.000</option>
                    <option value="1000000">Maks. Rp1.000.000</option>
                  </select>
                </div>
              </div>

              <label
                htmlFor="filter-only-available"
                className="min-h-[54px] px-3.5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] flex items-center gap-2.5 text-sm font-semibold text-[#0F1E4B] whitespace-nowrap"
              >
                <input
                  id="filter-only-available"
                  type="checkbox"
                  checked={formFilters.onlyAvailable}
                  onChange={(e) =>
                    setFormFilters((prev) => ({ ...prev, onlyAvailable: e.target.checked }))
                  }
                  className="w-4 h-4 rounded border-[#94A3B8] text-[#2563EB]"
                />
                <span>Hanya yang tersedia</span>
              </label>

              <button
                type="submit"
                className="min-h-[54px] px-6 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:bg-[#1E40AF] text-white text-sm font-bold transition-colors sm:col-span-2 lg:col-span-1"
              >
                Cari kamar
              </button>
            </div>
          </form>
        </section>

        {/* Section 1: Kamar Tersedia + Side Info Card */}
        <section id="kamar" aria-labelledby="kamar-heading" className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-end justify-between gap-2 mb-4">
              <div>
                <h2 id="kamar-heading" className="text-xl sm:text-2xl font-extrabold text-[#0F1E4B]">
                  {roomSectionTitle}
                </h2>
                {!loading && !error && (
                  <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
                    Menampilkan {displayedRooms.length} dari {allRooms.length} kamar
                  </p>
                )}
              </div>

              {!loading && !error && allRooms.length > 0 && (
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleToggleShowAll}
                    className="min-h-11 inline-flex items-center text-sm font-bold text-[#1D4ED8] hover:text-[#1E40AF] underline underline-offset-2"
                  >
                    {appliedFilters.onlyAvailable
                      ? `Lihat semua ${allRooms.length} kamar`
                      : `Tampilkan kamar tersedia (${availableCount})`}
                  </button>
                  {hasCustomFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="min-h-11 inline-flex items-center gap-1 text-xs font-semibold text-[#475569] hover:text-[#0F1E4B]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reset filter</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {loading ? (
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-10 flex flex-col items-center justify-center text-[#475569] shadow-[var(--shadow-card)]">
                <Loader2 className="w-7 h-7 animate-spin text-[#2563EB] mb-2" aria-hidden="true" />
                <p className="text-sm font-semibold">Memuat daftar kamar dari server...</p>
              </div>
            ) : error ? (
              <div
                role="alert"
                className="bg-white rounded-2xl border border-[#FECACA] p-8 text-center shadow-[var(--shadow-card)]"
              >
                <AlertCircle className="w-10 h-10 text-[#DC2626] mx-auto mb-2" aria-hidden="true" />
                <p className="font-bold text-[#0F1E4B]">{error}</p>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="mt-4 inline-flex items-center justify-center gap-1.5 min-h-11 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Coba lagi</span>
                </button>
              </div>
            ) : displayedRooms.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-8 text-center shadow-[var(--shadow-card)]">
                <p className="font-bold text-[#0F1E4B]">
                  {hasCustomFilters || appliedFilters.onlyAvailable
                    ? 'Tidak ada kamar yang cocok dengan filter ini'
                    : 'Belum ada kamar terverifikasi di katalog'}
                </p>
                <p className="text-sm text-[#475569] mt-1">
                  {hasCustomFilters || appliedFilters.onlyAvailable
                    ? 'Coba ubah pilihan filter atau lihat seluruh kamar untuk membandingkan tipe yang ada.'
                    : 'Hubungi pengelola lewat WhatsApp untuk mengecek ketersediaan terbaru.'}
                </p>
                {(hasCustomFilters || appliedFilters.onlyAvailable) && allRooms.length > 0 && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-4 inline-flex items-center justify-center gap-1.5 min-h-11 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Tampilkan semua kamar</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {displayedRooms.map((room, idx) => (
                  <RoomCard key={room.id ?? room.code} room={room} priority={idx === 0} />
                ))}
              </div>
            )}
          </div>

          {/* Side Callout Card */}
          <aside className="lg:col-span-4 bg-[#EEF4FF] border border-[#DCE7FF] rounded-2xl p-5 sm:p-6">
            <span className="w-10 h-10 rounded-xl bg-white text-[#1D4ED8] border border-[#DCE7FF] flex items-center justify-center">
              <Info className="w-5 h-5" aria-hidden="true" />
            </span>

            <h3 className="mt-3.5 text-base font-extrabold text-[#0F1E4B]">
              {occupiedCount > 0 ? 'Kamar lain sedang terisi' : 'Butuh bantuan pilih kamar?'}
            </h3>

            <p className="mt-1.5 text-sm text-[#334155] leading-relaxed">
              {loading
                ? 'Memuat status kamar terbaru...'
                : occupiedCount > 0
                  ? `${occupiedCount} kamar sedang ditempati. Tanyakan ke pengelola jika ingin tahu perkiraan kamar kosong berikutnya.`
                  : 'Hubungi pengelola untuk menanyakan fasilitas kamar atau menjadwalkan survei lokasi.'}
            </p>

            <div className="mt-4 flex flex-col gap-2.5">
              {waGeneralUrl && (
                <a
                  href={waGeneralUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2.5 rounded-xl bg-white hover:bg-[#F8FAFC] text-[#0F1E4B] border border-[#CBD5E1] text-sm font-bold transition-colors w-full sm:w-auto lg:w-full"
                >
                  <MessageCircle className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                  <span>Tanya pengelola</span>
                </a>
              )}
              <a
                href="#status-kamar"
                className="inline-flex items-center min-h-11 text-sm font-bold text-[#1D4ED8] hover:text-[#1E40AF] underline underline-offset-2"
              >
                Lihat status semua kamar
              </a>
            </div>
          </aside>
        </section>

        {/* Section 2: Status Semua Kamar + Kenapa Di Sini */}
        <section
          id="status-kamar"
          aria-labelledby="status-kamar-heading"
          className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          {/* Peta Status Kamar */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 shadow-[var(--shadow-card)]">
            <h2 id="status-kamar-heading" className="text-lg sm:text-xl font-extrabold text-[#0F1E4B]">
              Status {allRooms.length} kamar
            </h2>

            <div className="mt-3 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#ECFDF3] text-[#166534] border border-[#BBF7D0] px-2.5 py-1 rounded-full">
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tersedia ({availableCount})</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#EEF2F7] text-[#475569] border border-[#CBD5E1] px-2.5 py-1 rounded-full">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Terisi ({occupiedCount})</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] px-2.5 py-1 rounded-full">
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Belum terkonfirmasi ({unconfirmedCount})</span>
              </span>
            </div>

            {loading ? (
              <p className="mt-5 text-sm text-[#475569]">Memuat peta kode kamar...</p>
            ) : allRooms.length === 0 ? (
              <p className="mt-5 text-sm text-[#475569]">Belum ada kamar aktif untuk ditampilkan.</p>
            ) : (
              <div className="mt-5 space-y-5">
                {[
                  { label: 'Rumah depan', items: frontRooms },
                  { label: 'Rumah belakang', items: backRooms },
                ]
                  .filter((group) => group.items.length > 0)
                  .map((group) => (
                    <div key={group.label}>
                      <h3 className="text-xs font-bold text-[#475569] mb-2.5">
                        {group.label}, {group.items.length} kamar
                      </h3>
                      <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                        {group.items.map((room) => {
                          const isAvailable = room.status === 'available';
                          const isOccupied = room.status === 'occupied';
                          const tileClass = isAvailable
                            ? 'bg-[#ECFDF3] border-[#22C55E] text-[#166534] hover:bg-[#DCFCE7]'
                            : isOccupied
                              ? 'bg-[#EEF2F7] border-[#CBD5E1] text-[#475569] hover:bg-[#E2E8F0]'
                              : 'bg-[#FEF3C7] border-[#F59E0B] text-[#92400E] hover:bg-[#FDE68A]';
                          const TileIcon = isAvailable ? Check : isOccupied ? Lock : HelpCircle;
                          const statusWord = isAvailable
                            ? 'Tersedia'
                            : isOccupied
                              ? 'Terisi'
                              : 'Belum terkonfirmasi';

                          return (
                            <Link
                              key={room.id ?? room.code}
                              to={`/kamar/${room.code}`}
                              aria-label={`Kamar ${room.code}, status ${statusWord}`}
                              className={`min-h-12 rounded-xl border px-2 py-2 flex flex-col items-center justify-center gap-0.5 text-xs font-bold transition-colors ${tileClass}`}
                            >
                              <TileIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate max-w-full">{room.code}</span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ))}
              </div>
            )}

            <p className="mt-5 text-xs text-[#475569]">
              Klik kode kamar untuk melihat foto, harga bulanan, dan fasilitasnya.
            </p>
          </div>

          {/* Kenapa Di Sini */}
          <div className="lg:col-span-5">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0F1E4B] mb-3.5">
              Kenapa di sini
            </h2>
            <div className="space-y-3">
              {HIGHLIGHTS.map(({ icon: IconComp, title, description }) => (
                <div
                  key={title}
                  className="bg-white rounded-2xl border border-[#E2E8F0] p-4 shadow-[var(--shadow-card)] flex items-start gap-3.5"
                >
                  <span className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                    <IconComp className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#0F1E4B] leading-snug">{title}</h3>
                    <p className="mt-1 text-xs sm:text-sm text-[#475569] leading-relaxed">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 3: Paling Banyak Ditanyakan (hanya tampil jika backend memiliki data acuan resmi) */}
        {popularRooms.length > 0 && (
          <section
            aria-labelledby="populer-heading"
            className="mt-10 bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 shadow-[var(--shadow-card)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4" aria-hidden="true" />
                </span>
                <h2 id="populer-heading" className="text-lg sm:text-xl font-extrabold text-[#0F1E4B]">
                  Paling banyak ditanyakan
                </h2>
              </div>
              {popularMeta?.period && (
                <span className="text-xs font-semibold bg-[#EEF4FF] text-[#1D4ED8] px-2.5 py-1 rounded-full">
                  Periode: {popularMeta.period}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[#475569] mb-4">
              Daftar kamar berdasarkan data acuan resmi yang disetujui pengelola Kost Umik Susi.
            </p>

            <ol className="divide-y divide-[#F1F5F9] border border-[#E2E8F0] rounded-xl overflow-hidden">
              {popularRooms.map((room, index) => {
                const rank = room.popularity?.rank ?? index + 1;
                return (
                  <li key={room.id ?? room.code}>
                    <Link
                      to={`/kamar/${room.code}`}
                      className="flex items-center justify-between gap-3 px-4 py-3.5 bg-white hover:bg-[#F8FAFC] transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-[#EEF4FF] text-[#1D4ED8] text-xs font-extrabold flex items-center justify-center shrink-0">
                          {rank}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-[#0F1E4B]">Kamar {room.code}</p>
                          <p className="text-xs text-[#475569] truncate">
                            {room.room_type} · {formatRupiahCompact(room.price_monthly)} / bulan
                            {typeof room.popularity?.value === 'number'
                              ? ` · Skor acuan ${room.popularity.value}`
                              : ''}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#475569] shrink-0" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {/* Section 4: Lokasi + Biaya & Aturan */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6">
            <LocationSection property={property} />
          </div>

          <section
            id="biaya-aturan"
            aria-labelledby="biaya-aturan-heading"
            className="lg:col-span-6 flex flex-col"
          >
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <h2 id="biaya-aturan-heading" className="text-lg sm:text-xl font-extrabold text-[#0F1E4B]">
                Biaya &amp; aturan
              </h2>
              <button
                type="button"
                onClick={toggleAllFaq}
                className="min-h-11 px-2 text-sm font-bold text-[#1D4ED8] hover:text-[#1E40AF]"
              >
                {allFaqOpen ? 'Tutup semua' : 'Buka semua'}
              </button>
            </div>

            <div className="space-y-2.5 flex-1">
              {RULES_FAQ.map((item) => {
                const isOpen = openFaqIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[var(--shadow-card)] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleFaqItem(item.id)}
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${item.id}`}
                      className="w-full min-h-[52px] px-4 sm:px-5 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-[#F8FAFC] transition-colors"
                    >
                      <span className="text-sm font-bold text-[#0F1E4B]">{item.question}</span>
                      <span className="w-7 h-7 rounded-lg bg-[#EEF4FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                        {isOpen ? (
                          <Minus className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Plus className="w-4 h-4" aria-hidden="true" />
                        )}
                      </span>
                    </button>
                    <div
                      id={`faq-panel-${item.id}`}
                      aria-hidden={!isOpen}
                      className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="px-4 sm:px-5 pb-4 text-sm text-[#475569] leading-relaxed border-t border-[#F1F5F9] pt-3">
                          {item.answer}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Section 5: Banner Survei Kamar */}
        <section
          aria-labelledby="survei-heading"
          className="mt-10 bg-gradient-to-r from-[#225CE6] to-[#1D4ED8] rounded-3xl px-6 py-7 sm:px-8 sm:py-8 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5"
        >
          <div className="max-w-2xl">
            <h2 id="survei-heading" className="text-xl sm:text-2xl font-extrabold text-white">
              Kapan bisa survei kamar?
            </h2>
            <p className="mt-1.5 text-sm text-[#EFF6FF] leading-relaxed">
              Survei kamar biasanya antara pukul 08.00-17.00 menyesuaikan waktu pengelola. Hubungi pengelola lewat WhatsApp untuk mengatur waktunya.
            </p>
          </div>

          {waSurveyUrl ? (
            <a
              href={waSurveyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-12 px-5 py-3 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] active:bg-[#CA8A04] text-[#0F1E4B] text-sm font-extrabold transition-colors shrink-0 w-full sm:w-auto"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Tanya pengelola</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => setChatOpen(true)}
              className="inline-flex items-center justify-center gap-2 min-h-12 px-5 py-3 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#0F1E4B] text-sm font-extrabold transition-colors shrink-0 w-full sm:w-auto"
            >
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              <span>Tanya chatbot</span>
            </button>
          )}
        </section>

        {/* Section 6: Bagikan Katalog Inline */}
        <div className="mt-8">
          <InlineShareSection title={`Katalog ${propertyName}`} path="/" />
        </div>
      </main>

      {/* Footer Navy */}
      <footer className="bg-[#0F1E4B] text-white mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-7">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shrink-0">
                <Home className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="font-extrabold text-base text-white">{propertyName}</span>
            </div>
            <p className="mt-3 flex items-start gap-2 text-sm text-[#CBD5E1] max-w-md leading-relaxed">
              <MapPin className="w-4 h-4 text-[#93C5FD] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{property?.address || 'Area Kampus UPN Surabaya, Jawa Timur'}</span>
            </p>
            <p className="mt-3 text-xs text-[#CBD5E1]">
              Harga dan ketersediaan bisa berubah. Konfirmasi pengelola sebelum datang.
            </p>
          </div>

          <div className="md:col-span-5 grid grid-cols-2 gap-6 text-sm">
            <div>
              <h2 className="font-bold text-white mb-3">Jelajah</h2>
              <ul className="space-y-2 text-[#CBD5E1]">
                <li>
                  <a href="#kamar" className="hover:text-white underline-offset-2 hover:underline">
                    Kamar tersedia
                  </a>
                </li>
                <li>
                  <a
                    href="#status-kamar"
                    className="hover:text-white underline-offset-2 hover:underline"
                  >
                    Status kamar
                  </a>
                </li>
                <li>
                  <a href="#lokasi" className="hover:text-white underline-offset-2 hover:underline">
                    Lokasi
                  </a>
                </li>
                <li>
                  <Link
                    to="/prediksi-harga"
                    className="hover:text-white underline-offset-2 hover:underline"
                  >
                    Prediksi harga
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-bold text-white mb-3">Bantuan</h2>
              <ul className="space-y-2 text-[#CBD5E1]">
                <li>
                  <a
                    href="#biaya-aturan"
                    className="hover:text-white underline-offset-2 hover:underline"
                  >
                    Biaya &amp; aturan
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setChatOpen(true)}
                    className="hover:text-white underline-offset-2 hover:underline text-left"
                  >
                    Tanya chatbot
                  </button>
                </li>
                {waGeneralUrl && (
                  <li>
                    <a
                      href={waGeneralUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-white underline-offset-2 hover:underline"
                    >
                      Tanya pengelola
                    </a>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>
      </footer>

      <ChatbotWidget open={chatOpen} onOpenChange={setChatOpen} />
    </div>
  );
}
