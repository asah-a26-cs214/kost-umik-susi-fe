import { useEffect, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import {
  CheckIcon,
  CloseIcon,
  CopyIcon,
  DownloadIcon,
  MessageIcon,
  ShareIcon,
} from './ui/Icons';
import { buttonClass } from './ui/buttonClass';

export default function ShareQRModal({ isOpen, onClose, title, path = '/' }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');
  const qrRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const safePath = path.startsWith('/admin') ? '/' : path;
  const publicUrl = `${window.location.origin}${safePath}`;

  const handleCopy = async () => {
    setCopyError('');
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyError('Gagal menyalin otomatis. Silakan salin manual dari kotak tautan.');
    }
  };

  const handleShareWA = () => {
    const text = `Lihat informasi ${title} di Kost Umik Susi: ${publicUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-qr-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-card-line bg-surface p-6 shadow-floating"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-strong"
            >
              <ShareIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2
                id="share-qr-modal-title"
                className="truncate text-[18px] leading-[26px] font-semibold text-ink"
              >
                Bagikan {title}
              </h2>
              <p className="mt-0.5 text-[12px] leading-4 text-ink-3">
                Tautan dan kode QR katalog publik
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog bagikan"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-ink-2 transition-colors hover:bg-page hover:text-ink"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div
          ref={qrRef}
          className="mb-5 flex flex-col items-center justify-center rounded-2xl border border-card-line bg-page p-5"
        >
          <div className="rounded-2xl border border-card-line bg-surface p-3 shadow-card">
            <QRCodeCanvas
              value={publicUrl}
              size={176}
              bgColor="#FFFFFF"
              fgColor="#0F172A"
              level="M"
            />
          </div>
          <p className="mt-3 max-w-xs text-center text-[12px] leading-4 text-ink-2">
            Pindai QR untuk membuka halaman langsung di HP tanpa login.
          </p>
        </div>

        <div className="mb-4">
          <label
            htmlFor="share-modal-url"
            className="mb-1.5 block text-[13px] leading-[18px] font-medium text-ink"
          >
            Tautan publik
          </label>
          <div className="flex items-center gap-2">
            <input
              id="share-modal-url"
              type="text"
              readOnly
              value={publicUrl}
              onFocus={(e) => e.target.select()}
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-control-line bg-page px-3.5 py-2 text-[13px] text-ink"
            />
            <button
              type="button"
              onClick={handleCopy}
              className={`shrink-0 ${buttonClass({ variant: 'soft', size: 'md' })}`}
            >
              {copied ? (
                <CheckIcon className="h-4 w-4 text-available-ink" />
              ) : (
                <CopyIcon className="h-4 w-4" />
              )}
              <span>{copied ? 'Tersalin' : 'Salin'}</span>
            </button>
          </div>

          {copyError && (
            <p role="alert" className="mt-1.5 text-[12px] font-medium text-error-ink">
              {copyError}
            </p>
          )}
          <span className="sr-only" role="status" aria-live="polite">
            {copied ? 'Tautan berhasil disalin.' : ''}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleShareWA}
            className={buttonClass({ variant: 'primary', size: 'md' })}
          >
            <MessageIcon className="h-4 w-4" />
            <span>Bagikan ke WA</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadQR}
            className={buttonClass({ variant: 'outline', size: 'md' })}
          >
            <DownloadIcon className="h-4 w-4" />
            <span>Unduh QR</span>
          </button>
        </div>
      </div>
    </div>
  );
}
