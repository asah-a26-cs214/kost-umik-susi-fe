import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function StatusToast({
  toast,
  undoing = false,
  onUndo,
  onDismiss,
  durationMs = 8000,
}) {
  useEffect(() => {
    if (!toast || undoing) return undefined;
    const id = window.setTimeout(() => {
      onDismiss?.();
    }, durationMs);
    return () => window.clearTimeout(id);
  }, [toast, undoing, onDismiss, durationMs]);

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-5 left-4 z-50 mx-auto flex max-w-lg items-center justify-between gap-3 rounded-2xl bg-navy px-4 py-3 text-surface shadow-floating sm:left-auto"
    >
      <p className="text-sm font-medium leading-snug">{toast.message}</p>
      <div className="flex shrink-0 items-center gap-2">
        {toast.canUndo && onUndo && (
          <button
            type="button"
            disabled={undoing}
            onClick={onUndo}
            className="min-h-9 rounded-lg border border-[#F59E0B] bg-navy px-3 py-1 text-xs font-bold text-[#FEF3C7] transition-colors hover:bg-[#1E2E5C] disabled:opacity-50"
          >
            {undoing ? 'Mengembalikan…' : 'Urungkan'}
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup notifikasi"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-surface/80 hover:bg-surface/10 hover:text-surface"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
