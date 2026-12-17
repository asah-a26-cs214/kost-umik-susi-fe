import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_NEW_ROOM_PATH,
  ADMIN_ROOMS_PATH,
  adminRoomEditPath,
  catalogCountText,
  emptyFilterText,
  formatMonthlyPriceLabel,
  getRoomCompleteness,
  isCatalogRoom,
  isRoomFormPath,
  parseMonthlyPriceInput,
  parsePanelStatusFilter,
  partitionAdminRooms,
  roomFactsText,
  roomListHref,
  roomSourceLabel,
  segmentKeyAction,
  showHiddenRoomsText,
  summarizeAdminRoomCompleteness,
} from './adminRooms.js';

describe('adminRooms utilities', () => {
  it('parses panel status filter query and falls back safely', () => {
    assert.equal(parsePanelStatusFilter(new URLSearchParams('status=tersedia')), 'available');
    assert.equal(parsePanelStatusFilter(new URLSearchParams('status=terisi')), 'occupied');
    assert.equal(parsePanelStatusFilter(new URLSearchParams('status=belum')), 'unconfirmed');
    assert.equal(parsePanelStatusFilter(new URLSearchParams('status=aneh')), null);
    assert.equal(parsePanelStatusFilter(new URLSearchParams('')), null);

    assert.equal(roomListHref(null), ADMIN_ROOMS_PATH);
    assert.equal(roomListHref('available'), '/admin/kamar?status=tersedia');
    assert.equal(roomListHref('occupied'), '/admin/kamar?status=terisi');
    assert.equal(roomListHref('unconfirmed'), '/admin/kamar?status=belum');
    assert.equal(adminRoomEditPath('A-1'), '/admin/kamar/A-1');
    assert.equal(ADMIN_NEW_ROOM_PATH, '/admin/kamar/baru');
  });

  it('detects room form paths cleanly', () => {
    assert.equal(isRoomFormPath('/admin/kamar'), false);
    assert.equal(isRoomFormPath('/admin/kamar/'), false);
    assert.equal(isRoomFormPath('/admin/kamar/baru'), true);
    assert.equal(isRoomFormPath('/admin/kamar/A-1'), true);
    assert.equal(isRoomFormPath('/admin/kamar/A-1/extra'), false);
    assert.equal(isRoomFormPath('/admin/indikator'), false);
  });

  it('partitions catalog, active drafts, and inactive rooms with exact counts', () => {
    const rooms = [
      { id: 1, code: 'A-1', is_active: true, verification_status: 'verified', status: 'available' },
      { id: 2, code: 'A-2', is_active: true, verification_status: 'verified', status: 'occupied' },
      { id: 3, code: 'A-3', is_active: true, verification_status: 'verified', status: 'unconfirmed' },
      { id: 4, code: 'C-1', is_active: true, verification_status: 'draft', status: 'available' },
      { id: 5, code: 'B-9', is_active: false, verification_status: 'verified', status: 'occupied' },
    ];

    assert.equal(isCatalogRoom(rooms[0]), true);
    assert.equal(isCatalogRoom(rooms[3]), false);
    assert.equal(isCatalogRoom(rooms[4]), false);

    const partitioned = partitionAdminRooms(rooms);
    assert.equal(partitioned.catalog.length, 3);
    assert.equal(partitioned.drafts.length, 1);
    assert.equal(partitioned.inactive.length, 1);
    assert.equal(partitioned.hiddenCount, 2);
    assert.deepEqual(partitioned.counts, {
      all: 3,
      available: 1,
      occupied: 1,
      unconfirmed: 1,
    });
  });

  it('computes room completeness excluding shared facilities, inactive, and simulated rooms', () => {
    const now = new Date('2026-12-17T00:00:00.000Z');
    const complete = getRoomCompleteness(
      {
        id: 1,
        code: 'A-1',
        is_active: true,
        data_source: 'admin',
        size_m2: 9,
        photos: [{ id: 1 }],
        facilities: [{ id: 1, name: 'Kasur' }],
        updated_at: '2026-12-10T00:00:00.000Z',
      },
      now,
    );
    assert.equal(complete.complete, true);
    assert.deepEqual(complete.reasons, []);

    const missing = getRoomCompleteness(
      {
        id: 2,
        code: 'B-1',
        is_active: true,
        data_source: 'admin',
        size_m2: null,
        photos: [],
        facilities: [{ id: 9, name: 'WiFi' }, { id: 10, name: 'Dapur bersama' }],
        updated_at: '2026-10-01T00:00:00.000Z',
      },
      now,
    );
    assert.equal(missing.complete, false);
    assert.deepEqual(missing.reasons, ['no_photo', 'no_size', 'no_facilities', 'stale']);

    const skippedInactive = getRoomCompleteness(
      { id: 3, code: 'Z-1', is_active: false, photos: [], size_m2: null, facilities: [] },
      now,
    );
    assert.equal(skippedInactive.skipped, true);

    const summary = summarizeAdminRoomCompleteness(
      [
        {
          id: 1,
          code: 'A-1',
          is_active: true,
          size_m2: 9,
          photos: [{ id: 1 }],
          facilities: [{ id: 1, name: 'Kasur' }],
          updated_at: '2026-12-10T00:00:00.000Z',
        },
        {
          id: 2,
          code: 'B-1',
          is_active: true,
          size_m2: null,
          photos: [],
          facilities: [],
          updated_at: '2026-12-10T00:00:00.000Z',
        },
      ],
      now,
    );
    assert.equal(summary.totalIncomplete, 1);
    assert.equal(summary.rooms[0].code, 'B-1');
  });

  it('handles keyboard navigation for radiogroup segments', () => {
    assert.deepEqual(segmentKeyAction('ArrowRight', 0, 3), { kind: 'focus', index: 1 });
    assert.deepEqual(segmentKeyAction('ArrowRight', 2, 3), { kind: 'focus', index: 0 });
    assert.deepEqual(segmentKeyAction('ArrowLeft', 0, 3), { kind: 'focus', index: 2 });
    assert.deepEqual(segmentKeyAction('Home', 2, 3), { kind: 'focus', index: 0 });
    assert.deepEqual(segmentKeyAction('End', 0, 3), { kind: 'focus', index: 2 });
    assert.deepEqual(segmentKeyAction('Enter', 1, 3), { kind: 'none' });
  });

  it('formats room facts, price labels, and dotted price input cleanly', () => {
    assert.equal(
      roomFactsText({ room_type: 'Kamar AC', has_ac: true, house: 'depan' }),
      'Kamar AC · Ada AC · Rumah depan',
    );
    assert.equal(
      roomFactsText({ room_type: 'Standar', has_ac: false, house: 'belakang' }),
      'Standar · Tanpa AC · Rumah belakang',
    );
    assert.equal(formatMonthlyPriceLabel(850000), 'Rp850.000/bln');
    assert.equal(formatMonthlyPriceLabel(null), 'Harga belum diisi');
    assert.equal(parseMonthlyPriceInput('1.200.000'), '1200000');
    assert.equal(parseMonthlyPriceInput('850000'), '850000');
    assert.equal(parseMonthlyPriceInput('12.5'), '12.5');
    assert.equal(catalogCountText(20), '20 kamar di katalog.');
    assert.equal(
      emptyFilterText('unconfirmed'),
      'Tidak ada kamar katalog berstatus belum terkonfirmasi.',
    );
    assert.equal(showHiddenRoomsText(2), 'Tampilkan kamar nonaktif (2)');
    assert.equal(roomSourceLabel('simulated'), 'Simulasi');
    assert.equal(roomSourceLabel('admin'), 'Pengelola');
  });
});
