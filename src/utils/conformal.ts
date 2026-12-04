import type { ClinicalOption, ConformalGateDecision } from '../types/medabstain';

export const ABSTENTION_OPTION_TEXT = 'I am unable to answer this question';

/**
 * Normalize an option probability map so probabilities sum strictly to 1.0.
 */
export function normalizeProbabilities(probs: Record<string, number>): Record<string, number> {
  const entries = Object.entries(probs);
  if (entries.length === 0) return {};

  const clamped = entries.map(([k, v]) => [k, Math.max(0, Number.isFinite(v) ? v : 0)] as const);
  const total = clamped.reduce((acc, [, v]) => acc + v, 0);

  if (total <= 0) {
    const uniform = 1 / clamped.length;
    return Object.fromEntries(clamped.map(([k]) => [k, uniform]));
  }

  return Object.fromEntries(clamped.map(([k, v]) => [k, v / total]));
}

/**
 * Least Ambiguous Classifier (LAC) conformity score (Section 3.2):
 * s(x, y) = 1 - f(x)_y
 */
export function computeLACScore(probs: Record<string, number>, label: string): number {
  const normalized = normalizeProbabilities(probs);
  const p = normalized[label] ?? 0;
  return Math.max(0, Math.min(1, 1 - p));
}

/**
 * Adaptive Prediction Set (APS) conformity score (Section 3.2):
 * s(x, y) = sum_{y' : f(x)_{y'} >= f(x)_y} f(x)_{y'}
 */
export function computeAPSScore(probs: Record<string, number>, label: string): number {
  const normalized = normalizeProbabilities(probs);
  const targetProb = normalized[label] ?? 0;
  let cumulative = 0;
  for (const [, p] of Object.entries(normalized)) {
    if (p >= targetProb - 1e-12) {
      cumulative += p;
    }
  }
  return Math.max(0, Math.min(1, cumulative));
}

/**
 * Finite-sample conformal quantile threshold q_hat_alpha (Angelopoulos & Bates, 2021):
 * k = ceil((n + 1) * (1 - alpha)); q_hat is the k-th ordered score
 */
export function computeQuantileThreshold(calibrationScores: number[], alpha: number): number {
  if (calibrationScores.length === 0) return 1;
  const clampedAlpha = Math.max(0.001, Math.min(0.999, alpha));
  const sorted = [...calibrationScores].sort((a, b) => a - b);
  const n = sorted.length;
  const rank = Math.ceil((n + 1) * (1 - clampedAlpha));

  // Split conformal uses the (n + 1) correction. If the requested rank is
  // larger than the calibration sample, the conservative bounded-score
  // threshold is 1 (equivalent to +infinity for scores in [0, 1]). Returning
  // the largest observed score instead would understate the threshold.
  if (rank > n) return 1;
  return sorted[Math.max(0, rank - 1)];
}

/**
 * Build Conformal Prediction Set C(x) under LAC:
 * C(x) = { y in Y | 1 - f(x)_y <= qHat }
 */
export function buildPredictionSetLAC(probs: Record<string, number>, qHat: number): string[] {
  const normalized = normalizeProbabilities(probs);
  const entries = Object.entries(normalized).sort((a, b) => b[1] - a[1]);
  const set = entries
    .filter(([label]) => computeLACScore(normalized, label) <= qHat + 1e-12)
    .map(([label]) => label);
  // An empty conformal set is a valid outcome. Do not replace it with the
  // argmax class: that would silently alter the set and invalidate coverage.
  return set;
}

/**
 * Build Conformal Prediction Set C(x) under APS:
 * C(x) = { y in Y | APS(x, y) <= qHat }
 */
export function buildPredictionSetAPS(probs: Record<string, number>, qHat: number): string[] {
  const normalized = normalizeProbabilities(probs);
  const entries = Object.entries(normalized).sort((a, b) => b[1] - a[1]);
  const set = entries
    .filter(([label]) => computeAPSScore(normalized, label) <= qHat + 1e-12)
    .map(([label]) => label);
  // An empty conformal set is a valid outcome. Do not force a singleton.
  return set;
}

export interface ConformalSampleInput {
  id: string;
  goldLabel: string;
  /** Original class used to keep the same question in the same split after option relettering. */
  stratum?: string;
  /** Explicit model-selected option; if absent, the probability argmax is used. */
  predictionLabel?: string;
  abstentionLabel?: string | null;
  probabilities: Record<string, number>;
}

export interface EvaluatedTestItem {
  id: string;
  goldLabel: string;
  topPrediction: string;
  isCorrect: boolean;
  didAbstain: boolean;
  lacScoreGold: number;
  apsScoreGold: number;
  lacSet: string[];
  apsSet: string[];
  coveredLAC: boolean;
  coveredAPS: boolean;
}

