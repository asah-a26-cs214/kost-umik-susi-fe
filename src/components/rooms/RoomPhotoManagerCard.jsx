import { useEffect, useId, useRef, useState } from 'react';
import { deleteRoomPhoto, updateRoomPhoto, uploadRoomPhotos } from '../../api/admin';
import { getAdminErrorMessage } from '../../utils/adminError';
import { ROOM_LIMITS, validatePhotoFiles } from '../../utils/adminValidation';
import { compressImageFiles, formatCompressionSavings } from '../../utils/imageCompress';
import { ImageIcon } from '../ui/Icons';
import { secondaryButtonClass, variantClass } from '../ui/buttonClass';
import RoomNotice from './RoomNotice';

const PHOTO_REMINDER =
  'Foto tidak boleh menampilkan penghuni, barang pribadi, atau dokumen.';

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function RoomPhotoManagerCard({ room, onRoomUpdated, onReloadRoom }) {
  const fileId = useId();
  const fileNameId = useId();
  const fileHintId = useId();
  const fileInputRef = useRef(null);
  const deleteDialogRef = useRef(null);
  const previewUrlsRef = useRef([]);

  const [busyPhotoId, setBusyPhotoId] = useState(null);
  const [listState, setListState] = useState({ kind: 'idle', text: '', reload: false });
  const [deletingPhoto, setDeletingPhoto] = useState(null);
  const [failedImages, setFailedImages] = useState({});

  const [queuedItems, setQueuedItems] = useState([]);
  const [uploadState, setUploadState] = useState({ kind: 'idle', text: '', reload: false });

  useEffect(() => {
    const urlsRef = previewUrlsRef;
    return () => {
      for (const url of urlsRef.current) {
        URL.revokeObjectURL(url);
      }
      urlsRef.current = [];
    };
  }, []);

  const photos = [...(room.photos || [])].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id,
  );
  const remainingSlots = Math.max(0, ROOM_LIMITS.MAX_PHOTOS_PER_UPLOAD - photos.length);
  const full = remainingSlots === 0;
  const listWorking = busyPhotoId !== null;
  const uploadWorking = uploadState.kind === 'working';

  function clearQueued() {
    for (const item of queuedItems) {
      URL.revokeObjectURL(item.previewUrl);
    }
    previewUrlsRef.current = [];
    setQueuedItems([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function handleFileSelect(event) {
    const picked = Array.from(event.target.files || []);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (picked.length === 0) return;

    setUploadState({ kind: 'idle', text: '', reload: false });
    const check = validatePhotoFiles(picked);
    if (!check.valid) {
      setUploadState({ kind: 'failed', text: check.error, reload: false });
      return;
    }

    setUploadState({ kind: 'working', text: 'Memperkecil foto…', reload: false });
    try {
      const compressed = await compressImageFiles(picked, {
        maxBytes: ROOM_LIMITS.MAX_PHOTO_SIZE_BYTES,
      });
      const finalCheck = validatePhotoFiles(compressed.map((entry) => entry.file));
      if (!finalCheck.valid) {
        setUploadState({ kind: 'failed', text: finalCheck.error, reload: false });
        return;
      }

      clearQueued();
      const nextItems = compressed.map((entry, idx) => {
        const previewUrl = URL.createObjectURL(entry.file);
        previewUrlsRef.current.push(previewUrl);
        return {
          id: `${Date.now()}-${idx}`,
          file: entry.file,
          originalSize: entry.originalSize,
          compressedSize: entry.compressedSize,
          compressed: entry.compressed,
          previewUrl,
        };
      });
      setQueuedItems(nextItems);
      setUploadState({ kind: 'idle', text: '', reload: false });
    } catch {
      setUploadState({
        kind: 'failed',
        text: 'Foto gagal diproses di browser. Coba pilih file gambar lain.',
        reload: false,
      });
    }
  }

  async function handleUploadSubmit(event) {
    event.preventDefault();
    if (uploadWorking || full) return;
    if (queuedItems.length === 0) {
      setUploadState({ kind: 'failed', text: 'Pilih minimal satu foto untuk diunggah.', reload: false });
      return;
    }

    setUploadState({ kind: 'working', text: 'Mengunggah foto…', reload: false });
    try {
      await uploadRoomPhotos(
        room.id,
        queuedItems.map((item) => item.file),
      );
      clearQueued();
      setUploadState({ kind: 'saved', text: 'Foto tersimpan.', reload: false });
      await onReloadRoom?.();
    } catch (err) {
      if (err?.status === 401) return;
      setUploadState({
        kind: 'failed',
        text: getAdminErrorMessage(
          err,
          'Unggahan tidak sampai ke server. Periksa sambungan, lalu muat ulang daftar foto sebelum mencoba lagi.',
        ),
        reload: err?.status === 503 || err?.status === 0,
      });
    }
  }

  async function handleMove(index, direction) {
    if (listWorking || uploadWorking) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= photos.length) return;

    const current = photos[index];
    const neighbor = photos[targetIndex];
    const currentOrder = Number.isInteger(current.sort_order) ? current.sort_order : index;
    const neighborOrder = Number.isInteger(neighbor.sort_order) ? neighbor.sort_order : targetIndex;
    const nextCurrentOrder = currentOrder === neighborOrder ? targetIndex : neighborOrder;
    const nextNeighborOrder = currentOrder === neighborOrder ? index : currentOrder;

    setBusyPhotoId(current.id);
    setListState({ kind: 'idle', text: '', reload: false });
    try {
      await updateRoomPhoto(room.id, neighbor.id, {
        sort_order: Math.max(0, Math.min(999, nextNeighborOrder)),
      });
      const updated = await updateRoomPhoto(room.id, current.id, {
        sort_order: Math.max(0, Math.min(999, nextCurrentOrder)),
      });
      setListState({ kind: 'saved', text: 'Urutan foto tersimpan.', reload: false });
      await onRoomUpdated?.(updated);
    } catch (err) {
      if (err?.status === 401) return;
      setListState({
        kind: 'failed',
        text: getAdminErrorMessage(err, 'Gagal mengubah urutan foto.'),
        reload: err?.status === 404 || err?.status === 422,
      });
    } finally {
      setBusyPhotoId(null);
    }
  }

  async function handleSetCover(photoId) {
    if (listWorking || uploadWorking) return;
    setBusyPhotoId(photoId);
    setListState({ kind: 'idle', text: '', reload: false });
    try {
      const updated = await updateRoomPhoto(room.id, photoId, { is_cover: true });
      setListState({ kind: 'saved', text: 'Foto sampul diperbarui.', reload: false });
      await onRoomUpdated?.(updated);
    } catch (err) {
      if (err?.status === 401) return;
      setListState({
        kind: 'failed',
        text: getAdminErrorMessage(err, 'Gagal menjadikan foto sampul.'),
        reload: err?.status === 404,
      });
    } finally {
      setBusyPhotoId(null);
    }
  }

  function openDeleteDialog(photo, index) {
    setDeletingPhoto({ photo, index });
    deleteDialogRef.current?.showModal();
  }

  async function confirmDeletePhoto() {
    deleteDialogRef.current?.close();
    if (!deletingPhoto || listWorking) return;
    const { photo } = deletingPhoto;
    setDeletingPhoto(null);
    setBusyPhotoId(photo.id);
    setListState({ kind: 'idle', text: '', reload: false });
    try {
      const updated = await deleteRoomPhoto(room.id, photo.id);
      setListState({ kind: 'saved', text: 'Foto dihapus.', reload: false });
      await onRoomUpdated?.(updated);
    } catch (err) {
      if (err?.status === 401) return;
      setListState({
        kind: 'failed',
        text: getAdminErrorMessage(err, 'Gagal menghapus foto.'),
        reload: err?.status === 404,
      });
    } finally {
      setBusyPhotoId(null);
    }
  }

  const outlineBtn = `min-h-11 rounded-xl text-[14px] font-semibold transition-colors ${variantClass('outline')}`;

  return (
    <div className="space-y-4">
      <p data-testid="photo-count" className="text-sm font-medium text-ink">
        {photos.length} dari {ROOM_LIMITS.MAX_PHOTOS_PER_UPLOAD} foto
      </p>
      <p className="text-sm text-ink-2">
        Foto sampul dipakai pada kartu katalog dan gambar pratinjau tautan.
      </p>

      {listState.kind === 'saved' && <RoomNotice tone="success">{listState.text}</RoomNotice>}
      {listState.kind === 'failed' && (
        <div className="space-y-2">
          <RoomNotice tone="error">{listState.text}</RoomNotice>
          {listState.reload && (
            <button
              type="button"
              onClick={() => {
                setListState({ kind: 'idle', text: '', reload: false });
                onReloadRoom?.();
              }}
              className={`${secondaryButtonClass} w-full`}
            >
              Muat ulang daftar foto
            </button>
          )}
        </div>
      )}

      {photos.length > 0 && (
        <ol aria-label="Daftar foto" aria-busy={listWorking} className="space-y-3">
          {photos.map((photo, index) => {
            const number = index + 1;
            const imgBroken = Boolean(failedImages[photo.id]);
            const isCover = Boolean(photo.is_cover) || (index === 0 && !photos.some((p) => p.is_cover));
            return (
              <li
                key={photo.id}
                data-testid="photo"
                data-photo-id={photo.id}
                className="space-y-3 rounded-2xl border border-card-line bg-surface p-3.5"
              >
                <div className="flex items-start gap-3">
                  <div className="h-18 w-24 shrink-0 overflow-hidden rounded-xl bg-page">
                    {!imgBroken ? (
                      <img
                        src={photo.url}
                        alt={`Foto kamar ${room.code} nomor ${number}`}
                        width={96}
                        height={72}
                        loading="lazy"
                        onError={() => setFailedImages((prev) => ({ ...prev, [photo.id]: true }))}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-ink-3">
                        <ImageIcon className="h-5 w-5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1 text-sm">
                    <p className="font-semibold text-ink">
                      Foto {number}
                      {isCover ? ' (sampul)' : ''}
                    </p>
                    {!isCover && (
                      <button
                        type="button"
                        disabled={listWorking || uploadWorking}
                        onClick={() => handleSetCover(photo.id)}
                        className="inline-flex min-h-9 items-center text-[13px] font-semibold text-primary underline-offset-4 hover:text-primary-strong hover:underline disabled:text-ink-3"
                      >
                        Jadikan sampul
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    aria-label={`Naikkan foto ${number}`}
                    disabled={listWorking || uploadWorking || index === 0}
                    onClick={() => handleMove(index, -1)}
                    className={outlineBtn}
                  >
                    Naik
                  </button>
                  <button
                    type="button"
                    aria-label={`Turunkan foto ${number}`}
                    disabled={listWorking || uploadWorking || index === photos.length - 1}
                    onClick={() => handleMove(index, 1)}
                    className={outlineBtn}
                  >
                    Turun
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus foto ${number}`}
                    disabled={listWorking || uploadWorking}
                    onClick={() => openDeleteDialog(photo, index)}
                    className="min-h-11 rounded-xl border border-error-ink bg-surface text-[14px] font-semibold text-error-ink transition-colors hover:bg-error-bg disabled:opacity-40"
                  >
                    Hapus
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {/* Area unggah foto di atas latar page dengan pemilih berbingkai putus-putus */}
      <form
        onSubmit={handleUploadSubmit}
        aria-label="Unggah foto"
        className="space-y-3 rounded-xl border border-card-line bg-page p-3"
      >
        <h3 className="text-base font-semibold text-ink">Tambah foto</h3>
        <p role="note" className="text-sm text-ink-2">
          {PHOTO_REMINDER}
        </p>
        {full && (
          <p className="text-sm font-semibold text-ink">
            Batas {ROOM_LIMITS.MAX_PHOTOS_PER_UPLOAD} foto sudah tercapai. Hapus satu foto untuk
            menambah yang baru.
          </p>
        )}

        <fieldset disabled={full || uploadWorking} className="group space-y-3">
          <div className="space-y-1.5">
            <label
              htmlFor={fileId}
              data-testid="photo-picker"
              className="relative flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-[1.5px] border-dashed border-primary bg-surface px-4 text-base font-semibold text-primary hover:bg-primary-soft hover:text-primary-strong has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink group-disabled:cursor-not-allowed group-disabled:border-ink-3 group-disabled:bg-surface group-disabled:text-ink-3"
            >
              Pilih foto
              <input
                ref={fileInputRef}
                id={fileId}
                name="photos"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                aria-describedby={`${fileNameId} ${fileHintId}`}
                onChange={handleFileSelect}
                className="sr-only"
              />
            </label>

            <p id={fileNameId} data-testid="photo-file-name" aria-live="polite" className="text-sm break-words text-ink">
              {queuedItems.length === 0
                ? 'Belum ada foto dipilih.'
                : queuedItems.length === 1
                  ? `Foto dipilih: ${queuedItems[0].file.name}`
                  : `${queuedItems.length} foto siap diunggah.`}
            </p>
            <p id={fileHintId} className="text-[13px] text-ink-3">
              JPEG, PNG, atau WebP (maks. 5 MB/file). Foto diperkecil otomatis sebelum diunggah.
            </p>
          </div>

          {queuedItems.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {queuedItems.map((item, idx) => {
                const { savedPercent } = formatCompressionSavings(
                  item.originalSize,
                  item.compressedSize,
                );
                return (
                  <div
                    key={item.id}
                    className="overflow-hidden rounded-xl border border-card-line bg-surface"
                  >
                    <img
                      src={item.previewUrl}
                      alt={`Pratinjau foto ${idx + 1}: ${item.file.name}`}
                      className="aspect-[16/10] w-full object-cover"
                    />
                    <div className="p-2">
                      <p className="truncate text-xs font-medium text-ink">{item.file.name}</p>
                      <p className="text-[11px] text-ink-2">
                        {item.compressed && savedPercent > 0
                          ? `${formatFileSize(item.compressedSize)} (-${savedPercent}%)`
                          : formatFileSize(item.compressedSize ?? item.file.size)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <button type="submit" className={`${secondaryButtonClass} w-full`}>
            {uploadWorking ? uploadState.text : 'Unggah foto'}
          </button>
        </fieldset>

        {uploadState.kind === 'working' && (
          <p role="status" className="text-sm text-ink-2">
            {uploadState.text}
          </p>
        )}
        {uploadState.kind === 'saved' && <RoomNotice tone="success">{uploadState.text}</RoomNotice>}
        {uploadState.kind === 'failed' && (
          <div className="space-y-2">
            <RoomNotice tone="error">{uploadState.text}</RoomNotice>
            {uploadState.reload && (
              <button
                type="button"
                onClick={() => {
                  setUploadState({ kind: 'idle', text: '', reload: false });
                  onReloadRoom?.();
                }}
                className={`${secondaryButtonClass} w-full`}
              >
                Muat ulang daftar foto
              </button>
            )}
          </div>
        )}
      </form>

      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-photo-title"
        onClose={() => setDeletingPhoto(null)}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-surface p-5 text-ink backdrop:bg-black/40"
      >
        <h3 id="delete-photo-title" className="text-base font-semibold">
          Hapus foto {deletingPhoto ? deletingPhoto.index + 1 : ''}?
        </h3>
        <p className="mt-2 text-sm text-ink-2">
          Foto ini dihapus dari kamar dan tidak tampil lagi di katalog.
          {deletingPhoto?.index === 0 ? ' Foto berikutnya menjadi sampul.' : ''}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => deleteDialogRef.current?.close()}
            className={outlineBtn}
          >
            Batal
          </button>
          <button
            type="button"
            onClick={confirmDeletePhoto}
            className="min-h-11 rounded-xl bg-error-ink px-3 text-[14px] font-semibold text-surface"
          >
            Ya, hapus
          </button>
        </div>
      </dialog>
    </div>
  );
}
