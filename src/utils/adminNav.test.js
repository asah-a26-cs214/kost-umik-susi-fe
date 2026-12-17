import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ADMIN_HOME_PATH,
  ADMIN_INDICATORS_PATH,
  ADMIN_MORE_GROUPS,
  ADMIN_MORE_PATH,
  ADMIN_PRIMARY_NAV_ITEMS,
  ADMIN_ROOMS_PATH,
  ADMIN_SHARE_PATH,
  resolveActiveAdminNav,
} from './adminNav.js';

const here = dirname(fileURLToPath(import.meta.url));
const appSource = readFileSync(resolve(here, '../App.jsx'), 'utf8');

describe('adminNav configuration and active route resolution', () => {
  it('exposes exactly 5 primary navigation items shared by desktop sidebar and mobile bottom bar', () => {
    assert.deepEqual(
      ADMIN_PRIMARY_NAV_ITEMS.map(({ to, label }) => ({ to, label })),
      [
        { to: '/admin', label: 'Beranda' },
        { to: '/admin/kamar', label: 'Kamar' },
        { to: '/admin/indikator', label: 'Indikator' },
        { to: '/admin/bagikan', label: 'Bagikan' },
        { to: '/admin/lainnya', label: 'Lainnya' },
      ],
    );
  });

  it('organizes /admin/lainnya into the 3 expected titled groups with SIMULASI badges', () => {
    assert.deepEqual(
      ADMIN_MORE_GROUPS.map((g) => g.title),
      ['Konten kost', 'Pantau & analisis', 'Bantuan'],
    );

    const [contentGroup, monitorGroup, helpGroup] = ADMIN_MORE_GROUPS;

    assert.deepEqual(
      contentGroup.items.map(({ to, label }) => ({ to, label })),
      [
        { to: '/admin/faq', label: 'Biaya & aturan' },
        { to: '/admin/properti', label: 'Profil kost' },
        { to: '/admin/poster', label: 'Poster' },
      ],
    );

    assert.deepEqual(
      monitorGroup.items.map(({ to, label, badge }) => ({ to, label, badge: badge ?? null })),
      [
        { to: '/admin/ringkasan', label: 'Ringkasan', badge: null },
        { to: '/admin/chatbot', label: 'Riwayat chatbot', badge: null },
        { to: '/admin/perawatan', label: 'Perawatan', badge: null },
        { to: '/admin/prediksi-harga', label: 'Prediksi harga', badge: null },
        { to: '/admin/lab-promosi', label: 'Lab promosi', badge: 'SIMULASI' },
        { to: '/admin/analisis-tunggakan', label: 'Analisis tunggakan', badge: 'SIMULASI' },
      ],
    );

    assert.deepEqual(
      helpGroup.items.map(({ kind, to, href, label }) => ({
        kind,
        target: to ?? href ?? null,
        label,
      })),
      [
        { kind: 'link', target: '/admin/panduan', label: 'Panduan' },
        { kind: 'external', target: '/', label: 'Lihat katalog publik' },
        { kind: 'logout', target: null, label: 'Keluar' },
      ],
    );
  });

  it('highlights the right primary item and keeps Lainnya active for every page inside it', () => {
    assert.equal(resolveActiveAdminNav('/admin'), ADMIN_HOME_PATH);
    assert.equal(resolveActiveAdminNav('/admin/'), ADMIN_HOME_PATH);
    assert.equal(resolveActiveAdminNav('/admin?demo=1'), ADMIN_HOME_PATH);

    assert.equal(resolveActiveAdminNav('/admin/kamar'), ADMIN_ROOMS_PATH);
    assert.equal(resolveActiveAdminNav('/admin/kamar/baru'), ADMIN_ROOMS_PATH);
    assert.equal(resolveActiveAdminNav('/admin/kamar/A-1'), ADMIN_ROOMS_PATH);

    assert.equal(resolveActiveAdminNav('/admin/indikator'), ADMIN_INDICATORS_PATH);
    assert.equal(resolveActiveAdminNav('/admin/indikator?siklus=1'), ADMIN_INDICATORS_PATH);

    assert.equal(resolveActiveAdminNav('/admin/bagikan'), ADMIN_SHARE_PATH);

    const lainnyaPaths = [
      '/admin/lainnya',
      '/admin/faq',
      '/admin/properti',
      '/admin/poster',
      '/admin/ringkasan',
      '/admin/chatbot',
      '/admin/perawatan',
      '/admin/prediksi-harga',
      '/admin/lab-promosi',
      '/admin/analisis-tunggakan',
      '/admin/panduan',
    ];
    for (const path of lainnyaPaths) {
      assert.equal(
        resolveActiveAdminNav(path),
        ADMIN_MORE_PATH,
        `Expected ${path} to highlight ${ADMIN_MORE_PATH}`,
      );
    }
  });

  it('ensures every internal admin navigation route is registered in App.jsx without duplicates', () => {
    const internalRoutes = [
      ...ADMIN_PRIMARY_NAV_ITEMS.map((item) => item.to),
      ...ADMIN_MORE_GROUPS.flatMap((group) =>
        group.items.filter((item) => item.kind === 'link').map((item) => item.to),
      ),
    ];

    assert.equal(new Set(internalRoutes).size, internalRoutes.length, 'Duplicate admin nav route found');

    for (const route of internalRoutes) {
      if (route === '/admin') {
        assert.match(appSource, /<Route\s+index\s+element=\{<DashboardPage\s*\/>\}/);
        continue;
      }
      const relative = route.replace(/^\/admin\//, '');
      assert.ok(
        appSource.includes(`path="${relative}"`),
        `Route "${route}" (path="${relative}") must be registered in src/App.jsx`,
      );
    }
  });
});
