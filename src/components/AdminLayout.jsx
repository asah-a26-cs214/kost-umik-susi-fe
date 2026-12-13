import { Suspense, lazy, useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  BedDouble,
  Building2,
  Calculator,
  Share2,
  ArrowRight,
  LogOut,
  Loader2,
  AlertCircle,
  Menu,
  X,
} from 'lucide-react';
import { getCurrentAdmin, logout } from '../api/auth';
import { setAdminUnauthorizedHandler } from '../api/admin';
import { ADMIN_ERROR_MESSAGES } from '../utils/adminError';
import { resolveAdminSession } from '../utils/adminAuthGuard';

const ShareQRModal = lazy(() => import('./ShareQRModal'));

const NAV_ITEMS = [
  { to: '/admin', label: 'Beranda', icon: Home, end: true },
  { to: '/admin/kamar', label: 'Kamar', icon: BedDouble, end: false },
  { to: '/admin/properti', label: 'Profil kost', icon: Building2, end: false },
  { to: '/admin/prediksi-harga', label: 'Prediksi harga', icon: Calculator, end: false },
];

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const [session, setSession] = useState({ status: 'loading', admin: null, error: '' });
  const [checkCounter, setCheckCounter] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    setAdminUnauthorizedHandler(() => {
      navigate('/admin/login', {
        replace: true,
        state: {
          from: location.pathname,
          message: ADMIN_ERROR_MESSAGES.SESSION_EXPIRED,
        },
      });
    });
    return () => setAdminUnauthorizedHandler(null);
  }, [navigate, location.pathname]);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      const result = await resolveAdminSession(getCurrentAdmin);
      if (active) {
        setSession(result);
      }
    }

    verifySession();
    return () => {
      active = false;
    };
  }, [checkCounter]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') setMobileNavOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileNavOpen]);

  function handleRetrySession() {
    setSession({ status: 'loading', admin: null, error: '' });
    setCheckCounter((c) => c + 1);
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
    } catch {
      // tetap arahkan ke login meskipun request logout gagal
    } finally {
      setLoggingOut(false);
      navigate('/admin/login', { replace: true });
    }
  }

  if (session.status === 'loading') {
    return (
      <div className="min-h-screen bg-[#F4F7FE] flex flex-col items-center justify-center p-4 text-[#475569]">
        <Loader2 className="w-7 h-7 animate-spin text-[#2563EB] mb-2" aria-hidden="true" />
        <p className="text-sm font-semibold">Memeriksa sesi pengelola...</p>
      </div>
    );
  }

  if (session.status === 'unauthenticated') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  if (session.status === 'error') {
    return (
      <div className="min-h-screen bg-[#F4F7FE] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#FECACA] p-6 text-center shadow-[var(--shadow-card)]">
          <AlertCircle className="w-10 h-10 text-[#DC2626] mx-auto mb-2" aria-hidden="true" />
          <h1 className="text-base font-extrabold text-[#0F1E4B]">Gagal Memverifikasi Sesi</h1>
          <p role="alert" className="mt-1 text-sm text-[#475569]">
            {session.error}
          </p>
          <div className="mt-5 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleRetrySession}
              className="min-h-11 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold px-4 py-2 rounded-xl transition-colors"
            >
              Coba Lagi
            </button>
            <Link
              to="/admin/login"
              className="min-h-11 inline-flex items-center text-sm font-semibold text-[#0F1E4B] hover:text-[#1D4ED8] px-4 py-2 rounded-xl border border-[#CBD5E1] hover:bg-[#EEF4FF] transition-colors"
            >
              Ke Halaman Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const renderSidebarBody = (onNavigate) => (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-[#F1F5F9]">
        <img
          src="/logo-kost-umik-susi.webp"
          alt="Logo Kost Umik Susi"
          width={40}
          height={40}
          className="w-10 h-10 shrink-0 rounded-xl object-cover shadow-2xs"
        />
        <div className="min-w-0">
          <p className="font-extrabold text-[#0F1E4B] text-sm leading-tight truncate">
            Kost Umik Susi
          </p>
          <p className="text-xs text-[#475569] truncate" title={session.admin?.email || ''}>
            Panel pengelola
          </p>
        </div>
      </div>

      {/* Menu Utama */}
      <nav aria-label="Navigasi admin" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => onNavigate?.()}
            className={({ isActive }) =>
              `flex items-center gap-3 min-h-11 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                isActive
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'text-[#334155] hover:bg-[#EEF4FF] hover:text-[#1D4ED8]'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}

        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            setShareOpen(true);
          }}
          className="w-full flex items-center gap-3 min-h-11 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#334155] hover:bg-[#EEF4FF] hover:text-[#1D4ED8] transition-colors text-left"
        >
          <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="truncate">Bagikan</span>
        </button>
      </nav>

      {/* Footer Sidebar: Katalog Publik & Keluar */}
      <div className="p-3 border-t border-[#F1F5F9] space-y-2.5">
        {session.admin?.email && (
          <p className="px-2 text-[11px] text-[#475569] truncate" title={session.admin.email}>
            Masuk sebagai: <span className="font-semibold text-[#0F1E4B]">{session.admin.email}</span>
          </p>
        )}

        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="block rounded-2xl bg-[#EEF4FF] hover:bg-[#DCE7FF] border border-[#DCE7FF] p-3.5 transition-colors"
        >
          <span className="block text-xs font-extrabold text-[#1D4ED8]">
            Lihat katalog publik
          </span>
          <span className="mt-1 flex items-center justify-between gap-1 text-[11px] text-[#334155] leading-snug">
            <span>Membuka katalog publik di tab baru</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
          </span>
        </a>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#FEF2F2] hover:text-[#B91C1C] hover:border-[#FECACA] text-[#0F1E4B] text-sm font-bold transition-colors disabled:opacity-60"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>{loggingOut ? 'Keluar...' : 'Keluar'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#F4F7FE] text-[#334155] flex flex-col lg:flex-row">
      {/* Header Mobile / Tablet */}
      <header className="lg:hidden sticky top-0 z-30 w-full bg-white border-b border-[#E2E8F0] px-4 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/logo-kost-umik-susi.webp"
            alt="Logo Kost Umik Susi"
            width={36}
            height={36}
            className="w-9 h-9 shrink-0 rounded-xl object-cover shadow-2xs"
          />
          <div className="min-w-0">
            <p className="font-extrabold text-[#0F1E4B] text-sm leading-tight truncate">
              Kost Umik Susi
            </p>
            <p className="text-xs text-[#475569] truncate">Panel pengelola</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-expanded={mobileNavOpen}
          aria-controls="admin-mobile-drawer"
          className="inline-flex items-center gap-1.5 min-h-11 px-3.5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#EEF4FF] text-[#0F1E4B] text-sm font-semibold"
        >
          <Menu className="w-4 h-4" aria-hidden="true" />
          <span>Menu</span>
        </button>
      </header>

      {/* Drawer Navigasi Mobile / Tablet */}
      {mobileNavOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex bg-[#0F1E4B]/45"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi pengelola"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            id="admin-mobile-drawer"
            className="relative w-72 max-w-[85vw] h-full bg-white shadow-xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Tutup menu navigasi"
              className="absolute top-3 right-3 min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl text-[#475569] hover:text-[#0F1E4B] hover:bg-[#F1F5F9]"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
            {renderSidebarBody(() => setMobileNavOpen(false))}
          </div>
        </div>
      )}

      {/* Sidebar Kiri Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-[#E2E8F0] sticky top-0 h-screen">
        {renderSidebarBody()}
      </aside>

      {/* Konten Utama */}
      <div className="flex-1 w-full min-w-0 max-w-full pb-12">
        <Outlet
          context={{
            admin: session.admin,
            openShareModal: () => setShareOpen(true),
          }}
        />
      </div>

      {shareOpen && (
        <Suspense fallback={null}>
          <ShareQRModal
            isOpen={shareOpen}
            onClose={() => setShareOpen(false)}
            title="Katalog Kost Umik Susi"
            path="/"
          />
        </Suspense>
      )}
    </div>
  );
}
