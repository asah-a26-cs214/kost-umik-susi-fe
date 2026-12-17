import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  createAdminMaintenanceLog,
  getAdminMaintenanceLogs,
  getAdminRooms,
  updateAdminMaintenanceStatus,
} from '../api/admin';
import { getAdminErrorMessage } from '../utils/adminError';
import DemoBanner from '../components/panel/DemoBanner';
import MaintenanceBudgetForecastSection from '../components/panel/MaintenanceBudgetForecastSection';
import defaultDummyLogs from '../data/maintenance.dummy.json';
import {
  ALL_FILTER_VALUE,
  MAINTENANCE_CATEGORY_OPTIONS,
  MAINTENANCE_DEMO_BANNER_TEXT,
  MAINTENANCE_STATUS_FILTER_OPTIONS,
  MAINTENANCE_STATUS_OPTIONS,
  MAX_MAINTENANCE_NOTE_LENGTH,
  SHARED_FILTER_VALUE,
  SHARED_LOCATION,
  SHARED_LOCATION_LABEL,
  clearMaintenanceDemoLogs,
  filterMaintenanceLogs,
  formatIndonesianDate,
  loadMaintenanceDemoLogs,
  maintenanceCategoryLabel,
  maintenanceLocationLabel,
  maintenanceStatusLabel,
  parseMaintenanceFilter,
  saveMaintenanceDemoLogs,
  todayWibDay,
  validateMaintenanceStatusUpdate,
  validateNewMaintenanceLog,
} from '../utils/maintenance';
import { ArrowLeftIcon, RotateIcon } from '../components/ui/Icons';
import { buttonClass } from '../components/ui/buttonClass';

const FIELD_LABEL_CLASS = 'block text-[13px] leading-[18px] font-semibold text-ink';
const FIELD_INPUT_CLASS =
  'block min-h-11 w-full rounded-xl border border-control-line bg-surface px-3 py-2 text-sm text-ink focus:border-primary';

const STATUS_CHIP_CLASS = {
  reported:
    'inline-flex items-center rounded-full border-[1.5px] border-dashed border-unconfirmed-line bg-unconfirmed-bg px-2.5 py-1 text-xs font-bold text-unconfirmed-ink',
  in_progress:
    'inline-flex items-center rounded-full border border-control-line bg-surface px-2.5 py-1 text-xs font-bold text-ink',
  done: 'inline-flex items-center rounded-full bg-available-bg px-2.5 py-1 text-xs font-bold text-available-ink',
};

