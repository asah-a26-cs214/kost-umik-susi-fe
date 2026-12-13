import { useEffect, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { X, Copy, Check, Share2, Download, MessageCircle } from 'lucide-react';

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

  // Pastikan selalu mengarah ke URL publik (bukan /admin)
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E4B]/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-qr-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-md w-full p-6 shadow-[var(--shadow-floating)] border border-[#E2E8F0]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 shrink-0 rounded-xl bg-[#EEF4FF] text-[#1D4ED8] flex items-center justify-center">
              <Share2 className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="share-qr-modal-title"
                className="font-extrabold text-[#0F1E4B] text-base sm:text-lg leading-tight truncate"
              >
                Bagikan {title}
              </h2>
              <p className="text-xs text-[#475569] mt-0.5">
                Tautan dan kode QR katalog publik
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog bagikan"
            className="min-w-10 min-h-10 shrink-0 inline-flex items-center justify-center rounded-xl text-[#475569] hover:text-[#0F1E4B] hover:bg-[#F1F5F9] transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Area QR Code */}
        <div
          ref={qrRef}
          className="flex flex-col items-center justify-center bg-[#F4F7FE] border border-[#DCE7FF] rounded-2xl p-5 mb-5"
        >
          <div className="bg-white p-3 rounded-2xl border border-[#E2E8F0] shadow-[var(--shadow-card)]">
            <QRCodeCanvas
              value={publicUrl}
              size={176}
              bgColor="#ffffff"
              fgColor="#0f1e4b"
              level="M"
            />
          </div>
          <p className="text-xs text-[#475569] mt-3 text-center leading-relaxed max-w-xs">
            Pindai QR untuk membuka halaman langsung di HP tanpa login.
          </p>
        </div>

        {/* Kotak Tautan + Salin */}
        <div className="mb-4">
          <label
            htmlFor="share-modal-url"
            className="block text-xs font-bold text-[#0F1E4B] mb-1.5"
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
              className="flex-1 min-w-0 min-h-11 text-xs sm:text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3.5 py-2 text-[#334155]"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="shrink-0 min-h-11 inline-flex items-center gap-1.5 bg-[#EEF4FF] hover:bg-[#DCE7FF] text-[#1D4ED8] border border-[#BFD4FE] text-xs sm:text-sm font-bold px-3.5 py-2 rounded-xl transition-colors"
            >
              {copied ? (
                <Check className="w-4 h-4 text-[#166534]" aria-hidden="true" />
              ) : (
                <Copy className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{copied ? 'Tersalin' : 'Salin'}</span>
            </button>
          </div>

          {copyError && (
            <p role="alert" className="mt-1.5 text-xs text-[#B91C1C]">
              {copyError}
            </p>
          )}
          <span className="sr-only" role="status" aria-live="polite">
            {copied ? 'Tautan berhasil disalin.' : ''}
          </span>
        </div>

        {/* Tombol Aksi */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleShareWA}
            className="min-h-11 inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] active:bg-[#1E40AF] text-white text-sm font-bold py-2.5 px-4 rounded-xl transition-colors"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>Bagikan ke WA</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadQR}
            className="min-h-11 inline-flex items-center justify-center gap-2 bg-white hover:bg-[#EEF4FF] text-[#0F1E4B] hover:text-[#1D4ED8] border border-[#CBD5E1] hover:border-[#93C5FD] text-sm font-bold py-2.5 px-4 rounded-xl transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Unduh QR</span>
          </button>
        </div>
      </div>
    </div>
  );
}
