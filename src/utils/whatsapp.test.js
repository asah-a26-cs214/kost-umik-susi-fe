import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGeneralWaMessage,
  buildRoomWaMessage,
  buildRoomWhatsAppUrl,
  buildSurveyWaMessage,
  DEFAULT_PUBLIC_WEB_URL,
} from './whatsapp.js';

test('DEFAULT_PUBLIC_WEB_URL menunjuk ke domain publik kostumiksusi.live', () => {
  assert.equal(DEFAULT_PUBLIC_WEB_URL, 'https://kostumiksusi.live');
});

test('buildRoomWhatsAppUrl menyusun pesan sesuai acuan tanpa emoji/harga dan URL kostumiksusi.live saat localhost + API live', () => {
  const url = buildRoomWhatsAppUrl({
    serverWaUrl: 'https://wa.me/6281310892977?text=Halo%20Apakah%20kamar%20ini%20masih%20tersedia%3F',
    room: { code: 'A-1', room_type: 'AC', house: 'depan', price_monthly: 1000000 },
    pageOrigin: 'http://localhost:5173',
    apiBaseUrl: 'https://kost-umik-api-occyelso6q-et.a.run.app',
  });

  const parsed = new URL(url);
  const text = parsed.searchParams.get('text');
  assert.equal(parsed.pathname, '/6281310892977');
  assert.equal(
    text,
    'Halo, saya ingin bertanya tentang kamar A-1 (AC) di Kost Umik Susi. Apakah kamar ini masih tersedia?\nhttps://kostumiksusi.live/kamar/A-1',
  );
  assert.doesNotMatch(text, /Rp|1\.000\.000|Bangunan|👋|🙏|\*/);
});

test('buildRoomWhatsAppUrl mengganti teks dan domain a.run.app lama dari server dengan origin halaman publik', () => {
  const legacyServerText =
    'Halo pengelola *Kost Umik Susi* 👋\nSaya tertarik kamar B-16 (Non AC).\nhttps://kost-umik-web-occyelso6q-et.a.run.app/kamar/B-16';
  const url = buildRoomWhatsAppUrl({
    serverWaUrl: `https://wa.me/6281310892977?text=${encodeURIComponent(legacyServerText)}`,
    room: { code: 'B-16', room_type: 'Non AC' },
    pageOrigin: 'https://kostumiksusi.live',
  });

  const parsed = new URL(url);
  assert.equal(parsed.pathname, '/6281310892977');
  assert.equal(
    parsed.searchParams.get('text'),
    'Halo, saya ingin bertanya tentang kamar B-16 (Non AC) di Kost Umik Susi. Apakah kamar ini masih tersedia?\nhttps://kostumiksusi.live/kamar/B-16',
  );
});

test('buildRoomWhatsAppUrl selalu memakai format standar acuan walau property membawa template lama', () => {
  const url = buildRoomWhatsAppUrl({
    property: {
      name: 'Kost Umik Susi',
      whatsapp_number: '6281234567890',
      wa_message_template: 'Halo, cek kamar {kode} ({tipe}) dong!',
    },
    room: { code: 'A-2', room_type: 'AC', house: 'depan', price_monthly: 1000000 },
    pageOrigin: 'https://kostumiksusi.live',
  });

  const parsed = new URL(url);
  assert.equal(parsed.pathname, '/6281234567890');
  assert.equal(
    parsed.searchParams.get('text'),
    'Halo, saya ingin bertanya tentang kamar A-2 (AC) di Kost Umik Susi. Apakah kamar ini masih tersedia?\nhttps://kostumiksusi.live/kamar/A-2',
  );
});

test('buildRoomWaMessage, buildGeneralWaMessage, dan buildSurveyWaMessage ringkas dan bebas emoji', () => {
  assert.equal(
    buildRoomWaMessage({
      kostName: 'Kost Umik Susi',
      code: 'B-1',
      roomType: '',
      roomUrl: 'https://kostumiksusi.live/kamar/B-1',
    }),
    'Halo, saya ingin bertanya tentang kamar B-1 di Kost Umik Susi. Apakah kamar ini masih tersedia?\nhttps://kostumiksusi.live/kamar/B-1',
  );
  assert.equal(
    buildGeneralWaMessage('Kost Umik Susi'),
    'Halo, saya ingin bertanya tentang kamar di Kost Umik Susi.',
  );
  assert.equal(
    buildSurveyWaMessage('Kost Umik Susi'),
    'Halo, saya ingin menanyakan jadwal survei kamar di Kost Umik Susi.',
  );
});
