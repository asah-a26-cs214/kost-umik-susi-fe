import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import PosterSheet from '../components/poster/PosterSheet';
import { ArrowLeftIcon, PrinterIcon, ShareIcon } from '../components/ui/Icons';
import { buttonClass } from '../components/ui/buttonClass';
import { POSTER_CANONICAL_ORIGIN, publicPosterCatalogUrl } from '../utils/poster';
import { POSTER_PAGE_TITLE, PRINT_BUTTON_LABEL, PROMOTION_ROUTES } from '../utils/promotion';

export default function AdminPosterPage() {
  const posterQrUrl = useMemo(() => {
    const envBase = (import.meta.env.VITE_PUBLIC_WEB_URL || '').trim();
    return publicPosterCatalogUrl(envBase || POSTER_CANONICAL_ORIGIN);
  }, []);

  return (
    <main className="mx-auto max-w-4xl space-y-5 px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8 print:m-0 print:max-w-none print:space-y-0 print:p-0">
      <div className="space-y-3 print:hidden">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link
            to="/admin/lainnya"
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary-strong hover:underline"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            <span>Kembali ke Lainnya</span>
          </Link>
          <Link
            to={PROMOTION_ROUTES.share}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ink-2 hover:text-ink hover:underline"
          >
            <ShareIcon className="h-4 w-4" />
            <span>Ke halaman Bagikan</span>
          </Link>
        </div>

        <div className="space-y-1">
          <h1 className="text-[24px] leading-8 font-bold tracking-tight text-ink">
            {POSTER_PAGE_TITLE}
          </h1>
          <p className="text-sm text-ink-2">
            Siap dicetak pada kertas A4 posisi tegak (portrait). Navigasi panel dan tombol ini
            otomatis disembunyikan saat dicetak. QR mengarah ke{' '}
            <code className="rounded bg-primary-soft px-1.5 py-0.5 font-mono text-xs font-semibold text-primary-strong">
              {posterQrUrl}
            </code>{' '}
            agar kunjungan tercatat pada sumber <strong>poster</strong> di Indikator.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className={buttonClass({ variant: 'primary', size: 'md' })}
          >
            <PrinterIcon className="h-4 w-4" />
            <span>{PRINT_BUTTON_LABEL}</span>
          </button>
        </div>
      </div>

      <PosterSheet qrUrl={posterQrUrl} />
    </main>
  );
}
