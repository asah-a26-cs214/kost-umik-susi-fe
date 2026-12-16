import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getAdminOwnerSummary } from '../api/admin';
import { getAdminErrorMessage } from '../utils/adminError';
import {
  OWNER_SUMMARY_INVALID_MONTH_MESSAGE,
  OWNER_SUMMARY_MAINTENANCE_NOTE,
  OWNER_SUMMARY_MOVES_NOTE,
  OWNER_SUMMARY_NO_CHAT_TEXT,
  OWNER_SUMMARY_NO_ROOMS_TEXT,
  OWNER_SUMMARY_NO_TRAFFIC_TEXT,
  OWNER_SUMMARY_NO_VACANT_TEXT,
  OWNER_SUMMARY_PRINT_LABEL,
  OWNER_SUMMARY_TITLE,
  OWNER_SUMMARY_TRAFFIC_NOTE,
  formatWibCalendarDate,
  ownerActionText,
  summaryMonthHref,
  trialNoteText,
} from '../utils/ownerSummary';
import { getOwnerSummaryDemoData } from '../utils/panelDemo';
import DemoBanner from '../components/panel/DemoBanner';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ChevronRightIcon,
  ClockIcon,
  InfoIcon,
  LoadingIcon,
  PrinterIcon,
  RotateIcon,
} from '../components/ui/Icons';
import { buttonClass } from '../components/ui/buttonClass';

const SECTION_CLASS =
  'space-y-3 rounded-2xl border border-card-line bg-surface p-4 shadow-card print:break-inside-avoid print:space-y-1 print:rounded-lg print:px-3 print:py-2 print:shadow-none';
const HEADING_CLASS = 'text-[17px] leading-6 font-semibold text-ink print:text-base print:leading-5';
const NUMBER_CLASS = 'text-4xl leading-none font-bold text-ink tabular-nums print:text-2xl';
const WIDE_SECTION_CLASS = `${SECTION_CLASS} print:col-span-2 print:grid print:grid-cols-[1fr_auto] print:items-center print:gap-1 print:space-y-0`;

function BigNumber({ value, label, inlinePrint = false }) {
  return (
    <div className={inlinePrint ? 'space-y-1 print:flex print:items-baseline print:gap-2 print:space-y-0' : 'space-y-1'}>
      <p className={NUMBER_CLASS}>{value}</p>
      <p className="text-sm text-ink-2 print:text-xs">{label}</p>
    </div>
  );
}

function ActionList({ actions, isCurrent }) {
  return (
    <ol className="space-y-3 print:list-decimal print:space-y-1 print:pl-5 print:marker:font-semibold">
      {actions.map((action, index) => (
        <li
          key={action.kind}
          className="flex items-start gap-3 border-t border-card-line pt-3 print:list-item print:border-0 print:pt-0"
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] bg-primary-soft font-semibold text-primary-strong print:hidden"
          >
            {index + 1}
          </span>
          <span className="pt-1 print:pt-0">{ownerActionText(action, isCurrent)}</span>
        </li>
      ))}
    </ol>
  );
}

