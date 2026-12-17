import { useRef, useState } from 'react';
import { deleteAdminRoom, updateRoomActive } from '../../api/admin';
import { getAdminErrorMessage } from '../../utils/adminError';
import { secondaryButtonClass, variantClass } from '../ui/buttonClass';
import RoomNotice from './RoomNotice';

export default function RoomDeleteCard({ room, onRoomUpdated, onDeleted, onStatusToast }) {
  const dialogRef = useRef(null);
  const [busyAction, setBusyAction] = useState(null); // 'delete' | 'deactivate' | null
  const [dialogError, setDialogError] = useState('');

  const isActive = room.is_active !== false;
  const busy = busyAction !== null;

  function openDialog() {
    setDialogError('');
    dialogRef.current?.showModal();
  }

  async function handleDeactivateInstead() {
    if (busy) return;
    setBusyAction('deactivate');
    setDialogError('');
    try {
      const updated = await updateRoomActive(room.id, false);
      dialogRef.current?.close();
      await onRoomUpdated?.(updated);

      const undoFn = async () => {
        try {
          const restored = await updateRoomActive(room.id, true);
          await onRoomUpdated?.(restored);
          onStatusToast?.({
            kind: 'success',
            message: `Penonaktifan kamar ${room.code} diurungkan.`,
            canUndo: false,
          });
        } catch (err) {
          if (err?.status === 401) return;
          onStatusToast?.({
            kind: 'error',
            message: getAdminErrorMessage(err, 'Gagal mengurungkan penonaktifan kamar.'),
            canUndo: false,
          });
        }
      };

      onStatusToast?.(
        {
          kind: 'success',
          message: `Kamar ${room.code} dinonaktifkan (riwayat dan foto tetap tersimpan).`,
          canUndo: true,
        },
        undoFn,
      );
    } catch (err) {
      if (err?.status === 401) return;
      setDialogError(getAdminErrorMessage(err, `Gagal menonaktifkan kamar ${room.code}.`));
    } finally {
      setBusyAction(null);
    }
  }

  async function handleConfirmDelete() {
    if (busy) return;
    setBusyAction('delete');
    setDialogError('');
    try {
      await deleteAdminRoom(room.id);
      dialogRef.current?.close();
      onStatusToast?.({
        kind: 'success',
        message: `Kamar ${room.code} dihapus secara permanen.`,
        canUndo: false,
      });
      onDeleted?.();
    } catch (err) {
      if (err?.status === 401) return;
      setDialogError(getAdminErrorMessage(err, `Gagal menghapus kamar ${room.code}.`));
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-2">
        Menghapus kamar akan menghilangkan data dan seluruh fotonya secara permanen. Bila kamar
        hanya sedang direnovasi atau tidak disewakan sementara, lebih aman{' '}
        <strong className="font-semibold text-ink">menonaktifkan saja</strong>.
      </p>

      <button
        type="button"
        onClick={openDialog}
        className="min-h-11 w-full rounded-xl border border-error-ink bg-surface px-4 text-[14px] font-semibold text-error-ink transition-colors hover:bg-error-bg"
      >
        Hapus kamar
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="delete-room-dialog-title"
        onClose={() => {
          if (!busy) setDialogError('');
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-surface p-5 text-ink backdrop:bg-black/45"
      >
        <h3 id="delete-room-dialog-title" className="text-base font-bold text-ink">
          Hapus kamar {room.code} secara permanen?
        </h3>
        <p className="mt-2 text-sm leading-6 text-ink-2">
          Data kamar <strong className="font-semibold text-ink">{room.code}</strong> (
          {room.room_type}) beserta seluruh fotonya akan dihapus permanen.{' '}
          <strong className="font-semibold text-error-ink">
            Penghapusan ini tidak bisa dibatalkan.
          </strong>
        </p>

        {isActive && (
          <p className="mt-2.5 rounded-xl border border-card-line bg-page p-3 text-xs leading-5 text-ink-2">
            Ingin menyembunyikan kamar dari katalog tanpa kehilangan data dan riwayatnya? Pilih{' '}
            <strong className="font-semibold text-ink">Nonaktifkan saja</strong>.
          </p>
        )}

        {dialogError && (
          <div className="mt-3">
            <RoomNotice tone="error">{dialogError}</RoomNotice>
          </div>
        )}

        <div className="mt-4 flex flex-col gap-2">
          {isActive && (
            <button
              type="button"
              disabled={busy}
              onClick={handleDeactivateInstead}
              className={`${secondaryButtonClass} w-full`}
            >
              {busyAction === 'deactivate' ? 'Menonaktifkan…' : 'Nonaktifkan saja'}
            </button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => dialogRef.current?.close()}
              className={`min-h-11 rounded-xl px-3 text-[14px] font-semibold ${variantClass('outline')}`}
            >
              Batal
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleConfirmDelete}
              className="min-h-11 rounded-xl bg-error-ink px-3 text-[14px] font-semibold text-surface transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {busyAction === 'delete' ? 'Menghapus…' : 'Ya, hapus permanen'}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
