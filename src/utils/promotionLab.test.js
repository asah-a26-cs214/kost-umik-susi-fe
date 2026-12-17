import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PROMO_LAB_DEFAULTS,
  PROMO_LAB_SIMULATION_LABEL,
  buildPlainPromoSummary,
  buildSimulationCsv,
  evaluateExperimentScenario,
  formatPer100Id,
  formatPer100Label,
  planTwoProportionExperiment,
  runPromotionExperimentLab,
  validateExperimentDesign,
} from './promotionLab.js';

const here = dirname(fileURLToPath(import.meta.url));

test('validateExperimentDesign menolak proporsi tidak sah, pA === pB, dan power <= 0.5', () => {
  const same = validateExperimentDesign({ ...PROMO_LAB_DEFAULTS, pA: 0.1, pB: 0.1 });
  assert.equal(same.valid, false);
  assert.ok(same.errors.pB);

  const badPower = validateExperimentDesign({ ...PROMO_LAB_DEFAULTS, power: 0.5 });
  assert.equal(badPower.valid, false);
  assert.ok(badPower.errors.power);

  const badProb = validateExperimentDesign({ ...PROMO_LAB_DEFAULTS, pA: 0, pB: 1.2 });
  assert.equal(badProb.valid, false);
  assert.ok(badProb.errors.pA);
  assert.ok(badProb.errors.pB);
});

test('planTwoProportionExperiment menghasilkan ukuran sampel minimum tepat 686 per kelompok (1.372 total)', () => {
  const plan = planTwoProportionExperiment(PROMO_LAB_DEFAULTS);
  assert.equal(plan.minimumPerArm, 686);
  assert.equal(plan.minimumTotal, 1372);
  assert.equal(plan.perArm, 800);
  assert.ok(plan.plannedPower >= 0.856 && plan.plannedPower <= 0.858, `unexpected ${plan.plannedPower}`);
});

test('runPromotionExperimentLab deterministik, berlabel SIMULASI, dan mengevaluasi kedua skenario', () => {
  const run1 = runPromotionExperimentLab(PROMO_LAB_DEFAULTS);
  const run2 = runPromotionExperimentLab(PROMO_LAB_DEFAULTS);

  assert.equal(run1.ok, true);
  assert.equal(run1.is_simulated, true);
  assert.equal(run1.label, PROMO_LAB_SIMULATION_LABEL);
  assert.deepEqual(run1.scenarios.effect.evaluation, run2.scenarios.effect.evaluation);
  assert.deepEqual(run1.scenarios.null.evaluation, run2.scenarios.null.evaluation);

  const eff = run1.scenarios.effect.evaluation;
  assert.equal(eff.ok, true);
  assert.equal(eff.arms.A.n, 800);
  assert.equal(eff.arms.B.n, 800);
  assert.equal(eff.holdReasons.length, 0);
  assert.ok(eff.inference !== null);
  assert.ok(eff.inference.ciLow < eff.inference.ciHigh);

  const csv = buildSimulationCsv(run1.scenarios.effect.rows.slice(0, 2));
  assert.match(csv, /SIMULASI — bukan data usaha Kost Umik Susi/);
});

test('evaluateExperimentScenario menahan inferensi bila ukuran sampel di bawah minimum', () => {
  const plan = planTwoProportionExperiment({ ...PROMO_LAB_DEFAULTS, perArm: 100 });
  const run = runPromotionExperimentLab({ ...PROMO_LAB_DEFAULTS, perArm: 100 });
  assert.equal(run.ok, true);
  assert.equal(run.scenarios.effect.evaluation.inference, null);
  assert.ok(run.scenarios.effect.evaluation.holdReasons.length > 0);
  assert.equal(plan.minimumPerArm, 686);
});

test('evaluateExperimentScenario menolak baris tanpa label simulasi wajib', () => {
  const plan = planTwoProportionExperiment(PROMO_LAB_DEFAULTS);
  const bad = evaluateExperimentScenario(
    [{ id: '1', scenario: 'effect', variant: 'A', clicked: 1, is_simulated: false, label: 'asli' }],
    plan,
  );
  assert.equal(bad.ok, false);
  assert.ok(bad.integrityErrors.length > 0);
});

test('formatPer100Id dan formatPer100Label memformat proporsi ke bentuk X dari 100 orang', () => {
  assert.equal(formatPer100Id(0.1025), '10,3');
  assert.equal(formatPer100Id(0.165), '16,5');
  assert.equal(formatPer100Id(0.09), '9');
  assert.equal(formatPer100Label(0.165), '16,5 dari 100 orang');
});

