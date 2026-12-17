import {
  MOST_ASKED_PANEL_FAILED_TEXT,
  MOST_ASKED_PANEL_NOTE,
  MOST_ASKED_PANEL_TITLE,
  SIMULATED_BADGE_LABEL,
} from '../../utils/adminDashboard';
import { StarIcon } from '../ui/Icons';

export default function PanelMostAsked({ data, failed = false }) {
  const rooms = data?.rooms || [];
  const maxClicks = Math.max(1, ...rooms.map((r) => r.whatsappClicks));

  return (
    <section
      aria-labelledby="panel-most-asked-title"
      data-testid="panel-most-asked"
      className="rounded-2xl border border-card-line bg-surface p-4 shadow-card lg:p-5"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-ink"
        >
          <StarIcon className="h-4 w-4" />
        </span>
        <h2
          id="panel-most-asked-title"
          className="text-[18px] leading-[26px] font-semibold text-ink"
        >
          {MOST_ASKED_PANEL_TITLE}
        </h2>
      </div>

      {failed ? (
        <p
          data-testid="panel-most-asked-failed"
          role="alert"
          className="mt-3 text-[15px] leading-6 text-error-ink"
        >
          {MOST_ASKED_PANEL_FAILED_TEXT}
        </p>
      ) : (
        <>
          <p
            data-testid="panel-most-asked-source"
            className="mt-3 text-[13px] leading-[18px] text-ink-2"
          >
            {data.sourceLabel}, {data.periodText}. {MOST_ASKED_PANEL_NOTE}
          </p>

          {data.state === 'empty' ? (
            <p data-testid="panel-most-asked-empty" className="mt-3 text-[15px] leading-6 text-ink">
              {data.emptyMessage}
            </p>
          ) : (
            <ol className="mt-3 grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 gap-y-2">
              {rooms.map((room) => (
                <li
                  key={room.code}
                  data-testid="panel-most-asked-room"
                  data-code={room.code}
                  className="col-span-3 grid grid-cols-subgrid items-center"
                >
                  <span className="flex flex-col items-start gap-1">
                    <span className="text-[14px] leading-5 font-semibold whitespace-nowrap text-ink" translate="no">
                      {room.code}
                    </span>
                    {room.isSimulated && (
                      <span
                        data-testid="panel-most-asked-simulated"
                        className="inline-flex items-center rounded-full border border-control-line px-2 py-0.5 text-[12px] leading-4 font-semibold text-ink-2"
                      >
                        {SIMULATED_BADGE_LABEL}
                      </span>
                    )}
                  </span>
                  <span aria-hidden="true" className="block h-2 rounded-full bg-primary-soft">
                    <span
                      className="block h-2 rounded-full bg-primary"
                      style={{ width: `${Math.round((room.whatsappClicks / maxClicks) * 100)}%` }}
                    />
                  </span>
                  <span
                    data-testid="panel-most-asked-clicks"
                    className="text-[13px] leading-[18px] whitespace-nowrap text-ink-2 tabular-nums"
                  >
                    {room.whatsappClicks} klik
                  </span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  );
}
