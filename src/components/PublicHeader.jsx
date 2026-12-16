import { Link } from 'react-router-dom';
import { HomeIcon, MapPinIcon, MessageIcon } from './ui/Icons';
import { buttonClass } from './ui/buttonClass';
import { buildGeneralWaUrl } from '../utils/roomStatus';

const NAV_LINK_CLASS =
  'inline-flex min-h-11 items-center rounded-lg px-3 text-[14px] leading-5 font-medium text-ink-2 transition-colors hover:text-primary aria-[current=page]:font-semibold aria-[current=page]:text-primary';

export default function PublicHeader({
  property,
  context = 'catalog',
  faqHref = '#biaya-aturan',
  className = '',
}) {
  const kostName = property?.name || 'Kost Umik Susi';
  const anchorBase = context === 'catalog' ? '' : '/';
  const waUrl = buildGeneralWaUrl(property);

  return (
    <header
      className={['sticky top-0 z-30 border-b border-card-line bg-surface', className]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="mx-auto flex max-w-[480px] items-center justify-between gap-3 px-5 py-3 md:max-w-[960px] md:px-6 lg:max-w-[1184px] lg:px-8">
        <Link to="/" className="group flex min-h-11 min-w-0 items-center gap-3 rounded-xl">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-surface"
          >
            <HomeIcon className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span
              data-testid="header-brand-name"
              className="block truncate text-[15px] leading-[22px] font-semibold text-ink underline-offset-4 group-hover:underline"
              translate="no"
            >
              {kostName}
            </span>
            <span className="flex items-center gap-1 text-[12px] leading-4 font-medium text-ink-3">
              <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Surabaya</span>
            </span>
          </span>
        </Link>

        <nav aria-label="Navigasi utama" data-testid="header-nav" className="hidden items-center gap-1 lg:flex">
          <Link to="/" className={NAV_LINK_CLASS} aria-current={context === 'catalog' ? 'page' : undefined}>
            Beranda
          </Link>
          <a href={`${anchorBase}#kamar`} className={NAV_LINK_CLASS}>
            Kamar
          </a>
          <a href={`${anchorBase}#lokasi`} className={NAV_LINK_CLASS}>
            Lokasi
          </a>
          {faqHref.startsWith('/') ? (
            <Link
              to={faqHref}
              className={NAV_LINK_CLASS}
              aria-current={context === 'faq' ? 'page' : undefined}
            >
              Biaya &amp; aturan
            </Link>
          ) : (
            <a href={`${anchorBase}${faqHref}`} className={NAV_LINK_CLASS}>
              Biaya &amp; aturan
            </a>
          )}
        </nav>

        {waUrl && (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="header-whatsapp-link"
            className={`max-md:hidden shrink-0 ${buttonClass({ variant: 'outline', size: 'md' })}`}
          >
            <MessageIcon className="h-[18px] w-[18px] shrink-0" />
            <span>Tanya pengelola</span>
          </a>
        )}
      </div>
    </header>
  );
}
