import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  INDICATOR_EMPTY_CLICKS_MESSAGE,
  INDICATOR_EMPTY_VISITS_MESSAGE,
  INDICATOR_NO_COMPARISON_LABEL,
  addWibDays,
  buildIndicatorActionItems,
  buildIndicatorSummaryCards,
  buildSourceClickBars,
  buildWeeklyClickSeries,
  computePrevious30dComparison,
  formatShortWibRange,
  parseDailyRecapCsv,
} from './indicatorsOverview.js';
import { getDashboardDemoData, getIndicatorsDemoData } from './panelDemo.js';

test('parseDailyRecapCsv mengurai rekap harian WIB dan mengabaikan baris saringan_harian', () => {
  const csv = [
    'tanggal,sumber,kunjungan,klik,saringan,masa_uji_coba',
    '2026-12-14,poster,4,1,,tidak',
    '2026-12-14,bagikan,6,2,,tidak',
    '2026-12-14,tautan,2,0,,tidak',
    '2026-12-14,langsung,3,1,,tidak',
    '2026-12-14,saringan_harian,,,ac=2;kmd=1;rumah=0;tersedia=1,tidak',
    '2026-12-15,poster,5,2,,tidak',
    'baris-rusak',
  ].join('\n');

  const rows = parseDailyRecapCsv(csv);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].day, '2026-12-14');
  assert.equal(rows[0].visits, 15);
  assert.equal(rows[0].waClicks, 4);
  assert.equal(rows[1].day, '2026-12-15');
  assert.equal(rows[1].visits, 5);
  assert.equal(rows[1].waClicks, 2);
});

test('computePrevious30dComparison mengembalikan hasComparison=false bila riwayat belum cukup 60 hari', () => {
  const shortRows = [
    { day: '2026-11-20', visits: 10, waClicks: 2 },
    { day: '2026-12-15', visits: 12, waClicks: 3 },
  ];
  const comp = computePrevious30dComparison(shortRows, '2026-11-16', '2026-12-15');
  assert.equal(comp.hasComparison, false);
  assert.equal(comp.previousStart, '2026-10-17');
  assert.equal(comp.previousEnd, '2026-11-15');
});

test('computePrevious30dComparison menghitung arah naik/turun/sama ketika 60 hari riwayat tersedia', () => {
  const demo = getIndicatorsDemoData();
  const comp = computePrevious30dComparison(
    demo.daily_series,
    demo.traffic.period.start,
    demo.traffic.period.end,
    { visits: demo.traffic.total_visits, waClicks: demo.traffic.total_wa_clicks },
  );

  assert.equal(comp.hasComparison, true);
  assert.equal(comp.previousVisits, 144);
  assert.equal(comp.currentVisits, 168);
  assert.equal(comp.visitsDiff, 24);
  assert.equal(comp.visitsDirection, 'up');

  assert.equal(comp.previousClicks, 28);
  assert.equal(comp.currentClicks, 36);
  assert.equal(comp.clicksDiff, 8);
  assert.equal(comp.clicksDirection, 'up');

  // Uji arah turun dan sama
  const downComp = computePrevious30dComparison(
    demo.daily_series,
    demo.traffic.period.start,
    demo.traffic.period.end,
    { visits: 144, waClicks: 20 },
  );
  assert.equal(downComp.visitsDirection, 'same');
  assert.equal(downComp.clicksDirection, 'down');
  assert.equal(downComp.clicksDiff, -8);
});

test('buildWeeklyClickSeries membentuk 4 blok 7 hari WIB yang tepat', () => {
  const demo = getIndicatorsDemoData();
  const weekly = buildWeeklyClickSeries(demo.daily_series, '2026-12-15', 4);
  assert.equal(weekly.points.length, 4);
  assert.deepEqual(
    weekly.points.map((p) => p.clicks),
    [6, 8, 10, 11],
  );
  assert.equal(weekly.totalClicks, 35);
  assert.equal(weekly.maxClicks, 11);
  assert.equal(weekly.hasAnyClicks, true);
  assert.equal(weekly.points[0].shortLabel, '18–24 Nov');
  assert.equal(weekly.points[1].shortLabel, '25 Nov–1 Des');
  assert.equal(weekly.points[3].shortLabel, '9–15 Des');
});

