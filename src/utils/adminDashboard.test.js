import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDashboardAttentionItems,
  computeDashboardCounts,
  draftCountText,
  normalizeDashboardMostAsked,
  normalizeDashboardWaClicks,
  selectRecentCatalogRooms,
} from './adminDashboard.js';
import { getDashboardDemoData } from './panelDemo.js';

describe('adminDashboard utilities', () => {
  it('computes catalog counts, draft count, and selects up to 6 recent verified active rooms', () => {
    const rooms = [
      { id: 1, code: 'A-1', status: 'available', verification_status: 'verified', is_active: true, updated_at: '2026-12-17T03:00:00Z' },
      { id: 2, code: 'A-2', status: 'occupied', verification_status: 'verified', is_active: true, updated_at: '2026-12-16T03:00:00Z' },
      { id: 3, code: 'B-1', status: 'unconfirmed', verification_status: 'verified', is_active: true, updated_at: '2026-12-15T03:00:00Z' },
      { id: 4, code: 'C-1', status: 'unconfirmed', verification_status: 'draft', is_active: true, updated_at: '2026-12-17T09:00:00Z' },
      { id: 5, code: 'D-1', status: 'available', verification_status: 'verified', is_active: false, updated_at: '2026-12-17T10:00:00Z' },
    ];

    const counts = computeDashboardCounts(rooms);
    assert.deepEqual(counts.catalog, { all: 3, available: 1, occupied: 1, unconfirmed: 1 });
    assert.equal(counts.draftsCount, 1);
    assert.equal(counts.inactiveCount, 1);
    assert.equal(draftCountText(0), 'Tidak ada draf.');
    assert.equal(draftCountText(1), '1 kamar draf belum tampil di katalog.');

    const recent = selectRecentCatalogRooms(rooms, 6);
    assert.deepEqual(
      recent.map((r) => r.code),
      ['A-1', 'A-2', 'B-1'],
    );
  });

  it('normalizes both live API and demo WhatsApp click payloads cleanly', () => {
    const live = normalizeDashboardWaClicks({
      total: 24,
      period_start: '2026-11-18',
      period_end: '2026-12-17',
    });
    assert.equal(live.total, 24);
    assert.equal(live.shortPeriod, '30 hari terakhir');
    assert.match(live.longPeriod, /30 hari terakhir/);

    const demo = getDashboardDemoData();
    const demoNormalized = normalizeDashboardWaClicks(demo.waClicks30d);
    assert.equal(demoNormalized.total, 64);
    assert.match(demoNormalized.longPeriod, /16 Nov/);
  });

  it('builds attention items in reference priority order and merges draft + incomplete rooms', () => {
    const rooms = [
      { id: 1, code: 'A-1', status: 'available', verification_status: 'verified', is_active: true },
      { id: 2, code: 'C-01', status: 'unconfirmed', verification_status: 'draft', is_active: true },
      { id: 3, code: 'C-02', status: 'unconfirmed', verification_status: 'draft', is_active: true },
    ];
    const counts = computeDashboardCounts(rooms);

    const items = buildDashboardAttentionItems({
      counts,
      overdueAvailableRooms: [{ id: 10, code: 'A-2', available_from: '2026-12-10' }],
      pendingMaintenance: {
        total: 2,
        oldest: [{ location: 'A-2', open_days: 5 }],
      },
      incompleteRooms: {
        total_incomplete: 2,
        rooms: [
          { id: 2, code: 'C-01', verification_status: 'draft', reasons: ['no_photo', 'no_size'] },
          { id: 1, code: 'A-1', verification_status: 'verified', reasons: ['stale'] },
        ],
      },
      faqDraftCount: 1,
      property: { whatsapp_number: '6281234567890', maps_url: 'https://maps.google.com', official_data_from: null },
      isDemo: false,
    });

    assert.deepEqual(
      items.map((item) => item.kind),
      ['expired-date', 'maintenance', 'rooms-to-finish', 'faq-draft', 'official-date', 'share'],
    );
    assert.equal(items[0].href, '/admin/kamar/A-2');
    assert.equal(items[2].details.length, 3);
    assert.deepEqual(
      items[2].details.map((d) => d.code),
      ['A-1', 'C-01', 'C-02'],
    );
    assert.equal(items[2].details[2].isDraft, true);
  });

  it('emits failure items instead of silent zeros when partial reads fail', () => {
    const items = buildDashboardAttentionItems({
      counts: { catalog: { all: 0, available: 0, occupied: 0, unconfirmed: 0 }, drafts: [] },
      errors: { property: true },
    });
    assert.equal(items.length, 1);
    assert.equal(items[0].failed, true);
    assert.equal(items[0].kind, 'official-date');
  });

  it('normalizes most-asked rooms for both live and demo modes', () => {
    const demo = getDashboardDemoData();
    const res = normalizeDashboardMostAsked(demo.popularRooms, demo.popularMeta, { isDemo: true });
    assert.equal(res.state, 'ready');
    assert.equal(res.rooms.length, 3);
    assert.equal(res.rooms[0].whatsappClicks, 18);
    assert.equal(res.rooms[0].isSimulated, true);

    const empty = normalizeDashboardMostAsked([], null);
    assert.equal(empty.state, 'empty');
  });
});
