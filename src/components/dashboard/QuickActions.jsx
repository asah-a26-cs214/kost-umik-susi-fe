import { Link } from 'react-router-dom';
import { ADMIN_NEW_ROOM_PATH } from '../../utils/adminRooms';
import { buttonClass } from '../ui/buttonClass';
import { EyeIcon, ImageIcon, PlusIcon, ShareIcon } from '../ui/Icons';

const TILE_CLASS =
  'flex min-h-11 flex-col items-center justify-start gap-2 rounded-2xl border border-card-line bg-surface px-1 py-3 text-center text-[12px] leading-4 font-medium text-ink transition-colors hover:border-primary-strong';
const TILE_ICON_CLASS =
  'flex h-10 w-10 items-center justify-center rounded-full bg-primary-soft text-primary-strong';

const PROMOTE_SHARE_CLASS = `${buttonClass({
  variant: 'accent',
  size: 'md',
  onPrimary: true,
})} lg:border-[1.5px] lg:border-surface lg:bg-transparent lg:text-surface lg:hover:bg-surface/10`;

export function QuickActions() {
  return (
    <section
      aria-labelledby="quick-actions-title"
      data-testid="quick-actions"
      className="space-y-3 lg:hidden print:hidden"
    >
      <h2 id="quick-actions-title" className="text-[18px] leading-[26px] font-semibold text-ink">
        Aksi cepat
      </h2>
      <ul className="motion-trail grid grid-cols-4 gap-2">
        <li>
          <Link to={ADMIN_NEW_ROOM_PATH} data-testid="quick-action" className={TILE_CLASS}>
            <span aria-hidden="true" className={TILE_ICON_CLASS}>
              <PlusIcon className="h-5 w-5" />
            </span>
            <span>Tambah kamar</span>
          </Link>
        </li>
        <li>
          <Link to="/admin/bagikan" data-testid="quick-action" className={TILE_CLASS}>
            <span aria-hidden="true" className={TILE_ICON_CLASS}>
              <ShareIcon className="h-5 w-5" />
            </span>
            <span>Bagikan</span>
          </Link>
        </li>
        <li>
          <Link to="/admin/poster" data-testid="quick-action" className={TILE_CLASS}>
            <span aria-hidden="true" className={TILE_ICON_CLASS}>
              <ImageIcon className="h-5 w-5" />
            </span>
            <span>Poster</span>
          </Link>
        </li>
        <li>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            data-testid="quick-action"
            className={TILE_CLASS}
          >
            <span aria-hidden="true" className={TILE_ICON_CLASS}>
              <EyeIcon className="h-5 w-5" />
            </span>
            <span>Lihat katalog</span>
            <span className="sr-only"> (membuka tab baru)</span>
          </a>
        </li>
      </ul>
    </section>
  );
}

export function PromoteCard() {
  return (
    <section
      aria-labelledby="promote-title"
      data-testid="promote-card"
      className="on-primary relative overflow-hidden rounded-2xl bg-primary p-5 text-surface shadow-card print:hidden"
    >
      <span
        aria-hidden="true"
        data-testid="promote-circle"
        className="pointer-events-none absolute -right-8 -bottom-8 h-24 w-24 rounded-full bg-surface/10"
      />
      <div data-testid="promote-content" className="relative space-y-3 pr-16">
        <h2 id="promote-title" className="text-[17px] leading-6 font-semibold">
          Promosikan kamar tersedia
        </h2>
        <p className="text-[13px] leading-5">
          Kirim daftar kamar tersedia ke grup kampus atau cetak poster A4 ber-QR.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/bagikan" data-testid="promote-share" className={PROMOTE_SHARE_CLASS}>
            <ShareIcon className="h-4 w-4 shrink-0" />
            <span>Bagikan</span>
          </Link>
          <Link
            to="/admin/poster"
            data-testid="promote-poster"
            className={buttonClass({ variant: 'soft', size: 'md' })}
          >
            <ImageIcon className="h-4 w-4 shrink-0" />
            <span>Poster</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
