import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { buildNotFoundTitle } from '../utils/headMeta';
import { useNoIndex } from '../utils/headMetaContext';
import { ArrowLeftIcon, InfoIcon } from '../components/ui/Icons';
import { buttonClass } from '../components/ui/buttonClass';

export default function NotFoundPage() {
  const location = useLocation();
  useNoIndex(true);

  useEffect(() => {
    const prev = document.title;
    document.title = buildNotFoundTitle('page');
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-page px-5 py-10 text-ink">
      <div className="w-full max-w-sm space-y-4 rounded-[20px] border border-card-line bg-surface p-6 text-center shadow-card">
        <span
          aria-hidden="true"
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary-strong"
        >
          <InfoIcon className="h-6 w-6" />
        </span>
        <div className="space-y-1.5">
          <h1 className="text-[18px] leading-[26px] font-semibold text-ink">
            Halaman tidak ditemukan
          </h1>
          <p className="text-[14px] leading-6 text-ink-2">
            Tautan{' '}
            <span className="rounded bg-page px-1.5 py-0.5 font-mono text-xs break-all text-ink">
              {location.pathname}
            </span>{' '}
            tidak tersedia di katalog Kost Umik Susi.
          </p>
        </div>
        <Link to="/" className={`${buttonClass({ variant: 'primary', size: 'lg' })} w-full`}>
          <ArrowLeftIcon className="h-4 w-4 shrink-0" />
          <span>Kembali ke katalog</span>
        </Link>
      </div>
    </main>
  );
}
