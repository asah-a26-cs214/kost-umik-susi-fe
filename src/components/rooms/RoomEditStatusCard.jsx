import { useId, useState } from 'react';
import { updateRoomStatus } from '../../api/admin';
import { getAdminErrorMessage } from '../../utils/adminError';
import {
  addCalendarMonthsIso,
  availableFromLongText,
  wibTodayIso,
} from '../../utils/availableFrom';
import { formatWibDateTime } from '../../utils/adminRooms';
import {
  fieldHintClass,
  fieldLabelClass,
  secondaryButtonClass,
  textFieldClass,
} from '../ui/buttonClass';
import RoomNotice from './RoomNotice';
import RoomStatusSegment from './RoomStatusSegment';

const STATUS_SAME_NOTE =
  'Menyimpan status yang sama tetap memperbarui waktunya, sebagai tanda status sudah dipastikan ulang.';

export default function RoomEditStatusCard({ room, onRoomUpdated, onStatusToast }) {
  const dateInputId = useId();
  const [pendingStatus, setPendingStatus] = useState(false);
  const [optimisticStatus, setOptimisticStatus] = useState(null);

  const [dateValue, setDateValue] = useState(room.available_from || '');
  const [syncedDateFromRoom, setSyncedDateFromRoom] = useState(room.available_from || '');
  if (syncedDateFromRoom !== (room.available_from || '')) {
    setSyncedDateFromRoom(room.available_from || '');
    setDateValue(room.available_from || '');
  }

  const [dateSaving, setDateSaving] = useState(false);
  const [dateState, setDateState] = useState({ tone: 'success', message: '' });

  const today = wibTodayIso();
  const maxDate = addCalendarMonthsIso(today, 6) || undefined;
  const currentStatus = optimisticStatus ?? room.status;
  const statusTime = formatWibDateTime(room.updated_at);

  async function handleSelectStatus(nextStatus) {
    if (pendingStatus || nextStatus === room.status) return;
    const prevStatus = room.status;
    const prevAvailableFrom = room.available_from || null;

    setOptimisticStatus(nextStatus);
    setPendingStatus(true);
    setDateState({ tone: 'success', message: '' });
    try {
      const updated = await updateRoomStatus(room.id, nextStatus, null);
      setOptimisticStatus(null);
      await onRoomUpdated?.(updated);

      const undoFn = async () => {
        const restoreDate =
          prevStatus === 'occupied' && prevAvailableFrom && prevAvailableFrom >= wibTodayIso()
            ? prevAvailableFrom
            : null;
        try {
          const restored = await updateRoomStatus(room.id, prevStatus, restoreDate);
          await onRoomUpdated?.(restored);
          onStatusToast?.({
            kind: 'success',
            message: `Perubahan status kamar ${room.code} diurungkan.`,
            canUndo: false,
          });
        } catch (err) {
          if (err?.status === 401) return;
          onStatusToast?.({
            kind: 'error',
            message: getAdminErrorMessage(err, 'Gagal mengurungkan perubahan status.'),
            canUndo: false,
          });
        }
      };

      onStatusToast?.(
        {
          kind: 'success',
          message: `Status kamar ${room.code} tersimpan.`,
          canUndo: true,
        },
        undoFn,
      );
    } catch (err) {
      setOptimisticStatus(null);
      if (err?.status === 401) return;
      onStatusToast?.({
        kind: 'error',
        message: getAdminErrorMessage(err, `Gagal mengubah status kamar ${room.code}.`),
        canUndo: false,
      });
    } finally {
      setPendingStatus(false);
    }
  }

  async function handleConfirmSameStatus() {
    if (pendingStatus) return;
    const keepDate =
      room.status === 'occupied' && room.available_from && room.available_from >= wibTodayIso()
        ? room.available_from
        : null;

    setPendingStatus(true);
    try {
      const updated = await updateRoomStatus(room.id, room.status, keepDate);
      await onRoomUpdated?.(updated);
      onStatusToast?.({
        kind: 'success',
        message: `Status kamar ${room.code} dipastikan ulang.`,
        canUndo: false,
      });
    } catch (err) {
      if (err?.status === 401) return;
      onStatusToast?.({
        kind: 'error',
        message: getAdminErrorMessage(err, `Gagal memastikan ulang status kamar ${room.code}.`),
        canUndo: false,
      });
    } finally {
      setPendingStatus(false);
    }
  }

  async function handleSaveDate(event) {
    event.preventDefault();
    if (dateSaving || pendingStatus) return;
    setDateSaving(true);
    setDateState({ tone: 'success', message: '' });
    const sent = dateValue.trim() ? dateValue.trim() : null;
    try {
      const updated = await updateRoomStatus(room.id, 'occupied', sent);
      await onRoomUpdated?.(updated);
      const formatted = sent ? availableFromLongText(sent) : '';
      setDateState({
        tone: 'success',
        message: sent
          ? `Tanggal tersimpan: ${formatted || `Tersedia mulai ${sent}`}.`
          : 'Tanggal tersedia dikosongkan.',
      });
    } catch (err) {
      if (err?.status === 401) return;
      setDateState({
        tone: 'error',
        message: getAdminErrorMessage(err, 'Gagal menyimpan tanggal tersedia.'),
      });
    } finally {
      setDateSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <RoomStatusSegment
        code={room.code}
        value={currentStatus}
        pending={pendingStatus}
        onSelect={handleSelectStatus}
      />

      <p data-testid="status-time" className="text-[13px] leading-[18px] text-ink-2">
        {statusTime ? `Diperbarui ${statusTime}` : 'Waktu pembaruan status belum ada.'}
      </p>

      <p className={fieldHintClass}>{STATUS_SAME_NOTE}</p>

      <button
        type="button"
        disabled={pendingStatus}
        onClick={handleConfirmSameStatus}
        className={`${secondaryButtonClass} w-full`}
      >
        {pendingStatus ? 'Menyimpan…' : 'Status masih benar'}
      </button>

      {room.status === 'occupied' && (
        <form
          onSubmit={handleSaveDate}
          noValidate
          aria-label="Tanggal tersedia"
          aria-busy={dateSaving}
          className="space-y-2 border-t border-card-line pt-3"
        >
          {room.available_from && (
            <p
              data-testid="stored-available-from"
              className="text-[13px] leading-[18px] font-medium text-ink"
            >
              {availableFromLongText(room.available_from) || `Tersedia mulai ${room.available_from}`}
            </p>
          )}
          <label htmlFor={dateInputId} className={fieldLabelClass}>
            Tersedia mulai (opsional)
          </label>
          <input
            id={dateInputId}
            type="date"
            name="available_from"
            data-testid="available-from-input"
            value={dateValue}
            min={today}
            max={maxDate}
            disabled={dateSaving || pendingStatus}
            onChange={(e) => setDateValue(e.target.value)}
            aria-describedby={`${dateInputId}-hint`}
            className={textFieldClass}
          />
          <p id={`${dateInputId}-hint`} className={fieldHintClass}>
            Perkiraan tanggal kamar terisi ini kosong lagi (hari ini s.d. 6 bulan ke depan, WIB).
            Status tidak berubah otomatis.
          </p>
          {dateState.message && (
            <RoomNotice tone={dateState.tone}>{dateState.message}</RoomNotice>
          )}
          <button
            type="submit"
            disabled={dateSaving || pendingStatus}
            className={`${secondaryButtonClass} w-full`}
          >
            {dateSaving ? 'Menyimpan…' : 'Simpan tanggal'}
          </button>
        </form>
      )}
    </div>
  );
}