test('buildIndicatorSummaryCards menghasilkan tepat 4 kartu jujur saat data kosong dan saat demo', () => {
  const emptyCards = buildIndicatorSummaryCards({
    occupancy: { has_real_verified_rooms: false, months: [], vacant_rooms: [] },
    traffic: { total_visits: 0, total_wa_clicks: 0, by_source: [] },
    summaryData: {
      summary: { total_active: 0, available: 0, occupied: 0, unconfirmed: 0 },
      overdueAvailableRooms: [],
      pendingMaintenance: { total: 0, oldest: [] },
      incompleteRooms: { total_incomplete: 0, rooms: [] },
    },
    comparison: { hasComparison: false },
  });

  assert.equal(emptyCards.length, 4);
  assert.equal(emptyCards[1].value, '0');
  assert.equal(emptyCards[1].meaning, INDICATOR_EMPTY_CLICKS_MESSAGE);
  assert.equal(emptyCards[1].trend.text, INDICATOR_NO_COMPARISON_LABEL);
  assert.equal(emptyCards[2].meaning, INDICATOR_EMPTY_VISITS_MESSAGE);
  assert.equal(emptyCards[2].trend.text, INDICATOR_NO_COMPARISON_LABEL);
  assert.equal(emptyCards[3].value, '0');
  assert.equal(emptyCards[3].trend.text, INDICATOR_NO_COMPARISON_LABEL);

  const demoInd = getIndicatorsDemoData();
  const demoDash = getDashboardDemoData();
  const comp = computePrevious30dComparison(
    demoInd.daily_series,
    demoInd.traffic.period.start,
    demoInd.traffic.period.end,
    { visits: demoInd.traffic.total_visits, waClicks: demoInd.traffic.total_wa_clicks },
  );
  const demoCards = buildIndicatorSummaryCards({
    occupancy: demoInd.occupancy,
    traffic: demoInd.traffic,
    summaryData: demoDash,
    comparison: comp,
  });

  assert.equal(demoCards.length, 4);
  assert.equal(demoCards[0].value, '4 / 15');
  assert.equal(demoCards[1].value, '36');
  assert.equal(demoCards[1].trend.direction, 'up');
  assert.match(demoCards[1].trend.text, /Naik 8 klik dibanding 30 hari sebelumnya/);
  assert.equal(demoCards[2].value, '168');
  assert.equal(demoCards[2].trend.direction, 'up');
  assert.match(demoCards[2].trend.text, /Naik 24 kunjungan dibanding 30 hari sebelumnya/);
  assert.equal(demoCards[3].value, '5');
  assert.match(demoCards[3].meaning, /2 data belum lengkap/);
  assert.match(demoCards[3].meaning, /1 tanggal tersedia lewat/);
  assert.match(demoCards[3].meaning, /2 perawatan terbuka/);
});

