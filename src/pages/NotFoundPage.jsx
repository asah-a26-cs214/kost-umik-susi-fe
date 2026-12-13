import { Link, useLocation } from 'react-router-dom';
import { AlertCircle, ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-sm w-full bg-white rounded-2xl border border-slate-200 p-6 text-center shadow-sm">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h1 className="text-lg font-bold text-slate-900">Halaman Tidak Ditemukan</h1>
        <p className="text-sm text-slate-500 mt-1">
          Tautan{' '}
          <span className="font-mono text-xs bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded break-all">
            {location.pathname}
          </span>{' '}
          tidak valid atau tidak tersedia di katalog Kost Umik Susi.
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex items-center justify-center gap-2 w-full bg-sky-600 hover:bg-sky-700 text-white font-semibold py-2.5 px-4 rounded-xl transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Katalog
        </Link>
      </div>
    </div>
  );
}
