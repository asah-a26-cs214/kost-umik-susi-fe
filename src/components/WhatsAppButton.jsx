import { useState, useEffect } from 'react';
import { getPropertySettings, trackRoomEvent } from '../services/api';
import { resolveTrafficSource } from '../utils/trafficAttribution';
import { buildRoomWhatsAppUrl } from '../utils/whatsapp';
import { WHATSAPP_MISSING_NOTE } from '../utils/roomStatus';
import { MessageIcon } from './ui/Icons';
import { buttonClass } from './ui/buttonClass';

export default function WhatsAppButton({
  room,
  property: initialProperty = null,
  className = '',
  compactMobileLabel = false,
}) {
  const serverWaUrl = room?.whatsapp_url || null;
  const [property, setProperty] = useState(initialProperty);
  const [loaded, setLoaded] = useState(Boolean(serverWaUrl || initialProperty));

  useEffect(() => {
    if (serverWaUrl || initialProperty) return;

    let active = true;
    getPropertySettings()
      .then((data) => {
        if (active) setProperty(data);
      })
      .catch(() => {
        if (active) setProperty(null);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [serverWaUrl, initialProperty]);

  if (!loaded) {
    return (
      <button
        type="button"
        disabled
        aria-label="Memuat WhatsApp"
        className={`${buttonClass({ variant: 'primary', size: 'lg' })} opacity-60 ${className}`}
      >
        <MessageIcon className="h-5 w-5 shrink-0" />
        <span>Memuat…</span>
      </button>
    );
  }

  const pageOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const waUrl = buildRoomWhatsAppUrl({
    serverWaUrl,
    property: initialProperty || property,
    room,
    pageOrigin,
    publicWebUrl: import.meta.env.VITE_PUBLIC_WEB_URL || '',
    apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '',
  });

  if (!waUrl) {
    return (
      <p
        data-testid="whatsapp-missing"
        className="min-w-0 flex-1 py-2 text-center text-[13px] leading-5 font-semibold text-ink-2"
      >
        {WHATSAPP_MISSING_NOTE}
      </p>
    );
  }

  const buttonClasses = compactMobileLabel
    ? `inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-center text-[14px] leading-5 font-semibold text-surface shadow-front transition-colors hover:bg-primary-strong md:px-5 lg:min-h-[52px] ${className}`
    : `${buttonClass({ variant: 'primary', size: 'lg' })} shadow-front ${className}`;

  return (
    <a
      href={waUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Tanya lewat WhatsApp"
      data-testid="room-whatsapp-button"
      onClick={() => trackRoomEvent(room.code, 'wa_click', resolveTrafficSource())}
      className={buttonClasses}
    >
      <MessageIcon className="h-5 w-5 shrink-0" />
      {compactMobileLabel ? (
        <>
          <span className="md:hidden">
            <span className="sr-only">Tanya lewat </span>
            WhatsApp
          </span>
          <span className="hidden md:inline">Tanya kamar ini lewat WhatsApp</span>
        </>
      ) : (
        <span>Tanya kamar ini lewat WhatsApp</span>
      )}
    </a>
  );
}
