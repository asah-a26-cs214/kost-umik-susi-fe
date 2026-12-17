import { BoltIcon } from '../ui/Icons';

// Ikon SVG khusus poster cetak A4 (hanya dimuat di chunk lazy /admin/poster).
// Listrik memakai ulang BoltIcon dari ui/Icons.jsx; 5 ikon lain dan panah lengkung mengikuti PDF.

function PosterVectorIcon({ viewBox = '-14 -14 28 28', className, children }) {
  return (
    <svg
      viewBox={viewBox}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {children}
    </svg>
  );
}

export function PosterFeatureIcon({ name, className = 'h-full w-full' }) {
  switch (name) {
    case 'bolt':
      return (
        <BoltIcon
          className={`${className} fill-[#FBBF24] text-[#164BC6] [stroke-width:1.9]`}
        />
      );

    case 'no-dp':
      return (
        <PosterVectorIcon className={className}>
          <path
            d="M -9.8 -4 C -9.8 -6.2 -9.4 -7.1 -7.6 -7.5 L 3.4 -10 C 4.9 -10.3 5.7 -9.9 5.7 -8.4 L 5.7 -5.5"
            fill="#FFFFFF"
            stroke="#164BC6"
            strokeWidth="1.8"
          />
          <rect
            x="-9.8"
            y="-5.55"
            width="18.7"
            height="13.65"
            rx="2.2"
            fill="#FFFFFF"
            stroke="#164BC6"
            strokeWidth="1.9"
          />
          <line x1="-6" y1="-1.9" x2="-2.6" y2="-1.9" stroke="#164BC6" strokeWidth="1.7" />
          <circle cx="5.6" cy="4.8" r="6" fill="#E9F0FF" />
          <circle cx="5.6" cy="4.8" r="5.15" fill="#FBBF24" stroke="#164BC6" strokeWidth="1.7" />
          <line x1="2.1" y1="8.3" x2="9.1" y2="1.3" stroke="#164BC6" strokeWidth="1.7" />
        </PosterVectorIcon>
      );

    case 'no-curfew':
      return (
        <PosterVectorIcon className={className}>
          <path
            d="M -2 -9.1 C -9.4 -7.9 -12.2 1.5 -6.3 7.2 C -1 12.2 7.2 9.5 9.5 2.9 C 2.2 5.2 -4.6 -1.7 -2 -9.1 Z"
            fill="#FBBF24"
            stroke="#164BC6"
            strokeWidth="1.95"
          />
          <path
            d="M 5.55 -10.7 L 6.6 -7.3 L 10 -6.2 L 6.6 -5.1 L 5.55 -1.8 L 4.45 -5.1 L 1.1 -6.2 L 4.45 -7.3 Z"
            fill="#164BC6"
          />
        </PosterVectorIcon>
      );

    case 'wifi':
      return (
        <PosterVectorIcon className={className}>
          <path
            d="M -10.65 -4.6 C -4.6 -10 4.6 -10 10.65 -4.6"
            stroke="#164BC6"
            strokeWidth="2.15"
          />
          <path
            d="M -7.25 -0.55 C -3.1 -4.35 3.1 -4.35 7.25 -0.55"
            stroke="#164BC6"
            strokeWidth="2.15"
          />
          <path
            d="M -3.75 3.26 C -1.6 1.28 1.6 1.28 3.75 3.26"
            stroke="#164BC6"
            strokeWidth="2.15"
          />
          <circle cx="0" cy="7.5" r="1.9" fill="#FBBF24" stroke="#164BC6" strokeWidth="1.35" />
        </PosterVectorIcon>
      );

    case 'gate-key':
      return (
        <PosterVectorIcon className={className}>
          <path
            d="M -0.05 -3.85 C -0.15 -9.1 5.85 -11.9 9.2 -8.11 C 12.81 -4.44 9.8 1.7 4.37 1.02 L 2.85 0.84 L 0.17 3.56 L -2.95 3.56 L -2.95 6.5 L -6.03 6.5 L -6.03 9.62 L -10.03 9.62 L -10.03 5.43 L -0.05 -3.85 Z"
            fill="#FBBF24"
            stroke="#164BC6"
            strokeWidth="1.92"
          />
          <circle cx="5.6" cy="-4.85" r="1.82" fill="#FFFFFF" stroke="#164BC6" strokeWidth="1.57" />
        </PosterVectorIcon>
      );

    case 'ac-options':
      return (
        <PosterVectorIcon className={className}>
          <rect
            x="-10.6"
            y="-8.4"
            width="21.2"
            height="11.35"
            rx="2.35"
            fill="#FFFFFF"
            stroke="#164BC6"
            strokeWidth="1.9"
          />
          <path d="M -7.32 2.1 L -7.32 -0.75 L 7.32 -0.75 L 7.32 2.1" stroke="#164BC6" strokeWidth="1.64" />
          <line x1="4.8" y1="-4.85" x2="6.76" y2="-4.85" stroke="#E59B00" strokeWidth="1.9" />
          <path d="M -5.7 5.78 C -5.7 7.18 -6.72 8.7 -8.33 9.02" stroke="#164BC6" strokeWidth="1.82" />
          <line x1="0" y1="5.78" x2="0" y2="10.1" stroke="#164BC6" strokeWidth="1.82" />
          <path d="M 5.7 5.78 C 5.7 7.18 6.72 8.7 8.33 9.02" stroke="#164BC6" strokeWidth="1.82" />
        </PosterVectorIcon>
      );

    default:
      return null;
  }
}

export function PosterCurvedArrow({ className = '' }) {
  return (
    <svg
      viewBox="0 0 84 32"
      fill="none"
      stroke="#FBBF24"
      strokeWidth="3.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M 4.1 20.6 C 24.8 3.9 56.4 2.3 77.9 22.3" />
      <path d="M 74.0 6.8 L 79.0 23.2 L 60.9 25.6" />
    </svg>
  );
}
