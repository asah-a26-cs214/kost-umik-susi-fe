import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { getAdminProperty, getAdminRooms } from '../api/admin';
import { getAdminErrorMessage } from '../utils/adminError';
import {
  POSTER_HEADLINE,
  POSTER_NO_REAL_ROOMS_NOTE,
  POSTER_PAGE_TITLE,
  POSTER_QR_CAPTION,
  PRINT_BUTTON_LABEL,
  PROMOTION_ROUTES,
  derivePosterHighlights,
  publicAvailableCatalogUrl,
} from '../utils/promotion';
import {
  ArrowLeftIcon,
  CheckIcon,
  LoadingIcon,
  PrinterIcon,
  RotateIcon,
} from '../components/ui/Icons';
import { buttonClass } from '../components/ui/buttonClass';

export default function AdminPosterPage() {
  const [state, setState] = useState({
    key: null,
    error: '',
    rooms: [],
    property: null,
  });
  const [reloadToken, setReloadToken] = useState(0);

  const isLoading = state.key !== reloadToken;

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [rooms, property] = await Promise.all([
          getAdminRooms(),
          getAdminProperty().catch(() => null),
        ]);
        if (active) {
          setState({
            key: reloadToken,
            error: '',
            rooms: Array.isArray(rooms) ? rooms : [],
            property,
          });
        }
      } catch (err) {
        if (active) {
          setState({
            key: reloadToken,
            error: getAdminErrorMessage(err, 'Poster belum bisa dimuat.'),
            rooms: [],
            property: null,
          });
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [reloadToken]);

  const publicBaseUrl = useMemo(() => {
    const envBase = (import.meta.env.VITE_PUBLIC_WEB_URL || '').trim();
    if (envBase) return envBase.replace(/\/+$/, '');
    return typeof window !== 'undefined' ? window.location.origin : 'https://kostumiksusi.live';
  }, []);

  const kostName = state.property?.name?.trim() || 'Kost Umik Susi';
  const address = state.property?.address?.trim() || '';
  const availableUrl = useMemo(
    () => publicAvailableCatalogUrl(publicBaseUrl, 'poster'),
    [publicBaseUrl],
  );
  const highlights = useMemo(() => derivePosterHighlights(state.rooms), [state.rooms]);

  return (
    <main className="mx-auto max-w-4xl space-y-5 px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8 print:max-w-none print:space-y-0 print:p-0">
      <div className="space-y-3 print:hidden">
        <Link
          to={PROMOTION_ROUTES.share}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary-strong hover:underline"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          <span>Kembali ke Bagikan</span>
        </Link>

        <div className="space-y-1">
          <h1 className="text-[24px] leading-8 font-bold tracking-tight text-ink">
            {POSTER_PAGE_TITLE}
          </h1>
          <p className="text-sm text-ink-2">
            Siap dicetak pada kertas A4 hitam-putih agar tetap tajam saat difotokopi. Navigasi panel dan
            tombol ini otomatis disembunyikan saat dicetak.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={isLoading || Boolean(state.error)}
            onClick={() => window.print()}
            className={buttonClass({ variant: 'primary', size: 'md' })}
          >
            <PrinterIcon className="h-4 w-4" />
            <span>{PRINT_BUTTON_LABEL}</span>
          </button>
        </div>

        {!isLoading && !state.error && highlights.length === 0 && (
          <p className="rounded-xl border border-card-line bg-surface p-3 text-sm text-ink-2">
            {POSTER_NO_REAL_ROOMS_NOTE}
          </p>
        )}
      </div>

      {isLoading ? (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-card-line bg-surface p-6 text-sm font-medium text-ink-2 shadow-card print:hidden"
        >
          <LoadingIcon className="h-5 w-5 animate-spin text-primary" />
          <span>Memuat poster cetak…</span>
        </div>
      ) : state.error ? (
        <div className="space-y-4 rounded-2xl border border-card-line bg-surface p-6 text-center shadow-card print:hidden">
          <p role="alert" className="text-sm font-semibold text-error-ink">
            {state.error}
          </p>
          <button
            type="button"
            onClick={() => setReloadToken((n) => n + 1)}
            className={buttonClass({ variant: 'primary', size: 'md' })}
          >
            <RotateIcon className="h-4 w-4" />
            <span>Coba lagi</span>
          </button>
        </div>
      ) : (
        <article
          aria-label={`Poster cetak ${kostName}`}
          className="rounded-2xl border-2 border-ink bg-surface p-5 text-ink shadow-card print:rounded-none print:border-2 print:border-black print:bg-white print:p-8 print:text-black print:shadow-none"
        >
          <h2 className="text-center text-3xl leading-tight font-bold print:text-5xl">
            {kostName}
          </h2>

          <p className="mt-4 border-y-2 border-ink py-3 text-center text-xl leading-snug font-bold print:mt-6 print:border-black print:py-4 print:text-3xl">
            {POSTER_HEADLINE}
          </p>

          {highlights.length > 0 && (
            <ul className="mx-auto mt-5 max-w-md space-y-2 text-left text-base font-semibold print:mt-6 print:max-w-xl print:space-y-3 print:text-xl">
              {highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckIcon className="mt-1 h-5 w-5 shrink-0 print:h-6 print:w-6" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-6 flex flex-col items-center gap-3 print:mt-8 print:gap-4">
            <div className="bg-surface p-2 print:bg-white">
              <QRCodeSVG
                value={availableUrl}
                size={256}
                bgColor="#FFFFFF"
                fgColor="#000000"
                level="M"
                title={`QR Code untuk ${availableUrl}`}
                className="h-56 w-56 max-w-full print:h-[9cm] print:w-[9cm] print:max-w-none"
              />
            </div>

            <p className="text-center text-sm font-semibold print:text-lg">{POSTER_QR_CAPTION}</p>
            <p className="break-all text-center font-mono text-sm font-bold print:text-base">
              {availableUrl}
            </p>
          </div>

          {address !== '' && (
            <div className="mt-6 border-t-2 border-ink pt-4 text-center print:mt-8 print:border-black print:pt-5">
              <p className="text-xs font-bold tracking-wide uppercase print:text-sm">Alamat</p>
              <p className="mt-1 text-sm font-semibold print:text-lg">{address}</p>
            </div>
          )}
        </article>
      )}
    </main>
  );
}
