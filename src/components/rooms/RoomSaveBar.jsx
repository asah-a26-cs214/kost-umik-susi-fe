import RoomNotice from './RoomNotice';

export default function RoomSaveBar({ message = '', tone = 'success', note = null, button }) {
  return (
    <div
      data-panel-save-bar=""
      className="sticky bottom-0 z-20 -mx-5 space-y-2 border-t border-card-line bg-surface px-5 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] shadow-[0_-6px_16px_rgb(38_69_153/0.08)] lg:mx-0 lg:rounded-2xl lg:border lg:px-4 lg:pb-3"
    >
      {message ? <RoomNotice tone={tone}>{message}</RoomNotice> : null}
      <div className="flex flex-col gap-2 lg:items-end">
        {button}
        {note ? (
          <p className="text-center text-[12px] leading-4 text-ink-3 lg:text-right">{note}</p>
        ) : null}
      </div>
    </div>
  );
}
