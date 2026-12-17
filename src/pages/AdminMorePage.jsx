import { useEffect } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  ADMIN_MORE_GROUPS,
  ADMIN_MORE_NOTE,
  ADMIN_MORE_TITLE,
} from '../utils/adminNav';
import { pageTitleClass } from '../components/ui/buttonClass';
import {
  ArrowRightIcon,
  BanknoteIcon,
  BookIcon,
  BotIcon,
  ChevronRightIcon,
  ClockIcon,
  GridIcon,
  HousesIcon,
  ImageIcon,
  InfoIcon,
  LogOutIcon,
  PrinterIcon,
  SlidersIcon,
} from '../components/ui/Icons';

const ICON_MAP = {
  'arrow-right': ArrowRightIcon,
  banknote: BanknoteIcon,
  book: BookIcon,
  bot: BotIcon,
  clock: ClockIcon,
  grid: GridIcon,
  houses: HousesIcon,
  image: ImageIcon,
  info: InfoIcon,
  'log-out': LogOutIcon,
  printer: PrinterIcon,
  sliders: SlidersIcon,
};

const ROW_CLASS =
  'flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[15px] leading-6 font-medium text-ink transition-colors hover:bg-page';

const LOGOUT_ROW_CLASS =
  'flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[15px] leading-6 font-medium text-error-ink transition-colors hover:bg-error-bg disabled:opacity-70';

const BADGE_CLASS =
  'inline-flex shrink-0 items-center rounded-full border border-control-line bg-page px-2 py-0.5 text-[11px] leading-4 font-semibold tracking-wide text-ink-2';

export default function AdminMorePage() {
  const outletContext = useOutletContext() || {};
  const onLogout = outletContext.onLogout;
  const loggingOut = Boolean(outletContext.loggingOut);

  useEffect(() => {
    const prev = document.title;
    document.title = 'Lainnya | Kost Umik Susi';
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <main
      id="isi-utama"
      className="mx-auto w-full max-w-[780px] space-y-6 px-4 pt-5 pb-6 lg:px-8 lg:pt-8"
    >
      <header className="space-y-1">
        <h1 id="lainnya-title" className={pageTitleClass}>
          {ADMIN_MORE_TITLE}
        </h1>
        <p className="text-[15px] leading-6 text-ink-2">{ADMIN_MORE_NOTE}</p>
      </header>

      <div className="space-y-5" data-testid="lainnya-groups">
        {ADMIN_MORE_GROUPS.map((group) => {
          const headingId = `lainnya-group-${group.id}`;
          return (
            <section
              key={group.id}
              aria-labelledby={headingId}
              data-testid={`lainnya-group-${group.id}`}
              className="space-y-2"
            >
              <h2
                id={headingId}
                className="px-1 text-[13px] leading-[18px] font-semibold tracking-wide text-ink-2 uppercase"
              >
                {group.title}
              </h2>
              <ul className="rounded-[20px] border border-card-line bg-surface p-2 shadow-card">
                {group.items.map((item) => {
                  const Icon = ICON_MAP[item.icon] || InfoIcon;

                  if (item.kind === 'external') {
                    return (
                      <li key={item.href}>
                        <a
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={ROW_CLASS}
                        >
                          <span
                            aria-hidden="true"
                            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-strong"
                          >
                            <Icon className="h-5 w-5" />
                          </span>
                          <span className="flex min-w-0 flex-1 flex-col">
                            <span>{item.label}</span>
                            {item.note && (
                              <span className="text-[12px] leading-4 font-normal text-ink-3">
                                {item.note}
                              </span>
                            )}
                          </span>
                        </a>
                      </li>
                    );
                  }

                  if (item.kind === 'logout') {
                    return (
                      <li key="logout">
                        <button
                          type="button"
                          onClick={onLogout}
                          disabled={loggingOut}
                          className={LOGOUT_ROW_CLASS}
                        >
                          <span
                            aria-hidden="true"
                            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-error-bg text-error-ink"
                          >
                            <Icon className="h-5 w-5" />
                          </span>
                          <span className="flex-1">{loggingOut ? 'Keluar…' : item.label}</span>
                        </button>
                      </li>
                    );
                  }

                  return (
                    <li key={item.to}>
                      <Link to={item.to} className={ROW_CLASS}>
                        <span
                          aria-hidden="true"
                          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-strong"
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
                          <span>{item.label}</span>
                          {item.badge && <span className={BADGE_CLASS}>{item.badge}</span>}
                        </span>
                        <ChevronRightIcon className="h-5 w-5 shrink-0 text-ink-3" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}