export default function AdminSummaryPage() {
  const [searchParams] = useSearchParams();
  const requestedMonth = searchParams.get('bulan') || '';
  const isDemo = searchParams.get('demo') === '1';

  const [state, setState] = useState({
    key: null,
    error: '',
    summary: null,
  });
  const [reloadToken, setReloadToken] = useState(0);
  const requestKey = `${requestedMonth}#${reloadToken}`;
  const isLoading = !isDemo && state.key !== requestKey;
  const demoSummary = useMemo(() => (isDemo ? getOwnerSummaryDemoData() : null), [isDemo]);

  useEffect(() => {
    if (isDemo) return undefined;

    let active = true;
    async function loadSummary() {
      try {
        const data = await getAdminOwnerSummary(requestedMonth);
        if (active) {
          setState({ key: requestKey, error: '', summary: data });
        }
      } catch (err) {
        if (active) {
          setState({
            key: requestKey,
            error: getAdminErrorMessage(err, 'Ringkasan bulanan belum bisa dimuat.'),
            summary: null,
          });
        }
      }
    }

    loadSummary();
    return () => {
      active = false;
    };
  }, [requestedMonth, isDemo, requestKey]);

  function handleRetry() {
    setReloadToken((n) => n + 1);
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-4xl px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-card-line bg-surface p-6 text-sm font-medium text-ink-2 shadow-card"
        >
          <LoadingIcon className="h-5 w-5 animate-spin text-primary" />
          <span>Memuat ringkasan bulanan…</span>
        </div>
      </main>
    );
  }

  const activeSummary = isDemo ? demoSummary : state.summary;

  if (!isDemo && (state.error || !activeSummary)) {
    return (
      <main className="mx-auto max-w-4xl px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
        <div className="space-y-4 rounded-2xl border border-card-line bg-surface p-6 text-center shadow-card">
          <span
            aria-hidden="true"
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-error-bg text-error-ink"
          >
            <InfoIcon className="h-6 w-6" />
          </span>
          <div className="space-y-1">
            <h1 className="text-[18px] leading-[26px] font-semibold text-ink">
              Ringkasan bulanan belum bisa dimuat
            </h1>
            <p role="alert" className="text-sm text-ink-2">
              {state.error || 'Terjadi gangguan saat memuat data ringkasan.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRetry}
            className={buttonClass({ variant: 'primary', size: 'md' })}
          >
            <RotateIcon className="h-4 w-4" />
            <span>Coba lagi</span>
          </button>
        </div>
      </main>
    );
  }

  const summary = activeSummary;
  const returnFromDemoHref = requestedMonth ? summaryMonthHref(requestedMonth) : '/admin/ringkasan';
  const { month, rooms, movements, longest_vacant: longestVacant, traffic, chat, action_brief: brief } = summary;
  const referenceText = month.is_current
    ? `saat ini (${formatWibCalendarDate(month.reference_day)})`
    : `akhir bulan (${formatWibCalendarDate(month.reference_day)})`;
  const trialText = isDemo ? '' : trialNoteText(summary);

  return (
    <main className="mx-auto max-w-4xl px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8 print:max-w-none print:p-0">
      <article className="space-y-4 print:space-y-2">
        {isDemo && <DemoBanner returnTo={returnFromDemoHref} />}
        <header className="flex flex-wrap items-center justify-between gap-3 print:block">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-ink-3 print:text-xs">
              Kost Umik Susi · {OWNER_SUMMARY_TITLE}
            </p>
            <h1 className="text-[24px] leading-8 font-bold tracking-tight text-ink print:text-xl print:leading-tight">
              {month.label}
            </h1>
          </div>

          <nav
            aria-label="Pilih bulan"
            className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:gap-2.5 print:hidden"
          >
            {!isDemo && (
              <>
                <Link
                  to={summaryMonthHref(month.previous)}
                  className={buttonClass({ variant: 'outline', size: 'md' })}
                >
                  <ArrowLeftIcon className="h-4 w-4" />
                  <span>Bulan sebelumnya</span>
                </Link>
                {month.next && (
                  <Link
                    to={summaryMonthHref(month.next)}
                    className={buttonClass({ variant: 'outline', size: 'md' })}
                  >
                    <span>Bulan berikutnya</span>
                    <ArrowRightIcon className="h-4 w-4" />
                  </Link>
                )}
                <Link
                  to={`${summaryMonthHref(month.month)}&demo=1`}
                  className={buttonClass({ variant: 'outline', size: 'md' })}
                >
                  <span>Lihat mode demo</span>
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className={buttonClass({ variant: 'outline', size: 'md' })}
            >
              <PrinterIcon className="h-4 w-4" />
              <span>{OWNER_SUMMARY_PRINT_LABEL}</span>
            </button>
          </nav>
        </header>

        {month.invalid_requested && (
          <p role="note" className="text-sm font-semibold text-error-ink">
            {OWNER_SUMMARY_INVALID_MONTH_MESSAGE}
          </p>
        )}

        {trialText && (
          <div role="note" className="space-y-2 print:space-y-0">
            <p className="flex items-start gap-2.5 rounded-xl bg-unconfirmed-bg p-3 text-[13px] leading-5 text-unconfirmed-ink print:block print:p-0 print:text-xs">
              <ClockIcon className="h-[18px] w-[18px] shrink-0 print:hidden" />
              <span>{trialText}</span>
            </p>
            {summary.trial === 'unset' && (
              <Link
                to="/admin/properti"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary-strong hover:underline print:hidden"
              >
                <span>Buka profil kost</span>
                <ChevronRightIcon className="h-4 w-4" />
              </Link>
            )}
          </div>
        )}

        {/* Bahan pertimbangan pemilik */}
        <section
          aria-labelledby="owner-actions-title"
          className={`${SECTION_CLASS} text-sm text-ink print:text-xs`}
        >
          <div className="flex flex-col-reverse items-start gap-1.5 sm:flex-row sm:items-center sm:justify-between print:flex-row print:items-baseline print:justify-between">
            <h2 id="owner-actions-title" className={HEADING_CLASS}>
              Bahan pertimbangan pemilik
            </h2>
            {brief.actions?.length > 0 && (
              <p className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-medium text-primary-strong print:p-0 print:font-semibold">
                Untuk rencana bulan depan
              </p>
            )}
          </div>

          {brief.state === 'official' ? (
            <>
              <p className="text-[13px] leading-5 text-ink-2 print:text-xs">
                Data resmi {formatWibCalendarDate(brief.start)} sampai {formatWibCalendarDate(brief.end)} (WIB).
                {brief.partial
                  ? ' Angka di sini bisa lebih kecil karena rekap bulanan juga memuat masa uji coba.'
                  : ''}
              </p>
              {brief.actions.length === 0 ? (
                <p>Belum ada tindakan yang dapat disarankan dari catatan periode ini.</p>
              ) : (
                <ActionList actions={brief.actions} isCurrent={month.is_current} />
              )}
            </>
          ) : (
            <p className="text-ink-2">
              {brief.state === 'trial'
                ? 'Catatan sampai tanggal acuan masih dalam masa uji coba. Saran menunggu data resmi.'
                : 'Saran menunggu tanggal mulai data resmi yang sah.'}
            </p>
          )}
        </section>

        <div className="space-y-4 print:grid print:grid-cols-2 print:gap-2 print:space-y-0">
          {/* 1. Keadaan kamar */}
          <section aria-labelledby="summary-rooms-title" className={SECTION_CLASS}>
            <h2 id="summary-rooms-title" className={HEADING_CLASS}>
              Keadaan kamar {referenceText}
            </h2>
            {rooms.counted === 0 ? (
              <p className="text-sm text-ink-2">{OWNER_SUMMARY_NO_ROOMS_TEXT}</p>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                <BigNumber value={rooms.occupied} label="kamar terisi" />
                <BigNumber value={rooms.available} label="kamar kosong (tersedia)" />
                <BigNumber value={rooms.unconfirmed} label="kamar belum dipastikan" />
              </div>
            )}
          </section>

          {/* 2. Kamar masuk & keluar */}
          <section aria-labelledby="summary-moves-title" className={SECTION_CLASS}>
            <h2 id="summary-moves-title" className={HEADING_CLASS}>
              Kamar masuk dan keluar bulan ini
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <BigNumber value={movements.move_ins} label="kali kamar mulai terisi" />
              <BigNumber value={movements.move_outs} label="kali kamar kembali kosong" />
            </div>
            <p className="text-xs text-ink-3">{OWNER_SUMMARY_MOVES_NOTE}</p>
          </section>

          {/* 3. Kamar paling lama kosong */}
          <section aria-labelledby="summary-vacant-title" className={SECTION_CLASS}>
            <h2 id="summary-vacant-title" className={HEADING_CLASS}>
              Kamar paling lama kosong
            </h2>
            {longestVacant.length === 0 ? (
              <p className="text-sm text-ink-2">{OWNER_SUMMARY_NO_VACANT_TEXT}</p>
            ) : (
              <ul className="space-y-1.5">
                {longestVacant.map((row) => (
                  <li key={row.code} className="text-base text-ink print:text-sm">
                    <span className="font-bold">Kamar {row.code}</span>: kosong{' '}
                    <span className="font-bold">{row.days} hari</span>{' '}
                    <span className="text-ink-2">(sejak {formatWibCalendarDate(row.since)})</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 4. Pengunjung katalog & klik WhatsApp */}
          <section aria-labelledby="summary-traffic-title" className={SECTION_CLASS}>
            <h2 id="summary-traffic-title" className={HEADING_CLASS}>
              Pengunjung katalog dan klik WhatsApp
            </h2>
            {traffic.total_visits === 0 && traffic.total_clicks === 0 ? (
              <p className="text-sm text-ink-2">{OWNER_SUMMARY_NO_TRAFFIC_TEXT}</p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <BigNumber value={traffic.total_visits} label="kunjungan halaman" />
                  <BigNumber value={traffic.total_clicks} label="klik tombol WhatsApp" />
                </div>
                <ul className="space-y-1">
                  {traffic.rows.map((row) => (
                    <li key={row.source} className="text-sm text-ink print:text-xs">
                      <span className="font-semibold">{row.label}</span>: {row.visits} kunjungan,{' '}
                      {row.clicks} klik WhatsApp
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="text-xs text-ink-3">{OWNER_SUMMARY_TRAFFIC_NOTE}</p>
          </section>

          {/* 5. Pertanyaan ke chatbot */}
          <section aria-labelledby="summary-chat-title" className={WIDE_SECTION_CLASS}>
            <h2 id="summary-chat-title" className={HEADING_CLASS}>
              Pertanyaan ke chatbot
            </h2>
            {chat.total === 0 ? (
              <p className="text-sm text-ink-2 print:col-span-2">{OWNER_SUMMARY_NO_CHAT_TEXT}</p>
            ) : (
              <>
                <BigNumber value={chat.total} label="pertanyaan masuk" inlinePrint />
                <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2 print:col-span-2 print:grid-cols-3">
                  {chat.rows.map((row) => (
                    <li key={row.source_type} className="text-sm text-ink print:text-xs">
                      <span className="font-semibold">{row.label}</span>: {row.count}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          {/* 6. Perawatan kamar */}
          <section aria-labelledby="summary-maintenance-title" className={WIDE_SECTION_CLASS}>
            <h2 id="summary-maintenance-title" className={HEADING_CLASS}>
              Perawatan kamar
            </h2>
            {summary.maintenance &&
            (summary.maintenance.reported_count > 0 || summary.maintenance.done_count > 0) ? (
              <div className="space-y-3 print:col-span-2">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <BigNumber value={summary.maintenance.reported_count} label="laporan masuk" />
                  <BigNumber value={summary.maintenance.done_count} label="perbaikan selesai" />
                  <BigNumber
                    value={
                      summary.maintenance.avg_days_to_done === null
                        ? '—'
                        : `${summary.maintenance.avg_days_to_done.toLocaleString('id-ID', {
                            minimumFractionDigits: 1,
                            maximumFractionDigits: 1,
                          })} hr`
                    }
                    label="rata-rata selesai"
                  />
                </div>
                {Array.isArray(summary.maintenance.by_category) &&
                  summary.maintenance.by_category.length > 0 && (
                    <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                      {summary.maintenance.by_category.map((cat) => (
                        <li key={cat.category} className="text-sm text-ink print:text-xs">
                          <span className="font-semibold">{cat.label}</span>: {cat.done_count}{' '}
                          selesai (rata-rata{' '}
                          {cat.avg_days.toLocaleString('id-ID', {
                            minimumFractionDigits: 1,
                            maximumFractionDigits: 1,
                          })}{' '}
                          hari)
                        </li>
                      ))}
                    </ul>
                  )}
                <p className="text-xs text-ink-3">{OWNER_SUMMARY_MAINTENANCE_NOTE}</p>
              </div>
            ) : (
              <div className="space-y-1 print:col-span-2">
                <p className="text-sm text-ink-2">
                  Belum ada laporan kerusakan atau perbaikan selesai pada bulan ini.
                </p>
                <p className="text-xs text-ink-3">{OWNER_SUMMARY_MAINTENANCE_NOTE}</p>
              </div>
            )}
          </section>
        </div>
      </article>
    </main>
  );
}
