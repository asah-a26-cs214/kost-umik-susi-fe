import { useRef, useState } from 'react';
import { updateRoomActive } from '../../api/admin';
import { getAdminErrorMessage } from '../../utils/adminError';
import { secondaryButtonClass, variantClass } from '../ui/buttonClass';
import RoomNotice from './RoomNotice';

export default function RoomActivityCard({ room, onRoomUpdated, onStatusToast }) {
  const dialogRef = useRef(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState({ tone: 'success', text: '' });

  const isActive = room.is_active !== false;

  async function applyActive(nextActive) {
    dialogRef.current?.close();
    if (saving) return;
    const prevActive = isActive;
    setSaving(true);
    setNotice({ tone: 'success', text: '' });
    try {
      const updated = await updateRoomActive(room.id, nextActive);
      const doneText = nextActive
        ? 'Kamar aktif lagi dengan status Belum terkonfirmasi.'
        : 'Kamar dinonaktifkan dan tidak tampil di katalog.';
      setNotice({ tone: 'success', text: doneText });
      await onRoomUpdated?.(updated);

      const undoFn = async () => {
        try {
          const restored = await updateRoomActive(room.id, prevActive);
          await onRoomUpdated?.(restored);
          onStatusToast?.({
            kind: 'success',
            message: `Perubahan keaktifan kamar ${room.code} diurungkan.`,
            canUndo: false,
          });
        } catch (err) {
          if (err?.status === 401) return;
          onStatusToast?.({
            kind: 'error',
            message: getAdminErrorMessage(err, 'Gagal mengurungkan perubahan keaktifan.'),
            canUndo: false,
          });
        }
      };

      onStatusToast?.(
        {
          kind: 'success',
          message: nextActive
            ? `Kamar ${room.code} diaktifkan kembali.`
            : `Kamar ${room.code} dinonaktifkan.`,
          canUndo: true,
        },
        undoFn,
      );
    } catch (err) {
      if (err?.status === 401) return;
      setNotice({
        tone: 'error',
        text: getAdminErrorMessage(err, 'Gagal mengubah keaktifan kamar.'),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-ink">
        Keaktifan:{' '}
        <span data-testid="activity" className="font-semibold">
          {isActive ? 'Aktif' : 'Tidak aktif'}
        </span>
      </p>

      {isActive ? (
        <>
          <p className="text-sm text-ink-2">
            Kamar yang dinonaktifkan hilang dari katalog. Data, riwayat, dan fotonya tetap
            tersimpan dan bisa diaktifkan kembali kapan saja.
          </p>
          {notice.text && <RoomNotice tone={notice.tone}>{notice.text}</RoomNotice>}
          <button
            type="button"
            disabled={saving}
            onClick={() => dialogRef.current?.showModal()}
            className="min-h-11 w-full rounded-xl border border-error-ink bg-surface px-4 text-[14px] font-semibold text-error-ink transition-colors hover:bg-error-bg disabled:opacity-50"
          >
            {saving ? 'Menyimpan…' : 'Nonaktifkan'}
          </button>
        </>
      ) : (
        <>
          <p className="text-sm text-ink-2">
            Bila diaktifkan kembali, status kamar menjadi Belum terkonfirmasi dengan waktu baru.
            Status verifikasinya tetap.
          </p>
          {notice.text && <RoomNotice tone={notice.tone}>{notice.text}</RoomNotice>}
          <button
            type="button"
            disabled={saving}
            onClick={() => void applyActive(true)}
            className={`${secondaryButtonClass} w-full`}
          >
            {saving ? 'Menyimpan…' : 'Aktifkan kembali'}
          </button>
        </>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby="deactivate-room-title"
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-surface p-5 text-ink backdrop:bg-black/40"
      >
        <h3 id="deactivate-room-title" className="text-base font-semibold">
          Nonaktifkan kamar {room.code}?
        </h3>
        <p className="mt-2 text-sm text-ink-2">
          Kamar ini hilang dari katalog. Datanya dan fotonya tetap tersimpan, dan kamar bisa
          diaktifkan kembali.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className={`min-h-11 rounded-xl px-3 text-[14px] font-semibold ${variantClass('outline')}`}
          >
            Batal
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void applyActive(false)}
            className="min-h-11 rounded-xl border-[1.5px] border-error-ink bg-surface px-3 text-[14px] font-semibold text-error-ink hover:bg-error-bg"
          >
            Ya, nonaktifkan
          </button>
        </div>
      </dialog>
    </div>
  );
}