function MaintenanceItemCard({ log, today, isDemo, saving, onUpdateStatus }) {
  const [status, setStatus] = useState(log.status);
  const [doneDay, setDoneDay] = useState(log.done_day || today);
  const [error, setError] = useState('');

  async function handleSave(e) {
    e.preventDefault();
    const check = validateMaintenanceStatusUpdate(
      { status, done_day: doneDay, reported_day: log.reported_day },
      { today },
    );
    if (!check.valid) {
      setError(check.error);
      return;
    }
    setError('');
    await onUpdateStatus(log.id, status, check.done_day);
  }

  return (
    <li className="space-y-3 rounded-2xl border border-card-line bg-surface p-4 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-base font-bold text-ink">{maintenanceLocationLabel(log.location)}</p>
          {isDemo && (
            <span className="inline-flex items-center rounded-full bg-simulated-bg px-2.5 py-0.5 text-[11px] font-bold text-simulated-ink">
              Simulasi
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center rounded-full border border-card-line bg-page px-2.5 py-1 text-xs font-bold text-ink-2">
            {maintenanceCategoryLabel(log.category)}
          </span>
          <span className={STATUS_CHIP_CLASS[log.status] || STATUS_CHIP_CLASS.reported}>
            {maintenanceStatusLabel(log.status)}
          </span>
        </div>
      </div>

      <p className="text-sm leading-relaxed break-words whitespace-pre-wrap text-ink">{log.note}</p>

      <p className="text-xs text-ink-3">
        Dilaporkan {formatIndonesianDate(log.reported_day)}
        {log.done_day ? ` · Selesai ${formatIndonesianDate(log.done_day)}` : ''}
      </p>

      <form onSubmit={handleSave} noValidate className="space-y-3 border-t border-card-line pt-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor={`mnt-status-${log.id}`} className={FIELD_LABEL_CLASS}>
              Ubah status
            </label>
            <select
              id={`mnt-status-${log.id}`}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className={FIELD_INPUT_CLASS}
            >
              {MAINTENANCE_STATUS_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {status === 'done' && (
            <div className="space-y-1">
              <label htmlFor={`mnt-done-${log.id}`} className={FIELD_LABEL_CLASS}>
                Tanggal selesai
              </label>
              <input
                id={`mnt-done-${log.id}`}
                type="date"
                min={log.reported_day}
                max={today}
                value={doneDay}
                onChange={(e) => setDoneDay(e.target.value)}
                className={FIELD_INPUT_CLASS}
              />
            </div>
          )}
        </div>

        {error && (
          <p role="alert" className="text-xs font-semibold text-error-ink">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className={buttonClass({ variant: 'outline', size: 'md' })}
        >
          {saving ? 'Menyimpan…' : 'Simpan status'}
        </button>
      </form>
    </li>
  );
}

export default function AdminMaintenancePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const isDemo = searchParams.get('demo') === '1';
  const today = useMemo(() => todayWibDay(), []);

  const [demoLogs, setDemoLogs] = useState(() => loadMaintenanceDemoLogs(defaultDummyLogs));
  const [liveState, setLiveState] = useState({
    key: null,
    logs: [],
    error: '',
  });
  const [reloadToken, setReloadToken] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [apiRoomCodes, setApiRoomCodes] = useState([]);
  const [form, setForm] = useState({
    location: SHARED_LOCATION,
    category: 'electricity',
    note: '',
    reported_day: today,
  });
  const [formErrors, setFormErrors] = useState({});
  const [banner, setBanner] = useState(null);

  const requestKey = `live#${reloadToken}`;
  const liveLoading = !isDemo && liveState.key !== requestKey;

  useEffect(() => {
    let active = true;
    getAdminRooms()
      .then((rooms) => {
        if (!active || !Array.isArray(rooms)) return;
        const codes = [...new Set(rooms.map((r) => r.code).filter(Boolean))].sort();
        setApiRoomCodes(codes);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isDemo) return undefined;
    let active = true;
    async function loadLogs() {
      try {
        const rows = await getAdminMaintenanceLogs();
        if (active) {
          setLiveState({ key: requestKey, logs: rows, error: '' });
        }
      } catch (err) {
        if (active) {
          setLiveState({
            key: requestKey,
            logs: [],
            error: getAdminErrorMessage(err, 'Catatan perawatan belum bisa dimuat.'),
          });
        }
      }
    }
    loadLogs();
    return () => {
      active = false;
    };
  }, [isDemo, requestKey]);

  const logs = isDemo ? demoLogs : liveState.logs;

  const roomCodes = useMemo(() => {
    const existingCodes = logs
      .map((l) => l.location)
      .filter((loc) => loc && loc !== SHARED_LOCATION);
    return [...new Set([...apiRoomCodes, ...existingCodes])].sort();
  }, [apiRoomCodes, logs]);

  const filter = useMemo(
    () => parseMaintenanceFilter(searchParams.get('status'), searchParams.get('lokasi')),
    [searchParams],
  );

  const filteredLogs = useMemo(() => filterMaintenanceLogs(logs, filter), [logs, filter]);

  async function handleCreate(e) {
    e.preventDefault();
    const check = validateNewMaintenanceLog(form, { today });
    if (!check.valid) {
      setFormErrors(check.errors);
      setBanner({
        tone: 'error',
        text: 'Ada isian catatan perawatan yang perlu diperbaiki. Lihat pesan di setiap kolom.',
      });
      return;
    }

    if (isDemo) {
      const newItem = {
        id: `demo-mnt-${Date.now()}`,
        ...check.value,
      };
      const nextLogs = [newItem, ...demoLogs];
      setDemoLogs(nextLogs);
      saveMaintenanceDemoLogs(nextLogs);
      setForm((prev) => ({ ...prev, note: '', reported_day: today }));
      setFormErrors({});
      setBanner({
        tone: 'success',
        text: 'Catatan contoh tersimpan di sesi browser dengan status Dilaporkan.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const created = await createAdminMaintenanceLog({
        location: check.value.location,
        category: check.value.category,
        note: check.value.note,
        reported_day: check.value.reported_day,
      });
      setLiveState((prev) => ({ ...prev, logs: [created, ...prev.logs] }));
      setForm((prev) => ({ ...prev, note: '', reported_day: today }));
      setFormErrors({});
      setBanner({
        tone: 'success',
        text: 'Catatan perawatan berhasil disimpan ke database dengan status Dilaporkan.',
      });
    } catch (err) {
      setBanner({
        tone: 'error',
        text: getAdminErrorMessage(err, 'Gagal menyimpan catatan perawatan.'),
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateStatus(id, nextStatus, nextDoneDay) {
    if (isDemo) {
      const nextLogs = demoLogs.map((item) =>
        item.id === id
          ? { ...item, status: nextStatus, done_day: nextDoneDay, is_simulated: true }
          : item,
      );
      setDemoLogs(nextLogs);
      saveMaintenanceDemoLogs(nextLogs);
      setBanner({
        tone: 'success',
        text: 'Status catatan contoh diperbarui (tersimpan di sesi browser).',
      });
      return;
    }

    setUpdatingId(id);
    try {
      const updated = await updateAdminMaintenanceStatus(id, {
        status: nextStatus,
        done_day: nextDoneDay,
      });
      setLiveState((prev) => ({
        ...prev,
        logs: prev.logs.map((item) => (item.id === id ? updated : item)),
      }));
      setBanner({
        tone: 'success',
        text: 'Status catatan perawatan berhasil diperbarui.',
      });
    } catch (err) {
      setBanner({
        tone: 'error',
        text: getAdminErrorMessage(err, 'Gagal memperbarui status perawatan.'),
      });
    } finally {
      setUpdatingId(null);
    }
  }

  function handleResetDemo() {
    clearMaintenanceDemoLogs();
    const fresh = defaultDummyLogs.map((item) => ({ ...item, is_simulated: true }));
    setDemoLogs(fresh);
    setSearchParams({ demo: '1' });
    setBanner({ tone: 'success', text: 'Daftar catatan perawatan contoh dikembalikan ke semula.' });
  }

  function handleFilterSubmit(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const nextStatus = String(fd.get('status') || ALL_FILTER_VALUE);
    const nextLocation = String(fd.get('lokasi') || ALL_FILTER_VALUE);
    const nextParams = new URLSearchParams();
    if (isDemo) nextParams.set('demo', '1');
    if (nextStatus !== ALL_FILTER_VALUE) nextParams.set('status', nextStatus);
    if (nextLocation !== ALL_FILTER_VALUE) nextParams.set('lokasi', nextLocation);
    setSearchParams(nextParams);
  }

  return (
    <main className="mx-auto max-w-4xl space-y-5 px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
      <Link
        to="/admin"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary-strong hover:underline"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        <span>Kembali ke beranda</span>
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <h1 className="text-[24px] leading-8 font-bold tracking-tight text-ink">
            Catatan perawatan kamar
          </h1>
          <p className="text-sm text-ink-2">
            Catat kerusakan atau perawatan kamar dan area bersama, lalu perbarui statusnya sampai selesai.
            Catatan ini hanya terlihat di panel pengelola, tidak tampil di katalog, dan tidak dipakai chatbot.
          </p>
        </div>
        {!isDemo && (
          <Link
            to="/admin/perawatan?demo=1"
            className={buttonClass({ variant: 'outline', size: 'md' })}
          >
            Lihat mode demo
          </Link>
        )}
      </header>

      {isDemo && (
        <div className="space-y-2">
          <DemoBanner returnTo="/admin/perawatan" description={MAINTENANCE_DEMO_BANNER_TEXT} />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleResetDemo}
              className={buttonClass({ variant: 'outline', size: 'sm' })}
            >
              <RotateIcon className="h-4 w-4" />
              <span>Reset data contoh</span>
            </button>
          </div>
        </div>
      )}

      {!isDemo && liveState.error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-error-ink/30 bg-error-bg p-4 text-sm text-error-ink">
          <span>{liveState.error}</span>
          <button
            type="button"
            onClick={() => setReloadToken((n) => n + 1)}
            className={buttonClass({ variant: 'outline', size: 'sm' })}
          >
            <RotateIcon className="h-4 w-4" />
            <span>Coba lagi</span>
          </button>
        </div>
      )}

      {banner && (
        <div
          role={banner.tone === 'error' ? 'alert' : 'status'}
          className={`rounded-xl px-4 py-3 text-sm font-medium ${
            banner.tone === 'error'
              ? 'bg-error-bg text-error-ink'
              : 'bg-available-bg text-available-ink'
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* Form tambah catatan */}
      <section
        aria-labelledby="add-maintenance-heading"
        className="rounded-2xl border border-card-line bg-surface p-4 shadow-card sm:p-5"
      >
        <h2 id="add-maintenance-heading" className="text-[17px] leading-6 font-semibold text-ink">
          {isDemo ? 'Tambah catatan perawatan (contoh)' : 'Tambah catatan perawatan'}
        </h2>

        <form onSubmit={handleCreate} noValidate className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="mnt-location" className={FIELD_LABEL_CLASS}>
                Lokasi
              </label>
              <select
                id="mnt-location"
                value={form.location}
                onChange={(e) => setForm((cur) => ({ ...cur, location: e.target.value }))}
                className={FIELD_INPUT_CLASS}
              >
                <option value={SHARED_LOCATION}>{SHARED_LOCATION_LABEL}</option>
                {roomCodes.map((code) => (
                  <option key={code} value={code}>
                    {maintenanceLocationLabel(code)}
                  </option>
                ))}
              </select>
              {formErrors.location && (
                <p role="alert" className="text-xs font-semibold text-error-ink">
                  {formErrors.location}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="mnt-category" className={FIELD_LABEL_CLASS}>
                Kategori
              </label>
              <select
                id="mnt-category"
                value={form.category}
                onChange={(e) => setForm((cur) => ({ ...cur, category: e.target.value }))}
                className={FIELD_INPUT_CLASS}
              >
                {MAINTENANCE_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {formErrors.category && (
                <p role="alert" className="text-xs font-semibold text-error-ink">
                  {formErrors.category}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="mnt-note" className={FIELD_LABEL_CLASS}>
              Keterangan
            </label>
            <textarea
              id="mnt-note"
              rows={3}
              maxLength={MAX_MAINTENANCE_NOTE_LENGTH}
              value={form.note}
              onChange={(e) => setForm((cur) => ({ ...cur, note: e.target.value }))}
              aria-describedby="mnt-note-hint"
              placeholder="Contoh: Lampu kamar mandi mati."
              className="block w-full rounded-xl border border-control-line bg-surface px-3 py-2.5 text-sm text-ink focus:border-primary"
            />
            <p id="mnt-note-hint" className="text-xs text-ink-3">
              Tulis singkat apa yang rusak, paling banyak {MAX_MAINTENANCE_NOTE_LENGTH} karakter.
              Jangan tulis nama, nomor telepon, atau data pribadi penghuni.
            </p>
            {formErrors.note && (
              <p role="alert" className="text-xs font-semibold text-error-ink">
                {formErrors.note}
              </p>
            )}
          </div>

          <div className="max-w-xs space-y-1">
            <label htmlFor="mnt-reported-day" className={FIELD_LABEL_CLASS}>
              Tanggal lapor
            </label>
            <input
              id="mnt-reported-day"
              type="date"
              max={today}
              value={form.reported_day}
              onChange={(e) => setForm((cur) => ({ ...cur, reported_day: e.target.value }))}
              className={FIELD_INPUT_CLASS}
            />
            {formErrors.reported_day && (
              <p role="alert" className="text-xs font-semibold text-error-ink">
                {formErrors.reported_day}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={buttonClass({ variant: 'primary', size: 'md' })}
          >
            {submitting ? 'Menyimpan…' : 'Simpan catatan'}
          </button>
        </form>
      </section>

      {/* Daftar & saringan */}
      <section aria-labelledby="maintenance-list-heading" className="space-y-3">
        <h2 id="maintenance-list-heading" className="text-[17px] leading-6 font-semibold text-ink">
          {isDemo
            ? `Daftar catatan contoh (${filteredLogs.length})`
            : `Daftar catatan perawatan (${filteredLogs.length})`}
        </h2>

        <form
          onSubmit={handleFilterSubmit}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-card-line bg-surface p-4 shadow-card sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        >
          <div className="space-y-1">
            <label htmlFor="mnt-filter-status" className={FIELD_LABEL_CLASS}>
              Status
            </label>
            <select
              id="mnt-filter-status"
              name="status"
              key={`st-${filter.status}`}
              defaultValue={filter.status}
              className={FIELD_INPUT_CLASS}
            >
              {MAINTENANCE_STATUS_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="mnt-filter-location" className={FIELD_LABEL_CLASS}>
              Lokasi
            </label>
            <select
              id="mnt-filter-location"
              name="lokasi"
              key={`loc-${filter.location}`}
              defaultValue={filter.location}
              className={FIELD_INPUT_CLASS}
            >
              <option value={ALL_FILTER_VALUE}>Semua lokasi</option>
              <option value={SHARED_FILTER_VALUE}>{SHARED_LOCATION_LABEL}</option>
              {roomCodes.map((code) => (
                <option key={code} value={code}>
                  {maintenanceLocationLabel(code)}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className={buttonClass({ variant: 'outline', size: 'md' })}>
            Terapkan saringan
          </button>
        </form>

        {filter.invalid && (
          <p role="note" className="text-sm font-semibold text-error-ink">
            Saringan yang diminta tidak bisa dipakai, jadi yang ditampilkan semua catatan untuk saringan itu.
          </p>
        )}

        {liveLoading ? (
          <p className="rounded-2xl border border-card-line bg-surface p-4 text-sm text-ink-2">
            Memuat catatan perawatan…
          </p>
        ) : filteredLogs.length === 0 ? (
          <p className="rounded-2xl border border-card-line bg-surface p-4 text-sm text-ink-2">
            {logs.length === 0
              ? 'Belum ada catatan perawatan. Tambahkan catatan lewat formulir di atas.'
              : 'Tidak ada catatan perawatan yang cocok dengan saringan ini.'}
          </p>
        ) : (
          <ul className="motion-trail space-y-3">
            {filteredLogs.map((log) => (
              <MaintenanceItemCard
                key={`${log.id}-${log.status}-${log.done_day || ''}`}
                log={log}
                today={today}
                isDemo={isDemo}
                saving={updatingId === log.id}
                onUpdateStatus={handleUpdateStatus}
              />
            ))}
          </ul>
        )}
      </section>

      {/* Bagian Perkiraan Biaya Perawatan (SIMULASI — terpisah dari catatan operasional di atas) */}
      <MaintenanceBudgetForecastSection />
    </main>
  );
}
