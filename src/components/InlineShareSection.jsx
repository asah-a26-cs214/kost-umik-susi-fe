import { useState, useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { CheckIcon, CopyIcon, DownloadIcon, ShareIcon } from './ui/Icons';
import PanelTitle from './ui/PanelTitle';
import { buttonClass } from './ui/buttonClass';

export default function InlineShareSection({
  id = 'bagikan',
  heading = 'Bagikan katalog',
  label = 'Tautan katalog',
  title = 'Katalog Kost Umik Susi',
  path = '/',
  compact = false,
  className = '',
}) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');
  const qrRef = useRef(null);

  const safePath = path.startsWith('/admin') ? '/' : path;
  const publicUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${safePath}` : safePath;
  const inputId = `${id}-url`;
  const headingId = `${id}-heading`;

  const handleCopy = async () => {
    setCopyError('');
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyError('Gagal menyalin otomatis. Silakan salin langsung dari kotak tautan.');
    }
  };

  const handleDownloadQR = () => {
    const canvas = qrRef.current?.querySelector('canvas');
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `qr-${title.toLowerCase().replace(/\s+/g, '-')}.png`;
    link.click();
  };

  return (
    <section
      id={id}
      data-motion-section=""
      aria-labelledby={headingId}
      className={`scroll-mt-20 flex flex-col space-y-4 rounded-[20px] border border-card-line bg-surface p-5 shadow-card lg:p-6 ${className}`}
    >
      <PanelTitle id={headingId} icon={<ShareIcon className="h-5 w-5" />}>
        {heading}
      </PanelTitle>

      <div className={`flex ${compact ? 'flex-col items-start' : 'flex-col sm:flex-row sm:items-center'} gap-4`}>
        <div ref={qrRef} className="flex shrink-0 flex-col items-start">
          <div className="rounded-xl border border-card-line bg-surface p-2.5">
            <QRCodeCanvas
              value={publicUrl}
              size={compact ? 144 : 104}
              bgColor="#FFFFFF"
              fgColor="#0F172A"
              level="M"
            />
          </div>
          <p className="mt-2 text-[12px] leading-4 text-ink-3">
            Pindai QR untuk membuka halaman ini
          </p>
        </div>

        <div className="w-full min-w-0 flex-1 space-y-3">
          <div>
            <label htmlFor={inputId} className="mb-1.5 block text-[13px] leading-[18px] font-medium text-ink">
              {label}
            </label>
            <input
              id={inputId}
              type="text"
              readOnly
              value={publicUrl}
              onFocus={(e) => e.target.select()}
              className="min-h-11 w-full rounded-xl border border-control-line bg-page px-3.5 py-2 text-[13px] leading-5 text-ink"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className={buttonClass({ variant: 'outline', size: 'md' })}
            >
              {copied ? (
                <CheckIcon className="h-4 w-4 shrink-0 text-available-ink" />
              ) : (
                <CopyIcon className="h-4 w-4 shrink-0" />
              )}
              <span>{copied ? 'Tautan tersalin' : 'Salin tautan'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadQR}
              className={buttonClass({ variant: 'soft', size: 'md' })}
            >
              <DownloadIcon className="h-4 w-4 shrink-0" />
              <span>Unduh QR</span>
            </button>
          </div>

          {copyError && (
            <p role="alert" className="text-[12px] leading-4 font-medium text-error-ink">
              {copyError}
            </p>
          )}
          <span className="sr-only" role="status" aria-live="polite">
            {copied ? 'Tautan berhasil disalin.' : ''}
          </span>
        </div>
      </div>
    </section>
  );
}
