import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { getCurrentAdmin, logout } from '../api/auth';
import { setAdminUnauthorizedHandler } from '../api/admin';
import { ADMIN_ERROR_MESSAGES } from '../utils/adminError';
import { resolveAdminSession } from '../utils/adminAuthGuard';
import { ADMIN_PRIMARY_NAV_ITEMS, resolveActiveAdminNav } from '../utils/adminNav';
import { isRoomFormPath } from '../utils/adminRooms';
import StatusToast from './panel/StatusToast';
import BrandLogo from './ui/BrandLogo';
import {
  ArrowRightIcon,
  BarChartIcon,
  BedIcon,
  GridIcon,
  HomeIcon,
  InfoIcon,
  LoadingIcon,
  LogOutIcon,
  ShareIcon,
} from './ui/Icons';
import { buttonClass } from './ui/buttonClass';

const ShareQRModal = lazy(() => import('./ShareQRModal'));

const PRIMARY_ICON_MAP = {
  home: HomeIcon,
  bed: BedIcon,
  'bar-chart': BarChartIcon,
  share: ShareIcon,
  grid: GridIcon,
};

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const [session, setSession] = useState({ status: 'loading', admin: null, error: '' });
  const [checkCounter, setCheckCounter] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [panelToast, setPanelToast] = useState(null);
  const [undoingToast, setUndoingToast] = useState(false);
  const undoFnRef = useRef(null);

  const onRoomForm = isRoomFormPath(location.pathname);
  const activeNav = resolveActiveAdminNav(location.pathname);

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

  return (
    <div
      data-panel=""
      className="flex min-h-screen w-full max-w-full flex-col overflow-x-clip bg-page text-ink lg:flex-row print:block print:min-h-0 print:bg-white"
    >
      {/* Menu Samping Desktop (>= 1024 px): 5 menu utama selaras dengan bilah bawah HP */}
      <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col border-r border-card-line bg-surface lg:flex print:hidden">
        <div className="flex h-full flex-col gap-4 px-4 py-5">
          <Link to="/admin" className="flex min-h-11 items-center gap-3 rounded-xl px-2">
            <BrandLogo
              alt="Logo Kost Umik Susi"
              size={40}
              className="h-10 w-10 rounded-xl shadow-2xs"
            />
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-[15px] leading-5 font-bold text-ink" translate="no">
                Kost Umik Susi
              </span>
              <span
                className="truncate text-[12px] leading-4 text-ink-3"
                title={session.admin?.email || ''}
              >
                Panel pengelola
              </span>
            </span>
          </Link>

          <nav aria-label="Menu panel pengelola" className="flex-1 overflow-y-auto">
            <ul className="flex flex-col gap-1">
              {ADMIN_PRIMARY_NAV_ITEMS.map(({ to, label, icon }) => {
                const Icon = PRIMARY_ICON_MAP[icon] || HomeIcon;
                const isActive = activeNav === to;
                return (
                  <li key={to}>
                    <Link
                      to={to}
                      aria-current={isActive ? 'page' : undefined}
                      className={
                        isActive
                          ? 'on-primary flex min-h-11 items-center gap-3 rounded-xl bg-primary px-3 text-[14px] leading-5 font-semibold text-surface'
                          : 'flex min-h-11 items-center gap-3 rounded-xl px-3 text-[14px] leading-5 font-medium text-ink-2 transition-colors hover:bg-page hover:text-ink'
                      }
                    >
                      <Icon className="h-5 w-5 shrink-0" />
                      <span className="truncate">{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mt-auto flex flex-col gap-3">
            {session.admin?.email && (
              <p
                className="truncate px-2 text-[12px] leading-4 text-ink-3"
                title={session.admin.email}
              >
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
      </aside>

      {/* Konten Utama */}
      <div
        className={`w-full min-w-0 max-w-full flex-1 print:pb-0 ${onRoomForm ? 'pb-4 lg:pb-12' : 'pb-24 lg:pb-12'}`}
      >
        <Outlet
          context={{
            admin: session.admin,
            openShareModal: () => setShareOpen(true),
            onLogout: handleLogout,
            loggingOut,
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
          <ul className="mx-auto grid max-w-[640px] grid-cols-5">
            {ADMIN_PRIMARY_NAV_ITEMS.map(({ to, label, icon }) => {
              const Icon = PRIMARY_ICON_MAP[icon] || HomeIcon;
              const isActive = activeNav === to;
              return (
                <li key={to} className="min-w-0">
                  <Link
                    to={to}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex min-h-16 flex-col items-center justify-center gap-1 px-0.5 text-[11px] leading-4 sm:px-1 sm:text-[12px] ${
                      isActive
                        ? 'font-semibold text-primary-strong'
                        : 'font-medium text-ink-2 hover:text-ink'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`inline-flex h-8 w-11 items-center justify-center rounded-full sm:w-12 ${
                        isActive ? 'bg-primary text-surface' : ''
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="max-w-full truncate">{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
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
