import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPropertySettings, getPublicFaqs, trackCatalogVisit } from '../services/api';
import { resolveTrafficSource } from '../utils/trafficAttribution';
import { groupFaqsByTopic } from '../utils/faq';
import { buildGeneralWaUrl } from '../utils/roomStatus';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';
import SectionEntries from '../components/SectionEntries';
import PanelTitle from '../components/ui/PanelTitle';
import { buttonClass } from '../components/ui/buttonClass';
import {
  ArrowLeftIcon,
  BanknoteIcon,
  BoltIcon,
  ClockIcon,
  GridIcon,
  HomeIcon,
  InfoIcon,
  LoadingIcon,
  MapPinIcon,
  MessageIcon,
  ShieldIcon,
  UserIcon,
} from '../components/ui/Icons';

const ChatbotWidget = lazy(() => import('../components/ChatbotWidget'));

function TopicIcon({ topic }) {
  switch (topic) {
    case 'listrik':
      return <BoltIcon className="h-5 w-5" />;
    case 'pembayaran':
    case 'jaminan':
      return <BanknoteIcon className="h-5 w-5" />;
    case 'jam_malam':
    case 'survei':
      return <ClockIcon className="h-5 w-5" />;
    case 'keamanan':
      return <ShieldIcon className="h-5 w-5" />;
    case 'sekamar_berdua':
    case 'tamu':
    case 'jenis_kost':
      return <UserIcon className="h-5 w-5" />;
    case 'akses':
      return <MapPinIcon className="h-5 w-5" />;
    case 'fasilitas':
      return <HomeIcon className="h-5 w-5" />;
    default:
      return <InfoIcon className="h-5 w-5" />;
  }
}