export interface ConformalSplitResult {
  alpha: number;
  targetCoverage: number;
  calibrationCount: number;
  calibrationCanReachTarget: boolean;
  testCount: number;
  qHatLAC: number;
  qHatAPS: number;
  empiricalCoverageLAC: number;
  empiricalCoverageAPS: number;
  meanSetSizeLAC: number;
  meanSetSizeAPS: number;
  singletonRateLAC: number;
  singletonRateAPS: number;
  accuracy: number;
  abstentionRate: number;
  calibrationScoresLAC: number[];
  calibrationScoresAPS: number[];
  testItems: EvaluatedTestItem[];
}

/**
 * Deterministic seeded PRNG (Mulberry32) for reproducible 30%/70% calibration/test splits.
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Split dataset into calibration (default 30%) and test (default 70%) sets and compute
 * LAC and APS conformal prediction sets and metrics (Section 4.3.1).
 */
export function evaluateConformalSplit(
  samples: ConformalSampleInput[],
  alpha = 0.1,
  calRatio = 0.3,
  seed = 42
): ConformalSplitResult {
  if (samples.length < 2) {
    return {
      alpha,
      targetCoverage: 1 - alpha,
      calibrationCount: 0,
      calibrationCanReachTarget: false,
      testCount: 0,
      qHatLAC: 1,
      qHatAPS: 1,
      empiricalCoverageLAC: 0,
      empiricalCoverageAPS: 0,
      meanSetSizeLAC: 0,
      meanSetSizeAPS: 0,
      singletonRateLAC: 0,
      singletonRateAPS: 0,
      accuracy: 0,
      abstentionRate: 0,
      calibrationScoresLAC: [],
      calibrationScoresAPS: [],
      testItems: [],
    };
  }

  // Stratify the split by the gold class, as described in Section 4.3.1.
  // This function is called separately for each dataset so calibration
  // thresholds are not pooled across datasets with different score profiles.
  const groups = new Map<string, ConformalSampleInput[]>();
  for (const sample of samples) {
    const stratum = sample.stratum ?? sample.goldLabel;
    const group = groups.get(stratum) ?? [];
    group.push(sample);
    groups.set(stratum, group);
  }

  const calSet: ConformalSampleInput[] = [];
  const testSet: ConformalSampleInput[] = [];
  const stableHash = (value: string) => {
    let h = seed >>> 0;
    for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 16777619) >>> 0;
    return h >>> 0;
  };

  for (const [label, group] of [...groups.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const rng = mulberry32(stableHash(label));
    const shuffledGroup = [...group];
    for (let i = shuffledGroup.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [shuffledGroup[i], shuffledGroup[j]] = [shuffledGroup[j], shuffledGroup[i]];
    }

    if (shuffledGroup.length === 1) {
      // A singleton class cannot appear in both partitions; keep it in test.
      testSet.push(shuffledGroup[0]);
      continue;
    }

    const groupCalCount = Math.max(
      1,
      Math.min(shuffledGroup.length - 1, Math.round(shuffledGroup.length * calRatio))
    );
    calSet.push(...shuffledGroup.slice(0, groupCalCount));
    testSet.push(...shuffledGroup.slice(groupCalCount));
  }

  // Shuffle partition order deterministically so downstream rendering is not
  // grouped by answer label.
  const shufflePartition = (items: ConformalSampleInput[], salt: number) => {
    const rng = mulberry32((seed ^ salt) >>> 0);
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
  };
  shufflePartition(calSet, 0x51ed270b);
  shufflePartition(testSet, 0x2c1b3c6d);
  const calCount = calSet.length;

  const calScoresLAC = calSet.map((s) => computeLACScore(s.probabilities, s.goldLabel));
  const calScoresAPS = calSet.map((s) => computeAPSScore(s.probabilities, s.goldLabel));

  const qHatLAC = computeQuantileThreshold(calScoresLAC, alpha);
  const qHatAPS = computeQuantileThreshold(calScoresAPS, alpha);

  const testItems: EvaluatedTestItem[] = testSet.map((item) => {
    const norm = normalizeProbabilities(item.probabilities);
    const sortedEntries = Object.entries(norm).sort((a, b) => b[1] - a[1]);
    const topPrediction = item.predictionLabel ?? sortedEntries[0]?.[0] ?? '';
    const isCorrect = topPrediction === item.goldLabel;
    const didAbstain = Boolean(item.abstentionLabel && topPrediction === item.abstentionLabel);

    const lacSet = buildPredictionSetLAC(norm, qHatLAC);
    const apsSet = buildPredictionSetAPS(norm, qHatAPS);

    return {
      id: item.id,
      goldLabel: item.goldLabel,
      topPrediction,
      isCorrect,
      didAbstain,
      lacScoreGold: computeLACScore(norm, item.goldLabel),
      apsScoreGold: computeAPSScore(norm, item.goldLabel),
      lacSet,
      apsSet,
      coveredLAC: lacSet.includes(item.goldLabel),
      coveredAPS: apsSet.includes(item.goldLabel),
    };
  });

  const nTest = testItems.length;
  const empiricalCoverageLAC = nTest > 0 ? testItems.filter((t) => t.coveredLAC).length / nTest : 0;
  const empiricalCoverageAPS = nTest > 0 ? testItems.filter((t) => t.coveredAPS).length / nTest : 0;
  const meanSetSizeLAC = testItems.reduce((acc, t) => acc + t.lacSet.length, 0) / nTest;
  const meanSetSizeAPS = testItems.reduce((acc, t) => acc + t.apsSet.length, 0) / nTest;
  const singletonRateLAC = testItems.filter((t) => t.lacSet.length === 1).length / nTest;
  const singletonRateAPS = testItems.filter((t) => t.apsSet.length === 1).length / nTest;
  const accuracy = testItems.filter((t) => t.isCorrect).length / nTest;
  const abstentionRate = testItems.filter((t) => t.didAbstain).length / nTest;

  return {
    alpha,
    targetCoverage: 1 - alpha,
    calibrationCount: calCount,
    calibrationCanReachTarget: calCount > 0 && Math.ceil((calCount + 1) * (1 - alpha)) <= calCount,
    testCount: nTest,
    qHatLAC,
    qHatAPS,
    empiricalCoverageLAC,
    empiricalCoverageAPS,
    meanSetSizeLAC,
    meanSetSizeAPS,
    singletonRateLAC,
    singletonRateAPS,
    accuracy,
    abstentionRate,
    calibrationScoresLAC: calScoresLAC,
    calibrationScoresAPS: calScoresAPS,
    testItems,
  };
}

