import { useEffect } from 'react';
import { CloseIcon } from '../ui/Icons';

// Notifikasi status panel bergaya acuan (status-toast.tsx):
// - live region selalu terpasang di DOM (aria-live="polite", data-status-toast="")
// - latar navy, teks putih, tombol "Urungkan" bergaris & teks aksen kuning (min-h-11)
// - di HP melayang di atas bottom nav / SaveBar, di desktop pojok kanan bawah (420 px)
export default function StatusToast({
  toast,
  undoing = false,
  onUndo,
  onDismiss,
  durationMs = 8000,
  aboveSaveBar = false,
}) {
  useEffect(() => {
    if (!toast || undoing) return undefined;
    const id = window.setTimeout(() => {
      onDismiss?.();
    }, durationMs);
    return () => window.clearTimeout(id);
  }, [toast, undoing, onDismiss, durationMs]);

  const mobileBottomClass = aboveSaveBar
    ? 'bottom-[calc(112px+env(safe-area-inset-bottom))]'
    : 'bottom-[calc(88px+env(safe-area-inset-bottom))]';

  return (
    <div
      aria-live="polite"
      data-status-toast=""
      className={`pointer-events-none fixed inset-x-3 ${mobileBottomClass} z-50 lg:inset-x-auto lg:right-6 lg:bottom-6 lg:w-[420px] print:hidden`}
    >
      {toast ? (
        <div className="on-navy pointer-events-auto flex items-center gap-2 rounded-2xl bg-navy py-2 pr-1 pl-4 text-surface shadow-lg">
          {toast.kind === 'error' ? (
            <p role="alert" className="min-w-0 flex-1 text-[14px] leading-5">
              {toast.message}
            </p>
          ) : (
            <p className="min-w-0 flex-1 text-[14px] leading-5">{toast.message}</p>
          )}
          {toast.canUndo && onUndo && (
            <button
              type="button"
              disabled={undoing}
              onClick={onUndo}
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-accent px-4 text-[14px] leading-5 font-semibold text-accent hover:bg-surface/10 disabled:opacity-60"
            >
              {undoing ? 'Mengembalikan…' : 'Urungkan'}
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Tutup notifikasi"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-surface hover:bg-surface/10"
          >
            <CloseIcon className="h-5 w-5 shrink-0" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
