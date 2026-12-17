import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ADMIN_GUIDE_PRIVACY_NOTE, ADMIN_GUIDE_SECTIONS } from '../data/adminGuideSections';
import { filterAdminGuideSections } from '../utils/adminGuide';
import { buttonClass, pageTitleClass, textFieldClass } from '../components/ui/buttonClass';
import {
  ArrowRightIcon,
  BookIcon,
  CloseIcon,
  SearchIcon,
  ShieldIcon,
} from '../components/ui/Icons';

export default function AdminGuidePage() {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const prev = document.title;
    document.title = 'Panduan Pengelola | Kost Umik Susi';
    return () => {
      document.title = prev;
    };
  }, []);

  const visibleSections = useMemo(
    () => filterAdminGuideSections(ADMIN_GUIDE_SECTIONS, query),
    [query],
  );

  return (
    <main
      id="isi-utama"
      className="mx-auto w-full max-w-[1160px] space-y-5 px-4 pt-5 pb-6 lg:px-8 lg:pt-8"
    >
      {/* Header Halaman */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[12px] leading-4 font-semibold text-primary-strong">
            <BookIcon className="h-4 w-4 shrink-0" />
            <span>Panel pengelola · kostumiksusi.live</span>
          </div>
          <h1 className={pageTitleClass}>Panduan pengelola</h1>
          <p className="max-w-[70ch] text-[14px] leading-6 text-ink-2">
            Petunjuk ringkas untuk memperbarui kamar, foto, status, biaya &amp; aturan, promosi, serta
            membaca indikator langsung dari HP maupun laptop.
          </p>
        </div>

        <Link to="/admin/kamar" className={buttonClass({ variant: 'outline', size: 'md' })}>
          <span>Buka halaman Kamar</span>
          <ArrowRightIcon className="h-4 w-4 shrink-0" />
        </Link>
      </header>

      {/* Peringatan Privasi Penting */}
      <section
        aria-label="Aturan privasi penting"
        className="flex items-start gap-3 rounded-2xl border border-unconfirmed-line/40 bg-unconfirmed-bg p-4 text-unconfirmed-ink"
      >
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-unconfirmed-ink"
        >
          <ShieldIcon className="h-4 w-4" />
        </span>
        <div className="min-w-0 space-y-0.5">
          <p className="text-[14px] leading-5 font-semibold">Aturan privasi penting</p>
          <p className="text-[13px] leading-5">{ADMIN_GUIDE_PRIVACY_NOTE}</p>
        </div>
      </section>

      {/* Pencarian Topik Panduan */}
      <section
        aria-label="Cari di panduan"
        className="rounded-2xl border border-card-line bg-surface p-4 shadow-card"
      >
        <label htmlFor="admin-guide-search" className="block text-[13px] leading-[18px] font-medium text-ink">
          Cari topik atau langkah di panduan
        </label>
        <div className="relative mt-2 flex items-center">
          <SearchIcon className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-3" />
          <input
            id="admin-guide-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Contoh: foto, tersedia mulai, poster, CSV, nonaktifkan, simulasi"
            className={`${textFieldClass} pl-10 pr-11`}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Bersihkan pencarian panduan"
              className="absolute right-1 inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink-2 hover:bg-card-line/60 hover:text-ink"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          )}
        </div>
        <p className="mt-2 text-[12px] leading-4 text-ink-3">
          Menampilkan <strong className="font-semibold text-ink">{visibleSections.length}</strong> dari{' '}
          {ADMIN_GUIDE_SECTIONS.length} bagian panduan.
        </p>
      </section>

      {visibleSections.length === 0 ? (
        <section className="rounded-2xl border border-card-line bg-surface p-6 text-center shadow-card">
          <p className="text-[15px] leading-6 font-semibold text-ink">
            Tidak ada bagian panduan yang cocok dengan &ldquo;{query.trim()}&rdquo;.
          </p>
          <p className="mt-1 text-[13px] leading-5 text-ink-2">
            Coba kata kunci lain seperti <strong>foto</strong>, <strong>status</strong>,{' '}
            <strong>FAQ</strong>, atau <strong>indikator</strong>.
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className={`mt-4 ${buttonClass({ variant: 'outline', size: 'md' })}`}
          >
            Tampilkan semua panduan
          </button>
        </section>
      ) : (
        <div className="space-y-5 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
          {/* Daftar Isi Responsif */}
          <nav aria-label="Daftar isi panduan pengelola" className="lg:sticky lg:top-6">
            {/* HP & Tablet (< 1024 px): chip membungkus */}
            <ul className="flex flex-wrap gap-2 lg:hidden">
              {visibleSections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#panduan-${section.id}`}
                    className="inline-flex min-h-11 items-center rounded-xl bg-primary-soft px-3 text-[13px] leading-[18px] font-medium text-primary-strong hover:underline"
                  >
                    {section.number}. {section.shortLabel}
                  </a>
                </li>
              ))}
            </ul>

            {/* Desktop (>= 1024 px): kartu daftar isi */}
            <div className="hidden rounded-2xl border border-card-line bg-surface p-4 shadow-card lg:block">
              <p className="mb-2 px-2.5 text-[12px] leading-4 font-semibold text-ink-3">
                Daftar isi ({visibleSections.length})
              </p>
              <ol className="space-y-1">
                {visibleSections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#panduan-${section.id}`}
                      className="flex min-h-10 items-center gap-2 rounded-xl px-2.5 py-1.5 text-[13px] leading-5 font-medium text-ink-2 transition-colors hover:bg-primary-soft hover:text-primary-strong"
                    >
                      <span className="w-5 shrink-0 font-semibold text-ink-3 tabular-nums">
                        {section.number}.
                      </span>
                      <span className="truncate">{section.shortLabel}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>

          {/* Konten Bagian Panduan */}
          <div className="space-y-5">
            {visibleSections.map((section) => (
              <section
                key={section.id}
                id={`panduan-${section.id}`}
                aria-labelledby={`heading-panduan-${section.id}`}
                className="scroll-mt-6 space-y-4 rounded-2xl border border-card-line bg-surface p-5 shadow-card"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <span className="inline-flex items-center rounded-full bg-primary-soft px-2.5 py-0.5 text-[12px] leading-4 font-semibold text-primary-strong">
                      Bagian {section.number}
                    </span>
                    <h2
                      id={`heading-panduan-${section.id}`}
                      className="text-[18px] leading-[26px] font-semibold text-ink"
                    >
                      {section.title}
                    </h2>
                    <p className="max-w-[70ch] text-[13px] leading-5 text-ink-2">{section.summary}</p>
                  </div>

                  {section.quickLink && (
                    <Link
                      to={section.quickLink.to}
                      className={buttonClass({ variant: 'soft', size: 'md' })}
                    >
                      <span>{section.quickLink.label}</span>
                      <ArrowRightIcon className="h-4 w-4 shrink-0" />
                    </Link>
                  )}
                </div>

                {section.note && (
                  <p className="rounded-xl border border-unconfirmed-line/40 bg-unconfirmed-bg px-3.5 py-2.5 text-[13px] leading-5 font-medium text-unconfirmed-ink">
                    {section.note}
                  </p>
                )}

                <div className="space-y-4 border-t border-card-line pt-4">
                  {section.blocks.map((block) => (
                    <div key={block.heading} className="space-y-2">
                      <h3 className="text-[15px] leading-[22px] font-semibold text-ink">
                        {block.heading}
                      </h3>

                      {block.paragraphs?.map((text) => (
                        <p key={text} className="max-w-[70ch] text-[14px] leading-6 text-ink-2">
                          {text}
                        </p>
                      ))}

                      {block.steps && (
                        <ol className="list-decimal space-y-1.5 pl-5 text-[14px] leading-6 text-ink-2">
                          {block.steps.map((step) => (
                            <li key={step} className="max-w-[70ch]">
                              {step}
                            </li>
                          ))}
                        </ol>
                      )}

                      {block.bullets && (
                        <ul className="list-disc space-y-1.5 pl-5 text-[14px] leading-6 text-ink-2">
                          {block.bullets.map((bullet) => (
                            <li key={bullet} className="max-w-[70ch]">
                              {bullet}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
