export const DEFAULT_ROOM_WA_TEMPLATE =
  'Halo, saya ingin bertanya tentang kamar {kode} ({tipe}) di {kost}. Apakah kamar ini masih tersedia?';

function parseWaMeUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return { phone: '', text: '' };
  try {
    const parsed = new URL(rawUrl);
    if (!/wa\.me$/i.test(parsed.hostname)) return { phone: '', text: '' };
    const phone = parsed.pathname.replace(/[^0-9]/g, '');
    const text = parsed.searchParams.get('text') || '';
    return { phone, text };
  } catch {
    return { phone: '', text: '' };
  }
}

export function buildRoomDetailUrl(code, origin = '') {
  const cleanOrigin = String(origin || '').trim().replace(/\/$/, '');
  if (!cleanOrigin || !code) return '';
  return `${cleanOrigin}/kamar/${encodeURIComponent(code)}`;
}

/**
 * Membentuk URL wa.me yang selalu hidup dan informatif:
 * memuat kode kamar, tipe kamar, nama kost, dan tautan halaman detail kamar
 * (agar WhatsApp dapat menampilkan kartu pratinjau foto & deskripsi kamar).
 */
export function buildRoomWhatsAppUrl({
  serverWaUrl = null,
  property = null,
  room = null,
  pageOrigin = '',
}) {
  if (!room?.code) return null;

  const parsedServer = parseWaMeUrl(serverWaUrl);
  const phone =
    parsedServer.phone || String(property?.whatsapp_number || '').replace(/[^0-9]/g, '');
  if (!phone) return null;

  const propertyName = property?.name?.trim() || 'Kost Umik Susi';
  const roomUrl = buildRoomDetailUrl(room.code, pageOrigin);
  const hasCodeInServerText =
    parsedServer.text &&
    parsedServer.text.toLowerCase().includes(String(room.code).toLowerCase());

  let text;
  if (hasCodeInServerText) {
    text = parsedServer.text.trim();
  } else {
    const rawTemplate = (property?.wa_message_template || '').trim();
    const hasPlaceholders = /\{(kode|code|tipe|room_type)\}/i.test(rawTemplate);
    const template = hasPlaceholders ? rawTemplate : DEFAULT_ROOM_WA_TEMPLATE;

    text = template
      .replaceAll('{kode}', room.code)
      .replaceAll('{code}', room.code)
      .replaceAll('{tipe}', room.room_type || '')
      .replaceAll('{room_type}', room.room_type || '')
      .replaceAll('{kost}', propertyName)
      .replaceAll('{nama_kost}', propertyName)
      .replaceAll('{url}', roomUrl)
      .trim();
  }

  const alreadyHasUrl = /https?:\/\/\S+/i.test(text);
  if (roomUrl && !alreadyHasUrl) {
    text = `${text}\n${roomUrl}`;
  }

  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
