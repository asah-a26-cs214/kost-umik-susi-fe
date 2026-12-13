import { useState, useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Share2, Copy, Check, Download } from 'lucide-react';

export default function InlineShareSection({ title = 'Katalog Kost Umik Susi', path = '/' }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');
  const qrRef = useRef(null);

  const safePath = path.startsWith('/admin') ? '/' : path;
  const publicUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${safePath}` : safePath;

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
      aria-labelledby="bagikan-katalog-heading"
      className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 shadow-[var(--shadow-card)]"
    >
      <div className="flex items-center gap-2.5 mb-4">
        <span className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
          <Share2 className="w-4 h-4" aria-hidden="true" />
        </span>
        <h2 id="bagikan-katalog-heading" className="text-lg font-extrabold text-[#0F1E4B]">
          Bagikan katalog
        </h2>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
        <div ref={qrRef} className="flex flex-col items-start shrink-0">
          <div className="p-2.5 bg-white border border-[#E2E8F0] rounded-xl">
            <QRCodeCanvas
              value={publicUrl}
              size={112}
              bgColor="#ffffff"
              fgColor="#0f1e4b"
              level="M"
            />
          </div>
          <p className="mt-2 text-xs text-[#475569]">
            Pindai QR untuk membuka halaman ini
          </p>
        </div>

        <div className="flex-1 min-w-0 w-full">
          <label
            htmlFor="catalog-share-url"
            className="block text-xs font-semibold text-[#475569] mb-1.5"
          >
            Tautan katalog
          </label>
          <input
            id="catalog-share-url"
            type="text"
            readOnly
            value={publicUrl}
            onFocus={(e) => e.target.select()}
            className="w-full min-h-11 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#334155]"
          />

          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-xl bg-white hover:bg-[#EEF4FF] active:bg-[#DCE7FF] text-[#0F1E4B] hover:text-[#1D4ED8] border border-[#CBD5E1] hover:border-[#93C5FD] text-sm font-semibold transition-colors"
            >
              {copied ? (
                <Check className="w-4 h-4 text-[#166534]" aria-hidden="true" />
              ) : (
                <Copy className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{copied ? 'Tautan tersalin' : 'Salin tautan'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadQR}
              className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-xl bg-[#EEF4FF] hover:bg-[#DCE7FF] text-[#1D4ED8] text-sm font-semibold transition-colors"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Unduh QR</span>
            </button>
          </div>

          {copyError && (
            <p role="alert" className="mt-2 text-xs text-[#B91C1C]">
              {copyError}
            </p>
          )}
          <span className="sr-only" role="status" aria-live="polite">
            {copied ? 'Tautan katalog berhasil disalin.' : ''}
          </span>
        </div>
      </div>
    </section>
  );
}
