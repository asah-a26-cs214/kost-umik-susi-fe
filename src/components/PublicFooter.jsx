import { Link } from 'react-router-dom';
import { HomeIcon, MapPinIcon } from './ui/Icons';
import { requestOpenChatbot } from '../utils/chatOpenRequest';
import {
  buildGeneralWaUrl,
  CATALOG_FOOTNOTE,
  WHATSAPP_MISSING_NOTE,
} from '../utils/roomStatus';

const FOOTER_LINK_CLASS =
  'inline-flex min-h-11 items-center text-[14px] text-primary-soft underline underline-offset-4 transition-colors hover:decoration-2';

export default function PublicFooter({
  property,
  anchorBase = '',
  faqHref = '#biaya-aturan',
  floatingSpace = true,
  onOpenChat,
}) {
  const kostName = property?.name || 'Kost Umik Susi';
  const address = property?.address || 'Area Kampus UPN Surabaya, Jawa Timur';
  const waUrl = buildGeneralWaUrl(property);

  const handleOpenChat = () => {
    if (onOpenChat) {
      onOpenChat();
    } else {
      requestOpenChatbot();
    }
  };

  return (
    <footer data-testid="catalog-footer" className="on-navy bg-navy print:hidden">
      <div
        className={`mx-auto max-w-[480px] px-5 pt-8 ${
          floatingSpace ? 'pb-40 md:pb-28' : 'pb-10'
        } md:max-w-[960px] md:px-6 lg:grid lg:max-w-[1184px] lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:gap-x-12 lg:gap-y-8 lg:px-8 lg:pb-12`}
      >
        <div className="space-y-2">
          <p className="flex items-center gap-2.5 text-[15px] leading-[22px] font-semibold text-surface">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-surface"
            >
              <HomeIcon className="h-4 w-4" />
            </span>
            <span data-testid="footer-name" translate="no">
              {kostName}
            </span>
          </p>
          <p
            data-testid="footer-address"
            className="flex max-w-[70ch] items-start gap-2 text-[13px] leading-5 text-surface"
          >
            <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{address}</span>
          </p>
          <p className="max-w-[70ch] text-[12px] leading-4 text-primary-soft">
            {CATALOG_FOOTNOTE}
          </p>
        </div>

        {waUrl === null && (
          <div data-testid="footer-help-tablet" className="mt-6 hidden md:block lg:hidden">
            <p className="text-[13px] leading-5 font-semibold text-surface">Bantuan</p>
            <p data-testid="whatsapp-missing" className="py-3 text-[13px] leading-5 text-surface">
              {WHATSAPP_MISSING_NOTE}
            </p>
          </div>
        )}

        <nav aria-labelledby="footer-explore-title" data-testid="footer-explore" className="hidden lg:block">
          <h2 id="footer-explore-title" className="text-[13px] leading-5 font-semibold text-surface">
            Jelajahi
          </h2>
          <ul>
            <li>
              <a href={`${anchorBase}#kamar`} className={FOOTER_LINK_CLASS}>
                Semua kamar
              </a>
            </li>
            <li>
              <a href={`${anchorBase}#status-kamar`} className={FOOTER_LINK_CLASS}>
                Status kamar
              </a>
            </li>
            <li>
              <a href={`${anchorBase}#lokasi`} className={FOOTER_LINK_CLASS}>
                Lokasi
              </a>
            </li>
          </ul>
        </nav>

        <nav aria-labelledby="footer-help-title" data-testid="footer-help" className="hidden lg:block">
          <h2 id="footer-help-title" className="text-[13px] leading-5 font-semibold text-surface">
            Bantuan
          </h2>
          <ul>
            <li>
              {faqHref.startsWith('/') ? (
                <Link to={faqHref} className={FOOTER_LINK_CLASS}>
                  Biaya &amp; aturan
                </Link>
              ) : (
                <a href={`${anchorBase}${faqHref}`} className={FOOTER_LINK_CLASS}>
                  Biaya &amp; aturan
                </a>
              )}
            </li>
            <li>
              <button
                type="button"
                onClick={handleOpenChat}
                data-testid="footer-chatbot-button"
                className={FOOTER_LINK_CLASS}
              >
                Tanya chatbot
              </button>
            </li>
            <li>
              {waUrl === null ? (
                <p data-testid="whatsapp-missing" className="py-3 text-[13px] leading-5 text-surface">
                  {WHATSAPP_MISSING_NOTE}
                </p>
              ) : (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="footer-ask-manager-link"
                  className={FOOTER_LINK_CLASS}
                >
                  Tanya pengelola
                </a>
              )}
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
