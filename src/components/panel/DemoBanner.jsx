import { Link } from 'react-router-dom';
import { PANEL_DEMO_BADGE, PANEL_DEMO_LABEL } from '../../utils/panelDemo';
import { ArrowLeftIcon } from '../ui/Icons';
import { buttonClass } from '../ui/buttonClass';

export default function DemoBanner({
  returnTo,
  description = 'Angka pada tampilan ini berasal dari data simulasi contoh untuk keperluan presentasi/demo dan tidak dibaca dari maupun ditulis ke database operasional.',
}) {
  return (
    <div
      role="note"
      data-testid="panel-demo-banner"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-simulated-ink/30 bg-simulated-bg px-4 py-3 text-simulated-ink print:border print:px-3 print:py-2"
    >
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-bold text-simulated-ink print:border">
            {PANEL_DEMO_BADGE}
          </span>
          <p className="text-xs font-bold tracking-wide uppercase">{PANEL_DEMO_LABEL}</p>
        </div>
        <p className="text-xs leading-relaxed text-simulated-ink/90">{description}</p>
      </div>
      {returnTo && (
        <Link
          to={returnTo}
          className={`${buttonClass({ variant: 'outline', size: 'sm' })} print:hidden`}
        >
          <ArrowLeftIcon className="h-4 w-4" />
          <span>Kembali ke data usaha</span>
        </Link>
      )}
    </div>
  );
}