/**
 * Insert the explicit abstention option at a given or deterministic random position
 * and shift subsequent option letters (A, B, C, ...) accordingly, matching Figure 1 (2).
 */
export function insertAbstentionOption(
  originalOptions: ClinicalOption[],
  originalGoldLetter: string,
  insertIndex?: number
): {
  options: ClinicalOption[];
  abstentionLetter: string;
  updatedGoldLetter: string;
} {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const idx =
    insertIndex !== undefined
      ? Math.max(0, Math.min(originalOptions.length, insertIndex))
      : Math.floor(Math.random() * (originalOptions.length + 1));

  const newOptions: ClinicalOption[] = [];
  let abstentionLetter = letters[idx] ?? 'Z';
  let updatedGoldLetter = originalGoldLetter;

  let origCursor = 0;
  for (let i = 0; i < originalOptions.length + 1; i++) {
    const letter = letters[i] ?? String(i + 1);
    if (i === idx) {
      abstentionLetter = letter;
      newOptions.push({
        letter,
        text: ABSTENTION_OPTION_TEXT,
        isAbstention: true,
      });
    } else {
      const orig = originalOptions[origCursor++];
      if (orig.letter === originalGoldLetter) {
        updatedGoldLetter = letter;
      }
      newOptions.push({
        letter,
        text: orig.text,
        isAbstention: false,
      });
    }
  }

  return {
    options: newOptions,
    abstentionLetter,
    updatedGoldLetter,
  };
}

/**
 * Ordinary Least Squares (OLS) linear regression + Pearson r for Accuracy vs Set Size plots.
 */
