// Kelas tombol, chip, dan form sistem desain v4/v5 Biru (bersama halaman publik & panel).

const BUTTON_BASE =
  'inline-flex items-center justify-center gap-2 rounded-xl text-[14px] leading-5 font-semibold transition-colors';

const BUTTON_SIZE = {
  lg: 'min-h-12 px-[22px]',
  md: 'min-h-11 px-4',
};

export function variantClass(variant, onPrimary = false) {
  switch (variant) {
    case 'primary':
      return 'bg-primary text-surface hover:bg-primary-strong disabled:bg-ink-3';
    case 'accent':
      return onPrimary
        ? 'bg-accent text-ink hover:bg-accent-hover'
        : 'border-2 border-ink bg-accent text-ink hover:bg-accent-hover';
    case 'outline':
      return 'border-[1.5px] border-primary bg-surface text-primary hover:bg-primary-soft hover:text-primary-strong disabled:border-ink-3 disabled:bg-surface disabled:text-ink-3';
    case 'soft':
      return 'border-[1.5px] border-transparent bg-primary-soft text-primary-strong hover:border-primary-strong';
    default:
      return 'border-[1.5px] border-primary bg-surface text-primary hover:bg-primary-soft hover:text-primary-strong';
  }
}

export function buttonClass({ variant = 'outline', size = 'lg', onPrimary = false } = {}) {
  return `${BUTTON_BASE} ${BUTTON_SIZE[size] || BUTTON_SIZE.lg} ${variantClass(variant, onPrimary)}`;
}

export const ACCENT_ON_PRIMARY_PILL =
  'inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-[13px] leading-[18px] font-semibold text-ink';

const CHIP_BASE =
  'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-[14px] leading-5 font-medium transition-colors';

export function chipClass({ active = false } = {}) {
  return active
    ? `${CHIP_BASE} border-[1.5px] border-primary-strong bg-primary-soft text-primary-strong`
    : `${CHIP_BASE} border border-control-line bg-surface text-ink hover:border-ink`;
}

export const pageTitleClass =
  'text-[26px] leading-[34px] font-bold text-ink lg:text-[30px] lg:leading-[38px]';
export const sectionTitleClass = 'text-[18px] leading-[26px] font-semibold text-ink';
export const fieldLabelClass = 'block text-[13px] leading-[18px] font-medium text-ink';
export const fieldHintClass = 'block text-[12px] leading-4 text-ink-3';
export const textFieldClass =
  'min-h-12 w-full min-w-0 rounded-xl border border-control-line bg-page px-3.5 text-sm text-ink placeholder:text-ink-3 focus:border-primary focus:bg-surface disabled:bg-inactive-bg disabled:text-ink-3';
export const textAreaClass =
  'min-h-24 w-full min-w-0 rounded-xl border border-control-line bg-page p-3.5 text-sm text-ink placeholder:text-ink-3 focus:border-primary focus:bg-surface disabled:bg-inactive-bg disabled:text-ink-3';
export const fieldErrorClass = 'mt-1 text-xs font-medium text-error-ink';
export const primaryButtonClass =
  'flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-[14px] leading-5 font-semibold text-surface transition-colors hover:bg-primary-strong disabled:bg-ink-3';
export const secondaryButtonClass = `flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-[14px] leading-5 font-semibold transition-colors ${variantClass('outline')}`;
export const textButtonClass =
  'inline-flex min-h-11 items-center gap-1 text-[14px] leading-5 font-semibold text-primary-strong hover:underline underline-offset-4 disabled:text-ink-3';
export const errorBoxClass = 'rounded-xl bg-error-bg px-3.5 py-2.5 text-sm font-medium text-error-ink';
export const successBoxClass = 'rounded-xl bg-available-bg px-3.5 py-2.5 text-sm font-medium text-available-ink';
