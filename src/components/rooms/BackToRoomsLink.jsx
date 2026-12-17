import { Link } from 'react-router-dom';
import { ArrowLeftIcon } from '../ui/Icons';
import { ADMIN_ROOMS_PATH } from '../../utils/adminRooms';

export const BACK_TO_ROOMS_LABEL = 'Kembali ke daftar kamar';

export default function BackToRoomsLink() {
  return (
    <Link
      to={ADMIN_ROOMS_PATH}
      data-testid="back-to-rooms"
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-strong lg:h-auto lg:min-h-11 lg:w-auto lg:justify-start lg:gap-2 lg:rounded-none lg:bg-transparent lg:text-[15px] lg:leading-5 lg:font-semibold lg:text-primary lg:underline lg:underline-offset-4 lg:hover:text-primary-strong"
    >
      <ArrowLeftIcon className="h-5 w-5 shrink-0" />
      <span className="sr-only lg:not-sr-only">{BACK_TO_ROOMS_LABEL}</span>
    </Link>
  );
}
