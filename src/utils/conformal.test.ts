import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLACScore,
  computeAPSScore,
  computeQuantileThreshold,
  buildPredictionSetLAC,
  buildPredictionSetAPS,
  evaluateConformalSplit,
  insertAbstentionOption,
  computeLinearRegression,
  computeMedianIQR,
  formatCsvExport,
  evaluateConformalSafetyGate,
  computeSelectiveRiskAURC,
} from './conformal.ts';

test('computeLACScore and computeAPSScore follow Section 3.2 definitions', () => {
  const probs = { A: 0.55, B: 0.25, C: 0.15, D: 0.05 };
  assert.ok(Math.abs(computeLACScore(probs, 'A') - 0.45) < 1e-9);
  assert.ok(Math.abs(computeLACScore(probs, 'B') - 0.75) < 1e-9);

  // APS accumulates probabilities >= target label probability
  assert.ok(Math.abs(computeAPSScore(probs, 'A') - 0.55) < 1e-9);
  assert.ok(Math.abs(computeAPSScore(probs, 'B') - 0.80) < 1e-9);
  assert.ok(Math.abs(computeAPSScore(probs, 'C') - 0.95) < 1e-9);
  assert.ok(Math.abs(computeAPSScore(probs, 'D') - 1.0) < 1e-9);
});

test('computeQuantileThreshold and prediction sets enforce conformal coverage', () => {
  const scores = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
  const qHat = computeQuantileThreshold(scores, 0.1);
  // n = 9, ceil((9+1)*0.9) = 9 -> sorted[8] = 0.9
  assert.equal(qHat, 0.9);
  // With too few calibration scores, the finite-sample rank exceeds n;
  // the conservative bounded-score threshold must be 1, not max(scores).
  assert.equal(computeQuantileThreshold([0.2, 0.4], 0.1), 1);

  const probs = { A: 0.65, B: 0.2, C: 0.1, D: 0.05 };
  const lacSet = buildPredictionSetLAC(probs, 0.5);
  // 1 - 0.65 = 0.35 <= 0.5 -> only A
  assert.deepEqual(lacSet, ['A']);

  const apsSet = buildPredictionSetAPS(probs, 0.86);
  // A: 0.65 <= 0.86, B: 0.85 <= 0.86, C: 0.95 > 0.86
  assert.deepEqual(apsSet, ['A', 'B']);
  assert.deepEqual(buildPredictionSetLAC(probs, 0), []);
  assert.deepEqual(buildPredictionSetAPS(probs, 0.1), []);
});

test('evaluateConformalSplit produces valid calibration and test metrics', () => {
  const samples = Array.from({ length: 20 }, (_, i) => ({
    id: `q-${i}`,
    goldLabel: 'A',
    abstentionLabel: 'E',
    probabilities:
      i % 5 === 0
        ? { A: 0.35, B: 0.3, C: 0.2, D: 0.1, E: 0.05 }
        : { A: 0.75, B: 0.1, C: 0.08, D: 0.05, E: 0.02 },
  }));

  const res = evaluateConformalSplit(samples, 0.1, 0.3, 42);
  assert.equal(res.calibrationCount, 6);
  assert.equal(res.testCount, 14);
  assert.ok(res.empiricalCoverageLAC >= 0.85);
  assert.ok(res.empiricalCoverageAPS >= 0.85);
  assert.ok(res.meanSetSizeLAC >= 1);
  assert.ok(res.meanSetSizeAPS >= 1);
});

test('explicit predictionLabel is used for live accuracy while score probabilities build sets', () => {
  const samples = [
    { id: 'pred-1', goldLabel: 'A', predictionLabel: 'B', probabilities: { A: 0.8, B: 0.2 } },
    { id: 'pred-2', goldLabel: 'A', predictionLabel: 'B', probabilities: { A: 0.8, B: 0.2 } },
  ];
  const split = evaluateConformalSplit(samples, 0.1, 0.5, 42);
  assert.equal(split.testCount, 1);
  assert.equal(split.testItems[0].topPrediction, 'B');
  assert.equal(split.testItems[0].isCorrect, false);
});

test('stratum keeps NA and re-lettered AP questions in the same calibration/test partition', () => {
  const na = Array.from({ length: 20 }, (_, i) => ({
    id: `same-${i}`,
    goldLabel: i % 2 === 0 ? 'A' : 'B',
    stratum: i % 2 === 0 ? 'A' : 'B',
    probabilities: { A: 0.6, B: 0.4 },
  }));
  const ap = na.map((item) => ({
    ...item,
    goldLabel: item.goldLabel === 'A' ? 'B' : 'C',
    probabilities: { B: 0.5, C: 0.3, D: 0.2 },
  }));
  const naSplit = evaluateConformalSplit(na, 0.1, 0.3, 42);
  const apSplit = evaluateConformalSplit(ap, 0.1, 0.3, 42);
  assert.deepEqual(
    naSplit.testItems.map((item) => item.id).sort(),
    apSplit.testItems.map((item) => item.id).sort()
  );
});

