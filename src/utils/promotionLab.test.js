import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROMO_LAB_DEFAULTS,
  PROMO_LAB_SIMULATION_LABEL,
  buildSimulationCsv,
  evaluateExperimentScenario,
  planTwoProportionExperiment,
  runPromotionExperimentLab,
  validateExperimentDesign,
} from './promotionLab.js';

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

test('planTwoProportionExperiment menghitung ukuran sampel minimum (~686/varian) dan daya rencana (~85%)', () => {
  const plan = planTwoProportionExperiment(PROMO_LAB_DEFAULTS);
  assert.ok(plan.minimumPerArm >= 680 && plan.minimumPerArm <= 695, `unexpected ${plan.minimumPerArm}`);
  assert.ok(plan.plannedPower >= 0.84 && plan.plannedPower <= 0.87, `unexpected ${plan.plannedPower}`);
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
  assert.ok(plan.minimumPerArm > 100);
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