export default function FaqPage() {
  const [faqs, setFaqs] = useState([]);
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let active = true;
    trackCatalogVisit({ source: resolveTrafficSource(), page: 'biaya_dan_aturan' });
    getPropertySettings()
      .then((data) => {
        if (active) setProperty(data);
      })
      .catch(() => {
        if (active) setProperty(null);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const list = await getPublicFaqs();
        if (active) setFaqs(list);
      } catch {
        if (active) {
          setFaqs([]);
          setError('Informasi biaya dan aturan belum bisa dimuat. Periksa koneksi lalu muat ulang.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [reloadToken]);

  useEffect(() => {
    const prev = document.title;
    document.title = `Biaya & Aturan | ${property?.name || 'Kost Umik Susi'}`;
    return () => {
      document.title = prev;
    };
  }, [property]);

  const groups = useMemo(() => groupFaqsByTopic(faqs), [faqs]);
  const kostName = property?.name || 'Kost Umik Susi';
  const waUrl = buildGeneralWaUrl(property);

  return (
    <div data-theme="public" className="flex min-h-screen flex-col bg-page text-ink">
      <a
        href="#isi-utama"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-xl focus:border-2 focus:border-ink focus:bg-surface focus:px-4 focus:text-sm focus:font-semibold focus:text-ink focus:underline"
      >
        Lewati ke isi utama
      </a>

      <PublicHeader property={property} context="faq" faqHref="/biaya-dan-aturan" />

      <main
        id="isi-utama"
        tabIndex={-1}
        className="mx-auto w-full max-w-[480px] flex-1 space-y-6 px-5 pt-5 pb-14 outline-none md:max-w-[960px] md:px-6 lg:max-w-[1184px] lg:px-8 lg:pt-8 lg:pb-16"
      >
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-1.5 text-[13px] leading-[18px] font-semibold text-primary-strong underline underline-offset-4 hover:decoration-2"
        >
          <ArrowLeftIcon className="h-[18px] w-[18px] shrink-0" />
          <span>Kembali ke katalog kamar</span>
        </Link>

        <div data-testid="faq-heading" className="space-y-2">
          <p className="text-[12px] leading-4 font-medium text-ink-3">
            Informasi umum, <span translate="no">{kostName}</span>
          </p>
          <h1 className="text-[30px] leading-[38px] font-bold tracking-[-0.5px] text-ink lg:text-[36px] lg:leading-[44px]">
            Biaya &amp; aturan
          </h1>
          <p className="max-w-[70ch] text-[13px] leading-5 text-ink-2 md:text-[15px] md:leading-6">
            Ringkasan ketentuan biaya, fasilitas umum, dan aturan tinggal yang sudah dikonfirmasi pengelola.
          </p>
        </div>

        {loading ? (
          <p role="status" className="flex items-center gap-2 py-8 text-[14px] font-medium text-ink-2">
            <LoadingIcon className="h-5 w-5 shrink-0 text-primary" />
            <span>Memuat biaya dan aturan…</span>
          </p>
        ) : error ? (
          <div
            role="alert"
            data-testid="public-faq-failed"
            className="max-w-md space-y-4 rounded-[20px] border border-card-line bg-surface p-6 text-center shadow-card"
          >
            <span
              aria-hidden="true"
              className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary-strong"
            >
              <InfoIcon className="h-6 w-6" />
            </span>
            <div className="space-y-1">
              <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
                Biaya &amp; aturan belum bisa dimuat
              </h2>
              <p className="text-[15px] leading-6 text-ink-2">{error}</p>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setReloadToken((n) => n + 1)}
                className={`${buttonClass({ variant: 'outline', size: 'lg' })} w-full`}
              >
                Muat ulang
              </button>
              <Link
                to="/"
                className="inline-flex min-h-11 items-center justify-center text-[14px] font-semibold text-primary-strong underline underline-offset-4"
              >
                Kembali ke katalog
              </Link>
            </div>
          </div>
        ) : groups.length === 0 ? (
          <div className="max-w-lg space-y-4 rounded-[20px] border border-card-line bg-surface p-6 shadow-card">
            <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
              Belum ada biaya dan aturan yang dipublikasikan
            </h2>
            <p className="max-w-[70ch] text-[15px] leading-6 text-ink-2">
              Pengelola sedang menyiapkan daftar biaya dan aturan kost. Untuk sementara, tanyakan langsung kepada pengelola lewat WhatsApp.
            </p>
            <div className="flex flex-wrap gap-3">
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClass({ variant: 'primary', size: 'md' })}
                >
                  <MessageIcon className="h-4 w-4 shrink-0" />
                  <span>Tanya pengelola</span>
                </a>
              )}
              <Link to="/" className={buttonClass({ variant: 'outline', size: 'md' })}>
                <GridIcon className="h-4 w-4 shrink-0" />
                <span>Lihat semua kamar</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-8 lg:space-y-0">
            {/* Navigasi Topik */}
            <nav aria-label="Daftar topik biaya dan aturan" className="lg:col-start-1">
              {/* HP & Tablet: chip membungkus */}
              <ul className="flex flex-wrap gap-2 lg:hidden">
                {groups.map((group) => (
                  <li key={group.topic}>
                    <a
                      href={`#topik-${group.topic}`}
                      className="inline-flex min-h-11 items-center rounded-[10px] bg-primary-soft px-3.5 text-[13px] leading-[18px] font-medium text-primary-strong transition-colors hover:underline"
                    >
                      {group.label}
                    </a>
                  </li>
                ))}
              </ul>

              {/* Desktop: kartu putih 260 px (tidak sticky agar tidak tertutup header) */}
              <div className="hidden rounded-[20px] border border-card-line bg-surface p-4 shadow-card lg:block">
                <p className="mb-2 px-3 text-[12px] leading-4 font-semibold text-ink-3">
                  Topik ({groups.length})
                </p>
                <ul className="space-y-1">
                  {groups.map((group) => (
                    <li key={group.topic}>
                      <a
                        href={`#topik-${group.topic}`}
                        className="flex min-h-11 items-center rounded-xl px-3 text-[14px] leading-5 font-medium text-ink-2 transition-colors hover:bg-primary-soft hover:text-primary-strong"
                      >
                        {group.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </nav>

            {/* Panel per topik + Kartu "Masih ada pertanyaan lain?" */}
            <div className="space-y-5 lg:col-start-2">
              {groups.map((group) => (
                <section
                  key={group.topic}
                  id={`topik-${group.topic}`}
                  data-motion-section=""
                  aria-labelledby={`heading-topik-${group.topic}`}
                  className="scroll-mt-24 space-y-4 rounded-2xl border border-card-line bg-surface p-5 shadow-card lg:rounded-[20px] lg:p-6"
                >
                  <PanelTitle
                    id={`heading-topik-${group.topic}`}
                    icon={<TopicIcon topic={group.topic} />}
                  >
                    {group.label}
                  </PanelTitle>

                  <div className="space-y-4">
                    {group.entries.map((entry) => (
                      <div key={entry.id} className="space-y-1">
                        <h3 className="text-[16px] leading-[22px] font-semibold text-ink">
                          {entry.question}
                        </h3>
                        <p className="max-w-[70ch] text-[15px] leading-6 whitespace-pre-line text-ink-2">
                          {entry.answer}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              ))}

              <p className="text-[13px] leading-5 text-ink-3">
                Seluruh informasi di halaman ini sudah diverifikasi oleh pengelola {kostName}.
              </p>

              <section
                id="tanya-pengelola"
                aria-labelledby="faq-ask-heading"
                className="space-y-4 rounded-[20px] border border-card-line bg-surface p-5 shadow-card lg:p-6"
              >
                <PanelTitle id="faq-ask-heading" icon={<MessageIcon className="h-5 w-5" />}>
                  Masih ada pertanyaan lain?
                </PanelTitle>
                <p className="max-w-[70ch] text-[14px] leading-6 text-ink-2">
                  Hubungi pengelola lewat WhatsApp untuk menanyakan hal yang belum tercantum di atas.
                </p>
                <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${buttonClass({ variant: 'primary', size: 'lg' })} w-full shadow-front md:w-auto`}
                    >
                      <MessageIcon className="h-5 w-5 shrink-0" />
                      <span>Tanya pengelola</span>
                    </a>
                  )}
                  <Link
                    to="/"
                    className={`${buttonClass({ variant: 'outline', size: 'lg' })} w-full md:w-auto`}
                  >
                    <GridIcon className="h-5 w-5 shrink-0" />
                    <span>Lihat semua kamar</span>
                  </Link>
                </div>
              </section>
            </div>
          </div>
        )}
      </main>

      <PublicFooter property={property} anchorBase="/" faqHref="/biaya-dan-aturan" floatingSpace />
      <SectionEntries watchKey={`${groups.length}-${loading}`} />

      <Suspense fallback={null}>
        <ChatbotWidget property={property} />
      </Suspense>
    </div>
  );
}