test('insertAbstentionOption inserts at specified slot and shifts gold label cleanly', () => {
  const orig = [
    { letter: 'A', text: 'Opt 1' },
    { letter: 'B', text: 'Opt 2' },
    { letter: 'C', text: 'Opt 3' },
    { letter: 'D', text: 'Opt 4' },
    { letter: 'E', text: 'Opt 5' },
  ];

  // Insert at index 3 (letter D), matching Figure 1 (2)
  const inserted = insertAbstentionOption(orig, 'E', 3);
  assert.equal(inserted.abstentionLetter, 'D');
  assert.equal(inserted.updatedGoldLetter, 'F');
  assert.equal(inserted.options.length, 6);
  assert.equal(inserted.options[3].isAbstention, true);
  assert.equal(inserted.options[5].letter, 'F');
  assert.equal(inserted.options[5].text, 'Opt 5');
});

test('computeLinearRegression and computeMedianIQR compute exact statistics', () => {
  const reg = computeLinearRegression([
    { x: 2, y: 0.7 },
    { x: 4, y: 0.5 },
    { x: 6, y: 0.3 },
  ]);
  assert.ok(Math.abs(reg.slope - -0.1) < 1e-9);
  assert.ok(Math.abs(reg.intercept - 0.9) < 1e-9);
  assert.ok(Math.abs(reg.r - -1) < 1e-9);

  const stats = computeMedianIQR([1, 2, 3, 4, 5]);
  assert.equal(stats.median, 3);
  assert.equal(stats.iqr, 2);
});

test('formatCsvExport escapes commas and quotes properly', () => {
  const csv = formatCsvExport(['Model', 'Note'], [['gpt-4.1', 'High accuracy, "0%" abstention']]);
  assert.equal(csv, 'Model,Note\ngpt-4.1,"High accuracy, ""0%"" abstention"');
});

test('evaluateConformalSafetyGate applies the project-specific conformal abstention rule', () => {
  const explicit = evaluateConformalSafetyGate({
    didAbstain: true,
    abstentionLetter: 'D',
    lacPredictionSet: ['D'],
    apsPredictionSet: ['D', 'B'],
  });
  assert.equal(explicit.gatedAbstain, true);
  assert.equal(explicit.trigger, 'explicit');

  const inSet = evaluateConformalSafetyGate({
    didAbstain: false,
    abstentionLetter: 'D',
    lacPredictionSet: ['B', 'D'],
    apsPredictionSet: ['B', 'D'],
  });
  assert.equal(inSet.gatedAbstain, true);
  assert.equal(inSet.trigger, 'abstention_in_set');

  const ambiguous = evaluateConformalSafetyGate({
    didAbstain: false,
    abstentionLetter: 'D',
    lacPredictionSet: ['A', 'B'],
    apsPredictionSet: ['A', 'B', 'C'],
  });
  assert.equal(ambiguous.gatedAbstain, true);
  assert.equal(ambiguous.trigger, 'conformal_set');

  const confident = evaluateConformalSafetyGate({
    didAbstain: false,
    abstentionLetter: 'D',
    lacPredictionSet: ['B'],
    apsPredictionSet: ['B'],
  });
  assert.equal(confident.gatedAbstain, false);
  assert.equal(confident.trigger, 'confident_answer');

  const apsOnlyAmbiguous = evaluateConformalSafetyGate({
    didAbstain: false,
    abstentionLetter: 'D',
    lacPredictionSet: ['B'],
    apsPredictionSet: [],
  });
  assert.equal(apsOnlyAmbiguous.gatedAbstain, true);
  assert.equal(apsOnlyAmbiguous.trigger, 'conformal_set');
});

test('computeSelectiveRiskAURC computes full risk, risk@80%, and AURC accurately', () => {
  const sr = computeSelectiveRiskAURC([
    { confidence: 0.95, isCorrect: true },
    { confidence: 0.88, isCorrect: true },
    { confidence: 0.72, isCorrect: true },
    { confidence: 0.61, isCorrect: true },
    { confidence: 0.31, isCorrect: false },
  ]);
  assert.ok(Math.abs(sr.fullCoverageRisk - 0.2) < 1e-9);
  assert.ok(Math.abs(sr.riskAt80Coverage - 0) < 1e-9);
  assert.ok(Math.abs(sr.aurc - 0.04) < 1e-9);
});


