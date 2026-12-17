import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import simulatedData from '../data/maintenanceBudget.simulated.json' with { type: 'json' };
import {
  MAINTENANCE_BUDGET_SIMULATION_LABEL,
  buildMaintenanceBudgetView,
  formatBudgetRupiah,
  formatYearMonthLabel,
} from './maintenanceBudget.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test('buildMaintenanceBudgetView matches verified reference simulation figures exactly', () => {
  const view = buildMaintenanceBudgetView(simulatedData);
  assert.equal(view.valid, true);
  assert.equal(view.label, MAINTENANCE_BUDGET_SIMULATION_LABEL);
  assert.equal(view.seed, 42);
  assert.equal(view.summary.totalCost, 28825000);
  assert.equal(view.headline.chosenMethod, 'Rata-rata 3 bulan');
  assert.equal(view.headline.estimateAmount, 1236667);
  assert.equal(view.headline.nextMonthLabel, 'Desember 2026');
  assert.equal(view.categoryBars[0].category, 'Air');
  assert.equal(view.categoryBars[0].amount, 7345000);
  assert.equal(view.acSchedule.checks_3m_total, 8);
  assert.equal(view.acSchedule.checks_6m_total, 4);
  assert.equal(view.folds.length, 12);
});

test('simulated maintenance schedule uses only SIM-XX codes and rejects unlabeled data', () => {
  for (const item of simulatedData.ac_schedule.items) {
    assert.match(item.room_code, /^SIM-\d{2}$/);
  }
  const invalid = buildMaintenanceBudgetView({ is_simulated: false, label: 'bukan simulasi' });
  assert.equal(invalid.valid, false);
});

test('MaintenanceBudgetForecastSection keeps analyst metrics inside closed details by default', () => {
  const src = fs.readFileSync(
    path.resolve(__dirname, '../components/panel/MaintenanceBudgetForecastSection.jsx'),
    'utf8',
  );
  const detailsIdx = src.indexOf('data-testid="maintenance-forecast-details"');
  assert.ok(detailsIdx > 0, 'Harus ada details tertutup untuk detail analis');
  const aboveDetails = src.slice(0, detailsIdx);
  assert.doesNotMatch(aboveDetails, /\b(MAE|RMSE|WAPE|Ridge)\b/);
  assert.match(src.slice(detailsIdx), /WAPE/);
  assert.match(src.slice(detailsIdx), /Ridge/);
  assert.equal(formatBudgetRupiah(1236666.67), 'Rp1.236.667');
  assert.equal(formatYearMonthLabel('2026-12', true), 'Desember 2026');
});