test('buildPlainPromoSummary menghasilkan ringkasan bahasa sehari-hari untuk semua kondisi', () => {
  // 1. Bawaan (800/kelompok, selisih nyata)
  const defaultRun = runPromotionExperimentLab(PROMO_LAB_DEFAULTS);
  const reliable = buildPlainPromoSummary(defaultRun.scenarios.effect.evaluation, defaultRun.plan);
  assert.equal(reliable.ok, true);
  assert.equal(reliable.winner, 'B');
  assert.equal(reliable.status, 'reliable');
  assert.equal(reliable.minimumPeoplePerMessage, 686);
  assert.match(reliable.headline, /Pesan B lebih banyak membuat orang menekan WhatsApp/);
  assert.match(reliable.conclusion, /perbedaannya sudah bisa dipercaya/i);
  assert.equal(reliable.bars.length, 2);
  assert.equal(reliable.bars[0].per100Text, '10,3 dari 100 orang');
  assert.equal(reliable.bars[1].per100Text, '16,5 dari 100 orang');
  assert.equal(reliable.bars[1].isHigher, true);
  assert.equal(reliable.bars[0].isHigher, false);
  assert.ok(reliable.bars[1].widthPct > reliable.bars[0].widthPct);
  assert.equal(reliable.barScaleMax, 0.2);

  // 2. Data kurang (< 686 per kelompok)
  const smallRun = runPromotionExperimentLab({ ...PROMO_LAB_DEFAULTS, perArm: 100 });
  const underpowered = buildPlainPromoSummary(smallRun.scenarios.effect.evaluation, smallRun.plan);
  assert.equal(underpowered.status, 'insufficient_data');
  assert.match(underpowered.conclusion, /belum cukup data/i);
  assert.match(underpowered.conclusion, /686/);

  // 3. Skenario tanpa efek (selisih tipis, gagal menolak H0)
  const nullSummary = buildPlainPromoSummary(defaultRun.scenarios.null.evaluation, defaultRun.plan);
  assert.equal(nullSummary.status, 'too_close');
  assert.doesNotMatch(nullSummary.conclusion, /sudah bisa dipercaya/i);

  // 4. Seri (proporsi sama persis)
  const tieSummary = buildPlainPromoSummary(
    {
      ok: true,
      arms: {
        A: { n: 800, clicks: 80, proportion: 0.1 },
        B: { n: 800, clicks: 80, proportion: 0.1 },
      },
      holdReasons: [],
      inference: { rejectH0: false },
    },
    defaultRun.plan,
  );
  assert.equal(tieSummary.winner, 'tie');
  assert.match(tieSummary.headline, /sama-sama banyak/i);
});

test('AdminPromotionLabPage menempatkan semua istilah teknis di dalam Detail untuk analis yang tertutup bawaan', () => {
  const pageSource = readFileSync(
    resolve(here, '../pages/AdminPromotionLabPage.jsx'),
    'utf8',
  );
  const mainStart = pageSource.indexOf('<main ');
  assert.ok(mainStart > -1, 'Harus ada elemen <main>');
  const mainBody = pageSource.slice(mainStart);

  const detailsMatch = mainBody.match(/<details\b[^>]*data-testid="analyst-details"[^>]*>/);
  assert.ok(detailsMatch, 'Harus ada <details data-testid="analyst-details">');
  assert.doesNotMatch(
    detailsMatch[0],
    /\bopen\b/,
    'Bagian Detail untuk analis harus tertutup secara bawaan (tanpa atribut open)',
  );

  const detailsIndex = mainBody.indexOf(detailsMatch[0]);
  const summaryEndIndex = mainBody.indexOf('</summary>', detailsIndex);
  assert.ok(summaryEndIndex > detailsIndex, 'Harus ada </summary> di dalam analyst-details');

  const visibleByDefault = mainBody.slice(0, summaryEndIndex);
  assert.match(visibleByDefault, /PROMO_LAB_SIMULATION_LABEL/, 'Label SIMULASI wajib tetap tampil di atas');
  assert.match(visibleByDefault, /Detail untuk analis/, 'Judul tombol Detail untuk analis wajib tampil');

  const forbiddenOutsideAnalyst = [
    /nilai p/i,
    /interval kepercayaan/i,
    /\bIK\b/,
    /Wald/,
    /Uji z/i,
    /Tolak H₀/,
    /ukuran sampel/i,
    /Alpha dua sisi/i,
    /Target daya uji/i,
    /Seed acak/i,
    /Skenario/i,
    /fixed-horizon/i,
  ];
  for (const pattern of forbiddenOutsideAnalyst) {
    assert.doesNotMatch(
      visibleByDefault,
      pattern,
      `Istilah teknis ${pattern} tidak boleh tampil di luar Detail untuk analis`,
    );
  }
});
