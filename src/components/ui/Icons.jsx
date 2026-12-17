// Ikon SVG garis (stroke) seragam tanpa emoji dan tanpa logo WhatsApp resmi.
// Semua ikon bersifat dekoratif (aria-hidden="true") dan mengikuti warna teks (`currentColor`).

function Icon({ name, className, children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-icon={name}
      className={className ?? 'h-4 w-4 shrink-0'}
    >
      {children}
    </svg>
  );
}

export function HomeIcon(props) {
  return (
    <Icon name="home" {...props}>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9v11h14V9" />
      <path d="M10 20v-6h4v6" />
    </Icon>
  );
}

export function CheckIcon(props) {
  return (
    <Icon name="check" {...props}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Icon>
  );
}

export function LockIcon(props) {
  return (
    <Icon name="lock" {...props}>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </Icon>
  );
}

export function InfoIcon(props) {
  return (
    <Icon name="info" {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </Icon>
  );
}

export function EyeIcon(props) {
  return (
    <Icon name="eye" {...props}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </Icon>
  );
}

export function EyeOffIcon(props) {
  return (
    <Icon name="eye-off" {...props}>
      <path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-2.6 3.5" />
      <path d="M6.6 6.6C3.7 8.5 2 12 2 12s3.5 7 10 7a9.9 9.9 0 0 0 5.4-1.6" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
      <path d="m3 3 18 18" />
    </Icon>
  );
}

export function ArrowRightIcon(props) {
  return (
    <Icon name="arrow-right" {...props}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </Icon>
  );
}

export function ArrowLeftIcon(props) {
  return (
    <Icon name="arrow-left" {...props}>
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </Icon>
  );
}

export function ArrowUpIcon(props) {
  return (
    <Icon name="arrow-up" {...props}>
      <path d="M12 19V5" />
      <path d="m6 11 6-6 6 6" />
    </Icon>
  );
}

export function ArrowDownIcon(props) {
  return (
    <Icon name="arrow-down" {...props}>
      <path d="M12 5v14" />
      <path d="m6 13 6 6 6-6" />
    </Icon>
  );
}

export function CopyIcon(props) {
  return (
    <Icon name="copy" {...props}>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </Icon>
  );
}

export function MapPinIcon(props) {
  return (
    <Icon name="map-pin" {...props}>
      <path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12Z" />
      <circle cx="12" cy="9" r="2.5" />
    </Icon>
  );
}

export function MessageIcon(props) {
  return (
    <Icon name="message" {...props}>
      <path d="M4 5h16v11H9l-5 4V5Z" />
    </Icon>
  );
}

export function PrinterIcon(props) {
  return (
    <Icon name="printer" {...props}>
      <path d="M6 9V4h12v5" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="6" />
    </Icon>
  );
}

export function ShareIcon(props) {
  return (
    <Icon name="share" {...props}>
      <circle cx="18" cy="5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="19" r="2.5" />
      <path d="m8.3 10.8 7.4-4.6" />
      <path d="m8.3 13.2 7.4 4.6" />
    </Icon>
  );
}

export function ChevronDownIcon(props) {
  return (
    <Icon name="chevron-down" {...props}>
      <path d="m6 9 6 6 6-6" />
    </Icon>
  );
}

export function ChevronLeftIcon(props) {
  return (
    <Icon name="chevron-left" {...props}>
      <path d="m15 18-6-6 6-6" />
    </Icon>
  );
}

export function ChevronRightIcon(props) {
  return (
    <Icon name="chevron-right" {...props}>
      <path d="m9 18 6-6-6-6" />
    </Icon>
  );
}

export function CloseIcon(props) {
  return (
    <Icon name="close" {...props}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </Icon>
  );
}

export function SlidersIcon(props) {
  return (
    <Icon name="sliders" {...props}>
      <path d="M4 6h16" />
      <path d="M7 12h10" />
      <path d="M10 18h4" />
    </Icon>
  );
}

export function BoltIcon(props) {
  return (
    <Icon name="bolt" {...props}>
      <path d="M13 3 5 14h6l-1 7 8-11h-6z" />
    </Icon>
  );
}

export function SnowflakeIcon(props) {
  return (
    <Icon name="snowflake" {...props}>
      <path d="M12 3v18" />
      <path d="m4.5 7.5 15 9" />
      <path d="m19.5 7.5-15 9" />
    </Icon>
  );
}

export function HousesIcon(props) {
  return (
    <Icon name="houses" {...props}>
      <path d="M2 12l5-4 5 4v8H2z" />
      <path d="M12 10l5-4 5 4v10H12" />
    </Icon>
  );
}

export function BathIcon(props) {
  return (
    <Icon name="bath" {...props}>
      <path d="M4 12h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" />
      <path d="M6 12V6a2 2 0 0 1 4 0" />
    </Icon>
  );
}

export function StarIcon(props) {
  return (
    <Icon name="star" {...props}>
      <path d="m12 4 2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z" />
    </Icon>
  );
}

export function PencilIcon(props) {
  return (
    <Icon name="pencil" {...props}>
      <path d="M4 20h4L19 9l-4-4L4 16z" />
      <path d="m13.5 6.5 4 4" />
    </Icon>
  );
}

export function RulerIcon(props) {
  return (
    <Icon name="ruler" {...props}>
      <path d="M3 8h18v8H3z" />
      <path d="M7 8v3" />
      <path d="M11 8v4" />
      <path d="M15 8v3" />
      <path d="M19 8v4" />
    </Icon>
  );
}

export function BanknoteIcon(props) {
  return (
    <Icon name="banknote" {...props}>
      <path d="M3 7h18v10H3z" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6 10v4" />
      <path d="M18 10v4" />
    </Icon>
  );
}

export function ClockIcon(props) {
  return (
    <Icon name="clock" {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Icon>
  );
}

export function BedIcon(props) {
  return (
    <Icon name="bed" {...props}>
      <path d="M3 6v13" />
      <path d="M3 14h18v5" />
      <path d="M3 17h18" />
      <path d="M6 11h4v3H6z" />
      <path d="M12 11h7a2 2 0 0 1 2 2v1" />
    </Icon>
  );
}

export function SendIcon(props) {
  return (
    <Icon name="send" {...props}>
      <path d="M21 3 10 14" />
      <path d="m21 3-7 18-4-7-7-4z" />
    </Icon>
  );
}

export function ImageIcon(props) {
  return (
    <Icon name="image" {...props}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="1.5" />
      <path d="m21 16-5-5-9 9" />
    </Icon>
  );
}

export function GridIcon(props) {
  return (
    <Icon name="grid" {...props}>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </Icon>
  );
}

export function UserIcon(props) {
  return (
    <Icon name="user" {...props}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </Icon>
  );
}

export function PlusIcon(props) {
  return (
    <Icon name="plus" {...props}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </Icon>
  );
}

export function LoadingIcon(props) {
  return (
    <Icon name="loading" {...props}>
      <path d="M21 12a9 9 0 1 1-9-9" />
    </Icon>
  );
}

export function BarChartIcon(props) {
  return (
    <Icon name="bar-chart" {...props}>
      <path d="M4 20h16" />
      <path d="M7 16v-5" />
      <path d="M12 16V6" />
      <path d="M17 16v-8" />
    </Icon>
  );
}

export function LogOutIcon(props) {
  return (
    <Icon name="log-out" {...props}>
      <path d="M9 4H5v16h4" />
      <path d="M14 8l4 4-4 4" />
      <path d="M18 12H9" />
    </Icon>
  );
}

export function BotIcon(props) {
  return (
    <Icon name="bot" {...props}>
      <circle cx="12" cy="4" r="1" />
      <path d="M12 5v3" />
      <rect x="4" y="8" width="16" height="12" rx="3" />
      <path d="M9 13v2" />
      <path d="M15 13v2" />
    </Icon>
  );
}

export function ShieldIcon(props) {
  return (
    <Icon name="shield" {...props}>
      <path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </Icon>
  );
}

export function DownloadIcon(props) {
  return (
    <Icon name="download" {...props}>
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M4 20h16" />
    </Icon>
  );
}

export function RotateIcon(props) {
  return (
    <Icon name="rotate" {...props}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </Icon>
  );
}

export function SearchIcon(props) {
  return (
    <Icon name="search" {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4.35-4.35" />
    </Icon>
  );
}

export function BookIcon(props) {
  return (
    <Icon name="book" {...props}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" />
      <path d="M4 5.5v16" />
      <path d="M8 7h8" />
      <path d="M8 11h6" />
    </Icon>
  );
}
