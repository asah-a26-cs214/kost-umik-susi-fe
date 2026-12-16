import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  RotateCcw,
  ImageOff,
  Search,
  Check,
  Lock,
  HelpCircle,
  Power,
} from 'lucide-react';
import {
  getAdminRooms,
  getAdminFacilities,
  getAdminProperty,
  updateRoomStatus,
  updateRoomActive,
  deleteAdminRoom,
} from '../api/admin';
import { getPriceOptions } from '../services/api';
import { getAdminErrorMessage } from '../utils/adminError';
import { ROOM_STATUS_OPTIONS } from '../utils/adminValidation';
import { wibTodayIso } from '../utils/availableFrom';
import RoomFormModal from '../components/RoomFormModal';
import StatusToast from '../components/panel/StatusToast';

const STATUS_SEGMENTS = [
  {
    value: 'available',
    label: 'Tersedia',
    Icon: Check,
    activeClass: 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC] font-bold',
  },
  {
    value: 'occupied',
    label: 'Terisi',
    Icon: Lock,
    activeClass: 'bg-[#E2E8F0] text-[#0F1E4B] border-[#94A3B8] font-bold',
  },
  {
    value: 'unconfirmed',
    label: 'Belum',
    Icon: HelpCircle,
    activeClass: 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B] font-bold',
  },
];

function formatRupiahCompact(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  })
    .format(amount ?? 0)
    .replace(/\s+/g, '');
}

function formatShortDateTime(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  const datePart = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
  }).format(d);
  const timePart = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
  return `${datePart}, ${timePart}`;
}

function isRoomConfirmed(room) {
  return (
    room?.verification_status === 'verified' &&
    (room?.status === 'available' || room?.status === 'occupied')
  );
}

