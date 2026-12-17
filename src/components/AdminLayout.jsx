import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { getCurrentAdmin, logout } from '../api/auth';
import { setAdminUnauthorizedHandler } from '../api/admin';
import { ADMIN_ERROR_MESSAGES } from '../utils/adminError';
import { resolveAdminSession } from '../utils/adminAuthGuard';
import { isRoomFormPath } from '../utils/adminRooms';
import StatusToast from './panel/StatusToast';
import BrandLogo from './ui/BrandLogo';
import {
  ArrowRightIcon,
  BanknoteIcon,
  BarChartIcon,
  BedIcon,
  BookIcon,
  BotIcon,
  ClockIcon,
  CloseIcon,
  GridIcon,
  HomeIcon,
  HousesIcon,
  ImageIcon,
  InfoIcon,
  LoadingIcon,
  LogOutIcon,
  PrinterIcon,
  ShareIcon,
  SlidersIcon,
} from './ui/Icons';
import { buttonClass } from './ui/buttonClass';

const ShareQRModal = lazy(() => import('./ShareQRModal'));

const NAV_ITEMS = [
  { to: '/admin', label: 'Beranda', Icon: HomeIcon, end: true },
  { to: '/admin/kamar', label: 'Kamar', Icon: BedIcon, end: false },
  { to: '/admin/ringkasan', label: 'Ringkasan', Icon: PrinterIcon, end: false },
  { to: '/admin/indikator', label: 'Indikator', Icon: BarChartIcon, end: false },
  { to: '/admin/chatbot', label: 'Riwayat chatbot', Icon: BotIcon, end: false },
  { to: '/admin/faq', label: 'Biaya & aturan', Icon: InfoIcon, end: false },
  { to: '/admin/perawatan', label: 'Perawatan', Icon: SlidersIcon, end: false },
  { to: '/admin/bagikan', label: 'Bagikan', Icon: ShareIcon, end: false },
  { to: '/admin/poster', label: 'Poster', Icon: ImageIcon, end: false },
  { to: '/admin/lab-promosi', label: 'Lab promosi', Icon: GridIcon, end: false },
  { to: '/admin/analisis-tunggakan', label: 'Analisis tunggakan', Icon: ClockIcon, end: false },
  { to: '/admin/properti', label: 'Profil kost', Icon: HousesIcon, end: false },
  { to: '/admin/prediksi-harga', label: 'Prediksi harga', Icon: BanknoteIcon, end: false },
  { to: '/admin/panduan', label: 'Panduan', Icon: BookIcon, end: false },
];

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const [session, setSession] = useState({ status: 'loading', admin: null, error: '' });
  const [checkCounter, setCheckCounter] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [panelToast, setPanelToast] = useState(null);
  const [undoingToast, setUndoingToast] = useState(false);
  const undoFnRef = useRef(null);

  const onRoomForm = isRoomFormPath(location.pathname);

  const showStatusToast = useCallback((toast, undoFn = null) => {
    undoFnRef.current = typeof undoFn === 'function' ? undoFn : null;
    setPanelToast(
      toast
        ? {
            ...toast,
            canUndo: Boolean(undoFn) && toast.canUndo !== false,
          }
        : null,
    );
  }, []);

  const dismissStatusToast = useCallback(() => {
    undoFnRef.current = null;
    setPanelToast(null);
  }, []);

  const handlePanelUndo = useCallback(async () => {
    const fn = undoFnRef.current;
    if (!fn || undoingToast) return;
    setUndoingToast(true);
    try {
      await fn();
    } finally {
      setUndoingToast(false);
    }
  }, [undoingToast]);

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
      <div className="flex min-h-screen flex-col items-center justify-center gap-2 bg-page p-4 text-ink-2">
        <LoadingIcon className="h-6 w-6 text-primary" />
        <p className="text-[14px] font-medium">Memeriksa sesi pengelola…</p>
      </div>
    );
  }

  if (session.status === 'unauthenticated') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  if (session.status === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-page p-4 text-ink">
        <div className="w-full max-w-md space-y-4 rounded-[20px] border border-card-line bg-surface p-6 text-center shadow-card">
          <span
            aria-hidden="true"
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-error-bg text-error-ink"
          >
            <InfoIcon className="h-6 w-6" />
          </span>
          <div className="space-y-1">
            <h1 className="text-[18px] leading-[26px] font-semibold text-ink">
              Sesi belum bisa diperiksa
            </h1>
            <p role="alert" className="text-[14px] leading-6 text-ink-2">
              {session.error}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleRetrySession}
              className={buttonClass({ variant: 'primary', size: 'md' })}
            >
              Coba lagi
            </button>
            <Link to="/admin/login" className={buttonClass({ variant: 'outline', size: 'md' })}>
              Ke halaman masuk
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const renderSidebarBody = (onNavigate) => (
    <div className="flex h-full flex-col gap-4 px-4 py-5">
      <Link
        to="/admin"
        onClick={() => onNavigate?.()}
        className="flex min-h-11 items-center gap-3 rounded-xl px-2"
      >
        <BrandLogo
          alt="Logo Kost Umik Susi"
          size={40}
          className="h-10 w-10 rounded-xl shadow-2xs"
        />
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[15px] leading-5 font-bold text-ink" translate="no">
            Kost Umik Susi
          </span>
          <span className="truncate text-[12px] leading-4 text-ink-3" title={session.admin?.email || ''}>
            Panel pengelola
          </span>
        </span>
      </Link>

      <nav aria-label="Menu panel pengelola" className="flex-1 overflow-y-auto">
        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ to, label, Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                onClick={() => onNavigate?.()}
                className={({ isActive }) =>
                  isActive
                    ? 'on-primary flex min-h-11 items-center gap-3 rounded-xl bg-primary px-3 text-[14px] leading-5 font-semibold text-surface'
                    : 'flex min-h-11 items-center gap-3 rounded-xl px-3 text-[14px] leading-5 font-medium text-ink-2 transition-colors hover:bg-page hover:text-ink'
                }
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="truncate">{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-auto flex flex-col gap-3">
        {session.admin?.email && (
          <p className="truncate px-2 text-[12px] leading-4 text-ink-3" title={session.admin.email}>
            Masuk sebagai <span className="font-semibold text-ink">{session.admin.email}</span>
          </p>
        )}

        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className={`${buttonClass({ variant: 'soft', size: 'md' })} w-full justify-between`}
        >
          <span className="flex flex-col items-start py-1.5 text-left">
            <span>Lihat katalog publik</span>
            <span className="text-[12px] leading-4 font-medium">Buka di tab baru</span>
          </span>
          <ArrowRightIcon className="h-4 w-4 shrink-0" />
        </a>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className={`${buttonClass({ variant: 'outline', size: 'md' })} w-full`}
        >
          <LogOutIcon className="h-4 w-4 shrink-0" />
          <span>{loggingOut ? 'Keluar…' : 'Keluar'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div
      data-panel=""
      className="flex min-h-screen w-full max-w-full flex-col overflow-x-clip bg-page text-ink lg:flex-row"
    >
      {/* Menu Samping Desktop (>= 1024 px) */}
      <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col border-r border-card-line bg-surface lg:flex print:hidden">
        {renderSidebarBody()}
      </aside>

      {/* Konten Utama */}
      <div
        className={`w-full min-w-0 max-w-full flex-1 ${onRoomForm ? 'pb-4 lg:pb-12' : 'pb-24 lg:pb-12'}`}
      >
        <Outlet
          context={{
            admin: session.admin,
            openShareModal: () => setShareOpen(true),
            onLogout: handleLogout,
            showStatusToast,
            dismissStatusToast,
          }}
        />
      </div>

      {/* Notifikasi Status Bersama (tetap tampil saat baris keluar filter) */}
      <StatusToast
        toast={panelToast}
        undoing={undoingToast}
        onUndo={panelToast?.canUndo ? handlePanelUndo : undefined}
        onDismiss={dismissStatusToast}
        aboveSaveBar={onRoomForm}
      />

      {/* Navigasi Bawah Mobile/Tablet (< 1024 px); disembunyikan di form tambah/ubah kamar */}
      {!onRoomForm && (
      <nav
        aria-label="Menu panel pengelola"
        data-panel-bottom-nav=""
        className="fixed inset-x-0 bottom-0 z-30 border-t border-card-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden"
      >
        <ul className="mx-auto grid max-w-[640px] grid-cols-4">
          {[
            { to: '/admin', label: 'Beranda', Icon: HomeIcon, end: true },
            { to: '/admin/kamar', label: 'Kamar', Icon: BedIcon, end: false },
            { to: '/admin/indikator', label: 'Indikator', Icon: BarChartIcon, end: false },
          ].map(({ to, label, Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[12px] leading-4 ${
                    isActive ? 'font-semibold text-primary-strong' : 'font-medium text-ink-2 hover:text-ink'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      aria-hidden="true"
                      className={`inline-flex h-8 w-14 items-center justify-center rounded-full ${
                        isActive ? 'bg-primary text-surface' : ''
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span>{label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-expanded={mobileNavOpen}
              aria-controls="admin-mobile-drawer"
              className="flex min-h-16 w-full flex-col items-center justify-center gap-1 px-1 text-[12px] leading-4 font-medium text-ink-2 hover:text-ink"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-8 w-14 items-center justify-center rounded-full"
              >
                <GridIcon className="h-5 w-5" />
              </span>
              <span>Lainnya</span>
            </button>
          </li>
        </ul>
      </nav>
      )}

      {/* Drawer Menu Lainnya (< 1024 px) */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-navy/45 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu lainnya pengelola"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            id="admin-mobile-drawer"
            className="relative flex h-full w-72 max-w-[85vw] flex-col bg-surface shadow-floating"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Tutup menu navigasi"
              className="absolute top-3 right-3 inline-flex h-11 w-11 items-center justify-center rounded-xl text-ink-2 hover:bg-page hover:text-ink"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
            {renderSidebarBody(() => setMobileNavOpen(false))}
          </div>
        </div>
      )}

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
