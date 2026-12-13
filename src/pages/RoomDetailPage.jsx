import { Suspense, lazy, useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Home,
  Snowflake,
  Maximize2,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  QrCode,
  Bot,
} from 'lucide-react';
import { getRoomByCode, trackRoomEvent } from '../services/api';
import { getFacilityName } from '../utils/normalizeRoom';
import WhatsAppButton from '../components/WhatsAppButton';
import RoomGallery from '../components/RoomGallery';

const ShareQRModal = lazy(() => import('../components/ShareQRModal'));
const ChatbotWidget = lazy(() => import('../components/ChatbotWidget'));

const STATUS_CONFIG = {
  available: {
    label: 'Tersedia',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  occupied: {
    label: 'Terisi',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
  },
  unconfirmed: {
    label: 'Belum Terkonfirmasi',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
  },
};

function formatUpdatedAt(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export default function RoomDetailPage() {
  const { code } = useParams();
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showShare, setShowShare] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const handleRetry = () => {
    setLoading(true);
    setError('');
    setReloadToken((prev) => prev + 1);
  };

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
            trackRoomEvent(data.code, 'room_view');
          }
        }
      } catch {
        if (active) {
          setRoom(null);
          setError('Gagal memuat detail kamar. Pastikan koneksi internet stabil lalu coba lagi.');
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

  useEffect(() => {
    if (!room) return;
    const prevTitle = document.title;
    document.title = `Kamar ${room.code} (${room.room_type}) | Kost Umik Susi`;
    return () => {
      document.title = prevTitle;
    };
  }, [room]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F7FE] flex flex-col items-center justify-center p-4 text-[#475569]">
        <Loader2 className="w-8 h-8 animate-spin text-[#2563EB] mb-2" aria-hidden="true" />
        <p className="text-sm font-semibold">Memuat detail kamar...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#F4F7FE] flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-white rounded-2xl border border-[#FECACA] p-6 text-center shadow-[var(--shadow-card)]">
          <AlertCircle className="w-12 h-12 text-[#DC2626] mx-auto mb-3" aria-hidden="true" />
          <h1 className="text-lg font-extrabold text-[#0F1E4B]">Gagal Memuat Data</h1>
          <p className="text-sm text-[#475569] mt-1">{error}</p>
          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center justify-center min-h-11 w-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold py-2.5 px-4 rounded-xl transition-colors"
            >
              Coba Lagi
            </button>
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 min-h-11 w-full bg-[#EEF4FF] hover:bg-[#DCE7FF] text-[#1D4ED8] font-semibold py-2.5 px-4 rounded-xl transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Kembali ke Katalog
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // FR-02: Kode kamar tidak valid menampilkan pesan error yang jelas
  if (!room) {
    return (
      <div className="min-h-screen bg-[#F4F7FE] flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-white rounded-2xl border border-[#E2E8F0] p-6 text-center shadow-[var(--shadow-card)]">
          <AlertCircle className="w-12 h-12 text-[#DC2626] mx-auto mb-3" aria-hidden="true" />
          <h1 className="text-lg font-extrabold text-[#0F1E4B]">Kamar Tidak Ditemukan</h1>
          <p className="text-sm text-[#475569] mt-1">
            Kode kamar <span className="font-bold text-[#0F1E4B]">{code}</span> tidak terdaftar atau belum tersedia di katalog.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center justify-center gap-2 min-h-11 w-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold py-2.5 px-4 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Kembali ke Katalog
          </Link>
        </div>
      </div>
    );
  }

  const statusInfo = STATUS_CONFIG[room.status] || STATUS_CONFIG.unconfirmed;

  const formattedPrice = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(room.price_monthly);

  const formattedDate = formatUpdatedAt(room.updated_at);
  const facilities = (room.facilities ?? [])
    .map((facility, idx) => ({
      key: facility?.id ?? idx,
      label: getFacilityName(facility),
    }))
    .filter((item) => item.label);

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-28">
      {/* Header Navigasi */}
      <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              to="/"
              className="min-w-11 min-h-11 -ml-1 rounded-xl hover:bg-[#EEF4FF] text-[#0F1E4B] hover:text-[#1D4ED8] inline-flex items-center justify-center transition-colors shrink-0"
              aria-label="Kembali ke katalog"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <h1 className="font-extrabold text-[#0F1E4B] text-base leading-tight truncate">
                Detail Kamar {room.code}
              </h1>
              <p className="text-xs text-[#475569]">Kost Umik Susi</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowShare(true)}
            className="shrink-0 inline-flex items-center gap-1.5 min-h-11 text-xs sm:text-sm font-semibold bg-[#EEF4FF] hover:bg-[#DCE7FF] text-[#1D4ED8] border border-[#BFD4FE] px-3.5 py-2 rounded-xl transition-colors"
          >
            <QrCode className="w-4 h-4" aria-hidden="true" />
            <span>Bagikan</span>
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-5 space-y-4">
        {/* Galeri Multi-Foto */}
        <RoomGallery
          key={room.code}
          photos={room.photos}
          fallbackCover={room.cover_photo}
          roomCode={room.code}
          statusInfo={statusInfo}
        />

        {/* Ringkasan Harga & Tipe */}
        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569] mb-2">
            <span className="bg-[#0F1E4B] text-white font-bold px-2.5 py-1 rounded-lg">
              {room.code}
            </span>
            <span className="inline-flex items-center gap-1 capitalize font-medium">
              <Home className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" /> Rumah {room.house}
            </span>
            {room.size_m2 && (
              <span className="inline-flex items-center gap-1 font-medium">
                <Maximize2 className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" /> {room.size_m2} m²
              </span>
            )}
            {room.has_ac && (
              <span className="inline-flex items-center gap-1 text-[#1D4ED8] bg-[#EEF4FF] px-2.5 py-1 rounded-lg font-semibold">
                <Snowflake className="w-3 h-3" aria-hidden="true" /> AC
              </span>
            )}
          </div>

          <h2 className="text-xl font-extrabold text-[#0F1E4B]">{room.room_type}</h2>
          <p className="mt-2 text-2xl font-extrabold text-[#1D4ED8] tabular-nums">
            {formattedPrice}
            <span className="text-sm font-normal text-[#475569]"> / bulan</span>
          </p>

          {room.description && (
            <p className="mt-3 text-sm text-[#334155] leading-relaxed">
              {room.description}
            </p>
          )}

          <div className="mt-4 pt-3 border-t border-[#F1F5F9] flex items-center gap-1.5 text-xs text-[#475569]">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Terakhir diperbarui: {formattedDate}</span>
          </div>
        </section>

        {/* Daftar Fasilitas */}
        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 shadow-[var(--shadow-card)]">
          <h3 className="font-extrabold text-[#0F1E4B] text-base mb-3">Fasilitas Kamar</h3>
          {facilities.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {facilities.map((facility) => (
                <div
                  key={facility.key}
                  className="flex items-center gap-2 text-sm text-[#0F1E4B] bg-[#EEF4FF] px-3 py-2.5 rounded-xl border border-[#DCE7FF] font-medium"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
                  <span>{facility.label}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#475569]">Informasi fasilitas kamar belum tersedia.</p>
          )}
        </section>
      </main>

      {/* Sticky Bottom Bar CTA Chatbot & WhatsApp */}
      <div className="fixed bottom-0 inset-x-0 bg-white border-t border-[#E2E8F0] px-4 py-3 z-30 shadow-[var(--shadow-card)]">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-base sm:text-sm font-extrabold text-[#1D4ED8] sm:text-[#0F1E4B] tabular-nums leading-tight truncate">
              {formattedPrice}
            </p>
            <p className="text-xs text-[#475569] truncate">
              per bulan, {statusInfo.label.toLowerCase()}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setChatOpen(true)}
              aria-label="Tanya chatbot"
              title="Tanya chatbot"
              className="inline-flex items-center justify-center gap-2 w-12 h-12 sm:w-auto sm:px-4 rounded-xl bg-[#EEF4FF] hover:bg-[#DCE7FF] active:bg-[#BFD4FE] text-[#1D4ED8] border border-[#BFD4FE] font-bold text-sm transition-colors"
            >
              <Bot className="w-5 h-5 text-[#2563EB]" aria-hidden="true" />
              <span className="hidden sm:inline">Tanya chatbot</span>
            </button>
            <WhatsAppButton room={room} iconOnlyMobile />
          </div>
        </div>
      </div>

      {showShare && (
        <Suspense fallback={null}>
          <ShareQRModal
            isOpen={showShare}
            onClose={() => setShowShare(false)}
            title={`Kamar ${room.code}`}
            path={`/kamar/${room.code}`}
          />
        </Suspense>
      )}

      {chatOpen && (
        <Suspense fallback={null}>
          <ChatbotWidget
            roomCode={room.code}
            open={chatOpen}
            onOpenChange={setChatOpen}
            hideTrigger
          />
        </Suspense>
      )}
    </div>
  );
}