export default function AdminRoomsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [rooms, setRooms] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [facilitiesLoading, setFacilitiesLoading] = useState(true);
  const [facilitiesError, setFacilitiesError] = useState('');
  const [propertySettings, setPropertySettings] = useState(null);
  const [propertyStatus, setPropertyStatus] = useState('loading');
  const [priceOptions, setPriceOptions] = useState(null);
  const [priceOptionsStatus, setPriceOptionsStatus] = useState('loading');
  const [priceContextToken, setPriceContextToken] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [updatingActiveId, setUpdatingActiveId] = useState(null);
  const [statusToast, setStatusToast] = useState(null);
  const [undoingToast, setUndoingToast] = useState(false);
  const [modalState, setModalState] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadRooms = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const data = await getAdminRooms();
      setRooms(data);
      setError('');
      return data;
    } catch (err) {
      if (err?.status === 401) return null;
      const message = getAdminErrorMessage(err, 'Gagal memuat daftar kamar.');
      if (silent) {
        setActionError(message);
      } else {
        setError(message);
      }
      return null;
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    const wantCreate = searchParams.get('tambah') === '1';
    const editId = searchParams.get('edit');

    async function initRooms() {
      try {
        const data = await getAdminRooms();
        if (active) {
          setRooms(data);
          setError('');
          if (wantCreate) {
            setModalState({ mode: 'create', room: null });
            const next = new URLSearchParams(searchParams);
            next.delete('tambah');
            setSearchParams(next, { replace: true });
          } else if (editId) {
            const target = data.find((r) => String(r.id) === String(editId));
            if (target) {
              setModalState({ mode: 'edit', room: target });
            }
            const next = new URLSearchParams(searchParams);
            next.delete('edit');
            setSearchParams(next, { replace: true });
          }
        }
      } catch (err) {
        if (active && err?.status !== 401) {
          setError(getAdminErrorMessage(err, 'Gagal memuat daftar kamar.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    async function initFacilities() {
      try {
        const data = await getAdminFacilities();
        if (active) {
          setFacilities(data);
          setFacilitiesError('');
        }
      } catch (err) {
        if (active && err?.status !== 401) {
          setFacilitiesError(getAdminErrorMessage(err, 'Gagal memuat fasilitas.'));
        }
      } finally {
        if (active) {
          setFacilitiesLoading(false);
        }
      }
    }

    initRooms();
    initFacilities();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadPriceContext() {
      const [propResult, optResult] = await Promise.allSettled([
        getAdminProperty(),
        getPriceOptions({ signal: controller.signal }),
      ]);
      if (!active) return;
      if (propResult.status === 'fulfilled') {
        setPropertySettings(propResult.value);
        setPropertyStatus('ready');
      } else if (propResult.reason?.status !== 401) {
        setPropertyStatus('error');
      }
      if (optResult.status === 'fulfilled') {
        setPriceOptions(optResult.value);
        setPriceOptionsStatus('ready');
      } else {
        setPriceOptionsStatus('error');
      }
    }

    loadPriceContext();
    return () => {
      active = false;
      controller.abort();
    };
  }, [priceContextToken]);

  const handleRetryPriceContext = useCallback(() => {
    setPropertyStatus('loading');
    setPriceOptionsStatus('loading');
    setPriceContextToken((n) => n + 1);
  }, []);

  const counts = useMemo(() => {
    let available = 0;
    let occupied = 0;
    let unconfirmed = 0;
    let verified = 0;
    let drafts = 0;

    for (const room of rooms) {
      if (room.verification_status === 'verified') {
        verified += 1;
      } else {
        drafts += 1;
      }
      if (!isRoomConfirmed(room)) {
        unconfirmed += 1;
      } else if (room.status === 'available') {
        available += 1;
      } else {
        occupied += 1;
      }
    }

    return {
      all: rooms.length,
      available,
      occupied,
      unconfirmed,
      verified,
      drafts,
    };
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rooms.filter((room) => {
      if (statusFilter === 'available' && !(isRoomConfirmed(room) && room.status === 'available')) {
        return false;
      }
      if (statusFilter === 'occupied' && !(isRoomConfirmed(room) && room.status === 'occupied')) {
        return false;
      }
      if (statusFilter === 'unconfirmed' && isRoomConfirmed(room)) {
        return false;
      }
      if (!q) return true;
      return (
        room.code.toLowerCase().includes(q) ||
        room.room_type.toLowerCase().includes(q) ||
        room.house.toLowerCase().includes(q)
      );
    });
  }, [rooms, searchQuery, statusFilter]);

  async function handleStatusChange(room, nextStatus) {
    if (nextStatus === room.status || updatingStatusId === room.id) return;
    const prevStatus = room.status;
    const prevAvailableFrom = room.available_from || null;
    setActionError('');
    setNotice('');
    setUpdatingStatusId(room.id);
    try {
      await updateRoomStatus(room.id, nextStatus);
      await loadRooms({ silent: true });
      const label = ROOM_STATUS_OPTIONS.find((o) => o.value === nextStatus)?.label || nextStatus;
      setNotice(`Status kamar ${room.code} diubah menjadi ${label}.`);
      setStatusToast({
        kind: 'status',
        roomId: room.id,
        roomCode: room.code,
        prevStatus,
        prevAvailableFrom,
        message: `Status kamar ${room.code} diubah menjadi ${label}.`,
        canUndo: true,
      });
    } catch (err) {
      if (err?.status === 401) return;
      if (err?.status === 404) {
        setActionError(`Kamar ${room.code} tidak ditemukan atau sudah dihapus. Daftar kamar dimuat ulang.`);
        await loadRooms({ silent: true });
      } else {
        setActionError(getAdminErrorMessage(err, `Gagal mengubah status kamar ${room.code}.`));
      }
    } finally {
      setUpdatingStatusId(null);
    }
  }

  async function handleToggleActive(room) {
    if (updatingActiveId === room.id) return;
    const prevActive = room.is_active !== false;
    const nextActive = !prevActive;
    setActionError('');
    setNotice('');
    setUpdatingActiveId(room.id);
    try {
      await updateRoomActive(room.id, nextActive);
      await loadRooms({ silent: true });
      const msg = nextActive
        ? `Kamar ${room.code} diaktifkan kembali (status perlu dikonfirmasi).`
        : `Kamar ${room.code} dinonaktifkan sementara (riwayat tetap tersimpan).`;
      setNotice(msg);
      setStatusToast({
        kind: 'active',
        roomId: room.id,
        roomCode: room.code,
        prevActive,
        message: msg,
        canUndo: true,
      });
    } catch (err) {
      if (err?.status === 401) return;
      setActionError(getAdminErrorMessage(err, `Gagal mengubah keaktifan kamar ${room.code}.`));
    } finally {
      setUpdatingActiveId(null);
    }
  }

  async function handleUndoToast() {
    if (!statusToast || undoingToast) return;
    setUndoingToast(true);
    setActionError('');
    try {
      if (statusToast.kind === 'status') {
        const today = wibTodayIso();
        const restoreAvail =
          statusToast.prevStatus === 'occupied' &&
          statusToast.prevAvailableFrom &&
          statusToast.prevAvailableFrom >= today
            ? statusToast.prevAvailableFrom
            : undefined;
        await updateRoomStatus(statusToast.roomId, statusToast.prevStatus, restoreAvail);
        await loadRooms({ silent: true });
        setNotice(`Perubahan status kamar ${statusToast.roomCode} diurungkan.`);
      } else if (statusToast.kind === 'active') {
        await updateRoomActive(statusToast.roomId, statusToast.prevActive);
        await loadRooms({ silent: true });
        setNotice(`Perubahan keaktifan kamar ${statusToast.roomCode} diurungkan.`);
      }
      setStatusToast(null);
    } catch (err) {
      if (err?.status === 401) return;
      setActionError(getAdminErrorMessage(err, 'Gagal mengurungkan perubahan.'));
    } finally {
      setUndoingToast(false);
    }
  }

  async function handleFormSaved(savedRoom, mode, uploadedPhotoCount = 0) {
    setActionError('');
    await loadRooms({ silent: true });
    setModalState(null);
    if (mode === 'create') {
      const photoNote = uploadedPhotoCount > 0 ? ` beserta ${uploadedPhotoCount} foto` : '';
      setNotice(`Kamar ${savedRoom?.code ?? ''}${photoNote} berhasil ditambahkan.`);
    } else {
      setNotice(`Perubahan kamar ${savedRoom?.code ?? ''} berhasil disimpan.`);
    }
  }

  async function handleCreatePhotoError(savedRoom, errorMessage) {
    setActionError('');
    setNotice('');
    setModalState({ mode: 'edit', room: savedRoom, initialPhotoError: errorMessage });
    const refreshed = await loadRooms({ silent: true });
    if (refreshed && savedRoom?.id) {
      const freshRoom = refreshed.find((r) => r.id === savedRoom.id);
      if (freshRoom) {
        setModalState({ mode: 'edit', room: freshRoom, initialPhotoError: errorMessage });
      }
    }
  }

  async function handleRoomPhotosUpdated(updatedRoom) {
    setModalState((prev) => (prev && prev.mode === 'edit' ? { ...prev, room: updatedRoom } : prev));
    const refreshed = await loadRooms({ silent: true });
    if (refreshed && updatedRoom?.id) {
      const freshRoom = refreshed.find((r) => r.id === updatedRoom.id);
      if (freshRoom) {
        setModalState((prev) => (prev && prev.mode === 'edit' ? { ...prev, room: freshRoom } : prev));
      }
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setActionError('');
    setNotice('');
    setDeleting(true);
    try {
      await deleteAdminRoom(deleteTarget.id);
      const deletedCode = deleteTarget.code;
      setDeleteTarget(null);
      await loadRooms({ silent: true });
      setNotice(`Kamar ${deletedCode} berhasil dihapus.`);
    } catch (err) {
      if (err?.status === 401) return;
      if (err?.status === 404) {
        const deletedCode = deleteTarget.code;
        setDeleteTarget(null);
        setActionError(`Kamar ${deletedCode} sudah tidak ada atau sebelumnya sudah dihapus. Daftar kamar dimuat ulang.`);
        await loadRooms({ silent: true });
      } else {
        setActionError(getAdminErrorMessage(err, `Gagal menghapus kamar ${deleteTarget.code}.`));
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F1E4B] tracking-tight">
            Kamar
          </h1>
          <p className="text-sm text-[#475569] mt-0.5">
            {counts.verified} kamar di katalog
            {counts.drafts > 0 ? ` · ${counts.drafts} draf` : '.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setActionError('');
            setNotice('');
            setModalState({ mode: 'create', room: null });
          }}
          className="inline-flex items-center gap-1.5 min-h-11 bg-[#2563EB] hover:bg-[#1D4ED8] active:bg-[#1E40AF] text-white text-sm font-bold px-4 py-2.5 rounded-xl transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah kamar</span>
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className="mt-4 p-3.5 rounded-2xl bg-[#ECFDF3] border border-[#BBF7D0] text-xs sm:text-sm font-medium text-[#166534]"
        >
          {notice}
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="mt-4 p-3.5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-xs sm:text-sm font-medium text-[#991B1B]"
        >
          {actionError}
        </div>
      )}

      {/* Filter Pills + Pencarian Ringkas */}
      {!loading && !error && rooms.length > 0 && (
        <div className="mt-4 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div role="tablist" aria-label="Filter status kamar" className="flex flex-wrap gap-2">
              {[
                { key: 'all', label: `Semua ${counts.all}` },
                { key: 'available', label: `Tersedia ${counts.available}` },
                { key: 'occupied', label: `Terisi ${counts.occupied}` },
                { key: 'unconfirmed', label: `Belum ${counts.unconfirmed}` },
              ].map((tab) => {
                const selected = statusFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setStatusFilter(tab.key)}
                    className={`min-h-10 px-4 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                      selected
                        ? 'bg-[#EEF4FF] border-[#2563EB] text-[#1D4ED8]'
                        : 'bg-white border-[#CBD5E1] text-[#0F1E4B] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="relative md:w-64">
              <label htmlFor="admin-room-search" className="sr-only">
                Cari kode, tipe, atau bangunan kamar
              </label>
              <Search
                className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="admin-room-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode atau tipe..."
                className="w-full min-h-10 text-xs sm:text-sm bg-white border border-[#CBD5E1] rounded-xl pl-9 pr-3 py-2 text-[#0F1E4B] placeholder:text-[#64748B] focus:border-[#2563EB]"
              />
            </div>
          </div>

          <p className="text-xs text-[#475569]">
            Ketuk status untuk mengubah langsung. Ketuk tombol edit untuk ubah data dan foto.
          </p>
        </div>
      )}

      {/* Konten Utama */}
      {loading ? (
        <div className="mt-5 bg-white rounded-2xl border border-[#E2E8F0] p-10 flex flex-col items-center justify-center text-[#475569] shadow-[var(--shadow-card)]">
          <Loader2 className="w-7 h-7 animate-spin text-[#2563EB] mb-2" aria-hidden="true" />
          <p className="text-sm font-semibold">Memuat data kamar...</p>
        </div>
      ) : error ? (
        <div className="mt-5 bg-white rounded-2xl border border-[#FECACA] p-8 text-center shadow-[var(--shadow-card)]">
          <AlertCircle className="w-10 h-10 text-[#DC2626] mx-auto mb-2" aria-hidden="true" />
          <p role="alert" className="font-bold text-[#0F1E4B]">
            {error}
          </p>
          <button
            type="button"
            onClick={() => loadRooms()}
            className="mt-4 inline-flex items-center gap-1.5 min-h-11 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold px-4 py-2 rounded-xl transition-colors"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Coba lagi</span>
          </button>
        </div>
      ) : filteredRooms.length === 0 ? (
        <div className="mt-5 bg-white rounded-2xl border border-[#E2E8F0] p-8 text-center shadow-[var(--shadow-card)]">
          <p className="font-bold text-[#0F1E4B]">
            {rooms.length === 0
              ? 'Belum ada data kamar.'
              : 'Tidak ada kamar yang cocok dengan pencarian atau filter.'}
          </p>
          <p className="text-xs text-[#475569] mt-1">
            {rooms.length === 0
              ? 'Klik tombol "Tambah kamar" untuk menambahkan kamar pertama.'
              : 'Coba ubah tab status atau hapus kata kunci pencarian.'}
          </p>
        </div>
      ) : (
        <div className="mt-4">
          {/* Label Kolom Desktop */}
          <div
            aria-hidden="true"
            className="hidden lg:grid lg:grid-cols-[minmax(200px,1.4fr)_minmax(115px,0.85fr)_minmax(265px,1.75fr)_minmax(120px,0.85fr)_88px] gap-4 px-4 py-2.5 mb-3 rounded-xl bg-[#EEF4FF] border border-[#DCE7FF] text-xs font-bold text-[#1E3A8A] text-center"
          >
            <span>Kamar</span>
            <span>Harga</span>
            <span>Status</span>
            <span>Diperbarui</span>
            <span>Aksi</span>
          </div>

          {/* Daftar Kartu Baris Kamar */}
          <div className="space-y-2.5">
            {filteredRooms.map((room) => {
              const coverUrl =
                room.photos?.find((p) => p.is_cover)?.url || room.photos?.[0]?.url || '';
              const isUpdating = updatingStatusId === room.id;

              return (
                <article
                  key={room.id}
                  className="bg-white rounded-2xl border border-[#E2E8F0] px-4 py-3 shadow-[var(--shadow-card)] hover:border-[#BFD4FE] transition-colors grid grid-cols-1 lg:grid-cols-[minmax(200px,1.4fr)_minmax(115px,0.85fr)_minmax(265px,1.75fr)_minmax(120px,0.85fr)_88px] gap-3.5 lg:gap-4 items-start lg:items-center"
                >
                  {/* Kolom 1: Foto & Identitas Kamar */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 shrink-0 rounded-xl bg-[#EEF4FF] border border-[#DCE7FF] overflow-hidden flex items-center justify-center text-[#2563EB]">
                      {coverUrl ? (
                        <img
                          src={coverUrl}
                          alt={`Sampul kamar ${room.code}`}
                          width={48}
                          height={48}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageOff className="w-4 h-4" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-extrabold text-[#0F1E4B] text-sm">{room.code}</span>
                        <span className="text-xs text-[#475569] truncate">· {room.room_type}</span>
                        {room.verification_status !== 'verified' && (
                          <span className="text-[10px] font-bold bg-[#FEF3C7] text-[#92400E] px-1.5 py-0.5 rounded">
                            Draf
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#475569] mt-0.5 truncate">
                        {room.has_ac ? 'Dengan AC' : 'Tanpa AC'} · {room.house}
                      </p>
                    </div>
                  </div>

                  {/* Kolom 2: Harga */}
                  <div className="flex items-baseline justify-between lg:block lg:text-center">
                    <span className="text-xs font-semibold text-[#475569] lg:hidden">Harga</span>
                    <div>
                      <p className="text-sm font-extrabold text-[#1D4ED8] tabular-nums leading-tight">
                        {formatRupiahCompact(room.price_monthly)}
                      </p>
                      <p className="text-[11px] font-medium text-[#475569]">per bulan</p>
                    </div>
                  </div>

                  {/* Kolom 3: 3-Segment Quick Status Toggle */}
                  <div className="flex items-center lg:justify-center gap-2 w-full lg:w-auto">
                    <div
                      role="group"
                      aria-label={`Ubah status kamar ${room.code}`}
                      className="w-full sm:w-auto grid grid-cols-3 lg:inline-flex items-center p-1 rounded-xl border border-[#CBD5E1] bg-white gap-1"
                    >
                      {STATUS_SEGMENTS.map(({ value, label, Icon, activeClass }) => {
                        const active = room.status === value;
                        return (
                          <button
                            key={value}
                            type="button"
                            disabled={isUpdating}
                            aria-pressed={active}
                            onClick={() => handleStatusChange(room, value)}
                            className={`min-h-9 px-1.5 sm:px-2.5 py-1.5 rounded-lg border text-[11px] sm:text-xs inline-flex items-center justify-center gap-1 transition-colors disabled:opacity-60 ${
                              active
                                ? activeClass
                                : 'border-transparent text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F1E4B] font-medium'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                    {isUpdating && (
                      <Loader2
                        className="w-4 h-4 animate-spin text-[#2563EB] shrink-0"
                        aria-label="Menyimpan status"
                      />
                    )}
                  </div>

                  {/* Kolom 4: Diperbarui */}
                  <div className="flex items-center justify-between lg:block lg:text-center text-xs text-[#475569]">
                    <span className="font-semibold lg:hidden">Diperbarui</span>
                    <span>Diperbarui {formatShortDateTime(room.updated_at)}</span>
                  </div>

                  {/* Kolom 5: Aksi Edit, Aktif/Nonaktif, & Hapus */}
                  <div className="flex items-center justify-end lg:justify-center gap-2 pt-2 border-t border-[#F1F5F9] lg:pt-0 lg:border-t-0">
                    <button
                      type="button"
                      onClick={() => {
                        setActionError('');
                        setNotice('');
                        setModalState({ mode: 'edit', room });
                      }}
                      aria-label={`Edit kamar ${room.code}`}
                      title={`Edit kamar ${room.code}`}
                      className="min-w-10 min-h-10 inline-flex items-center justify-center rounded-xl bg-[#EEF4FF] hover:bg-[#DCE7FF] text-[#1D4ED8] transition-colors"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={updatingActiveId === room.id}
                      onClick={() => handleToggleActive(room)}
                      aria-label={
                        room.is_active === false
                          ? `Aktifkan kamar ${room.code}`
                          : `Nonaktifkan kamar ${room.code}`
                      }
                      title={
                        room.is_active === false
                          ? `Aktifkan kembali kamar ${room.code}`
                          : `Nonaktifkan sementara kamar ${room.code}`
                      }
                      className={`min-w-10 min-h-10 inline-flex items-center justify-center rounded-xl border transition-colors disabled:opacity-50 ${
                        room.is_active === false
                          ? 'bg-[#ECFDF3] border-[#BBF7D0] text-[#166534] hover:bg-[#DCFCE7]'
                          : 'bg-white border-[#CBD5E1] text-[#475569] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <Power className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActionError('');
                        setDeleteTarget(room);
                      }}
                      aria-label={`Hapus kamar ${room.code}`}
                      title={`Hapus kamar ${room.code}`}
                      className="min-w-10 min-h-10 inline-flex items-center justify-center rounded-xl bg-white hover:bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Kamar */}
      {modalState && (
        <RoomFormModal
          key={modalState.mode === 'edit' ? `edit-${modalState.room?.id}` : 'create'}
          mode={modalState.mode}
          room={modalState.room}
          facilities={facilities}
          facilitiesLoading={facilitiesLoading}
          facilitiesError={facilitiesError}
          property={propertySettings}
          propertyStatus={propertyStatus}
          priceOptions={priceOptions}
          priceOptionsStatus={priceOptionsStatus}
          onRetryPriceContext={handleRetryPriceContext}
          initialPhotoError={modalState.initialPhotoError || ''}
          onClose={() => setModalState(null)}
          onSaved={handleFormSaved}
          onRoomUpdated={handleRoomPhotosUpdated}
          onRoomNotFound={() => loadRooms({ silent: true })}
          onCreatePhotoError={handleCreatePhotoError}
        />
      )}

      {/* Dialog Konfirmasi Hapus Kamar */}
      <StatusToast
        toast={statusToast}
        undoing={undoingToast}
        onUndo={handleUndoToast}
        onDismiss={() => setStatusToast(null)}
      />

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1E4B]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-room-title"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-[var(--shadow-floating)]">
            <h2 id="delete-room-title" className="text-base font-extrabold text-[#0F1E4B]">
              Hapus Kamar {deleteTarget.code}?
            </h2>
            <p className="mt-1.5 text-sm text-[#475569]">
              Data kamar <strong className="text-[#0F1E4B]">{deleteTarget.code}</strong> (
              {deleteTarget.room_type}) beserta seluruh fotonya akan dihapus secara permanen.
            </p>
            {actionError && (
              <p
                role="alert"
                className="mt-3 p-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
              >
                {actionError}
              </p>
            )}
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="min-h-11 text-sm font-semibold text-[#0F1E4B] hover:bg-[#F8FAFC] border border-[#CBD5E1] px-4 py-2 rounded-xl transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="min-h-11 inline-flex items-center gap-1.5 bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-60 text-white text-sm font-bold px-4 py-2 rounded-xl transition-colors"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>{deleting ? 'Menghapus...' : 'Hapus Kamar'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
