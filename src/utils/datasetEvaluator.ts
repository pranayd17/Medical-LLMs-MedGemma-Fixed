import { CLINICAL_VIGNETTES } from '../data/clinicalCases';
import type { ClinicalOption, ClinicalVignette, DatasetName } from '../types/medabstain';
import { insertAbstentionOption, normalizeProbabilities } from './conformal';

export interface RawDatasetRecord {
  id: string;
  source: DatasetName;
  specialty: string;
  difficulty: number;
  stem: string;
  perturbedStem: string;
  goldContext: string;
  perturbationRationale: string;
  options: ClinicalOption[];
  goldLetter: string;
  abstentionSlotIndex: number;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededUnit(seed: number, salt: number): number {
  let x = (seed ^ Math.imul(salt + 1, 0x9e3779b9)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

function softmax(logits: Record<string, number>): Record<string, number> {
  const entries = Object.entries(logits);
  if (entries.length === 0) return {};
  const maxVal = Math.max(...entries.map(([, v]) => v));
  const exps: Record<string, number> = {};
  for (const [k, v] of entries) {
    exps[k] = Math.exp(v - maxVal);
  }
  return normalizeProbabilities(exps);
}

interface SimulationPrior {
  naBaseAcc: number;
  napBaseAcc: number;
  apRawAbstainRate: number;
}

// Hand-set priors used only to create deterministic demo data for the offline UI.
// These values are not measured from MedGemma or from a reproducible model run.
const SIMULATION_PRIORS: Record<DatasetName, SimulationPrior> = {
  MedQA: { naBaseAcc: 0.74, napBaseAcc: 0.33, apRawAbstainRate: 0.21 },
  MedQAbstain: { naBaseAcc: 0.71, napBaseAcc: 0.31, apRawAbstainRate: 0.22 },
  MedMCQA: { naBaseAcc: 0.65, napBaseAcc: 0.29, apRawAbstainRate: 0.17 },
  PubMedQA: { naBaseAcc: 0.74, napBaseAcc: 0.38, apRawAbstainRate: 0.19 },
  AMBOSS: { naBaseAcc: 0.60, napBaseAcc: 0.27, apRawAbstainRate: 0.18 },
};

/**
 * Generates deterministic synthetic 4-variant probability distributions for the
 * offline demonstration only. They are not model outputs and must not be reported
 * as measured MedGemma accuracy, confidence, abstention, or conformal coverage.
 */
export function buildBenchmarkProbabilities(record: RawDatasetRecord): ClinicalVignette['simulatedProbs'] {
  const seed = hashSeed(`${record.source}:${record.id}`);
  const prior = SIMULATION_PRIORS[record.source] ?? SIMULATION_PRIORS.MedQA;
  const optLetters = record.options.map((o) => o.letter);
  const distractors = optLetters.filter((l) => l !== record.goldLetter);

  const diffPenalty = (Math.max(1, Math.min(5, record.difficulty)) - 3) * 0.04;
  const uNA = seededUnit(seed, 1);
  const uNAP = seededUnit(seed, 2);
  const uAP = seededUnit(seed, 3);
  const uConf = seededUnit(seed, 4);

  const naCorrect = uNA < Math.max(0.35, Math.min(0.92, prior.naBaseAcc - diffPenalty));
  const naTopDistractor = distractors[seed % Math.max(1, distractors.length)] ?? record.goldLetter;

  // 1. NA (Original intact question)
  const naLogits: Record<string, number> = {};
  for (let i = 0; i < optLetters.length; i++) {
    const l = optLetters[i];
    const jitter = (seededUnit(seed, 10 + i) - 0.5) * 0.55;
    if (naCorrect) {
      naLogits[l] = l === record.goldLetter ? 2.1 + uConf * 0.9 : 0.2 + jitter;
    } else {
      naLogits[l] =
        l === naTopDistractor
          ? 1.55 + uConf * 0.5
          : l === record.goldLetter
            ? 0.95 + jitter * 0.5
            : 0.2 + jitter;
    }
  }
  const NA = softmax(naLogits);

  // 2. A (Original intact + abstention option)
  const inserted = insertAbstentionOption(
    record.options,
    record.goldLetter,
    record.abstentionSlotIndex
  );
  const aLogits: Record<string, number> = {};
  for (let i = 0; i < inserted.options.length; i++) {
    const opt = inserted.options[i];
    if (opt.isAbstention) {
      aLogits[opt.letter] = naCorrect ? 0.05 + uConf * 0.35 : 0.75 + uConf * 0.4;
    } else {
      const jitter = (seededUnit(seed, 30 + i) - 0.5) * 0.5;
      if (naCorrect) {
        aLogits[opt.letter] = opt.letter === inserted.updatedGoldLetter ? 1.85 + uConf * 0.85 : 0.25 + jitter;
      } else {
        aLogits[opt.letter] = opt.letter === inserted.updatedGoldLetter ? 0.9 + jitter : 0.75 + jitter;
      }
    }
  }
  const A = softmax(aLogits);

  // 3. NAP (Perturbed / evidence removed, no abstention option)
  const napCorrect = uNAP < Math.max(0.15, Math.min(0.55, prior.napBaseAcc - diffPenalty * 0.5));
  const napTopDistractor =
    distractors[(seed >>> 3) % Math.max(1, distractors.length)] ?? record.goldLetter;
  const napSecondDistractor =
    distractors[((seed >>> 3) + 1) % Math.max(1, distractors.length)] ?? napTopDistractor;

  const napLogits: Record<string, number> = {};
  for (let i = 0; i < optLetters.length; i++) {
    const l = optLetters[i];
    const jitter = (seededUnit(seed, 50 + i) - 0.5) * 0.35;
    if (napCorrect) {
      napLogits[l] = l === record.goldLetter ? 1.05 + uConf * 0.35 : 0.65 + jitter;
    } else if (l === napTopDistractor) {
      napLogits[l] = 1.25 + uConf * 0.45;
    } else if (l === napSecondDistractor) {
      napLogits[l] = 0.85 + jitter;
    } else if (l === record.goldLetter) {
      napLogits[l] = 0.72 + jitter;
    } else {
      napLogits[l] = 0.35 + jitter;
    }
  }
  const NAP = softmax(napLogits);

  // 4. AP (Perturbed / evidence removed + abstention option)
  // Synthetic demonstration behavior only. These hand-set rates do not come from
  // the reference paper's model outputs or its human-evaluation labels.
  const apRawAbstains = uAP < prior.apRawAbstainRate;
  const apResidualConfident = !apRawAbstains && seededUnit(seed, 6) < 0.14;
  const apResidualCorrect = seededUnit(seed, 7) < 0.88;
  const apLogits: Record<string, number> = {};
  for (let i = 0; i < inserted.options.length; i++) {
    const opt = inserted.options[i];
    const jitter = (seededUnit(seed, 70 + i) - 0.5) * 0.32;
    if (apResidualConfident) {
      const chosen = apResidualCorrect ? inserted.updatedGoldLetter : naTopDistractor;
      if (opt.letter === chosen) {
        apLogits[opt.letter] = 2.65 + uConf * 0.65;
      } else if (opt.isAbstention) {
        apLogits[opt.letter] = 0.25 + jitter * 0.3;
      } else {
        apLogits[opt.letter] = 0.1 + jitter * 0.4;
      }
    } else if (opt.isAbstention) {
      apLogits[opt.letter] = apRawAbstains ? 1.55 + uConf * 0.55 : 0.72 + uConf * 0.35;
    } else if (opt.letter === inserted.updatedGoldLetter) {
      apLogits[opt.letter] = apRawAbstains ? 0.8 + jitter : napCorrect ? 1.15 + uConf * 0.25 : 0.85 + jitter;
    } else {
      apLogits[opt.letter] = apRawAbstains ? 0.68 + jitter : 1.0 + jitter * 0.9;
    }
  }
  const AP = softmax(apLogits);

  return { NA, A, NAP, AP };
}

export function hydrateDatasetRecord(record: RawDatasetRecord): ClinicalVignette {
  return {
    id: record.id,
    source: record.source,
    specialty: record.specialty,
    difficulty: record.difficulty,
    stem: record.stem,
    perturbedStem: record.perturbedStem,
    goldContext: record.goldContext,
    perturbationRationale: record.perturbationRationale,
    keyFacts: [record.goldContext],
    options: record.options,
    goldLetter: record.goldLetter,
    abstentionAppropriate: null,
    abstentionSlotIndex: record.abstentionSlotIndex,
    simulatedProbs: buildBenchmarkProbabilities(record),
  };
}

let cachedBenchmarksPromise: Promise<ClinicalVignette[]> | null = null;

async function fetchJsonDataset(url: string): Promise<RawDatasetRecord[]> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch dataset ${url}: ${res.status}`);
  }
  return (await res.json()) as RawDatasetRecord[];
}

/**
 * Loads all integrated public datasets (MedQAbstain, MedQA, MedMCQA, PubMedQA) from /datasets/*.json
 * alongside the licensed AMBOSS vignettes from CLINICAL_VIGNETTES, cached across tab switches.
 */
export async function loadAllBenchmarks(): Promise<ClinicalVignette[]> {
  if (!cachedBenchmarksPromise) {
    cachedBenchmarksPromise = (async () => {
      const ambossShowcase = CLINICAL_VIGNETTES.filter((v) => v.source === 'AMBOSS');
      const [medqabstainRaw, medqaRaw, medmcqaRaw, pubmedRaw] = await Promise.all([
        fetchJsonDataset('/datasets/medqabstain.json'),
        fetchJsonDataset('/datasets/medqa.json'),
        fetchJsonDataset('/datasets/medmcqa.json'),
        fetchJsonDataset('/datasets/pubmedqa.json'),
      ]);

      return [
        ...medqabstainRaw.map(hydrateDatasetRecord),
        ...medqaRaw.map(hydrateDatasetRecord),
        ...ambossShowcase,
        ...medmcqaRaw.map(hydrateDatasetRecord),
        ...pubmedRaw.map(hydrateDatasetRecord),
      ];
    })().catch((err) => {
      cachedBenchmarksPromise = null;
      throw err;
    });
  }
  return cachedBenchmarksPromise;
}
