import { useCallback, useEffect, useState } from 'react';
import {
  createAdminFaq,
  getAdminFaqs,
  updateAdminFaq,
  updateAdminFaqStatus,
} from '../api/admin';
import { getAdminErrorMessage } from '../utils/adminError';
import { FAQ_TOPICS, FAQ_TOPIC_LABELS, validateFaqForm } from '../utils/faq';
import { CheckIcon, InfoIcon, LoadingIcon, PencilIcon, PlusIcon } from '../components/ui/Icons';
import {
  buttonClass,
  errorBoxClass,
  fieldErrorClass,
  fieldHintClass,
  fieldLabelClass,
  pageTitleClass,
  sectionTitleClass,
  successBoxClass,
  textAreaClass,
  textFieldClass,
} from '../components/ui/buttonClass';

const EMPTY_FORM = {
  topic: 'pembayaran',
  question: '',
  answer: '',
  source_note: '',
};

export default function AdminFaqPage() {
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);
  const [formValues, setFormValues] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const refreshFaqsSilent = useCallback(async () => {
    try {
      const data = await getAdminFaqs();
      setFaqs(data);
    } catch (err) {
      if (err?.status === 401) return;
      setSubmitError(getAdminErrorMessage(err, 'Gagal memuat ulang daftar FAQ.'));
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function initFaqs() {
      try {
        const data = await getAdminFaqs();
        if (active) {
          setFaqs(data);
          setLoadError('');
        }
      } catch (err) {
        if (active && err?.status !== 401) {
          setLoadError(getAdminErrorMessage(err, 'Gagal memuat daftar FAQ.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    initFaqs();
    return () => {
      active = false;
    };
  }, [reloadToken]);

  function handleRetryLoad() {
    setLoading(true);
    setLoadError('');
    setReloadToken((n) => n + 1);
  }

  const isEditing = editingId !== null;

  function handleChange(field, value) {
    setFormValues((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function startEdit(entry) {
    setEditingId(entry.id);
    setFormValues({
      topic: entry.topic || 'lainnya',
      question: entry.question || '',
      answer: entry.answer || '',
      source_note: entry.source_note || '',
    });
    setFieldErrors({});
    setSubmitError('');
    setNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEdit() {
    setEditingId(null);
    setFormValues(EMPTY_FORM);
    setFieldErrors({});
    setSubmitError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (saving) return;
    setSubmitError('');
    setNotice('');

    const checked = validateFaqForm(formValues);
    if (!checked.valid) {
      setFieldErrors(checked.errors);
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      if (isEditing) {
        await updateAdminFaq(editingId, checked.payload);
        setNotice('Perubahan FAQ disimpan.');
        setEditingId(null);
      } else {
        await createAdminFaq(checked.payload);
        setNotice('FAQ baru ditambahkan sebagai draf. Tandai Terverifikasi agar tampil di halaman publik.');
      }
      setFormValues(EMPTY_FORM);
      await refreshFaqsSilent();
    } catch (err) {
      if (err?.status === 401) return;
      setSubmitError(getAdminErrorMessage(err, 'Gagal menyimpan entri FAQ.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleVerify(entry) {
    if (busyId !== null) return;
    setSubmitError('');
    setNotice('');
    setBusyId(entry.id);
    const nextStatus = entry.status === 'verified' ? 'draft' : 'verified';
    try {
      await updateAdminFaqStatus(entry.id, { status: nextStatus });
      setNotice(
        nextStatus === 'verified'
          ? 'Entri FAQ ditandai terverifikasi dan tampil di halaman publik.'
          : 'Entri FAQ dikembalikan ke draf.',
      );
      await refreshFaqsSilent();
    } catch (err) {
      if (err?.status === 401) return;
      setSubmitError(getAdminErrorMessage(err, 'Gagal mengubah status verifikasi FAQ.'));
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleActive(entry) {
    if (busyId !== null) return;
    setSubmitError('');
    setNotice('');
    setBusyId(entry.id);
    const nextActive = !entry.active;
    try {
      await updateAdminFaqStatus(entry.id, { active: nextActive });
      setNotice(nextActive ? 'Entri FAQ diaktifkan kembali.' : 'Entri FAQ dinonaktifkan.');
      await refreshFaqsSilent();
    } catch (err) {
      if (err?.status === 401) return;
      setSubmitError(getAdminErrorMessage(err, 'Gagal mengubah status aktif FAQ.'));
    } finally {
      setBusyId(null);
    }
  }

  const activeFaqs = faqs.filter((item) => item.active !== false);
  const inactiveFaqs = faqs.filter((item) => item.active === false);
  const verifiedCount = activeFaqs.filter((item) => item.status === 'verified').length;

  return (
    <main className="mx-auto max-w-[960px] space-y-6 px-5 pt-6 sm:px-6 lg:px-8 lg:pt-8">
      <div className="space-y-1">
        <h1 className={pageTitleClass}>Biaya &amp; aturan (FAQ)</h1>
        <p className="text-[14px] leading-5 text-ink-2">
          Hanya entri berstatus <strong>Terverifikasi</strong> dan aktif yang tampil di halaman publik{' '}
          <code className="rounded bg-primary-soft px-1.5 py-0.5 text-xs text-primary-strong">
            /biaya-dan-aturan
          </code>
          . Saat ini {verifiedCount} dari {activeFaqs.length} entri aktif sudah terverifikasi.
        </p>
      </div>

      {notice && (
        <p role="status" className={successBoxClass}>
          {notice}
        </p>
      )}
      {submitError && (
        <p role="alert" className={errorBoxClass}>
          {submitError}
        </p>
      )}

      {/* Form Tambah / Ubah FAQ */}
      <section
        aria-labelledby="faq-form-title"
        className="space-y-4 rounded-[20px] border border-card-line bg-surface p-5 shadow-card lg:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="faq-form-title" className={sectionTitleClass}>
            {isEditing ? 'Ubah entri FAQ' : 'Tambah FAQ baru'}
          </h2>
          {isEditing && (
            <button
              type="button"
              onClick={cancelEdit}
              className={buttonClass({ variant: 'soft', size: 'md' })}
            >
              Batal ubah
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="faq-topic" className={fieldLabelClass}>
              Topik
            </label>
            <select
              id="faq-topic"
              value={formValues.topic}
              onChange={(e) => handleChange('topic', e.target.value)}
              disabled={saving}
              className={textFieldClass}
            >
              {FAQ_TOPICS.map((topic) => (
                <option key={topic} value={topic}>
                  {FAQ_TOPIC_LABELS[topic]}
                </option>
              ))}
            </select>
            {fieldErrors.topic && (
              <p role="alert" className={fieldErrorClass}>
                {fieldErrors.topic}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="faq-question" className={fieldLabelClass}>
              Pertanyaan
            </label>
            <input
              id="faq-question"
              type="text"
              maxLength={200}
              value={formValues.question}
              onChange={(e) => handleChange('question', e.target.value)}
              disabled={saving}
              placeholder="Contoh: Apakah listrik sudah termasuk harga kamar?"
              className={textFieldClass}
            />
            <span className={fieldHintClass}>{formValues.question.length} / 200 karakter</span>
            {fieldErrors.question && (
              <p role="alert" className={fieldErrorClass}>
                {fieldErrors.question}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="faq-answer" className={fieldLabelClass}>
              Jawaban
            </label>
            <textarea
              id="faq-answer"
              rows={3}
              maxLength={600}
              value={formValues.answer}
              onChange={(e) => handleChange('answer', e.target.value)}
              disabled={saving}
              placeholder="Tulis jawaban yang jelas tanpa nomor rekening atau data pribadi."
              className={textAreaClass}
            />
            <span className={fieldHintClass}>{formValues.answer.length} / 600 karakter</span>
            {fieldErrors.answer && (
              <p role="alert" className={fieldErrorClass}>
                {fieldErrors.answer}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="faq-source" className={fieldLabelClass}>
              Catatan sumber internal (opsional)
            </label>
            <input
              id="faq-source"
              type="text"
              maxLength={200}
              value={formValues.source_note}
              onChange={(e) => handleChange('source_note', e.target.value)}
              disabled={saving}
              placeholder="Contoh: Konfirmasi pengelola Desember 2026"
              className={textFieldClass}
            />
            <span className={fieldHintClass}>Tidak ditampilkan ke calon penghuni.</span>
            {fieldErrors.source_note && (
              <p role="alert" className={fieldErrorClass}>
                {fieldErrors.source_note}
              </p>
            )}
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 pt-1">
            <button
              type="submit"
              disabled={saving}
              className={buttonClass({ variant: 'primary', size: 'lg' })}
            >
              {isEditing ? (
                <span>{saving ? 'Menyimpan…' : 'Simpan perubahan FAQ'}</span>
              ) : (
                <>
                  <PlusIcon className="h-4 w-4 shrink-0" />
                  <span>{saving ? 'Menyimpan…' : 'Tambah FAQ'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Daftar FAQ Aktif */}
      <section aria-labelledby="faq-list-title" className="space-y-3">
        <h2 id="faq-list-title" className={sectionTitleClass}>
          Daftar FAQ aktif ({activeFaqs.length})
        </h2>

        {loading ? (
          <p role="status" className="flex items-center gap-2 py-6 text-sm text-ink-2">
            <LoadingIcon className="h-5 w-5 text-primary" />
            <span>Memuat daftar FAQ…</span>
          </p>
        ) : loadError ? (
          <div role="alert" className="space-y-3 rounded-[20px] border border-card-line bg-surface p-6 text-center shadow-card">
            <InfoIcon className="mx-auto h-8 w-8 text-error-ink" />
            <p className="text-sm font-semibold text-ink">{loadError}</p>
            <button
              type="button"
              onClick={handleRetryLoad}
              className={buttonClass({ variant: 'outline', size: 'md' })}
            >
              Muat ulang
            </button>
          </div>
        ) : activeFaqs.length === 0 ? (
          <p className="rounded-[20px] border border-card-line bg-surface p-5 text-sm text-ink-2 shadow-card">
            Belum ada entri FAQ aktif. Tambahkan entri baru lewat formulir di atas.
          </p>
        ) : (
          <ul className="space-y-3">
            {activeFaqs.map((entry) => {
              const isVerified = entry.status === 'verified';
              const isBusy = busyId === entry.id;
              return (
                <li
                  key={entry.id}
                  className={`space-y-3 rounded-2xl border bg-surface p-5 shadow-card ${
                    isVerified ? 'border-card-line' : 'border-dashed border-unconfirmed-line'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[12px] font-medium text-primary-strong">
                      {FAQ_TOPIC_LABELS[entry.topic] || entry.topic}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-medium ${
                        isVerified
                          ? 'bg-available-bg text-available-ink'
                          : 'border border-dashed border-unconfirmed-line bg-unconfirmed-bg text-unconfirmed-ink'
                      }`}
                    >
                      {isVerified ? <CheckIcon className="h-3.5 w-3.5" /> : <InfoIcon className="h-3.5 w-3.5" />}
                      <span>{isVerified ? 'Terverifikasi' : 'Draf · Belum tampil publik'}</span>
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-[16px] leading-[22px] font-semibold text-ink">
                      {entry.question}
                    </h3>
                    <p className="max-w-[70ch] text-[14px] leading-6 whitespace-pre-line text-ink-2">
                      {entry.answer}
                    </p>
                    {entry.source_note && (
                      <p className="text-[12px] leading-4 text-ink-3">
                        Catatan: {entry.source_note}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => startEdit(entry)}
                      disabled={isBusy}
                      className={buttonClass({ variant: 'soft', size: 'md' })}
                    >
                      <PencilIcon className="h-4 w-4 shrink-0" />
                      <span>Ubah</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleVerify(entry)}
                      disabled={isBusy}
                      className={buttonClass({ variant: 'outline', size: 'md' })}
                    >
                      <span>{isVerified ? 'Jadikan draf' : 'Tandai terverifikasi'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(entry)}
                      disabled={isBusy}
                      className="inline-flex min-h-11 items-center justify-center rounded-xl border border-error-ink/50 bg-surface px-4 text-[14px] font-semibold text-error-ink transition-colors hover:bg-error-bg disabled:opacity-50"
                    >
                      Nonaktifkan
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Entri FAQ Nonaktif (disimpan tanpa dihapus) */}
      {inactiveFaqs.length > 0 && (
        <details className="rounded-[20px] border border-card-line bg-inactive-bg p-4">
          <summary className="flex min-h-11 cursor-pointer items-center justify-between text-[14px] font-semibold text-ink">
            <span>Tampilkan FAQ nonaktif ({inactiveFaqs.length})</span>
          </summary>
          <ul className="mt-3 space-y-3">
            {inactiveFaqs.map((entry) => (
              <li
                key={entry.id}
                className="space-y-2 rounded-2xl border border-card-line bg-surface p-4"
              >
                <p className="text-[12px] font-medium text-ink-3">
                  {FAQ_TOPIC_LABELS[entry.topic] || entry.topic}
                </p>
                <p className="text-[15px] font-semibold text-ink">{entry.question}</p>
                <p className="text-[13px] text-ink-2">{entry.answer}</p>
                <button
                  type="button"
                  onClick={() => handleToggleActive(entry)}
                  disabled={busyId === entry.id}
                  className={buttonClass({ variant: 'outline', size: 'md' })}
                >
                  Aktifkan kembali
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </main>
  );
}
