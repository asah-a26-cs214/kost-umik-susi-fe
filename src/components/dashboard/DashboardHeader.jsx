import { DASHBOARD_GREETING, formatWibDate } from '../../utils/adminDashboard';
import { LogOutIcon } from '../ui/Icons';

export default function DashboardHeader({
  kostName = 'Kost Umik Susi',
  today,
  onLogout,
  loggingOut = false,
}) {
  const todayText = formatWibDate(today) || '';

  return (
    <header
      data-testid="dashboard-header"
      className="on-primary relative flex items-start justify-between gap-3 overflow-hidden rounded-[20px] bg-primary p-5 text-surface lg:hidden print:hidden"
    >
      <span
        aria-hidden="true"
        data-testid="dashboard-header-circle"
        className="pointer-events-none absolute -top-6 -right-6 h-24 w-24 rounded-full bg-surface/10"
      />
      <div className="relative min-w-0 space-y-1 pr-2">
        <p className="text-[13px] leading-[18px] font-medium" translate="no">
          {kostName}
        </p>
        <p className="text-[22px] leading-[30px] font-bold">{DASHBOARD_GREETING}</p>
        {todayText && <p className="text-[13px] leading-[18px]">{todayText}</p>}
      </div>
      {typeof onLogout === 'function' && (
        <div className="relative">
          <button
            type="button"
            onClick={onLogout}
            disabled={loggingOut}
            aria-label="Keluar dari panel pengelola"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-surface/15 text-surface transition-colors hover:bg-surface/25 disabled:opacity-60"
          >
            <LogOutIcon className="h-5 w-5" />
          </button>
        </div>
      )}
    </header>
  );
}