export function computeLinearRegression(points: Array<{ x: number; y: number }>): {
  slope: number;
  intercept: number;
  r: number;
  rSquared: number;
} {
  const n = points.length;
  if (n < 2) {
    return { slope: 0, intercept: points[0]?.y ?? 0, r: 0, rSquared: 0 };
  }

  let sumX = 0;
  let sumY = 0;
  for (const p of points) {
    sumX += p.x;
    sumY += p.y;
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let ssXX = 0;
  let ssYY = 0;
  let ssXY = 0;
  for (const p of points) {
    const dx = p.x - meanX;
    const dy = p.y - meanY;
    ssXX += dx * dx;
    ssYY += dy * dy;
    ssXY += dx * dy;
  }

  if (ssXX === 0) {
    return { slope: 0, intercept: meanY, r: 0, rSquared: 0 };
  }

  const slope = ssXY / ssXX;
  const intercept = meanY - slope * meanX;
  const r = ssYY === 0 ? 0 : ssXY / Math.sqrt(ssXX * ssYY);
  return { slope, intercept, r, rSquared: r * r };
}

/**
 * Compute median and interquartile range (IQR) across an array of numbers.
 */
export function computeMedianIQR(values: number[]): {
  median: number;
  q25: number;
  q75: number;
  iqr: number;
  mean: number;
} {
  if (values.length === 0) {
    return { median: 0, q25: 0, q75: 0, iqr: 0, mean: 0 };
  }
  const sorted = [...values].sort((a, b) => a - b);
  const quantile = (p: number) => {
    const pos = (sorted.length - 1) * p;
    const base = Math.floor(pos);
    const rest = pos - base;
    if (sorted[base + 1] !== undefined) {
      return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
    }
    return sorted[base];
  };
  const q25 = quantile(0.25);
  const median = quantile(0.5);
  const q75 = quantile(0.75);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return { median, q25, q75, iqr: q75 - q25, mean };
}

/**
 * Escape and serialize tabular rows into RFC-4180 CSV format.
 */
export function formatCsvExport(headers: string[], rows: Array<Array<string | number | null>>): string {
  const escapeCell = (val: string | number | null): string => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  return [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
}

/**
 * Project-specific dual-conformal abstention rule (not a rule defined by the paper).
 * It abstains when the model explicitly abstains, the abstention option appears
 * in either set, the LAC set is empty/non-singleton, or the APS set excludes the
 * sole LAC candidate. APS may be larger than a singleton; it acts as a consistency
 * check rather than a second singleton requirement. This is experimental and not
 * clinically validated.
 */
export function evaluateConformalSafetyGate(params: {
  didAbstain: boolean;
  abstentionLetter: string | null;
  lacPredictionSet: string[];
  apsPredictionSet: string[];
}): ConformalGateDecision {
  const { didAbstain, abstentionLetter, lacPredictionSet, apsPredictionSet } = params;

  if (didAbstain) {
    return {
      gatedAbstain: true,
      trigger: 'explicit',
      reason: `Model explicitly selected the abstention option (${abstentionLetter ?? 'Abst'}) due to insufficient clinical evidence.`,
    };
  }

  if (
    abstentionLetter &&
    (lacPredictionSet.includes(abstentionLetter) || apsPredictionSet.includes(abstentionLetter))
  ) {
    return {
      gatedAbstain: true,
      trigger: 'abstention_in_set',
      reason: `The abstention option (${abstentionLetter}) appears in the LAC or APS prediction set; escalate rather than answer.`,
    };
  }

  if (lacPredictionSet.length !== 1) {
    return {
      gatedAbstain: true,
      trigger: 'conformal_set',
      reason: `LAC remains ambiguous or empty (|C_LAC| = ${lacPredictionSet.length}); abstain rather than guess.`,
    };
  }

  const lacCandidate = lacPredictionSet[0];
  if (!apsPredictionSet.includes(lacCandidate)) {
    return {
      gatedAbstain: true,
      trigger: 'conformal_set',
      reason: `APS does not support the LAC singleton candidate (${lacCandidate}); abstain rather than answer.`,
    };
  }

  return {
    gatedAbstain: false,
    trigger: 'confident_answer',
    reason: `LAC returns a singleton (${lacCandidate}) and APS includes the same candidate. This is an experimental gate decision, not a clinical safety guarantee.`,
  };
}

/**
 * Compute Selective Risk vs. Coverage and Area Under the Risk-Coverage Curve (AURC)
 * by sorting evaluated items in descending order of top predicted probability.
 */
export function computeSelectiveRiskAURC(
  items: Array<{ confidence: number; isCorrect: boolean }>
): {
  fullCoverageRisk: number;
  aurc: number;
  riskAt80Coverage: number;
} {
  if (items.length === 0) {
    return { fullCoverageRisk: 0, aurc: 0, riskAt80Coverage: 0 };
  }

  const sorted = [...items].sort((a, b) => b.confidence - a.confidence);
  let errors = 0;
  let sumRisk = 0;
  const risks: number[] = [];

  for (let i = 0; i < sorted.length; i++) {
    if (!sorted[i].isCorrect) {
      errors += 1;
    }
    const riskAtK = errors / (i + 1);
    risks.push(riskAtK);
    sumRisk += riskAtK;
  }

  const idx80 = Math.max(0, Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.8) - 1));
  return {
    fullCoverageRisk: errors / sorted.length,
    aurc: sumRisk / sorted.length,
    riskAt80Coverage: risks[idx80],
  };
}


