import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRoomWhatsAppUrl, DEFAULT_PUBLIC_WEB_URL } from './whatsapp.js';

test('buildRoomWhatsAppUrl menyusun pesan rapi dengan rincian kamar dan URL publik saat di localhost + API live', () => {
  const url = buildRoomWhatsAppUrl({
    serverWaUrl: 'https://wa.me/6281310892977?text=Halo%20Apakah%20kamar%20ini%20masih%20tersedia%3F',
    room: { code: 'C-01', room_type: 'Non AC', house: 'depan', price_monthly: 600000 },
    pageOrigin: 'http://localhost:5173',
    apiBaseUrl: 'https://kost-umik-api-occyelso6q-et.a.run.app',
  });

  const parsed = new URL(url);
  const text = parsed.searchParams.get('text');
  assert.equal(parsed.pathname, '/6281310892977');
  assert.match(text, /Halo pengelola \*Kost Umik Susi\*/);
  assert.match(text, /\*Kode Kamar:\* C-01/);
  assert.match(text, /\*Tipe:\* Non AC \(Bangunan Depan\)/);
  assert.match(text, /\*Harga:\* Rp600\.000 \/ bulan/);
  assert.ok(text.endsWith(`${DEFAULT_PUBLIC_WEB_URL}/kamar/C-01`));
});

test('buildRoomWhatsAppUrl mempertahankan pesan server yang sudah memuat kode dan link', () => {
  const existingText =
    'Halo pengelola *Kost Umik Susi* 👋\nSaya tertarik kamar B-16 (Non AC).\nhttps://kost-umik-web-occyelso6q-et.a.run.app/kamar/B-16';
  const url = buildRoomWhatsAppUrl({
    serverWaUrl: `https://wa.me/6281310892977?text=${encodeURIComponent(existingText)}`,
    room: { code: 'B-16', room_type: 'Non AC' },
    pageOrigin: 'http://localhost:5173',
  });

  const parsed = new URL(url);
  assert.equal(parsed.searchParams.get('text'), existingText);
});

test('buildRoomWhatsAppUrl bekerja pada mode fallback property lokal', () => {
  const url = buildRoomWhatsAppUrl({
    property: {
      name: 'Kost Umik Susi',
      whatsapp_number: '6281234567890',
      wa_message_template: 'Halo, cek kamar {kode} ({tipe}) dong!',
    },
    room: { code: 'D-01', room_type: 'Kamar AC', house: 'depan', price_monthly: 850000 },
    pageOrigin: 'https://kost-umik-web-occyelso6q-et.a.run.app',
  });

  const parsed = new URL(url);
  assert.equal(parsed.pathname, '/6281234567890');
  assert.equal(
    parsed.searchParams.get('text'),
    'Halo, cek kamar D-01 (Kamar AC) dong!\nhttps://kost-umik-web-occyelso6q-et.a.run.app/kamar/D-01',
  );
});
