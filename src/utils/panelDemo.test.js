import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PANEL_DEMO_LABEL,
  PANEL_DEMO_SEED,
  getChatAnswersDemoData,
  getDashboardDemoData,
  getIndicatorsDemoData,
  getOccupancyCyclesDemoData,
  getOwnerSummaryDemoData,
  validateDemoEnvelope,
} from './panelDemo.js';

test('validateDemoEnvelope menolak payload tanpa is_simulated atau label wajib', () => {
  assert.equal(validateDemoEnvelope(null).valid, false);
  assert.equal(
    validateDemoEnvelope({ is_simulated: false, label: PANEL_DEMO_LABEL, seed: PANEL_DEMO_SEED })
      .valid,
    false,
  );
  assert.equal(
    validateDemoEnvelope({ is_simulated: true, label: 'Data asli', seed: PANEL_DEMO_SEED }).valid,
    false,
  );
  assert.equal(
    validateDemoEnvelope({ is_simulated: true, label: PANEL_DEMO_LABEL, seed: 42 }).valid,
    true,
  );
});

test('semua fixture demo panel valid, berlabel SIMULASI, dan berisi angka non-kosong', () => {
  const dash = getDashboardDemoData();
  assert.equal(dash.is_simulated, true);
  assert.equal(dash.label, PANEL_DEMO_LABEL);
  assert.equal(dash.summary.total_active, 20);
  assert.ok(dash.popularRooms.length >= 3);

  const summary = getOwnerSummaryDemoData();
  assert.equal(summary.is_simulated, true);
  assert.equal(summary.rooms.counted, 20);
  assert.equal(summary.action_brief.actions.length, 3);

  const ind = getIndicatorsDemoData();
  assert.equal(ind.is_simulated, true);
  assert.equal(ind.occupancy.months.length, 6);
  assert.equal(ind.traffic.by_source.length, 4);
  assert.equal(ind.traffic.total_wa_clicks, 36);
  assert.equal(ind.daily_series.length, 60);
  const last30 = ind.daily_series.slice(30);
  assert.equal(
    last30.reduce((sum, r) => sum + r.visits, 0),
    ind.traffic.total_visits,
  );
  assert.equal(
    last30.reduce((sum, r) => sum + r.wa_clicks, 0),
    ind.traffic.total_wa_clicks,
  );
  assert.ok(ind.chat.total_questions > 0);

  const cycles = getOccupancyCyclesDemoData();
  assert.equal(cycles.is_simulated, true);
  assert.ok(cycles.rows.length >= 6);
  assert.ok(cycles.rows[0].repeated_categories.length > 0);

  const chatDemo = getChatAnswersDemoData();
  assert.equal(chatDemo.is_simulated, true);
  assert.equal(chatDemo.label, PANEL_DEMO_LABEL);
  assert.ok(chatDemo.answers.length >= 4);
  assert.ok(chatDemo.answers.some((a) => a.is_fallback));
});
