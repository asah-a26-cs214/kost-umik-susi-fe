import { Award, AlertCircle, Info, Loader2, RotateCcw } from 'lucide-react';
import RoomCard from './RoomCard';
import { DEFAULT_UNAVAILABLE_POPULAR_MESSAGE } from '../utils/popularRooms';

export default function PopularRoomsSection({
  rooms = [],
  meta = null,
  message = null,
  loading = false,
  error = '',
  onRetry,
}) {
  return (
    <section
      aria-labelledby="popular-rooms-heading"
      className="mb-6 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div>
          <h2
            id="popular-rooms-heading"
            className="font-bold text-slate-900 text-base flex items-center gap-2"
          >
            <Award className="w-5 h-5 text-amber-500 shrink-0" />
            <span>Kamar Paling Diminati</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Daftar kamar unggulan berdasarkan data acuan resmi yang disetujui pengelola.
          </p>
        </div>

        {meta?.period && (
          <span className="text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full">
            Periode: {meta.period}
          </span>
        )}
      </div>

      {loading ? (
        <div className="py-6 flex flex-col items-center justify-center text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin text-sky-600 mb-2" />
          <p className="text-xs font-medium">Memuat data kamar paling diminati...</p>
        </div>
      ) : error ? (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 bg-white hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Coba Lagi
            </button>
          )}
        </div>
      ) : rooms.length === 0 ? (
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-600 leading-relaxed">
            <p className="font-semibold text-slate-700">
              {message || DEFAULT_UNAVAILABLE_POPULAR_MESSAGE}
            </p>
            <p className="mt-1 text-slate-500">
              Demi keakuratan informasi, peringkat tidak dibuat dari data simulasi, jumlah klik, maupun hasil pengelompokan otomatis.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {rooms.map((room) => {
              const rank = room.popularity?.rank ?? 1;
              const isTied = Boolean(room.popularity?.is_tied);
              return (
                <div key={room.id} className="relative">
                  <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                      #{rank} {rank === 1 ? 'Paling Diminati' : 'Favorit'}
                      {isTied ? ' (Seri)' : ''}
                    </span>
                    {typeof room.popularity?.value === 'number' && (
                      <span className="text-[11px] text-slate-500">
                        Skor acuan: {room.popularity.value}
                      </span>
                    )}
                  </div>
                  <RoomCard room={room} />
                </div>
              );
            })}
          </div>

          {(meta?.source || meta?.tie_rule) && (
            <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
              {meta.source && (
                <span>
                  <strong className="text-slate-600">Sumber acuan:</strong> {meta.source}
                </span>
              )}
              {meta.tie_rule && <span>{meta.tie_rule}</span>}
            </div>
          )}
        </>
      )}
    </section>
  );
}
