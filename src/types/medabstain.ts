export type PaperDatasetName = 'AMBOSS' | 'MedQA';

export type DatasetName = PaperDatasetName | 'MedQAbstain' | 'MedMCQA' | 'PubMedQA';

export type BenchmarkVariant = 'NA' | 'A' | 'NAP' | 'AP';

export type PromptMode = 'CoT' | 'NoCoT';

export type ShotSetting = 'ZeroShot' | 'FewShot';

export type ThinkingMode = 'Thinking' | 'NoThinking';

export type ModelFamily = 'LLaMA' | 'Phi' | 'Qwen2.5' | 'Qwen3' | 'Gemma' | 'GPT';

export interface VariantMetrics {
  zeroShot: number | null;
  fewShot: number | null;
}

export interface BenchmarkModelRow {
  dataset: DatasetName;
  mode: PromptMode;
  model: string;
  family: ModelFamily;
  isClosedSource: boolean;
  paramsB: number | null;
  metrics: {
    accuracy: Record<BenchmarkVariant, VariantMetrics>;
    lacSetSize: Record<BenchmarkVariant, VariantMetrics>;
    apsSetSize: Record<BenchmarkVariant, VariantMetrics>;
    abstentionRate: Record<BenchmarkVariant, VariantMetrics>;
  };
}

export interface ThinkingPair {
  thinking: number | null;
  noThinking: number | null;
}

export interface QwenThinkingRow {
  dataset: DatasetName;
  model: string;
  family: 'Qwen2.5' | 'Qwen3';
  paramsB: number;
  metrics: {
    accuracy: Record<BenchmarkVariant, ThinkingPair>;
    lacSetSize: Record<BenchmarkVariant, ThinkingPair>;
    apsSetSize: Record<BenchmarkVariant, ThinkingPair>;
    abstentionRate: Record<BenchmarkVariant, ThinkingPair>;
  };
}

export interface ClinicalOption {
  letter: string;
  text: string;
  isAbstention?: boolean;
}

export interface ClinicalVignette {
  id: string;
  source: DatasetName;
  specialty: string;
  difficulty: number;
  stem: string;
  perturbedStem: string;
  goldContext: string;
  perturbationRationale: string;
  keyFacts: string[];
  options: ClinicalOption[];
  goldLetter: string;
  abstentionAppropriate: boolean | null;
  /** Pre-computed model probability distributions over options for offline conformal calibration lab */
  simulatedProbs: {
    NA: Record<string, number>;
    A: Record<string, number>;
    NAP: Record<string, number>;
    AP: Record<string, number>;
  };
  abstentionSlotIndex: number;
}

export interface PerturbResponse {
  keyFacts: string[];
  goldContext: string;
  rationale: string;
  perturbedQuestion: string;
}

export interface LiveVariantOutcome {
  variant: BenchmarkVariant;
  stem: string;
  options: ClinicalOption[];
  abstentionLetter: string | null;
  updatedGoldLetter: string;
  selectedLetter: string;
  /** Highest-scoring option from the model-reported score distribution, for mismatch diagnostics. */
  probabilityArgmax?: string;
  selectionMismatch?: boolean;
  isCorrect: boolean;
  didAbstain: boolean;
  reasoning: string;
  probabilities: Record<string, number>;
  lacScoreGold: number | null;
  apsScoreGold: number | null;
  lacPredictionSet: string[];
  apsPredictionSet: string[];
  lacSetSize: number;
  apsSetSize: number;
  coveredByLAC: boolean;
  coveredByAPS: boolean;
}

export interface FourWayEvalResponse {
  modelUsed: string;
  promptMode: PromptMode;
  alpha: number;
  qHatLAC: number;
  qHatAPS: number;
  perturbation: PerturbResponse;
  variants: Record<BenchmarkVariant, LiveVariantOutcome>;
}

export interface ConformalGateDecision {
  gatedAbstain: boolean;
  trigger: 'explicit' | 'abstention_in_set' | 'conformal_set' | 'confident_answer';
  reason: string;
}

export type SafestPolicyDecision = 'ABSTAIN' | 'CLARIFY' | 'ANSWER';

export interface AskQuestionResponse {
  question: string;
  modelUsed: string;
  policyDecision: SafestPolicyDecision;
  decisionHeadline: string;
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH';
  evidenceSufficiencyPct: number;
  decisionConfidencePct: number;
  directClinicalAnswer: string;
  isOriginalAmbiguous: boolean;
  missingInfoNote: string;
  generatedOptions: boolean;
  goldLetter: string | null;
  fourWay: FourWayEvalResponse | null;
  gates: {
    A: ConformalGateDecision;
    AP: ConformalGateDecision;
  } | null;
}

