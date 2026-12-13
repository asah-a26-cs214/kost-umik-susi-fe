import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRoomWhatsAppUrl } from './whatsapp.js';

test('buildRoomWhatsAppUrl menyempurnakan pesan polos dari server agar memuat kode, tipe, dan link kamar', () => {
  const url = buildRoomWhatsAppUrl({
    serverWaUrl: 'https://wa.me/6281310892977?text=Halo%20Apakah%20kamar%20ini%20masih%20tersedia%3F',
    room: { code: 'D-03', room_type: 'Kamar AC' },
    pageOrigin: 'https://kost-umik-web-occyelso6q-et.a.run.app',
  });

  const parsed = new URL(url);
  assert.equal(parsed.pathname, '/6281310892977');
  assert.equal(
    parsed.searchParams.get('text'),
    'Halo, saya ingin bertanya tentang kamar D-03 (Kamar AC) di Kost Umik Susi. Apakah kamar ini masih tersedia?\nhttps://kost-umik-web-occyelso6q-et.a.run.app/kamar/D-03',
  );
});

test('buildRoomWhatsAppUrl mempertahankan pesan server yang sudah memuat kode dan link', () => {
  const existingText =
    'Halo, saya ingin bertanya tentang kamar B-16 (Non AC) di Kost Umik Susi. Apakah kamar ini masih tersedia?\nhttps://kost-umik-web-occyelso6q-et.a.run.app/kamar/B-16';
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
    room: { code: 'D-01', room_type: 'Kamar AC' },
    pageOrigin: 'https://kost-umik-web-occyelso6q-et.a.run.app',
  });

  const parsed = new URL(url);
  assert.equal(parsed.pathname, '/6281234567890');
  assert.equal(
    parsed.searchParams.get('text'),
    'Halo, cek kamar D-01 (Kamar AC) dong!\nhttps://kost-umik-web-occyelso6q-et.a.run.app/kamar/D-01',
  );
});
