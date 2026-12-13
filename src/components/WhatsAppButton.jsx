import { useState, useEffect } from 'react';
import WhatsAppIcon from './WhatsAppIcon';
import { getPropertySettings, trackRoomEvent } from '../services/api';
import { buildRoomWhatsAppUrl } from '../utils/whatsapp';

export default function WhatsAppButton({ room, className = '', iconOnlyMobile = false }) {
  const serverWaUrl = room?.whatsapp_url || null;
  const [property, setProperty] = useState(null);
  const [loaded, setLoaded] = useState(Boolean(serverWaUrl));

  useEffect(() => {
    if (serverWaUrl) return;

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
  }, [serverWaUrl]);

  const sizeClasses = iconOnlyMobile
    ? 'w-12 h-12 sm:w-auto sm:min-h-12 sm:py-3 sm:px-5'
    : 'min-h-12 py-3 px-5';
  const labelClasses = iconOnlyMobile ? 'hidden sm:inline' : '';

  if (!loaded) {
    return (
      <button
        type="button"
        disabled
        aria-label="Memuat WhatsApp"
        className={`inline-flex items-center justify-center gap-2 ${sizeClasses} bg-[#2563EB]/60 text-white font-semibold rounded-xl cursor-wait ${className}`}
      >
        <WhatsAppIcon className="w-5 h-5" />
        <span className={labelClasses}>Memuat WhatsApp...</span>
      </button>
    );
  }

  const pageOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const waUrl = buildRoomWhatsAppUrl({
    serverWaUrl,
    property,
    room,
    pageOrigin,
    publicWebUrl: import.meta.env.VITE_PUBLIC_WEB_URL || '',
    apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '',
  });

  if (!waUrl) {
    return (
      <button
        type="button"
        disabled
        aria-label="Nomor WhatsApp belum tersedia"
        className={`inline-flex items-center justify-center gap-2 ${sizeClasses} bg-slate-300 text-slate-600 font-semibold rounded-xl cursor-not-allowed ${className}`}
      >
        <WhatsAppIcon className="w-5 h-5" />
        <span className={labelClasses}>Nomor WhatsApp belum tersedia</span>
      </button>
    );
  }

  return (
    <a
      href={waUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Tanya pengelola via WhatsApp"
      title="Tanya pengelola via WhatsApp"
      onClick={() => trackRoomEvent(room.code, 'wa_click')}
      className={`inline-flex items-center justify-center gap-2 ${sizeClasses} bg-[#2563EB] hover:bg-[#1D4ED8] active:bg-[#1E40AF] text-white font-bold rounded-xl shadow-xs transition-colors ${className}`}
    >
      <WhatsAppIcon className="w-5 h-5" />
      <span className={labelClasses}>Tanya pengelola via WhatsApp</span>
    </a>
  );
}
