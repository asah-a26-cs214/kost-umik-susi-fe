import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import simulatedData from '../data/arrearsAnalysis.simulated.json' with { type: 'json' };
import {
  ARREARS_SIMULATION_LABEL,
  buildArrearsAnalysisView,
  filterSampleContractsByGroup,
} from './arrearsAnalysis.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test('buildArrearsAnalysisView matches reference K-Means clustering counts and metrics', () => {
  const view = buildArrearsAnalysisView(simulatedData);
  assert.equal(view.valid, true);
  assert.equal(view.label, ARREARS_SIMULATION_LABEL);
  assert.equal(view.totalContracts, 200);
  assert.equal(view.chosenMethod, 'K-Means');

  const sumSizes = view.groups.reduce((acc, g) => acc + g.size, 0);
  assert.equal(sumSizes, 200);

  const byKey = Object.fromEntries(view.groups.map((g) => [g.key, g]));
  assert.equal(byKey.berisiko.size, 37);
  assert.equal(byKey.sering_telat.size, 86);
  assert.equal(byKey.tepat_waktu.size, 77);
  assert.equal(byKey.berisiko.laterLateOutOfTen, '9 dari 10');
  assert.equal(byKey.sering_telat.laterLateOutOfTen, '6 dari 10');
  assert.equal(byKey.tepat_waktu.laterLateOutOfTen, '1 dari 10');
  assert.equal(view.methodComparison.length, 2);
});

test('simulated contracts contain only SIM-XXXX IDs with zero real tenant data or WhatsApp links', () => {
  const rawJson = JSON.stringify(simulatedData);
  assert.doesNotMatch(rawJson, /wa\.me|whatsapp|@|(?:^|[^\d.])(?:08|628)\d{8,11}\b/i);

  const view = buildArrearsAnalysisView(simulatedData);
  assert.equal(view.sampleContracts.length, 15);
  for (const item of view.sampleContracts) {
    assert.match(item.contract_id, /^SIM-\d{4}$/);
  }
  assert.equal(filterSampleContractsByGroup(view.sampleContracts, 'berisiko').length, 5);
  assert.equal(filterSampleContractsByGroup(view.sampleContracts, 'sering_telat').length, 5);
  assert.equal(filterSampleContractsByGroup(view.sampleContracts, 'tepat_waktu').length, 5);
  assert.equal(buildArrearsAnalysisView({ is_simulated: false }).valid, false);
});

test('AdminArrearsAnalysisPage has no auto-WhatsApp links and isolates technical jargon inside closed details', () => {
  const src = fs.readFileSync(
    path.resolve(__dirname, '../pages/AdminArrearsAnalysisPage.jsx'),
    'utf8',
  );
  assert.doesNotMatch(src, /wa\.me|api\.whatsapp\.com|WhatsAppButton/i);
  const detailsIdx = src.indexOf('data-testid="arrears-analyst-details"');
  assert.ok(detailsIdx > 0, 'Harus ada bagian Detail untuk analis tertutup bawaan');
  const aboveDetails = src.slice(0, detailsIdx);
  assert.doesNotMatch(
    aboveDetails,
    /\b(Silhouette|Davies-Bouldin|Calinski-Harabasz|ARI|StandardScaler|Agglomerative|Euclidean|Ward)\b/i,
  );
  assert.match(src.slice(detailsIdx), /Silhouette/);
  assert.match(src.slice(detailsIdx), /Agglomerative/);
});