test('buildIndicatorActionItems memilih maksimal 3 tindakan konkret dengan tombol langsung', () => {
  const demoInd = getIndicatorsDemoData();
  const demoDash = getDashboardDemoData();
  const actions = buildIndicatorActionItems({
    summaryData: demoDash,
    occupancy: demoInd.occupancy,
    traffic: demoInd.traffic,
    chat: demoInd.chat,
  });

  assert.equal(actions.length, 3);
  assert.equal(actions[0].id, 'overdue-available');
  assert.match(actions[0].to, /^\/admin\/kamar/);
  assert.equal(actions[1].id, 'maintenance');
  assert.equal(actions[1].to, '/admin/perawatan?status=belum-selesai');
  assert.equal(actions[2].id, 'unconfirmed');
  assert.equal(actions[2].to, '/admin/kamar');

  // Kondisi hanya ada kunjungan tanpa klik WA & 0 masalah lain
  const onlyVisits = buildIndicatorActionItems({
    summaryData: {
      summary: { total_active: 10, available: 0, occupied: 10, unconfirmed: 0 },
      overdueAvailableRooms: [],
      pendingMaintenance: { total: 0, oldest: [] },
      incompleteRooms: { total_incomplete: 0, rooms: [] },
      faqDraftCount: 0,
    },
    occupancy: { vacant_rooms: [] },
    traffic: { total_visits: 25, total_wa_clicks: 0 },
    chat: { unanswered_topics: [] },
  });
  assert.equal(onlyVisits.length, 1);
  assert.equal(onlyVisits[0].id, 'visits-no-clicks');
  assert.equal(onlyVisits[0].to, '/admin/kamar');

  // Kondisi semua beres -> 0 tindakan
  const clean = buildIndicatorActionItems({
    summaryData: {
      summary: { total_active: 10, available: 0, occupied: 10, unconfirmed: 0 },
      overdueAvailableRooms: [],
      pendingMaintenance: { total: 0, oldest: [] },
      incompleteRooms: { total_incomplete: 0, rooms: [] },
      faqDraftCount: 0,
    },
    occupancy: { vacant_rooms: [] },
    traffic: { total_visits: 0, total_wa_clicks: 0 },
    chat: { unanswered_topics: [] },
  });
  assert.equal(clean.length, 0);
});

test('buildSourceClickBars menyusun 4 sumber tetap dengan skala 0-based dan pemenang jelas', () => {
  const demoInd = getIndicatorsDemoData();
  const result = buildSourceClickBars(demoInd.traffic);
  assert.equal(result.bars.length, 4);
  assert.equal(result.totalClicks, 36);
  assert.equal(result.hasAnyClicks, true);
  const top = result.bars.find((b) => b.isTop);
  assert.equal(top?.source, 'bagikan');
  assert.equal(top?.widthPct, 100);

  const empty = buildSourceClickBars({ by_source: [] });
  assert.equal(empty.hasAnyClicks, false);
  assert.deepEqual(
    empty.bars.map((b) => b.widthPct),
    [0, 0, 0, 0],
  );
});

test('addWibDays dan formatShortWibRange bekerja akurat lintas bulan dan tahun', () => {
  assert.equal(addWibDays('2026-12-30', 3), '2027-01-02');
  assert.equal(formatShortWibRange('2026-11-18', '2026-11-24'), '18–24 Nov');
  assert.equal(formatShortWibRange('2026-11-25', '2026-12-01'), '25 Nov–1 Des');
});

test('AdminIndicatorsPage menutup bagian Rincian secara bawaan dan menjaga tampilan utama bebas istilah statistik', () => {
  const pageSrc = readFileSync(
    new URL('../pages/AdminIndicatorsPage.jsx', import.meta.url),
    'utf8',
  );
  const detailsIdx = pageSrc.indexOf('data-testid="indicator-details"');
  assert.ok(detailsIdx > 0, 'Harus memiliki bagian Rincian dengan data-testid="indicator-details"');

  const detailsTag = pageSrc.slice(Math.max(0, detailsIdx - 120), detailsIdx + 120);
  assert.doesNotMatch(detailsTag, /\bopen\s*=\s*\{true\}|\sopen\s*>/, 'Rincian harus tertutup bawaan');

  const topSection = pageSrc.slice(0, detailsIdx);
  for (const jargon of [
    /nilai p/i,
    /interval kepercayaan/i,
    /signifikansi/i,
    /deviasi/i,
    /korelasi/i,
    /regresi/i,
    /\bmedian\b/i,
    /\bproporsi\b/i,
    /\brasio\b/i,
  ]) {
    assert.doesNotMatch(
      topSection,
      jargon,
      `Istilah statistik ${jargon} tidak boleh muncul di tampilan utama sebelum Rincian`,
    );
  }
});
