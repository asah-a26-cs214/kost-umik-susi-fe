import { useRef, useState } from 'react';
import { updateAdminRoom } from '../../api/admin';
import { getAdminErrorMessage } from '../../utils/adminError';
import { segmentKeyAction } from '../../utils/adminRooms';
import { CheckIcon } from '../ui/Icons';
import RoomNotice from './RoomNotice';

const OPTIONS = [
  { value: 'draft', label: 'Draf' },
  { value: 'verified', label: 'Terverifikasi' },
];

const OPTION_BASE =
  'inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 text-[14px] leading-5 font-semibold transition-colors disabled:cursor-not-allowed';
const CHOSEN = 'border-[1.5px] border-primary-strong bg-primary-soft text-primary-strong';
const UNCHOSEN = 'border border-transparent text-ink-2 enabled:hover:bg-surface';

export default function RoomVerificationCard({ room, onRoomUpdated }) {
  const buttons = useRef([]);
  const [chosen, setChosen] = useState(null);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState({ tone: 'success', text: '' });

  const value = chosen ?? (room.verification_status === 'verified' ? 'verified' : 'draft');

  async function select(next) {
    if (pending || next === value) return;
    setChosen(next);
    setPending(true);
    setNotice({ tone: 'success', text: '' });
    try {
      const updated = await updateAdminRoom(room.id, { verification_status: next });
      setChosen(null);
      setNotice({
        tone: 'success',
        text:
          next === 'verified'
            ? 'Kamar ditandai terverifikasi.'
            : 'Kamar dikembalikan ke draf.',
      });
      await onRoomUpdated?.(updated);
    } catch (err) {
      setChosen(null);
      if (err?.status === 401) return;
      setNotice({
        tone: 'error',
        text: getAdminErrorMessage(err, 'Gagal mengubah status verifikasi kamar.'),
      });
    } finally {
      setPending(false);
    }
  }

  function handleKeyDown(event, index) {
    const action = segmentKeyAction(event.key, index, OPTIONS.length);
    if (action.kind !== 'focus') return;
    event.preventDefault();
    buttons.current[action.index]?.focus();
  }

  return (
    <div className="space-y-3">
      <div
        role="radiogroup"
        aria-label={`Verifikasi kamar ${room.code}`}
        aria-busy={pending}
        className="flex w-full gap-1 rounded-xl border border-control-line bg-page p-1"
      >
        {OPTIONS.map((option, index) => {
          const checked = option.value === value;
          return (
            <button
              key={option.value}
              ref={(el) => {
                buttons.current[index] = el;
              }}
              type="button"
              role="radio"
              data-verification={option.value}
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              disabled={pending}
              onClick={() => {
                if (!checked) void select(option.value);
              }}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={`${OPTION_BASE} ${checked ? CHOSEN : UNCHOSEN}`}
            >
              {checked && <CheckIcon className="h-4 w-4 shrink-0" />}
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>

      <p className="text-[13px] leading-[18px] text-ink-2">
        Kamar draf tidak tampil di katalog. Kamar terverifikasi tampil di katalog selama kamar itu
        aktif.
      </p>

      {notice.text && <RoomNotice tone={notice.tone}>{notice.text}</RoomNotice>}
    </div>
  );
}
